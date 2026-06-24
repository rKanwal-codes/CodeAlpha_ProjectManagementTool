const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Server } = require("socket.io");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = "codealpha_pm_secret_change_in_production";
const DB_FILE = path.join(__dirname, "database.json");

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Redirect the root URL to the login page so visiting http://localhost:5000 works directly
app.get("/", (req, res) => {
  res.redirect("/login.html");
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// ---------- Simple JSON-file "database" ----------
function readDB() { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
function writeDB(data) { fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2)); }
function nextId(arr) { return arr.length ? arr[arr.length - 1].id + 1 : 1; }
function publicUser(u) { return { id: u.id, name: u.name, email: u.email }; }

// ---------- Auth middleware ----------
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication token required" });
  }
  try {
    req.user = jwt.verify(header.split(" ")[1], JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function isMember(project, userId) {
  return project.ownerId === userId || project.members.includes(userId);
}

// ======================= AUTH =======================

app.post("/api/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required" });
  }
  const db = readDB();
  if (db.users.find((u) => u.email === email)) {
    return res.status(400).json({ error: "An account with this email already exists" });
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = { id: nextId(db.users), name, email, password: hashedPassword };
  db.users.push(newUser);
  writeDB(db);
  res.json({ success: true, message: "Registration successful. Please log in." });
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find((u) => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ success: true, token, user: publicUser(user) });
});

app.get("/api/me", authenticate, (req, res) => res.json(req.user));

// Used when adding a teammate to a project by email
app.get("/api/users", authenticate, (req, res) => {
  const db = readDB();
  res.json(db.users.map(publicUser));
});

// ======================= PROJECTS =======================

// My projects (owned or member of)
app.get("/api/projects", authenticate, (req, res) => {
  const db = readDB();
  const myProjects = db.projects.filter((p) => isMember(p, req.user.id));
  res.json(myProjects);
});

app.post("/api/projects", authenticate, (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: "Project name is required" });

  const db = readDB();
  const newProject = {
    id: nextId(db.projects),
    name: name.trim(),
    description: description || "",
    ownerId: req.user.id,
    ownerName: req.user.name,
    members: [],
    createdAt: new Date().toISOString()
  };
  db.projects.push(newProject);
  writeDB(db);
  res.json({ success: true, project: newProject });
});

// Project detail: members + tasks grouped is done on frontend
app.get("/api/projects/:id", authenticate, (req, res) => {
  const db = readDB();
  const project = db.projects.find((p) => p.id === parseInt(req.params.id));
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (!isMember(project, req.user.id)) return res.status(403).json({ error: "You are not a member of this project" });

  const memberUsers = db.users.filter((u) => project.members.includes(u.id) || u.id === project.ownerId).map(publicUser);
  const tasks = db.tasks.filter((t) => t.projectId === project.id);

  res.json({ ...project, memberUsers, tasks });
});

// Add a teammate to the project by email
app.post("/api/projects/:id/members", authenticate, (req, res) => {
  const { email } = req.body;
  const db = readDB();
  const project = db.projects.find((p) => p.id === parseInt(req.params.id));
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (project.ownerId !== req.user.id) return res.status(403).json({ error: "Only the project owner can add members" });

  const userToAdd = db.users.find((u) => u.email === email);
  if (!userToAdd) return res.status(404).json({ error: "No user found with that email" });
  if (project.members.includes(userToAdd.id) || project.ownerId === userToAdd.id) {
    return res.status(400).json({ error: "User is already a member of this project" });
  }

  project.members.push(userToAdd.id);
  writeDB(db);

  io.to(`project_${project.id}`).emit("member_added", { projectId: project.id, user: publicUser(userToAdd) });
  res.json({ success: true, member: publicUser(userToAdd) });
});

// ======================= TASKS (cards) =======================

app.post("/api/tasks", authenticate, (req, res) => {
  const { projectId, title, description, assignedTo } = req.body;
  if (!title || !title.trim()) return res.status(400).json({ error: "Task title is required" });

  const db = readDB();
  const project = db.projects.find((p) => p.id === parseInt(projectId));
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (!isMember(project, req.user.id)) return res.status(403).json({ error: "You are not a member of this project" });

  const newTask = {
    id: nextId(db.tasks),
    projectId: project.id,
    title: title.trim(),
    description: description || "",
    status: "todo", // todo | inprogress | done
    assignedTo: assignedTo || null,
    createdBy: req.user.id,
    createdAt: new Date().toISOString()
  };
  db.tasks.push(newTask);
  writeDB(db);

  io.to(`project_${project.id}`).emit("task_created", newTask);
  res.json({ success: true, task: newTask });
});

// Update task (status, assignedTo, title, description) - used for moving cards across columns too
app.patch("/api/tasks/:id", authenticate, (req, res) => {
  const db = readDB();
  const task = db.tasks.find((t) => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: "Task not found" });

  const project = db.projects.find((p) => p.id === task.projectId);
  if (!isMember(project, req.user.id)) return res.status(403).json({ error: "You are not a member of this project" });

  const { title, description, status, assignedTo } = req.body;
  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;
  if (assignedTo !== undefined) task.assignedTo = assignedTo;

  writeDB(db);
  io.to(`project_${project.id}`).emit("task_updated", task);
  res.json({ success: true, task });
});

app.delete("/api/tasks/:id", authenticate, (req, res) => {
  const db = readDB();
  const task = db.tasks.find((t) => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: "Task not found" });

  const project = db.projects.find((p) => p.id === task.projectId);
  if (!isMember(project, req.user.id)) return res.status(403).json({ error: "You are not a member of this project" });

  db.tasks = db.tasks.filter((t) => t.id !== task.id);
  db.comments = db.comments.filter((c) => c.taskId !== task.id);
  writeDB(db);

  io.to(`project_${project.id}`).emit("task_deleted", { id: task.id, projectId: project.id });
  res.json({ success: true });
});

// ======================= TASK COMMENTS =======================

app.get("/api/tasks/:id/comments", authenticate, (req, res) => {
  const db = readDB();
  const comments = db.comments
    .filter((c) => c.taskId === parseInt(req.params.id))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  res.json(comments);
});

app.post("/api/tasks/:id/comments", authenticate, (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: "Comment cannot be empty" });

  const db = readDB();
  const taskId = parseInt(req.params.id);
  const task = db.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ error: "Task not found" });

  const project = db.projects.find((p) => p.id === task.projectId);
  if (!isMember(project, req.user.id)) return res.status(403).json({ error: "You are not a member of this project" });

  const newComment = {
    id: nextId(db.comments),
    taskId,
    userId: req.user.id,
    userName: req.user.name,
    text: text.trim(),
    createdAt: new Date().toISOString()
  };
  db.comments.push(newComment);
  writeDB(db);

  io.to(`project_${project.id}`).emit("comment_added", newComment);
  res.json({ success: true, comment: newComment });
});

app.get("/api/health", (req, res) => res.send("Backend is running..."));

// ======================= SOCKET.IO (real-time updates) =======================
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("No token provided"));
    socket.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    next(new Error("Authentication failed"));
  }
});

io.on("connection", (socket) => {
  socket.on("join_project", (projectId) => {
    socket.join(`project_${projectId}`);
  });
  socket.on("leave_project", (projectId) => {
    socket.leave(`project_${projectId}`);
  });
});

server.listen(PORT, () => {
  console.log(`Project Management Tool server running on http://localhost:${PORT}`);
});
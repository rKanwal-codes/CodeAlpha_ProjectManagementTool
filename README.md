# CodeAlpha_ProjectManagementTool

**Internship:** CodeAlpha — Full Stack Development (Task 3)

A collaborative project management tool (Trello/Asana-style) built with **Node.js/Express**, **Socket.io** for real-time updates, and **HTML/CSS/JavaScript** on the frontend.

## ✨ Features

- 🔐 **Authentication** — register/login with bcrypt-hashed passwords + JWT sessions
- 📁 **Group Projects** — create projects, add teammates by email
- 🗂️ **Task Boards** — Trello-style columns: **To Do → In Progress → Done**
- 🧑‍🤝‍🧑 **Assign Tasks** — assign any task to a project member
- 💬 **Comments** — discuss a task inside its detail modal
- ⚡ **Real-time Updates (Bonus)** — built with **Socket.io**: task creation, moves, edits, deletions, new comments, and new members all sync live to every teammate viewing the same board, with no page refresh
- 💾 **Database** — lightweight JSON-file database (`database.json`) storing users, projects, tasks, and comments

## 🛠️ Tech Stack

| Layer      | Tech |
|------------|------|
| Frontend   | HTML, CSS, JavaScript, Socket.io client |
| Backend    | Node.js, Express.js |
| Real-time  | Socket.io (rooms per project) |
| Auth       | JWT + bcryptjs |
| Database   | JSON file (`database.json`) |

## 📁 Project Structure

```
CodeAlpha_ProjectManagementTool/
├── server.js          # Express + Socket.io: auth, projects, tasks, comments
├── database.json      # users / projects / tasks / comments data store
├── package.json
└── public/
    ├── dashboard.html   # List of my projects + create new project
    ├── board.html       # Trello-style board: columns, cards, comments, real-time
    ├── login.html
    ├── register.html
    ├── style.css
    └── app.js            # Shared auth helpers
```

## 🚀 Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```

3. Open `http://localhost:5000` in your browser → register → log in.

4. Create a project, add a teammate by email (register a second account first), then open the board in two browser tabs to see real-time updates as you move/comment on tasks.

## 🔌 API Endpoints

| Method | Endpoint                          | Auth | Description                          |
|--------|------------------------------------|------|---------------------------------------|
| POST   | `/api/register`                    | No   | Create account                        |
| POST   | `/api/login`                       | No   | Log in, returns JWT                   |
| GET    | `/api/me`                          | Yes  | Current user                          |
| GET    | `/api/projects`                    | Yes  | My projects (owned or member of)      |
| POST   | `/api/projects`                    | Yes  | Create a project                      |
| GET    | `/api/projects/:id`                | Yes  | Project details + members + tasks     |
| POST   | `/api/projects/:id/members`        | Yes  | Add teammate by email (owner only)    |
| POST   | `/api/tasks`                       | Yes  | Create a task card                    |
| PATCH  | `/api/tasks/:id`                   | Yes  | Update title/description/status/assignee |
| DELETE | `/api/tasks/:id`                   | Yes  | Delete a task                         |
| GET    | `/api/tasks/:id/comments`          | Yes  | Get comments on a task                |
| POST   | `/api/tasks/:id/comments`          | Yes  | Add a comment to a task               |

**Socket.io events:** `join_project`, `leave_project`, `task_created`, `task_updated`, `task_deleted`, `comment_added`, `member_added`.

## ⚠️ Notes for Production

- Replace `database.json` with a real database (MongoDB/PostgreSQL).
- Move `JWT_SECRET` into an environment variable.
- Add drag-and-drop for task cards (currently uses simple "move →" buttons).
- Add due dates, priorities, and labels to task cards.
- Add email/in-app notifications when a task is assigned to you (mentioned as a bonus in the task brief).

## 📝 Internship Submission Checklist

- [ ] Push this code to a GitHub repo named `CodeAlpha_ProjectManagementTool`
- [ ] Record a short video walkthrough and post on LinkedIn, tagging @CodeAlpha
- [ ] Submit via the official CodeAlpha submission form
## 👩‍💻 Author

**Rukhsana Kanwal**
Computer Engineering Student
CodeAlpha Full Stack Development Intern

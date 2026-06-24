const API_BASE = window.location.origin + "/api";

function getToken() { return localStorage.getItem("token"); }
function getUser() {
  const raw = localStorage.getItem("user");
  return raw ? JSON.parse(raw) : null;
}
function isLoggedIn() { return !!getToken(); }
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}
function authHeaders() { return { Authorization: `Bearer ${getToken()}` }; }
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

function renderNav() {
  const navLinks = document.getElementById("navLinks");
  if (!navLinks) return;
  const user = getUser();
  navLinks.innerHTML = user
    ? `<a href="dashboard.html">My Projects</a><span>Hi, ${user.name}</span><button onclick="logout()">Logout</button>`
    : `<a href="login.html">Login</a><a href="register.html">Register</a>`;
}

// Redirect to login if not authenticated (used on protected pages)
function requireAuth() {
  if (!isLoggedIn()) window.location.href = "login.html";
}

document.addEventListener("DOMContentLoaded", renderNav);

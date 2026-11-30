
const API_URL = "http://127.0.0.1:5000/api";

let token = localStorage.getItem("token");
let currentUser = null;
let projects = [];
let tasks = [];

// DOM elements
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const projectForm = document.getElementById("projectForm");
const taskForm = document.getElementById("taskForm");
const message = document.getElementById("message");

// Create a notification area that remains visible after login
const notification = document.createElement("p");
notification.id = "notification";
notification.setAttribute("role", "status");
notification.setAttribute("aria-live", "polite");

document.querySelector("main").prepend(notification);

// Display messages
function showMessage(text, type = "success") {
    message.textContent = text;
    message.style.color = type === "success" ? "green" : "red";

    notification.textContent = text;
    notification.style.color = type === "success" ? "green" : "red";
}

// API request helper
async function apiRequest(endpoint, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
        localStorage.removeItem("token");
        token = null;
        currentUser = null;

        alert("Your session has expired. Please log in again.");
        location.reload();

        throw new Error("Session expired");
    }

    if (!response.ok) {
        throw new Error(data.error || data.message || "Request failed");
    }

    return data;
}

// Registration
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document.getElementById("registerUsername").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {
        const data = await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify({
                username,
                email,
                password
            })
        });

        registerForm.reset();

        document.getElementById("email").value = email;

        showMessage(
            data.message || "Registration successful! You can now log in."
        );

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// Login
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({
                email: document.getElementById("email").value.trim(),
                password: document.getElementById("password").value
            })
        });

        token = data.token;
        currentUser = data.user;

        localStorage.setItem("token", token);

        await initializeDashboard();

        loginForm.reset();

        showMessage(`Welcome, ${currentUser.username}!`);

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// Load user profile
async function loadProfile() {
    currentUser = await apiRequest("/auth/profile");

    const dashboard = document.getElementById("dashboard");

    dashboard.querySelector("p").textContent =
        `Welcome ${currentUser.username} | Role: ${currentUser.role}`;
}

// Load projects
async function loadProjects() {
    const data = await apiRequest("/projects");

    projects = data.data || [];

    const projectList = document.getElementById("projectList");
    const projectSelect = document.getElementById("projectId");

    projectList.innerHTML = "";
    projectSelect.innerHTML = '<option value="">Select a project</option>';

    projects.forEach(project => {
        const card = document.createElement("div");
        card.className = "card";

        const heading = document.createElement("h3");
        heading.textContent = project.name;

        const description = document.createElement("p");
        description.textContent = project.description || "No description";

        const count = document.createElement("p");
        count.textContent = `Tasks: ${project.task_count}`;

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.type = "button";
        editButton.onclick = () => editProject(project.id);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";
        deleteButton.onclick = () => deleteProject(project.id);

        card.append(heading, description, count, editButton, deleteButton);
        projectList.appendChild(card);

        const option = document.createElement("option");
        option.value = project.id;
        option.textContent = project.name;

        projectSelect.appendChild(option);
    });
}

// Create project
projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        await apiRequest("/projects", {
            method: "POST",
            body: JSON.stringify({
                name: document.getElementById("projectName").value.trim(),
                description: document.getElementById("projectDescription").value
            })
        });

        projectForm.reset();

        await loadProjects();

        showMessage("Project created successfully!");

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// Edit project
async function editProject(id) {
    const project = projects.find(item => item.id === id);

    if (!project) return;

    const name = prompt("Enter project name:", project.name);

    if (name === null) return;

    const description = prompt(
        "Enter project description:",
        project.description || ""
    );

    if (description === null) return;

    try {
        await apiRequest(`/projects/${id}`, {
            method: "PUT",
            body: JSON.stringify({
                name: name.trim(),
                description
            })
        });

        await loadProjects();

        showMessage("Project updated successfully!");

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Delete project
async function deleteProject(id) {
    if (!confirm("Are you sure you want to delete this project and its tasks?")) {
        return;
    }

    try {
        await apiRequest(`/projects/${id}`, {
            method: "DELETE"
        });

        await loadProjects();
        await loadTasks();

        showMessage("Project deleted successfully!");

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Load tasks
async function loadTasks() {
    const data = await apiRequest("/tasks");

    tasks = data.data || [];

    const taskList = document.getElementById("taskList");
    taskList.innerHTML = "";

    tasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "card";

        const heading = document.createElement("h3");
        heading.textContent = task.title;

        const description = document.createElement("p");
        description.textContent = task.description || "No description";

        const status = document.createElement("p");
        status.textContent = `Status: ${task.status}`;

        const project = document.createElement("p");
        project.textContent = `Project ID: ${task.project_id}`;

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.type = "button";
        editButton.onclick = () => editTask(task.id);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";
        deleteButton.onclick = () => deleteTask(task.id);

        card.append(
            heading,
            description,
            status,
            project,
            editButton,
            deleteButton
        );

        taskList.appendChild(card);
    });
}

// Create task
taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        await apiRequest("/tasks", {
            method: "POST",
            body: JSON.stringify({
                title: document.getElementById("taskTitle").value.trim(),
                description: document.getElementById("taskDescription").value,
                project_id: Number(document.getElementById("projectId").value)
            })
        });

        taskForm.reset();

        await loadTasks();
        await loadProjects();

        showMessage("Task created successfully!");

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// Edit task
async function editTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task) return;

    const title = prompt("Enter task title:", task.title);

    if (title === null) return;

    const description = prompt(
        "Enter task description:",
        task.description || ""
    );

    if (description === null) return;

    const status = prompt(
        "Enter status (pending, in_progress, completed):",
        task.status
    );

    if (status === null) return;

    try {
        await apiRequest(`/tasks/${id}`, {
            method: "PUT",
            body: JSON.stringify({
                title: title.trim(),
                description,
                status: status.trim()
            })
        });

        await loadTasks();

        showMessage("Task updated successfully!");

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Delete task
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        await apiRequest(`/tasks/${id}`, {
            method: "DELETE"
        });

        await loadTasks();
        await loadProjects();

        showMessage("Task deleted successfully!");

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Admin: Display all registered users
async function loadAdminUsers() {
    if (!currentUser || currentUser.role !== "admin") {
        return;
    }

    const data = await apiRequest("/admin/users");

    let adminSection = document.getElementById("adminUsers");

    if (!adminSection) {
        adminSection = document.createElement("section");
        adminSection.id = "adminUsers";
        adminSection.innerHTML = "<h2>Admin: Registered Users</h2>";

        document.getElementById("dashboard").appendChild(adminSection);
    }

    const heading = adminSection.querySelector("h2");
    adminSection.innerHTML = "";
    adminSection.appendChild(heading);

    data.users.forEach(user => {
        const userItem = document.createElement("p");

        userItem.textContent =
            `${user.username} | ${user.email} | Role: ${user.role}`;

        adminSection.appendChild(userItem);
    });
}

// Initialize dashboard
async function initializeDashboard() {
    await loadProfile();
    await loadProjects();
    await loadTasks();

    if (currentUser.role === "admin") {
        await loadAdminUsers();
    }

    document.getElementById("login").style.display = "none";
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("token");

    token = null;
    currentUser = null;

    location.reload();
});

// Restore saved login
async function restoreSession() {
    if (token) {
        try {
            await initializeDashboard();

        } catch (error) {
            console.error("Session restoration failed:", error.message);

            localStorage.removeItem("token");
            token = null;
            currentUser = null;

            document.getElementById("login").style.display = "block";
        }
    }
}

restoreSession();

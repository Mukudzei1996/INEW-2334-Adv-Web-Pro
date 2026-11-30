# Project & Task Manager

## INEW-2334 – Advanced Web Programming Final Project

**Project:** Project & Task Manager  
**Course:** INEW-2334 – Advanced Web Programming  
**Technology:** Flask, SQLite, SQLAlchemy, JWT, HTML, CSS and JavaScript

---

## 1. Project Overview

Project & Task Manager is a full-stack web application that allows users to organize projects and manage their tasks through a web-based interface.

The application uses a Flask REST API backend connected to an SQLite relational database. Users can register, log in securely, create projects, and manage tasks associated with their projects.

JSON Web Tokens (JWT) are used to authenticate users and protect API endpoints. The application also implements role-based authorization, allowing administrators to access additional administrative functionality.

The frontend is built using HTML, CSS and Vanilla JavaScript. It communicates with the backend using the Fetch API and asynchronous JavaScript.

## 2. Main Features

### User Authentication
- User registration and login.
- Secure password hashing using Werkzeug.
- JWT-based authentication.
- Protected API endpoints.
- User profile information.
- Logout functionality.

### Role-Based Authorization
- Two user roles: `user` and `admin`.
- New registrations receive the standard user role.
- Administrators can access the administrative users endpoint.
- Users can only manage their own projects and associated tasks.
- Administrators have broader access to project and task records.

### Project Management
- Create projects.
- View projects.
- View individual project details.
- Update project information.
- Delete projects.

### Task Management
- Create tasks associated with projects.
- View tasks.
- View individual task details.
- Update task information.
- Delete tasks.
- Manage task statuses: `pending`, `in_progress`, and `completed`.

### Frontend
- Login and registration forms.
- Dashboard displaying user information.
- Project and task management interface.
- Dynamic content updates.
- API communication using Fetch and async/await.
- Success and error messages.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | REST API framework |
| Flask-SQLAlchemy | Database ORM |
| SQLite | Relational database |
| Werkzeug Security | Password hashing |
| PyJWT | Token authentication |
| Flask-CORS | Cross-origin requests |
| HTML5 | Frontend structure |
| CSS3 | Frontend styling |
| JavaScript | Frontend functionality |
| Thunder Client | API testing |
| Visual Studio Code | Development environment |

## 4. System Architecture

The application follows a client-server architecture.

```mermaid
flowchart TD
    A[User / Browser] --> B[HTML, CSS and JavaScript Frontend]
    B -->|HTTP Requests / JSON| C[Flask REST API]
    C --> D[JWT Authentication]
    C --> E[Role and Ownership Authorization]
    C --> F[SQLAlchemy ORM]
    F --> G[(SQLite Database)]
    G --> F
    F --> C
    C -->|JSON Responses| B
```

### Application Data Relationships

The application uses a relational database with three main models:

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    PROJECT ||--o{ TASK : contains

    USER {
        int id PK
        string username
        string email
        string password_hash
        string role
    }

    PROJECT {
        int id PK
        string name
        string description
        int user_id FK
    }

    TASK {
        int id PK
        string title
        string description
        string status
        int project_id FK
    }
```

- One user can own multiple projects.
- One project can contain multiple tasks.
- Each project belongs to a user.
- Each task belongs to a project.
- Relationships use SQLAlchemy foreign keys and cascading deletion.

## 5. Project Structure

```text
final-project/
│
├── backend/
│   ├── .venv/
│   ├── instance/
│   │   └── app.db
│   ├── app.py
│   ├── auth.py
│   ├── models.py
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── README.md
└── thunder-collection_final.json
```

The `.venv` directory contains the local Python virtual environment and should not be committed to GitHub.

## 6. Installation and Setup

### Requirements

- Python 3
- Visual Studio Code
- Live Preview extension for VS Code
- Thunder Client extension
- A modern web browser

### Step 1: Open the Project

Open the `final-project` directory in Visual Studio Code.

### Step 2: Activate the Python Virtual Environment

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Activate the virtual environment on Linux:

```bash
source .venv/bin/activate
```

### Step 3: Install Dependencies

```bash
pip install -r requirements.txt
```

### Step 4: Configure the Secret Key

Set a secure environment variable before starting the backend:

```bash
export SECRET_KEY="your-secure-secret-key"
```

Use a private secret key and never commit it to GitHub.

### Step 5: Start the Flask Backend

```bash
python app.py
```

The backend runs at:

```text
http://127.0.0.1:5000
```

The SQLite database is stored in the backend instance directory.

### Step 6: Start the Frontend

Open `frontend/index.html` in Visual Studio Code.

Use the VS Code Live Preview extension to launch the frontend in a browser.

The frontend communicates with the Flask backend at:

```text
http://127.0.0.1:5000/api
```

## 7. API Documentation

All API endpoints use the `/api` base path.

### Authentication Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Log in a user | No |
| GET | `/api/auth/profile` | Retrieve logged-in user profile | Yes |

### Project Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| GET | `/api/projects` | Retrieve accessible projects | Yes |
| POST | `/api/projects` | Create a project | Yes |
| GET | `/api/projects/{id}` | Retrieve an individual project | Yes |
| PUT | `/api/projects/{id}` | Update a project | Yes |
| DELETE | `/api/projects/{id}` | Delete a project | Yes |

### Task Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| GET | `/api/tasks` | Retrieve accessible tasks | Yes |
| POST | `/api/tasks` | Create a task | Yes |
| GET | `/api/tasks/{id}` | Retrieve an individual task | Yes |
| PUT | `/api/tasks/{id}` | Update a task | Yes |
| DELETE | `/api/tasks/{id}` | Delete a task | Yes |

### Administrative Endpoint

| Method | Endpoint | Description | Authorization |
|---|---|---|---|
| GET | `/api/admin/users` | Retrieve registered users | Admin only |

### Authentication Header

Protected endpoints require a valid JWT in the Authorization header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Example Registration Request

```json
{
    "username": "exampleuser",
    "email": "example@example.com",
    "password": "Example123!"
}
```

### Example Login Request

```json
{
    "email": "example@example.com",
    "password": "Example123!"
}
```

The login endpoint returns an authentication token that the frontend stores and uses for subsequent protected requests.

### Example Project Request

```json
{
    "name": "Website Development",
    "description": "A project for developing a website."
}
```

### Example Task Request

```json
{
    "title": "Create homepage",
    "description": "Build the main homepage.",
    "project_id": 1
}
```

Valid task statuses are:

- `pending`
- `in_progress`
- `completed`

## 8. Security Implementation

The application implements several security measures:

- Passwords are hashed using Werkzeug instead of being stored as plain text.
- JWT tokens authenticate requests to protected endpoints.
- The `token_required` decorator protects authenticated routes.
- The `admin_required` decorator restricts administrative operations.
- New users are assigned the `user` role during registration.
- Project and task ownership is checked before allowing modifications.
- Flask-CORS enables frontend-to-backend communication.
- The application uses environment variables for its secret key.

## 9. Testing with Thunder Client

The project includes an exported Thunder Client collection:

```text
thunder-collection_final.json
```

The collection can be imported into Thunder Client in Visual Studio Code.

It contains requests for authentication, user profiles, project operations, task operations and administrative access.

The API should be tested with both standard user and administrator accounts to verify authentication, authorization and ownership restrictions.

## 10. HTTP Response Codes

| Status Code | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource successfully created |
| 400 | Invalid request or missing required data |
| 401 | Authentication required or token invalid |
| 403 | Access denied |
| 404 | Resource not found |
| 405 | HTTP method not allowed |
| 500 | Internal server error |

## 11. Running the Application

To run the complete application:

1. Start the Flask backend.
2. Launch the frontend using VS Code Live Preview.
3. Register a user account or log in.
4. Access the dashboard.
5. Create and manage projects.
6. Create and manage tasks associated with projects.
7. Log out when finished.

## 12. Project Deliverables

The final project includes:

1. **GitHub Repository:** Source code for the full-stack application.
2. **Thunder Client Collection:** `thunder-collection_final.json` containing API requests.
3. **Live Frontend Preview:** Demonstration of the working web application.

---

**Course:** INEW-2334 – Advanced Web Programming  
**Project:** Full-Stack Data-Driven Web Application  
**Application:** Project & Task Manager

import os
from pathlib import Path

from flask import Flask, request, jsonify, g
from flask_cors import CORS
from sqlalchemy.exc import IntegrityError

from models import db, User, Project, Task
from auth import register_user, login_user, token_required, admin_required


BASE_DIR = Path(__file__).resolve().parent
INSTANCE_DIR = BASE_DIR / "instance"
INSTANCE_DIR.mkdir(exist_ok=True)

app = Flask(__name__, instance_path=str(INSTANCE_DIR))

app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
if not app.config["SECRET_KEY"]:
    raise RuntimeError("Set the SECRET_KEY environment variable before starting the app.")

app.config["SQLALCHEMY_DATABASE_URI"] = (
    f"sqlite:///{INSTANCE_DIR / 'app.db'}"
)
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db.init_app(app)
CORS(app)


# JSON error responses
@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Resource not found"}), 404


@app.errorhandler(405)
def method_not_allowed(error):
    return jsonify({"error": "Method not allowed"}), 405


@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return jsonify({"error": "Internal server error"}), 500


# Authentication routes
@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    return register_user(data)


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    return login_user(data)


@app.route("/api/auth/profile", methods=["GET"])
@token_required
def profile():
    user = g.current_user
    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    }), 200


# Project routes
@app.route("/api/projects", methods=["GET"])
@token_required
def get_projects():
    if g.current_user.role == "admin":
        projects = Project.query.all()
    else:
        projects = Project.query.filter_by(user_id=g.current_user.id).all()

    return jsonify({
        "data": [
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "user_id": p.user_id,
                "task_count": len(p.tasks)
            }
            for p in projects
        ]
    }), 200


@app.route("/api/projects", methods=["POST"])
@token_required
def create_project():
    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()

    if not name:
        return jsonify({"error": "Project name is required"}), 400

    project = Project(
        name=name,
        description=data.get("description", ""),
        user_id=g.current_user.id
    )

    db.session.add(project)
    db.session.commit()

    return jsonify({
        "message": "Project created",
        "id": project.id,
        "name": project.name
    }), 201


@app.route("/api/projects/<int:project_id>", methods=["GET"])
@token_required
def get_project(project_id):
    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({"error": "Project not found"}), 404

    if g.current_user.role != "admin" and project.user_id != g.current_user.id:
        return jsonify({"error": "Access denied"}), 403

    return jsonify({
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "user_id": project.user_id,
        "tasks": [
            {
                "id": task.id,
                "title": task.title,
                "description": task.description,
                "status": task.status
            }
            for task in project.tasks
        ]
    }), 200


@app.route("/api/projects/<int:project_id>", methods=["PUT"])
@token_required
def update_project(project_id):
    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({"error": "Project not found"}), 404

    if g.current_user.role != "admin" and project.user_id != g.current_user.id:
        return jsonify({"error": "Access denied"}), 403

    data = request.get_json(silent=True) or {}

    if "name" in data:
        name = data["name"].strip()
        if not name:
            return jsonify({"error": "Project name cannot be empty"}), 400
        project.name = name

    if "description" in data:
        project.description = data["description"]

    db.session.commit()

    return jsonify({"message": "Project updated"}), 200


@app.route("/api/projects/<int:project_id>", methods=["DELETE"])
@token_required
def delete_project(project_id):
    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({"error": "Project not found"}), 404

    if g.current_user.role != "admin" and project.user_id != g.current_user.id:
        return jsonify({"error": "Access denied"}), 403

    db.session.delete(project)
    db.session.commit()

    return jsonify({"message": "Project deleted"}), 200


# Task routes
@app.route("/api/tasks", methods=["GET"])
@token_required
def get_tasks():
    if g.current_user.role == "admin":
        tasks = Task.query.all()
    else:
        tasks = (
            Task.query.join(Project)
            .filter(Project.user_id == g.current_user.id)
            .all()
        )

    return jsonify({
        "data": [
            {
                "id": t.id,
                "title": t.title,
                "description": t.description,
                "status": t.status,
                "project_id": t.project_id
            }
            for t in tasks
        ]
    }), 200


@app.route("/api/tasks", methods=["POST"])
@token_required
def create_task():
    data = request.get_json(silent=True) or {}
    title = data.get("title", "").strip()
    project_id = data.get("project_id")

    if not title or not project_id:
        return jsonify({"error": "Title and project_id are required"}), 400

    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({"error": "Project not found"}), 404

    if g.current_user.role != "admin" and project.user_id != g.current_user.id:
        return jsonify({"error": "Access denied"}), 403

    status = data.get("status", "pending")
    if status not in ["pending", "in_progress", "completed"]:
        return jsonify({"error": "Invalid task status"}), 400

    task = Task(
        title=title,
        description=data.get("description", ""),
        status=status,
        project_id=project.id
    )

    db.session.add(task)
    db.session.commit()

    return jsonify({
        "message": "Task created",
        "id": task.id,
        "title": task.title
    }), 201


@app.route("/api/tasks/<int:task_id>", methods=["GET"])
@token_required
def get_task(task_id):
    task = db.session.get(Task, task_id)

    if not task:
        return jsonify({"error": "Task not found"}), 404

    project = db.session.get(Project, task.project_id)

    if g.current_user.role != "admin" and project.user_id != g.current_user.id:
        return jsonify({"error": "Access denied"}), 403

    return jsonify({
        "id": task.id,
        "title": task.title,
        "description": task.description,
        "status": task.status,
        "project_id": task.project_id
    }), 200


@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
@token_required
def update_task(task_id):
    task = db.session.get(Task, task_id)

    if not task:
        return jsonify({"error": "Task not found"}), 404

    project = db.session.get(Project, task.project_id)

    if g.current_user.role != "admin" and project.user_id != g.current_user.id:
        return jsonify({"error": "Access denied"}), 403

    data = request.get_json(silent=True) or {}

    if "title" in data:
        title = data["title"].strip()
        if not title:
            return jsonify({"error": "Task title cannot be empty"}), 400
        task.title = title

    if "description" in data:
        task.description = data["description"]

    if "status" in data:
        if data["status"] not in ["pending", "in_progress", "completed"]:
            return jsonify({"error": "Invalid task status"}), 400
        task.status = data["status"]

    db.session.commit()

    return jsonify({"message": "Task updated"}), 200


@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
@token_required
def delete_task(task_id):
    task = db.session.get(Task, task_id)

    if not task:
        return jsonify({"error": "Task not found"}), 404

    project = db.session.get(Project, task.project_id)

    if g.current_user.role != "admin" and project.user_id != g.current_user.id:
        return jsonify({"error": "Access denied"}), 403

    db.session.delete(task)
    db.session.commit()

    return jsonify({"message": "Task deleted"}), 200


# Admin-only route
@app.route("/api/admin/users", methods=["GET"])
@admin_required
def get_all_users():
    users = User.query.all()

    return jsonify({
        "users": [
            {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role
            }
            for user in users
        ]
    }), 200


if __name__ == "__main__":
    with app.app_context():
        db.create_all()

    app.run(debug=False, port=5000)

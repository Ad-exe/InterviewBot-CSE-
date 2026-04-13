from functools import wraps
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.user import User
from models.interview import Interview
from models.question import Question

admin_bp = Blueprint("admin", __name__)


def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        if not user or user.role != "admin":
            return jsonify({"error": "Admin access required"}), 403
        return fn(*args, **kwargs)
    return wrapper


@admin_bp.route("/users", methods=["GET"])
@admin_required
def get_users():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    search = request.args.get("search", "")

    query = User.query
    if search:
        query = query.filter(
            (User.name.ilike(f"%{search}%")) | (User.email.ilike(f"%{search}%"))
        )

    users = query.order_by(User.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)

    users_data = []
    for u in users.items:
        u_dict = u.to_dict()
        u_dict["total_interviews"] = len(u.interviews)
        avg = sum(i.percentage_score for i in u.interviews if i.status == "completed")
        completed = [i for i in u.interviews if i.status == "completed"]
        u_dict["avg_score"] = round(avg / len(completed), 1) if completed else 0
        users_data.append(u_dict)

    return jsonify({
        "users": users_data,
        "total": users.total,
        "pages": users.pages,
        "current_page": page,
    }), 200


@admin_bp.route("/analytics", methods=["GET"])
@admin_required
def get_analytics():
    total_users = User.query.count()
    total_interviews = Interview.query.count()
    completed_interviews = Interview.query.filter_by(status="completed").count()

    avg_score = 0
    completed = Interview.query.filter_by(status="completed").all()
    if completed:
        avg_score = round(sum(i.percentage_score for i in completed) / len(completed), 1)

    # Recent activity (last 7 days)
    from datetime import datetime, timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    new_users_week = User.query.filter(User.created_at >= week_ago).count()
    interviews_week = Interview.query.filter(Interview.started_at >= week_ago).count()

    # Topic distribution
    from models.interview import Answer
    answers = Answer.query.all()
    topic_counts = {}
    for a in answers:
        t = a.question_topic or "General"
        topic_counts[t] = topic_counts.get(t, 0) + 1

    return jsonify({
        "total_users": total_users,
        "total_interviews": total_interviews,
        "completed_interviews": completed_interviews,
        "avg_score": avg_score,
        "completion_rate": round(completed_interviews / total_interviews * 100, 1) if total_interviews else 0,
        "new_users_this_week": new_users_week,
        "interviews_this_week": interviews_week,
        "topic_distribution": topic_counts,
    }), 200


@admin_bp.route("/questions", methods=["GET"])
@admin_required
def get_questions():
    questions = Question.query.order_by(Question.created_at.desc()).all()
    return jsonify({"questions": [q.to_dict() for q in questions]}), 200


@admin_bp.route("/questions", methods=["POST"])
@admin_required
def create_question():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    required = ["text", "topic", "difficulty", "role", "type"]
    for field in required:
        if not data.get(field):
            return jsonify({"error": f"Field '{field}' is required"}), 400

    question = Question(
        text=data["text"],
        topic=data["topic"],
        difficulty=data["difficulty"],
        role=data["role"],
        type=data["type"],
        sample_answer=data.get("sample_answer", ""),
        created_by=user_id
    )
    db.session.add(question)
    db.session.commit()
    return jsonify({"message": "Question created", "question": question.to_dict()}), 201


@admin_bp.route("/questions/<int:qid>", methods=["DELETE"])
@admin_required
def delete_question(qid):
    question = Question.query.get(qid)
    if not question:
        return jsonify({"error": "Question not found"}), 404

    question.is_active = False
    db.session.commit()
    return jsonify({"message": "Question deactivated"}), 200


@admin_bp.route("/users/<int:uid>/role", methods=["PUT"])
@admin_required
def update_user_role(uid):
    data = request.get_json() or {}
    new_role = data.get("role")
    if new_role not in ["candidate", "admin"]:
        return jsonify({"error": "Role must be 'candidate' or 'admin'"}), 400

    user = User.query.get(uid)
    if not user:
        return jsonify({"error": "User not found"}), 404

    user.role = new_role
    db.session.commit()
    return jsonify({"message": f"User role updated to {new_role}", "user": user.to_dict()}), 200

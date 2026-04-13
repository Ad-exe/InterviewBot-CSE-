from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.question import Question
from services.ai_service import generate_questions

questions_bp = Blueprint("questions", __name__)


@questions_bp.route("/generate", methods=["POST"])
@jwt_required()
def generate():
    data = request.get_json() or {}
    job_role = data.get("job_role", "Software Engineer")
    difficulty = data.get("difficulty", "medium")
    topic = data.get("topic", "all")
    num_questions = min(int(data.get("num_questions", 5)), 15)
    resume_text = data.get("resume_text", None)

    questions = generate_questions(
        job_role=job_role,
        difficulty=difficulty,
        topic=topic,
        num_questions=num_questions,
        resume_text=resume_text
    )
    return jsonify({"questions": questions}), 200


@questions_bp.route("/bank", methods=["GET"])
@jwt_required()
def get_bank():
    topic = request.args.get("topic")
    difficulty = request.args.get("difficulty")
    role = request.args.get("role")

    query = Question.query.filter_by(is_active=True)
    if topic:
        query = query.filter(Question.topic.ilike(f"%{topic}%"))
    if difficulty:
        query = query.filter_by(difficulty=difficulty)
    if role:
        query = query.filter(
            (Question.role.ilike(f"%{role}%")) | (Question.role == "Any")
        )

    questions = query.limit(50).all()
    return jsonify({"questions": [q.to_dict() for q in questions]}), 200


@questions_bp.route("/topics", methods=["GET"])
def get_topics():
    return jsonify({
        "topics": ["DSA", "DBMS", "OS", "HR", "ML/AI", "System Design", "all"],
        "difficulties": ["easy", "medium", "hard"],
        "roles": ["Software Engineer", "Data Scientist", "Full Stack Developer", "DevOps Engineer", "Product Manager", "Any"]
    }), 200

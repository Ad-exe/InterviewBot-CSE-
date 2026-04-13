from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from services.resume_parser import extract_text_from_pdf
from services.ai_service import generate_questions

resume_bp = Blueprint("resume", __name__)


@resume_bp.route("/upload", methods=["POST"])
@jwt_required()
def upload_resume():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400

    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported"}), 400

    try:
        file_bytes = file.read()
        if len(file_bytes) > 10 * 1024 * 1024:  # 10MB limit
            return jsonify({"error": "File too large (max 10MB)"}), 400

        resume_text = extract_text_from_pdf(file_bytes)

        if not resume_text or len(resume_text.strip()) < 50:
            return jsonify({
                "error": "Could not extract readable text from PDF. Please ensure the PDF is not scanned/image-based."
            }), 422

        return jsonify({
            "resume_text": resume_text,
            "char_count": len(resume_text),
            "message": "Resume parsed successfully!"
        }), 200

    except Exception as e:
        return jsonify({"error": f"Failed to process resume: {str(e)}"}), 500


@resume_bp.route("/generate-questions", methods=["POST"])
@jwt_required()
def generate_from_resume():
    data = request.get_json() or {}
    resume_text = data.get("resume_text", "")
    job_role = data.get("job_role", "Software Engineer")
    difficulty = data.get("difficulty", "medium")
    num_questions = min(int(data.get("num_questions", 5)), 10)

    if not resume_text:
        return jsonify({"error": "resume_text is required"}), 400

    questions = generate_questions(
        job_role=job_role,
        difficulty=difficulty,
        topic="all",
        num_questions=num_questions,
        resume_text=resume_text
    )

    return jsonify({"questions": questions}), 200

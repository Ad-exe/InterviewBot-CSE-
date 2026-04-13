import json
from datetime import datetime
from flask import Blueprint, request, jsonify, send_file
import io
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.interview import Interview, Answer
from models.question import Question
from services.ai_service import generate_questions, evaluate_answer

interview_bp = Blueprint("interview", __name__)


@interview_bp.route("/start", methods=["POST"])
@jwt_required()
def start_interview():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    job_role = data.get("job_role", "Software Engineer")
    difficulty = data.get("difficulty", "medium")
    topic = data.get("topic", "all")
    mode = data.get("mode", "text")
    num_questions = min(int(data.get("num_questions", 5)), 15)
    resume_text = data.get("resume_text", None)

    # Generate questions
    questions = generate_questions(
        job_role=job_role,
        difficulty=difficulty,
        topic=topic,
        num_questions=num_questions,
        resume_text=resume_text
    )

    if not questions:
        return jsonify({"error": "Could not generate questions"}), 500

    # Create interview session
    interview = Interview(
        user_id=user_id,
        mode=mode,
        job_role=job_role,
        difficulty=difficulty,
        topic=topic,
        num_questions=len(questions),
        resume_used=bool(resume_text),
        resume_text=resume_text,
    )
    db.session.add(interview)
    db.session.commit()

    # Store questions in session as JSON in a temporary field
    # We'll track them via the answers table + session
    return jsonify({
        "interview_id": interview.id,
        "questions": questions,
        "total_questions": len(questions),
        "message": f"Interview started! {len(questions)} questions loaded."
    }), 201


@interview_bp.route("/submit-answer", methods=["POST"])
@jwt_required()
def submit_answer():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    interview_id = data.get("interview_id")
    question_text = data.get("question_text", "")
    question_topic = data.get("question_topic", "General")
    user_answer = data.get("answer", "")
    time_taken = int(data.get("time_taken_seconds", 0))

    if not interview_id:
        return jsonify({"error": "interview_id is required"}), 400

    interview = Interview.query.filter_by(id=interview_id, user_id=user_id).first()
    if not interview:
        return jsonify({"error": "Interview not found"}), 404

    if interview.status == "completed":
        return jsonify({"error": "Interview already completed"}), 400

    # Evaluate the answer
    evaluation = evaluate_answer(
        question=question_text,
        answer=user_answer,
        job_role=interview.job_role,
        topic=question_topic
    )

    # Store the answer
    answer = Answer(
        interview_id=interview.id,
        question_text=question_text,
        question_topic=question_topic,
        user_answer=user_answer,
        score=evaluation.get("score", 0),
        relevance=evaluation.get("relevance", 0),
        correctness=evaluation.get("correctness", 0),
        clarity=evaluation.get("clarity", 0),
        strengths=json.dumps(evaluation.get("strengths", [])),
        weaknesses=json.dumps(evaluation.get("weaknesses", [])),
        suggested_answer=evaluation.get("suggested_answer", ""),
        feedback=evaluation.get("feedback", ""),
        time_taken_seconds=time_taken,
    )
    db.session.add(answer)

    # Update interview scores
    interview.total_score += evaluation.get("score", 0)
    interview.max_score += 10.0
    interview.current_question_index += 1

    db.session.commit()

    return jsonify({
        "evaluation": evaluation,
        "answer_id": answer.id,
        "progress": {
            "current": interview.current_question_index,
            "total": interview.num_questions,
            "percentage_score_so_far": interview.percentage_score,
        }
    }), 200


@interview_bp.route("/complete/<int:interview_id>", methods=["POST"])
@jwt_required()
def complete_interview(interview_id):
    user_id = int(get_jwt_identity())
    interview = Interview.query.filter_by(id=interview_id, user_id=user_id).first()

    if not interview:
        return jsonify({"error": "Interview not found"}), 404

    interview.status = "completed"
    interview.ended_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        "message": "Interview completed!",
        "interview": interview.to_dict(include_answers=True)
    }), 200


@interview_bp.route("/sessions", methods=["GET"])
@jwt_required()
def get_sessions():
    user_id = int(get_jwt_identity())
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 10, type=int)

    sessions = Interview.query.filter_by(user_id=user_id)\
        .order_by(Interview.started_at.desc())\
        .paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        "sessions": [s.to_dict() for s in sessions.items],
        "total": sessions.total,
        "pages": sessions.pages,
        "current_page": page,
    }), 200


@interview_bp.route("/session/<int:interview_id>", methods=["GET"])
@jwt_required()
def get_session(interview_id):
    user_id = int(get_jwt_identity())
    interview = Interview.query.filter_by(id=interview_id, user_id=user_id).first()

    if not interview:
        return jsonify({"error": "Interview not found"}), 404

    return jsonify({"interview": interview.to_dict(include_answers=True)}), 200


@interview_bp.route("/analytics", methods=["GET"])
@jwt_required()
def get_analytics():
    user_id = int(get_jwt_identity())
    interviews = Interview.query.filter_by(user_id=user_id, status="completed").all()

    if not interviews:
        return jsonify({
            "total_interviews": 0,
            "average_score": 0,
            "topics_breakdown": {},
            "score_trend": [],
            "mode_breakdown": {},
        }), 200

    total_score = sum(i.percentage_score for i in interviews)
    avg_score = round(total_score / len(interviews), 1)

    # Topic breakdown from answers
    topic_scores = {}
    topic_counts = {}
    for interview in interviews:
        for answer in interview.answers:
            t = answer.question_topic or "General"
            topic_scores[t] = topic_scores.get(t, 0) + answer.score
            topic_counts[t] = topic_counts.get(t, 0) + 1

    topics_breakdown = {
        t: round((topic_scores[t] / topic_counts[t]) * 10, 1)
        for t in topic_scores
    }

    # Score trend (last 10 interviews)
    score_trend = [
        {
            "date": i.started_at.strftime("%b %d"),
            "score": i.percentage_score,
            "role": i.job_role,
        }
        for i in sorted(interviews, key=lambda x: x.started_at)[-10:]
    ]

    # Mode breakdown
    mode_counts = {}
    for i in interviews:
        mode_counts[i.mode] = mode_counts.get(i.mode, 0) + 1

    return jsonify({
        "total_interviews": len(interviews),
        "average_score": avg_score,
        "topics_breakdown": topics_breakdown,
        "score_trend": score_trend,
        "mode_breakdown": mode_counts,
        "best_score": max(i.percentage_score for i in interviews),
        "latest_score": interviews[-1].percentage_score if interviews else 0,
    }), 200


@interview_bp.route("/report/<int:interview_id>", methods=["GET"])
@jwt_required()
def download_report(interview_id):
    """Generate and return a PDF report for a completed interview."""
    user_id = int(get_jwt_identity())
    interview = Interview.query.filter_by(id=interview_id, user_id=user_id).first()

    if not interview:
        return jsonify({"error": "Interview not found"}), 404

    try:
        from utils.pdf_generator import generate_interview_report
        interview_data = interview.to_dict(include_answers=True)
        pdf_bytes = generate_interview_report(interview_data)

        return send_file(
            io.BytesIO(pdf_bytes),
            mimetype="application/pdf",
            as_attachment=True,
            download_name=f"interview_report_{interview_id}.pdf",
        )
    except Exception as e:
        return jsonify({"error": f"Could not generate report: {str(e)}"}), 500

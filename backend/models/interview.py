from datetime import datetime
from extensions import db


class Interview(db.Model):
    __tablename__ = "interviews"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    mode = db.Column(db.String(20), default="text")          # text | voice | video | coding
    job_role = db.Column(db.String(100), nullable=False)
    difficulty = db.Column(db.String(20), default="medium")  # easy | medium | hard
    topic = db.Column(db.String(100), nullable=True)          # DSA | DBMS | OS | HR | ML | all
    status = db.Column(db.String(20), default="in_progress") # in_progress | completed | abandoned
    total_score = db.Column(db.Float, default=0.0)
    max_score = db.Column(db.Float, default=0.0)
    num_questions = db.Column(db.Integer, default=0)
    current_question_index = db.Column(db.Integer, default=0)
    resume_used = db.Column(db.Boolean, default=False)
    resume_text = db.Column(db.Text, nullable=True)
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    ended_at = db.Column(db.DateTime, nullable=True)

    # Relationships
    answers = db.relationship("Answer", backref="interview", lazy=True, cascade="all, delete-orphan")

    @property
    def percentage_score(self):
        if self.max_score == 0:
            return 0
        return round((self.total_score / self.max_score) * 100, 1)

    @property
    def duration_minutes(self):
        if not self.ended_at:
            return None
        delta = self.ended_at - self.started_at
        return round(delta.total_seconds() / 60, 1)

    def to_dict(self, include_answers=False):
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "mode": self.mode,
            "job_role": self.job_role,
            "difficulty": self.difficulty,
            "topic": self.topic,
            "status": self.status,
            "total_score": self.total_score,
            "max_score": self.max_score,
            "percentage_score": self.percentage_score,
            "num_questions": self.num_questions,
            "current_question_index": self.current_question_index,
            "resume_used": self.resume_used,
            "started_at": self.started_at.isoformat(),
            "ended_at": self.ended_at.isoformat() if self.ended_at else None,
            "duration_minutes": self.duration_minutes,
        }
        if include_answers:
            data["answers"] = [a.to_dict() for a in self.answers]
        return data


class Answer(db.Model):
    __tablename__ = "answers"

    id = db.Column(db.Integer, primary_key=True)
    interview_id = db.Column(db.Integer, db.ForeignKey("interviews.id"), nullable=False)
    question_text = db.Column(db.Text, nullable=False)
    question_topic = db.Column(db.String(100), nullable=True)
    user_answer = db.Column(db.Text, nullable=True)
    score = db.Column(db.Float, default=0.0)          # 0–10
    relevance = db.Column(db.Float, default=0.0)
    correctness = db.Column(db.Float, default=0.0)
    clarity = db.Column(db.Float, default=0.0)
    strengths = db.Column(db.Text, nullable=True)      # JSON string list
    weaknesses = db.Column(db.Text, nullable=True)     # JSON string list
    suggested_answer = db.Column(db.Text, nullable=True)
    feedback = db.Column(db.Text, nullable=True)
    time_taken_seconds = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        import json
        return {
            "id": self.id,
            "interview_id": self.interview_id,
            "question_text": self.question_text,
            "question_topic": self.question_topic,
            "user_answer": self.user_answer,
            "score": self.score,
            "relevance": self.relevance,
            "correctness": self.correctness,
            "clarity": self.clarity,
            "strengths": json.loads(self.strengths) if self.strengths else [],
            "weaknesses": json.loads(self.weaknesses) if self.weaknesses else [],
            "suggested_answer": self.suggested_answer,
            "feedback": self.feedback,
            "time_taken_seconds": self.time_taken_seconds,
            "created_at": self.created_at.isoformat(),
        }

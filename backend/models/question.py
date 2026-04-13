from datetime import datetime
from extensions import db


class Question(db.Model):
    __tablename__ = "questions"

    id = db.Column(db.Integer, primary_key=True)
    text = db.Column(db.Text, nullable=False)
    topic = db.Column(db.String(100), nullable=False)         # DSA, DBMS, OS, HR, ML/AI, System Design
    difficulty = db.Column(db.String(20), nullable=False)     # easy, medium, hard
    role = db.Column(db.String(100), nullable=False)          # Software Engineer, Data Scientist, Any
    type = db.Column(db.String(50), nullable=False)           # technical, behavioral, coding
    sample_answer = db.Column(db.Text, nullable=True)
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "text": self.text,
            "topic": self.topic,
            "difficulty": self.difficulty,
            "role": self.role,
            "type": self.type,
            "sample_answer": self.sample_answer,
            "created_by": self.created_by,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat(),
        }

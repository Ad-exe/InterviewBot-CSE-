"""
Vercel serverless entry point for InterviewBot AI backend.

Adds the /backend directory to sys.path so we can import all the
Flask blueprints, models, and services that already live there.
"""
import sys
import os

# ── Make the backend package importable ──────────────────────────────────────
# Vercel runs this file from the /api directory, so we need to add /backend
# to the path so that `from extensions import db` etc. all resolve correctly.
backend_dir = os.path.join(os.path.dirname(__file__), "..", "backend")
sys.path.insert(0, os.path.abspath(backend_dir))

# ── Imports ───────────────────────────────────────────────────────────────────
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from extensions import db, jwt
from config import Config

from routes.auth      import auth_bp
from routes.interview import interview_bp
from routes.questions import questions_bp
from routes.coding    import coding_bp
from routes.resume    import resume_bp
from routes.admin     import admin_bp

# ── App factory ───────────────────────────────────────────────────────────────
def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Allow all origins (frontend lives on a different Vercel domain)
    CORS(app, origins="*", supports_credentials=True)

    db.init_app(app)
    jwt.init_app(app)

    # Register blueprints — all mounted under /api so the frontend's
    # api.js base URL of /api/* routes map correctly.
    app.register_blueprint(auth_bp,      url_prefix="/api/auth")
    app.register_blueprint(interview_bp, url_prefix="/api/interview")
    app.register_blueprint(questions_bp, url_prefix="/api/questions")
    app.register_blueprint(coding_bp,    url_prefix="/api/coding")
    app.register_blueprint(resume_bp,    url_prefix="/api/resume")
    app.register_blueprint(admin_bp,     url_prefix="/api/admin")

    # Auto-create all tables on first request (works well in serverless)
    with app.app_context():
        try:
            db.create_all()
            print("✅ DB tables ready")
        except Exception as e:
            print(f"⚠️  DB init error: {e}")

    # ── Health check ──────────────────────────────────────────────────────────
    @app.route("/")
    def index():
        return jsonify({"status": "ok", "message": "InterviewBot AI Backend"}), 200

    @app.route("/api/health")
    def health():
        return jsonify({"status": "ok"}), 200

    return app


# Vercel looks for a module-level `app` object
app = create_app()

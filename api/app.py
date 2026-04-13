import psycopg2
import os
from flask import Flask, request, jsonify

app = Flask(__name__)

# Get DB URL from Vercel env
DATABASE_URL = os.getenv("DATABASE_URL")

# Connection function for serverless
def get_connection():
    return psycopg2.connect(DATABASE_URL)

# Create tables on startup (runs once per deployment)
def create_tables():
    try:
        conn = get_connection()
        cursor = conn.cursor()
        
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            name TEXT,
            email TEXT
        );

        CREATE TABLE IF NOT EXISTS interviews (
            id SERIAL PRIMARY KEY,
            user_id INTEGER,
            question TEXT,
            answer TEXT,
            score INTEGER
        );
        """)
        conn.commit()
        cursor.close()
        conn.close()
        print("✅ Tables created/verified")
    except Exception as e:
        print(f"⚠️ Table creation error: {e}")

# Initialize tables on first run
create_tables()

@app.route("/")
def home():
    return "Backend + DB Connected!"

@app.route("/add-user", methods=["POST"])
def add_user():
    try:
        data = request.json
        name = data["name"]
        email = data["email"]
        
        conn = get_connection()
        cursor = conn.cursor()
        
        cursor.execute(
            "INSERT INTO users (name, email) VALUES (%s, %s)",
            (name, email)
        )
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({"message": "User added"})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/add-interview", methods=["POST"])
def add_interview():
    try:
        data = request.json
        
        conn = get_connection()
        cursor = conn.cursor()
        
        cursor.execute(
            "INSERT INTO interviews (user_id, question, answer, score) VALUES (%s, %s, %s, %s)",
            (data["user_id"], data["question"], data["answer"], data["score"])
        )
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({"message": "Interview stored"})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/interviews", methods=["GET"])
def get_interviews():
    try:
        conn = get_connection()
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM interviews")
        data = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 400

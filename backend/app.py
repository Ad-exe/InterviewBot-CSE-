import os
import sys

# Add the backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask
from config import Config
from extensions import db, jwt, cors


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"].split(",")}})

    # Ensure upload folder exists
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    # Register blueprints
    from routes.auth import auth_bp
    from routes.interview import interview_bp
    from routes.questions import questions_bp
    from routes.resume import resume_bp
    from routes.coding import coding_bp
    from routes.admin import admin_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(interview_bp, url_prefix="/api/interview")
    app.register_blueprint(questions_bp, url_prefix="/api/questions")
    app.register_blueprint(resume_bp, url_prefix="/api/resume")
    app.register_blueprint(coding_bp, url_prefix="/api/coding")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    # Health check
    @app.route("/api/health")
    def health():
        return {"status": "ok", "message": "AI Interview Bot Backend Running"}

    # Create all tables on first run
    with app.app_context():
        db.create_all()
        _seed_questions()

    return app


def _seed_questions():
    """Seed the database with sample questions if empty."""
    from models.question import Question
    if Question.query.count() > 0:
        return

    sample_questions = [
        # Software Engineering - DSA
        {"text": "Explain the difference between an array and a linked list.", "topic": "DSA", "difficulty": "easy", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Arrays store elements in contiguous memory with O(1) random access but O(n) insertion/deletion. Linked lists use nodes with pointers, offering O(1) insertion/deletion but O(n) access."},
        {"text": "What is the time complexity of quicksort in best, average, and worst case?", "topic": "DSA", "difficulty": "medium", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Best: O(n log n), Average: O(n log n), Worst: O(n²) when pivot is always smallest/largest."},
        {"text": "Explain dynamic programming and give an example.", "topic": "DSA", "difficulty": "medium", "role": "Software Engineer", "type": "technical",
         "sample_answer": "DP solves problems by breaking them into overlapping subproblems and caching results. Example: Fibonacci using memoization, or Knapsack problem."},
        {"text": "What is a binary search tree and what are its properties?", "topic": "DSA", "difficulty": "easy", "role": "Software Engineer", "type": "technical",
         "sample_answer": "BST is a tree where left subtree has smaller values and right subtree has larger values than the root. Allows O(log n) search, insert, delete on average."},
        {"text": "Explain graph traversal algorithms BFS and DFS.", "topic": "DSA", "difficulty": "medium", "role": "Software Engineer", "type": "technical",
         "sample_answer": "BFS uses a queue, explores level by level — good for shortest path. DFS uses a stack/recursion, explores depth first — good for cycle detection."},

        # DBMS
        {"text": "What is normalization? Explain 1NF, 2NF, and 3NF.", "topic": "DBMS", "difficulty": "medium", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Normalization reduces redundancy. 1NF: atomic values, no repeating groups. 2NF: no partial dependency on composite keys. 3NF: no transitive dependency."},
        {"text": "Explain ACID properties in databases.", "topic": "DBMS", "difficulty": "easy", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Atomicity (all or nothing), Consistency (valid state), Isolation (concurrent transactions don't interfere), Durability (committed data persists)."},
        {"text": "What is an index and how does it improve performance?", "topic": "DBMS", "difficulty": "medium", "role": "Software Engineer", "type": "technical",
         "sample_answer": "An index is a data structure (usually B-tree) that speeds up data retrieval at the cost of extra storage and slower writes."},

        # OS
        {"text": "What is a deadlock? How can it be prevented?", "topic": "OS", "difficulty": "medium", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Deadlock occurs when processes wait indefinitely for each other. Prevention: break one of the four Coffman conditions (mutual exclusion, hold-and-wait, no preemption, circular wait)."},
        {"text": "Explain the difference between process and thread.", "topic": "OS", "difficulty": "easy", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Process is an independent program with its own memory. Thread is a lightweight unit within a process sharing memory. Threads are faster to create but less isolated."},
        {"text": "What is virtual memory?", "topic": "OS", "difficulty": "medium", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Virtual memory extends physical RAM using disk space. OS maps virtual addresses to physical ones via page table, allowing programs to use more memory than physically available."},

        # HR Questions
        {"text": "Tell me about yourself.", "topic": "HR", "difficulty": "easy", "role": "Any", "type": "behavioral",
         "sample_answer": "Briefly describe your background, key skills, relevant experience, and what you're looking for in your next role. Keep it professional and concise (2-3 minutes)."},
        {"text": "What is your greatest strength and weakness?", "topic": "HR", "difficulty": "easy", "role": "Any", "type": "behavioral",
         "sample_answer": "Strength: Choose something genuinely strong with an example. Weakness: Pick a real weakness that isn't critical to the role, and describe how you're improving it."},
        {"text": "Describe a time you faced a difficult challenge at work and how you handled it.", "topic": "HR", "difficulty": "medium", "role": "Any", "type": "behavioral",
         "sample_answer": "Use the STAR method: Situation, Task, Action, Result. Be specific and focus on your role and positive outcome."},
        {"text": "Where do you see yourself in 5 years?", "topic": "HR", "difficulty": "easy", "role": "Any", "type": "behavioral",
         "sample_answer": "Describe career growth aligned with the role. Show ambition but also commitment to growing within the company."},
        {"text": "Why do you want to work at this company?", "topic": "HR", "difficulty": "easy", "role": "Any", "type": "behavioral",
         "sample_answer": "Research the company. Mention specific aspects: mission, products, culture, growth opportunities, and how they align with your goals."},

        # Data Science
        {"text": "Explain the bias-variance tradeoff.", "topic": "ML/AI", "difficulty": "medium", "role": "Data Scientist", "type": "technical",
         "sample_answer": "High bias = underfitting (too simple, misses patterns). High variance = overfitting (too complex, memorizes noise). Good models balance both for best generalization."},
        {"text": "What is the difference between supervised and unsupervised learning?", "topic": "ML/AI", "difficulty": "easy", "role": "Data Scientist", "type": "technical",
         "sample_answer": "Supervised: labeled data, learn input→output mapping (classification, regression). Unsupervised: unlabeled data, find structure (clustering, dimensionality reduction)."},
        {"text": "What is cross-validation and why is it important?", "topic": "ML/AI", "difficulty": "medium", "role": "Data Scientist", "type": "technical",
         "sample_answer": "Cross-validation (e.g., k-fold) evaluates model performance on unseen data by splitting dataset into k parts, training on k-1, testing on 1, rotating. Reduces overfitting risk."},

        # System Design
        {"text": "How would you design a URL shortener like bit.ly?", "topic": "System Design", "difficulty": "hard", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Generate unique short codes (base62 encoding), store mapping in DB, use cache (Redis) for fast lookups, CDN for global distribution, handle analytics."},
        {"text": "Explain CAP theorem.", "topic": "System Design", "difficulty": "hard", "role": "Software Engineer", "type": "technical",
         "sample_answer": "Distributed systems can guarantee only 2 of 3: Consistency (all nodes same data), Availability (every request gets response), Partition Tolerance (works despite network failures)."},
    ]

    for q_data in sample_questions:
        question = Question(**q_data)
        db.session.add(question)

    try:
        db.session.commit()
        print(f"✅ Seeded {len(sample_questions)} sample questions")
    except Exception as e:
        db.session.rollback()
        print(f"⚠️ Could not seed questions: {e}")


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, host="0.0.0.0", port=5000)

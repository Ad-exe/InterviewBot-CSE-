"""
AI Service: Integrates with OpenAI GPT-4o-mini for question generation and answer evaluation.
Falls back to intelligent rule-based responses if no API key is configured.
"""
import json
import random
from flask import current_app


def _get_openai_client():
    """Return OpenAI client if API key is available."""
    api_key = current_app.config.get("OPENAI_API_KEY", "")
    if not api_key:
        return None
    try:
        from openai import OpenAI
        return OpenAI(api_key=api_key)
    except ImportError:
        return None


def generate_questions(job_role: str, difficulty: str, topic: str, num_questions: int = 5, resume_text: str = None) -> list:
    """Generate interview questions using AI or fallback."""
    client = _get_openai_client()

    if client:
        return _generate_questions_ai(client, job_role, difficulty, topic, num_questions, resume_text)
    else:
        return _generate_questions_fallback(job_role, difficulty, topic, num_questions)


def evaluate_answer(question: str, answer: str, job_role: str, topic: str) -> dict:
    """Evaluate an answer using AI or fallback."""
    client = _get_openai_client()

    if not answer or len(answer.strip()) < 5:
        return {
            "score": 0.0,
            "relevance": 0.0,
            "correctness": 0.0,
            "clarity": 0.0,
            "strengths": [],
            "weaknesses": ["No answer provided"],
            "suggested_answer": "Please provide a detailed answer.",
            "feedback": "No answer was detected. Please try to answer the question."
        }

    if client:
        return _evaluate_answer_ai(client, question, answer, job_role, topic)
    else:
        return _evaluate_answer_fallback(question, answer)


# ─── OpenAI Implementations ────────────────────────────────────────────────────

def _generate_questions_ai(client, job_role, difficulty, topic, num_questions, resume_text):
    model = current_app.config.get("OPENAI_MODEL", "gpt-4o-mini")

    resume_context = ""
    if resume_text:
        resume_context = f"\n\nThe candidate's resume contains:\n{resume_text[:2000]}\nGenerate questions that are personalized to their background."

    system_prompt = """You are an expert technical interviewer. Generate interview questions in JSON format.
Return ONLY a valid JSON array of objects with these fields:
- text: the question (string)
- topic: the topic category (string)
- type: "technical" or "behavioral" (string)
- hint: a brief hint for what a good answer includes (string)
Do not include any text outside the JSON array."""

    user_prompt = f"""Generate {num_questions} {difficulty} difficulty interview questions for a {job_role} position.
Topic: {topic}
{resume_context}
Make questions specific, realistic, and appropriate for the difficulty level."""

    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.7,
            max_tokens=1500,
        )
        content = response.choices[0].message.content.strip()
        questions = json.loads(content)
        return questions
    except Exception as e:
        current_app.logger.error(f"OpenAI question generation failed: {e}")
        return _generate_questions_fallback(job_role, difficulty, topic, num_questions)


def _evaluate_answer_ai(client, question, answer, job_role, topic):
    model = current_app.config.get("OPENAI_MODEL", "gpt-4o-mini")

    system_prompt = """You are an expert technical interviewer evaluating a candidate's answer.
Provide evaluation in JSON format with these exact fields:
- score: overall score 0-10 (float)
- relevance: how relevant the answer is 0-10 (float)
- correctness: technical correctness 0-10 (float)
- clarity: communication clarity 0-10 (float)
- strengths: array of 1-3 specific strengths (string array)
- weaknesses: array of 1-3 specific areas to improve (string array)
- suggested_answer: a model answer for this question (string, 3-5 sentences)
- feedback: personalized constructive feedback on this specific answer (string, 2-3 sentences)
Return ONLY valid JSON, no extra text."""

    user_prompt = f"""Job Role: {job_role}
Topic: {topic}
Question: {question}
Candidate's Answer: {answer}

Evaluate this answer objectively and fairly."""

    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=800,
        )
        content = response.choices[0].message.content.strip()
        evaluation = json.loads(content)
        # Clamp scores to valid range
        for key in ["score", "relevance", "correctness", "clarity"]:
            if key in evaluation:
                evaluation[key] = max(0.0, min(10.0, float(evaluation[key])))
        return evaluation
    except Exception as e:
        current_app.logger.error(f"OpenAI evaluation failed: {e}")
        return _evaluate_answer_fallback(question, answer)


# ─── Fallback Implementations ───────────────────────────────────────────────────

_FALLBACK_QUESTIONS = {
    "DSA": {
        "easy": [
            {"text": "What is the difference between a stack and a queue?", "topic": "DSA", "type": "technical", "hint": "Focus on LIFO vs FIFO and use cases."},
            {"text": "Explain what Big O notation means.", "topic": "DSA", "type": "technical", "hint": "Describe time/space complexity measurement."},
            {"text": "What is recursion and when would you use it?", "topic": "DSA", "type": "technical", "hint": "Definition, base case, use cases like tree traversal."},
        ],
        "medium": [
            {"text": "Explain how a hash table works and how collisions are handled.", "topic": "DSA", "type": "technical", "hint": "Hash function, collision resolution strategies."},
            {"text": "What is the difference between BFS and DFS? When would you use each?", "topic": "DSA", "type": "technical", "hint": "Queue vs stack, use cases."},
            {"text": "Explain merge sort and its time complexity.", "topic": "DSA", "type": "technical", "hint": "Divide and conquer, O(n log n)."},
        ],
        "hard": [
            {"text": "Explain Dijkstra's algorithm and its time complexity.", "topic": "DSA", "type": "technical", "hint": "Shortest path, priority queue, O((V+E) log V)."},
            {"text": "What is a Red-Black tree and how does it maintain balance?", "topic": "DSA", "type": "technical", "hint": "Self-balancing BST, rotation rules."},
        ]
    },
    "DBMS": {
        "easy": [
            {"text": "What is the difference between SQL and NoSQL databases?", "topic": "DBMS", "type": "technical", "hint": "Schema, scalability, use cases."},
            {"text": "Explain primary key and foreign key.", "topic": "DBMS", "type": "technical", "hint": "Uniqueness, referential integrity."},
        ],
        "medium": [
            {"text": "Explain database indexing and its trade-offs.", "topic": "DBMS", "type": "technical", "hint": "B-tree, faster reads, slower writes."},
            {"text": "What is a JOIN? Explain different types of JOINs.", "topic": "DBMS", "type": "technical", "hint": "INNER, LEFT, RIGHT, FULL OUTER."},
        ],
        "hard": [
            {"text": "Explain database sharding and when to use it.", "topic": "DBMS", "type": "technical", "hint": "Horizontal partitioning, consistent hashing."},
        ]
    },
    "OS": {
        "easy": [
            {"text": "What is the difference between a process and a thread?", "topic": "OS", "type": "technical", "hint": "Memory isolation, context switching overhead."},
            {"text": "What is context switching?", "topic": "OS", "type": "technical", "hint": "Save/restore state, scheduler overhead."},
        ],
        "medium": [
            {"text": "Explain semaphores and mutexes. How are they different?", "topic": "OS", "type": "technical", "hint": "Counting vs binary, ownership."},
            {"text": "What are the four conditions for a deadlock?", "topic": "OS", "type": "technical", "hint": "Coffman conditions."},
        ],
        "hard": [
            {"text": "Explain memory management techniques: paging, segmentation.", "topic": "OS", "type": "technical", "hint": "Fixed vs variable size, fragmentation."},
        ]
    },
    "HR": {
        "easy": [
            {"text": "Tell me about yourself.", "topic": "HR", "type": "behavioral", "hint": "Background, skills, what you're looking for."},
            {"text": "Why are you interested in this role?", "topic": "HR", "type": "behavioral", "hint": "Show research, alignment with goals."},
            {"text": "What are your biggest strengths?", "topic": "HR", "type": "behavioral", "hint": "Specific examples, relevant to role."},
        ],
        "medium": [
            {"text": "Describe a challenging project you've worked on and your contribution.", "topic": "HR", "type": "behavioral", "hint": "STAR method, specific impact."},
            {"text": "How do you handle conflicts with team members?", "topic": "HR", "type": "behavioral", "hint": "Communication, empathy, resolution."},
        ],
        "hard": [
            {"text": "Tell me about a time you failed. What did you learn?", "topic": "HR", "type": "behavioral", "hint": "Honest reflection, growth mindset."},
        ]
    },
    "ML/AI": {
        "easy": [
            {"text": "Explain the difference between classification and regression.", "topic": "ML/AI", "type": "technical", "hint": "Discrete vs continuous output."},
            {"text": "What is overfitting and how do you prevent it?", "topic": "ML/AI", "type": "technical", "hint": "Regularization, dropout, cross-validation."},
        ],
        "medium": [
            {"text": "Explain how gradient descent works.", "topic": "ML/AI", "type": "technical", "hint": "Loss function, learning rate, convergence."},
            {"text": "What is the bias-variance tradeoff?", "topic": "ML/AI", "type": "technical", "hint": "Underfitting vs overfitting balance."},
        ],
        "hard": [
            {"text": "Explain the attention mechanism in transformers.", "topic": "ML/AI", "type": "technical", "hint": "Q, K, V matrices, self-attention, multi-head."},
        ]
    },
    "System Design": {
        "medium": [
            {"text": "How would you design a URL shortener?", "topic": "System Design", "type": "technical", "hint": "Hash, DB, cache, analytics."},
            {"text": "How would you design a notification system?", "topic": "System Design", "type": "technical", "hint": "Queue, pub/sub, push/pull."},
        ],
        "hard": [
            {"text": "How would you design Twitter's news feed?", "topic": "System Design", "type": "technical", "hint": "Fan-out, caching, ranking algorithm."},
        ]
    }
}

_GENERIC_HR_FALLBACK = [
    {"text": "Tell me about yourself.", "topic": "HR", "type": "behavioral", "hint": "Background, skills, goals."},
    {"text": "Why do you want this job?", "topic": "HR", "type": "behavioral", "hint": "Research, alignment."},
    {"text": "What are your greatest strengths?", "topic": "HR", "type": "behavioral", "hint": "Specific examples."},
    {"text": "Where do you see yourself in 5 years?", "topic": "HR", "type": "behavioral", "hint": "Career growth."},
    {"text": "Do you have any questions for us?", "topic": "HR", "type": "behavioral", "hint": "Show curiosity."},
]


def _generate_questions_fallback(job_role, difficulty, topic, num_questions):
    pool = []

    if topic and topic.lower() != "all":
        topic_key = _normalize_topic(topic)
        if topic_key in _FALLBACK_QUESTIONS:
            diff_pool = _FALLBACK_QUESTIONS[topic_key].get(difficulty, [])
            if not diff_pool:
                # Try adjacent difficulty
                for d in ["medium", "easy", "hard"]:
                    diff_pool = _FALLBACK_QUESTIONS[topic_key].get(d, [])
                    if diff_pool:
                        break
            pool = list(diff_pool)
    else:
        # Mix from all topics
        for t_questions in _FALLBACK_QUESTIONS.values():
            for d, qs in t_questions.items():
                if d == difficulty:
                    pool.extend(qs)

    if not pool:
        pool = _GENERIC_HR_FALLBACK

    random.shuffle(pool)
    questions = pool[:num_questions]

    # Pad if not enough
    while len(questions) < num_questions:
        questions.append(random.choice(_GENERIC_HR_FALLBACK))

    return questions


def _evaluate_answer_fallback(question, answer):
    """Basic heuristic evaluation when no AI is available."""
    answer_lower = answer.lower().strip()
    word_count = len(answer.split())

    # Length-based scoring
    if word_count < 10:
        base_score = 2.0
    elif word_count < 30:
        base_score = 5.0
    elif word_count < 80:
        base_score = 7.0
    else:
        base_score = 8.0

    # Keyword bonus (simple heuristic)
    technical_keywords = ["because", "therefore", "example", "instance", "means", "used", "helps", "allows"]
    keyword_bonus = sum(0.2 for kw in technical_keywords if kw in answer_lower)
    score = min(10.0, base_score + keyword_bonus)

    strengths = []
    weaknesses = []

    if word_count >= 50:
        strengths.append("Provided a detailed answer")
    else:
        weaknesses.append("Answer could be more detailed")

    if any(kw in answer_lower for kw in ["example", "instance", "for instance"]):
        strengths.append("Used concrete examples")
    else:
        weaknesses.append("Could include specific examples")

    if not strengths:
        strengths.append("Attempted to answer the question")
    if not weaknesses:
        weaknesses.append("Could improve technical depth")

    return {
        "score": round(score, 1),
        "relevance": round(min(10.0, score + random.uniform(-1, 1)), 1),
        "correctness": round(min(10.0, score + random.uniform(-1.5, 1.5)), 1),
        "clarity": round(min(10.0, score + random.uniform(-0.5, 0.5)), 1),
        "strengths": strengths,
        "weaknesses": weaknesses,
        "suggested_answer": "A strong answer would include the key concepts, a practical example, and real-world implications. Consider expanding on your response with specific details.",
        "feedback": f"Your answer was {'comprehensive' if word_count >= 50 else 'brief'}. {'Good job providing details!' if word_count >= 50 else 'Try to elaborate more with examples and technical depth.'} Configure OpenAI API for detailed AI feedback."
    }


def _normalize_topic(topic):
    mapping = {
        "dsa": "DSA",
        "data structures": "DSA",
        "algorithms": "DSA",
        "dbms": "DBMS",
        "database": "DBMS",
        "databases": "DBMS",
        "os": "OS",
        "operating systems": "OS",
        "hr": "HR",
        "behavioral": "HR",
        "ml": "ML/AI",
        "ai": "ML/AI",
        "machine learning": "ML/AI",
        "system design": "System Design",
        "system": "System Design",
    }
    return mapping.get(topic.lower(), topic)

-- AI Interview Bot — Reference Database Schema
-- This is auto-managed by SQLAlchemy (db.create_all())
-- This file is for documentation/reference only.

-- Users
CREATE TABLE users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    email       TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT 'candidate',  -- 'candidate' | 'admin'
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Interview sessions
CREATE TABLE interviews (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode                  TEXT NOT NULL DEFAULT 'text',       -- 'text' | 'voice' | 'video'
    job_role              TEXT NOT NULL DEFAULT 'Software Engineer',
    difficulty            TEXT NOT NULL DEFAULT 'medium',     -- 'easy' | 'medium' | 'hard'
    topic                 TEXT NOT NULL DEFAULT 'all',
    num_questions         INTEGER NOT NULL DEFAULT 5,
    current_question_index INTEGER NOT NULL DEFAULT 0,
    total_score           REAL NOT NULL DEFAULT 0.0,
    max_score             REAL NOT NULL DEFAULT 0.0,
    status                TEXT NOT NULL DEFAULT 'in_progress', -- 'in_progress' | 'completed' | 'abandoned'
    resume_used           BOOLEAN NOT NULL DEFAULT 0,
    resume_text           TEXT,
    started_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
    ended_at              DATETIME
);

-- Individual answers within a session
CREATE TABLE answers (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    interview_id          INTEGER NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
    question_text         TEXT NOT NULL,
    question_topic        TEXT,
    user_answer           TEXT,
    score                 REAL DEFAULT 0.0,        -- 0–10
    relevance             REAL DEFAULT 0.0,
    correctness           REAL DEFAULT 0.0,
    clarity               REAL DEFAULT 0.0,
    strengths             TEXT,                    -- JSON array
    weaknesses            TEXT,                    -- JSON array
    suggested_answer      TEXT,
    feedback              TEXT,
    time_taken_seconds    INTEGER DEFAULT 0,
    created_at            DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Question bank
CREATE TABLE questions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    text          TEXT NOT NULL,
    topic         TEXT NOT NULL,
    difficulty    TEXT NOT NULL DEFAULT 'medium',
    role          TEXT NOT NULL DEFAULT 'Any',
    type          TEXT NOT NULL DEFAULT 'technical',  -- 'technical' | 'behavioral'
    sample_answer TEXT,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_interviews_user_id ON interviews(user_id);
CREATE INDEX idx_interviews_status ON interviews(status);
CREATE INDEX idx_answers_interview_id ON answers(interview_id);
CREATE INDEX idx_questions_topic ON questions(topic);
CREATE INDEX idx_questions_difficulty ON questions(difficulty);

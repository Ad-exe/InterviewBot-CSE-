import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';
import Sidebar from '../components/Sidebar';
import { interviewAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  Trophy, Download, RotateCcw, ChevronDown, ChevronUp,
  CheckCircle, AlertTriangle, Lightbulb, Clock, Target, Menu,
  Star, ArrowLeft, MessageSquare, TrendingUp, BarChart2
} from 'lucide-react';

// ── Score colour helpers ──────────────────────────────────
function scoreColor(score, max = 10) {
  const pct = (score / max) * 100;
  if (pct >= 70) return 'text-success-600';
  if (pct >= 50) return 'text-warning-600';
  return 'text-danger-600';
}

function scoreBg(pct) {
  if (pct >= 70) return '#1E6B3A';   // dark green
  if (pct >= 50) return '#B8861E';   // amber
  return '#A83235';                   // red
}

// ── Animated score ring ───────────────────────────────────
function ScoreCircle({ score, max = 100 }) {
  const pct = Math.min(100, Math.round((score / max) * 100));
  const color = scoreBg(pct);
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative w-40 h-40 mx-auto">
      {/* Track ring */}
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="45" fill="none" stroke="#E8DFD0" strokeWidth="8" />
        <motion.circle
          cx="50" cy="50" r="45" fill="none"
          stroke={color} strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        />
      </svg>
      {/* Inner content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
          className="text-4xl font-black text-ink-900"
          style={{ color }}
        >
          {pct}%
        </motion.span>
        <span className="text-xs text-sand-500 font-medium mt-0.5">Overall Score</span>
      </div>
    </div>
  );
}

// ── Answer accordion ──────────────────────────────────────
function AnswerAccordion({ answer, index }) {
  const [open, setOpen] = useState(false);
  const score = answer.score || 0;

  const scoreLabel = score >= 7 ? 'Good' : score >= 5 ? 'Fair' : 'Needs Work';
  const scoreCls   = score >= 7 ? 'badge-success' : score >= 5 ? 'badge-warning' : 'badge-danger';

  return (
    <div className="card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 hover:bg-ivory-100 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-ivory-200 border border-sand-200 flex items-center
                          justify-center text-ink-600 text-xs font-bold shrink-0">
            {index + 1}
          </div>
          <span className="text-ink-700 text-sm truncate">{answer.question_text}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-3">
          <span className={`badge ${scoreCls}`}>{score}/10</span>
          <span className="text-xs text-sand-400 hidden sm:inline">{scoreLabel}</span>
          {open
            ? <ChevronUp size={14} className="text-sand-400" />
            : <ChevronDown size={14} className="text-sand-400" />
          }
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="border-t border-sand-200 p-4 space-y-4 bg-ivory-50">
              {/* User's answer */}
              <div>
                <p className="text-xs font-medium text-sand-500 mb-1.5">Your Answer</p>
                <p className="text-sm text-ink-700 leading-relaxed">
                  {answer.user_answer || '(No answer provided)'}
                </p>
              </div>

              {/* Sub-scores */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Relevance',   val: answer.relevance },
                  { label: 'Correctness', val: answer.correctness },
                  { label: 'Clarity',     val: answer.clarity },
                ].map(item => (
                  <div key={item.label} className="text-center p-3 bg-white rounded-xl border border-sand-200">
                    <div className={`text-base font-bold ${scoreColor(item.val || 0)}`}>{item.val || 0}/10</div>
                    <div className="text-xs text-sand-500 mt-0.5">{item.label}</div>
                  </div>
                ))}
              </div>

              {/* Feedback */}
              {answer.feedback && (
                <div className="p-3 bg-amber-500/5 border border-amber-400/25 rounded-xl">
                  <p className="text-xs font-medium text-amber-700 mb-1 flex items-center gap-1">
                    <MessageSquare size={11} /> Feedback
                  </p>
                  <p className="text-sm text-ink-700 leading-relaxed">{answer.feedback}</p>
                </div>
              )}

              {/* Strengths & Weaknesses */}
              {(answer.strengths?.length > 0 || answer.weaknesses?.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {answer.strengths?.length > 0 && (
                    <div className="p-3 bg-success-50 border border-success-500/20 rounded-xl">
                      <p className="text-xs font-medium text-success-600 mb-1.5 flex items-center gap-1">
                        <CheckCircle size={11} /> Strengths
                      </p>
                      {answer.strengths.map((s, i) => (
                        <p key={i} className="text-xs text-ink-700 mb-0.5">• {s}</p>
                      ))}
                    </div>
                  )}
                  {answer.weaknesses?.length > 0 && (
                    <div className="p-3 bg-warning-50 border border-warning-500/20 rounded-xl">
                      <p className="text-xs font-medium text-warning-600 mb-1.5 flex items-center gap-1">
                        <AlertTriangle size={11} /> Areas to Improve
                      </p>
                      {answer.weaknesses.map((w, i) => (
                        <p key={i} className="text-xs text-ink-700 mb-0.5">• {w}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Model answer */}
              {answer.suggested_answer && (
                <div className="p-3 bg-ivory-200 border border-sand-200 rounded-xl">
                  <p className="text-xs font-medium text-ink-500 mb-1 flex items-center gap-1">
                    <Lightbulb size={11} /> Model Answer
                  </p>
                  <p className="text-sm text-ink-700 leading-relaxed">{answer.suggested_answer}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Custom recharts tooltip ───────────────────────────────
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="card px-3 py-2 text-xs shadow-md">
      <p className="text-ink-600 font-semibold mb-0.5">{label}</p>
      <p className="text-amber-700 font-bold">{payload[0].value}%</p>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// RESULTS PAGE
// ══════════════════════════════════════════════════════════
export default function Results() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    interviewAPI.getSession(id)
      .then(res => setInterview(res.data.interview))
      .catch(() => toast.error('Could not load results'))
      .finally(() => setLoading(false));
  }, [id]);

  // Build topic chart data (score out of 100)
  const topicData = interview?.answers
    ? Object.entries(
        interview.answers.reduce((acc, a) => {
          const t = a.question_topic || 'General';
          if (!acc[t]) acc[t] = { total: 0, count: 0 };
          acc[t].total += a.score;
          acc[t].count += 1;
          return acc;
        }, {})
      ).map(([topic, { total, count }]) => ({
        topic,
        score: Math.round((total / count) * 10),
      }))
    : [];

  const handleDownloadReport = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/interview/report/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error('Failed to generate report');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `interview_report_${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Could not download report: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-100">
        <div className="spinner w-12 h-12" />
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-100 text-sand-500">
        Interview results not found.
      </div>
    );
  }

  const pct = interview.percentage_score ?? 0;
  const performanceLabel = pct >= 80 ? '🏆 Excellent' : pct >= 65 ? '👍 Good' : pct >= 50 ? '📈 Fair' : '💪 Keep Practising';
  const diffCls = { easy: 'tag-easy', medium: 'tag-medium', hard: 'tag-hard' };

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col">

        {/* ── Header ──────────────────────────────────────── */}
        <header className="sticky top-0 z-30 bg-white border-b border-sand-200 px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden text-sand-400 hover:text-ink-700"
              >
                <Menu size={20} />
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-1.5 text-sm text-sand-500 hover:text-ink-700 transition-colors"
              >
                <ArrowLeft size={15} />
                Dashboard
              </button>
              <span className="text-sand-200">/</span>
              <h1 className="text-sm font-semibold text-ink-800">Interview Results</h1>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleDownloadReport}
                className="btn-secondary text-xs py-2 flex items-center gap-1.5"
              >
                <Download size={13} /> Download PDF
              </button>
              <button
                onClick={() => navigate('/interview')}
                className="btn-primary text-xs py-2 flex items-center gap-1.5"
              >
                <RotateCcw size={13} /> Practice Again
              </button>
            </div>
          </div>
        </header>

        {/* ── Main ────────────────────────────────────────── */}
        <main className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-5">

          {/* Hero score card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
              {/* Left — title */}
              <div className="text-center md:text-left">
                <div className="inline-flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center">
                    <Trophy size={20} className="text-amber-600" />
                  </div>
                  <span className="text-sm font-semibold text-amber-700">{performanceLabel}</span>
                </div>
                <h2 className="text-2xl font-bold text-ink-800 mb-1">Interview Complete!</h2>
                <div className="flex flex-wrap gap-2 mt-2 justify-center md:justify-start">
                  <span className="chip text-xs">{interview.job_role}</span>
                  <span className={`tag ${diffCls[interview.difficulty] || 'tag-medium'}`}>
                    {interview.difficulty}
                  </span>
                  {interview.topic && interview.topic !== 'all' && (
                    <span className="chip text-xs">{interview.topic}</span>
                  )}
                </div>
              </div>

              {/* Centre — score circle */}
              <div className="flex justify-center">
                <ScoreCircle score={pct} max={100} />
              </div>

              {/* Right — stats */}
              <div className="space-y-3">
                {[
                  { icon: <Target size={15} />,   label: 'Questions Answered', value: interview.answers?.length || 0 },
                  { icon: <Star size={15} />,     label: 'Total Score',        value: `${interview.total_score?.toFixed(1) ?? 0} / ${interview.max_score?.toFixed(0) ?? 0}` },
                  { icon: <Clock size={15} />,    label: 'Duration',           value: interview.duration_minutes ? `${interview.duration_minutes} min` : 'N/A' },
                ].map(item => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between p-3 bg-ivory-100 rounded-xl border border-sand-200"
                  >
                    <div className="flex items-center gap-2 text-sand-500 text-sm">
                      {item.icon} {item.label}
                    </div>
                    <span className="text-ink-800 font-semibold text-sm">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Charts — only when there's topic data */}
          {topicData.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Bar chart */}
              <div className="card p-6">
                <h3 className="text-sm font-semibold text-ink-700 mb-5 flex items-center gap-2">
                  <TrendingUp size={15} className="text-amber-500" /> Topic Performance
                </h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={topicData} barCategoryGap="30%">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                    <XAxis dataKey="topic" stroke="#A89680" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#A89680" tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="score" fill="#B8861E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Radar chart */}
              <div className="card p-6">
                <h3 className="text-sm font-semibold text-ink-700 mb-5 flex items-center gap-2">
                  <BarChart2 size={15} className="text-amber-500" /> Skill Radar
                </h3>
                <ResponsiveContainer width="100%" height={200}>
                  <RadarChart data={topicData}>
                    <PolarGrid stroke="rgba(0,0,0,0.08)" />
                    <PolarAngleAxis dataKey="topic" tick={{ fontSize: 10, fill: '#A89680' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9, fill: '#C2B5A3' }} />
                    <Radar name="Score" dataKey="score" stroke="#B8861E" fill="#B8861E" fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Answer breakdown */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-ink-700 mb-1 flex items-center gap-2">
              <MessageSquare size={15} className="text-amber-500" /> Answer Breakdown
            </h3>
            <p className="text-xs text-sand-400 mb-5">Click any question to expand feedback</p>
            <div className="space-y-3">
              {interview.answers?.map((answer, i) => (
                <AnswerAccordion key={answer.id || i} answer={answer} index={i} />
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="flex justify-center gap-3 pb-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-secondary flex items-center gap-2"
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <button
              onClick={() => navigate('/interview')}
              className="btn-primary flex items-center gap-2"
            >
              <RotateCcw size={14} /> Practice Again
            </button>
          </div>

        </main>
      </div>
    </div>
  );
}

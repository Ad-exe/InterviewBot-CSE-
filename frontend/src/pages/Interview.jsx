import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import InterviewerAvatar from '../components/InterviewerAvatar';
import { useFaceAnalysis } from '../hooks/useFaceAnalysis';
import { interviewAPI, resumeAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  Mic, MicOff, Video, VideoOff, Type, ChevronRight, ChevronLeft,
  Send, RotateCcw, CheckCircle, Clock, AlertTriangle, Lightbulb,
  Menu, X, Upload, Eye, EyeOff, TrendingUp, Target, Wifi, WifiOff,
  Info, Volume2, VolumeX
} from 'lucide-react';

// ── Mode tabs ───────────────────────────────────────────────
const MODES = [
  { id: 'text',  label: 'Text',  Icon: Type  },
  { id: 'voice', label: 'Voice', Icon: Mic   },
  { id: 'video', label: 'Video', Icon: Video },
];

// ── Difficulty options ──────────────────────────────────────
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const TOPICS = ['DSA', 'DBMS', 'OS', 'HR', 'ML/AI', 'System Design', 'all'];
const ROLES  = ['Software Engineer', 'Data Scientist', 'Full Stack Dev', 'DevOps Engineer', 'Product Manager'];

// ── Analysis suggestion level → style ──────────────────────
const SUGGEST_STYLE = {
  good:    'analysis-good',
  info:    'analysis-neutral',
  tip:     'analysis-neutral',
  warning: 'analysis-warning',
  bad:     'analysis-bad',
};
const SUGGEST_ICON = {
  good:    <CheckCircle size={13} />,
  info:    <Info size={13} />,
  tip:     <Lightbulb size={13} />,
  warning: <AlertTriangle size={13} />,
  bad:     <AlertTriangle size={13} />,
};

// ── Score colour ────────────────────────────────────────────
function scoreColor(score) {
  if (score >= 7) return 'text-success-600';
  if (score >= 5) return 'text-warning-600';
  return 'text-danger-600';
}

// ── Timer ───────────────────────────────────────────────────
function useTimer() {
  const [seconds, setSeconds] = useState(0);
  const ref = useRef(null);
  const start  = useCallback(() => { ref.current = setInterval(() => setSeconds(s => s + 1), 1000); }, []);
  const reset  = useCallback(() => { clearInterval(ref.current); setSeconds(0); }, []);
  const stop   = useCallback(() => { clearInterval(ref.current); }, []);
  useEffect(() => () => clearInterval(ref.current), []);
  const fmt = `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
  return { seconds, fmt, start, reset, stop };
}

// ── Text-to-Speech helper ───────────────────────────────────
function useTTS() {
  const utteranceRef = useRef(null);
  const [speaking, setSpeaking] = useState(false);

  // Pick a neutral, clear voice (prefer en-GB or en-US)
  const getVoice = useCallback(() => {
    const voices = window.speechSynthesis?.getVoices() || [];
    return (
      voices.find(v => v.lang === 'en-GB' && v.name.toLowerCase().includes('male')) ||
      voices.find(v => v.lang === 'en-US' && v.name.toLowerCase().includes('male')) ||
      voices.find(v => v.lang.startsWith('en-GB')) ||
      voices.find(v => v.lang.startsWith('en-US')) ||
      voices[0] ||
      null
    );
  }, []);

  const speak = useCallback((text, { onStart, onEnd } = {}) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();            // stop any in-progress speech
    const utter = new SpeechSynthesisUtterance(text);
    utter.voice  = getVoice();
    utter.rate   = 0.92;
    utter.pitch  = 1.0;
    utter.volume = 1.0;
    utter.onstart = () => { setSpeaking(true);  onStart?.(); };
    utter.onend   = () => { setSpeaking(false); onEnd?.();   };
    utter.onerror  = () => { setSpeaking(false); onEnd?.();  };
    utteranceRef.current = utter;
    // Voices may not be loaded yet on first call — wait if needed
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = () => {
        utter.voice = getVoice();
        window.speechSynthesis.speak(utter);
      };
    } else {
      window.speechSynthesis.speak(utter);
    }
  }, [getVoice]);

  const cancel = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  // Cancel on unmount
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  return { speaking, speak, cancel };
}

// ── Speech Recognition helper ───────────────────────────────
function useSpeechRecognition(onResult) {
  const rec = useRef(null);
  const [listening, setListening] = useState(false);

  const start = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error('Speech recognition not supported in this browser.'); return; }
    rec.current = new SR();
    rec.current.continuous = true;
    rec.current.interimResults = true;
    rec.current.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
      onResult(transcript);
    };
    rec.current.onend = () => setListening(false);
    rec.current.onerror = () => { setListening(false); };
    rec.current.start();
    setListening(true);
  }, [onResult]);

  const stop = useCallback(() => {
    rec.current?.stop();
    setListening(false);
  }, []);

  return { listening, start, stop };
}

// ── Webcam helper ────────────────────────────────────────────
function useWebcam(enabled) {
  const videoRef  = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [active, setActive] = useState(false);
  const [error, setError]   = useState(null);

  useEffect(() => {
    if (!enabled) return;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then(stream => {
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; }
        setActive(true);
      })
      .catch(err => {
        setError('Camera access denied. Please allow camera permission.');
        toast.error('Camera access denied.');
      });

    return () => {
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, [enabled]);

  return { videoRef, canvasRef, active, error };
}


// ══════════════════════════════════════════════════════════════
// SETUP SCREEN
// ══════════════════════════════════════════════════════════════
function SetupScreen({ onStart }) {
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState({
    mode:          params.get('mode') || 'text',
    job_role:      'Software Engineer',
    difficulty:    'medium',
    topic:         'all',
    num_questions: 5,
  });
  const [resumeText, setResumeText] = useState('');
  const [uploading, setUploading]   = useState(false);
  const [loading, setLoading]       = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleResume = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('resume', file);
      const res = await resumeAPI.upload(fd);
      setResumeText(res.data.text || '');
      toast.success('Resume parsed successfully!');
    } catch { toast.error('Could not parse resume.'); }
    finally { setUploading(false); }
  };

  const handleStart = async () => {
    setLoading(true);
    try {
      await onStart({ ...form, resume_text: resumeText });
    } catch (e) {
      toast.error('Could not start interview.');
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto"
    >
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-ink-800 mb-1">Set Up Your Interview</h1>
        <p className="text-sand-500 text-sm mb-8">Configure and personalise your AI interview session</p>

        {/* Mode */}
        <div className="mb-6">
          <label className="label">Interview Mode</label>
          <div className="grid grid-cols-3 gap-3">
            {MODES.map(m => {
              const active = form.mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => set('mode', m.id)}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 outline-none"
                  style={active
                    ? { borderColor: '#201E1B', backgroundColor: '#201E1B', color: '#ffffff' }
                    : { borderColor: '#E8DFD0', backgroundColor: '#ffffff', color: '#524D47' }
                  }
                  onMouseEnter={e => { if (!active) { e.currentTarget.style.borderColor = '#A89680'; e.currentTarget.style.backgroundColor = '#FAF8F3'; } }}
                  onMouseLeave={e => { if (!active) { e.currentTarget.style.borderColor = '#E8DFD0'; e.currentTarget.style.backgroundColor = '#ffffff'; } }}
                >
                  <m.Icon size={20} />
                  <span className="text-sm font-medium">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Role */}
          <div>
            <label className="label">Target Role</label>
            <select className="select-field" value={form.job_role} onChange={e => set('job_role', e.target.value)}>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          {/* Difficulty */}
          <div>
            <label className="label">Difficulty</label>
            <div className="flex gap-2">
              {DIFFICULTIES.map(d => {
                const sel = form.difficulty === d;
                const colors = {
                  easy:   { bg: '#F0FAF4', border: '#3A8F5A', color: '#2E7249' },
                  medium: { bg: '#FEF9EC', border: '#C49030', color: '#9E7325' },
                  hard:   { bg: '#FDF0F0', border: '#C0474A', color: '#982E31' },
                };
                const c = colors[d];
                return (
                  <button
                    key={d}
                    onClick={() => set('difficulty', d)}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold capitalize transition-all duration-200 outline-none"
                    style={sel
                      ? { backgroundColor: c.bg, borderWidth: 2, borderStyle: 'solid', borderColor: c.border, color: c.color }
                      : { backgroundColor: '#ffffff', borderWidth: 2, borderStyle: 'solid', borderColor: '#D6CABC', color: '#524D47' }
                    }
                    onMouseEnter={e => { if (!sel) e.currentTarget.style.borderColor = '#918A7E'; }}
                    onMouseLeave={e => { if (!sel) e.currentTarget.style.borderColor = '#D6CABC'; }}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Topic */}
          <div>
            <label className="label">Topic Focus</label>
            <select className="select-field" value={form.topic} onChange={e => set('topic', e.target.value)}>
              {TOPICS.map(t => <option key={t} value={t}>{t === 'all' ? 'All Topics' : t}</option>)}
            </select>
          </div>
          {/* Questions */}
          <div>
            <label className="label">Number of Questions</label>
            <input
              type="number" min={3} max={15}
              value={form.num_questions}
              onChange={e => set('num_questions', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
        </div>

        {/* Resume */}
        <div className="mb-8">
          <label className="label">Resume (optional — for personalised questions)</label>
          <label className={`flex items-center gap-3 p-4 border-2 border-dashed rounded-xl cursor-pointer transition-all
            ${resumeText ? 'border-success-500 bg-success-50' : 'border-sand-300 hover:border-sand-400 bg-ivory-100'}`}
          >
            <Upload size={18} className={resumeText ? 'text-success-600' : 'text-sand-500'} />
            <div>
              <p className={`text-sm font-medium ${resumeText ? 'text-success-600' : 'text-ink-700'}`}>
                {uploading ? 'Parsing resume…' : resumeText ? 'Resume loaded ✓' : 'Upload PDF Resume'}
              </p>
              <p className="text-xs text-sand-400">PDF up to 5 MB</p>
            </div>
            <input type="file" accept=".pdf" className="hidden" onChange={handleResume} />
          </label>
        </div>

        <button
          onClick={handleStart}
          disabled={loading}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base"
        >
          {loading
            ? <><div className="spinner w-5 h-5" /> Starting interview…</>
            : <><span>Start Interview</span><ChevronRight size={18} /></>
          }
        </button>
      </div>
    </motion.div>
  );
}


// ══════════════════════════════════════════════════════════════
// FACE ANALYSIS PANEL
// ══════════════════════════════════════════════════════════════
function FaceAnalysisPanel({ analysis, faceDetected, modelsLoaded, loadError }) {
  if (loadError) {
    return (
      <div className="card p-4 flex items-center gap-3">
        <WifiOff size={16} className="text-danger-600 shrink-0" />
        <p className="text-xs text-danger-600">{loadError}</p>
      </div>
    );
  }
  if (!modelsLoaded) {
    return (
      <div className="card p-4 flex items-center gap-3">
        <div className="spinner w-4 h-4 shrink-0" />
        <p className="text-xs text-ink-500">Loading facial analysis models…</p>
      </div>
    );
  }
  if (!faceDetected) {
    return (
      <div className="card p-4 flex items-center gap-3">
        <Eye size={16} className="text-sand-400 shrink-0" />
        <p className="text-xs text-sand-500">No face detected — ensure good lighting and face the camera.</p>
      </div>
    );
  }
  if (!analysis) return null;

  const { icon, label, score, confidenceInfo, suggestions } = analysis;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-4 space-y-3"
    >
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">{icon}</span>
          <div>
            <p className="text-sm font-semibold text-ink-800">{label}</p>
            <p className="text-xs text-sand-400">Facial Expression</p>
          </div>
        </div>
        <div className="text-right">
          <p className={`text-sm font-bold ${confidenceInfo?.color}`}>{confidenceInfo?.label}</p>
          <p className="text-xs text-sand-400">Confidence</p>
        </div>
      </div>

      {/* Confidence bar */}
      <div className="progress-track">
        <motion.div
          className="progress-fill-amber"
          initial={{ width: 0 }}
          animate={{ width: `${Math.round(score * 100)}%` }}
          transition={{ duration: 0.6 }}
        />
      </div>

      {/* Suggestions */}
      {suggestions?.length > 0 && (
        <div className="space-y-2">
          {suggestions.map((s, i) => (
            <div key={i} className={SUGGEST_STYLE[s.level] || 'analysis-neutral'}>
              <span className="shrink-0">{SUGGEST_ICON[s.level]}</span>
              <span className="text-xs leading-tight">{s.text}</span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}


// ══════════════════════════════════════════════════════════════
// VIDEO INTERVIEW LAYOUT (Interviewer + Camera)
// ══════════════════════════════════════════════════════════════
function VideoLayout({ avatarState, analysis, faceDetected, modelsLoaded, loadError, videoRef, canvasRef, webcamActive, webcamError }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      {/* Left — Interviewer Avatar */}
      <div className="card p-6 flex flex-col items-center justify-center min-h-[280px]">
        <InterviewerAvatar state={avatarState} name="Alex" title="AI Interviewer" />
      </div>

      {/* Right — Candidate Camera */}
      <div className="card overflow-hidden min-h-[280px] relative">
        {webcamError ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
            <VideoOff size={32} className="text-sand-400" />
            <p className="text-sm text-sand-500">{webcamError}</p>
            <p className="text-xs text-sand-400">Text mode will be used instead.</p>
          </div>
        ) : (
          <>
            {/* Video element */}
            <video
              ref={videoRef}
              autoPlay playsInline muted
              className="w-full h-full object-cover"
            />
            {/* Canvas overlay for face bounding boxes */}
            <canvas
              ref={canvasRef}
              className="face-canvas-overlay"
            />
            {/* Status chip */}
            <div className="absolute top-3 right-3">
              {webcamActive
                ? <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs text-success-600 font-medium shadow-card">
                    <span className="w-1.5 h-1.5 rounded-full bg-success-500 animate-pulse" />
                    Live
                  </div>
                : <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs text-sand-500 shadow-card">
                    <div className="spinner w-3 h-3" />
                    Starting…
                  </div>
              }
            </div>
            {/* Name tag */}
            <div className="absolute bottom-3 left-3">
              <div className="px-2.5 py-1 bg-black/60 backdrop-blur-sm rounded-lg text-white text-xs font-medium">
                You
              </div>
            </div>
          </>
        )}
      </div>

      {/* Face Analysis panel — spans full width */}
      <div className="lg:col-span-2">
        <FaceAnalysisPanel
          analysis={analysis}
          faceDetected={faceDetected}
          modelsLoaded={modelsLoaded}
          loadError={loadError}
        />
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════
// EVALUATION FEEDBACK CARD
// ══════════════════════════════════════════════════════════════
function EvaluationCard({ evaluation }) {
  const [open, setOpen] = useState(true);
  if (!evaluation) return null;

  const metrics = [
    { label: 'Relevance',    value: evaluation.relevance    },
    { label: 'Correctness',  value: evaluation.correctness  },
    { label: 'Clarity',      value: evaluation.clarity      },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="card overflow-hidden"
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 hover:bg-ivory-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
            <TrendingUp size={18} className="text-amber-600" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-ink-800">AI Evaluation</p>
            <p className="text-xs text-sand-400">Overall score: <span className={`font-bold ${scoreColor(evaluation.score)}`}>{evaluation.score}/10</span></p>
          </div>
        </div>
        {open ? <ChevronLeft size={16} className="text-sand-400 rotate-90" /> : <ChevronRight size={16} className="text-sand-400 rotate-90" />}
      </button>

      {open && (
        <div className="border-t border-sand-200 p-4 space-y-4">
          {/* Sub-scores */}
          <div className="grid grid-cols-3 gap-3">
            {metrics.map(m => (
              <div key={m.label} className="text-center p-3 bg-ivory-100 rounded-xl">
                <p className={`text-lg font-bold ${scoreColor(m.value)}`}>{m.value}/10</p>
                <p className="text-xs text-sand-500 mt-0.5">{m.label}</p>
              </div>
            ))}
          </div>

          {evaluation.feedback && (
            <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl">
              <p className="text-xs font-medium text-amber-700 mb-1 flex items-center gap-1">
                <Lightbulb size={11} /> Feedback
              </p>
              <p className="text-sm text-ink-700 leading-relaxed">{evaluation.feedback}</p>
            </div>
          )}

          {evaluation.strengths?.length > 0 && (
            <div className="p-3 bg-success-50 border border-success-500/20 rounded-xl">
              <p className="text-xs font-medium text-success-600 mb-1.5 flex items-center gap-1"><CheckCircle size={11} /> Strengths</p>
              {evaluation.strengths.map((s, i) => <p key={i} className="text-xs text-ink-700 mb-0.5">• {s}</p>)}
            </div>
          )}
          {evaluation.weaknesses?.length > 0 && (
            <div className="p-3 bg-warning-50 border border-warning-500/20 rounded-xl">
              <p className="text-xs font-medium text-warning-600 mb-1.5 flex items-center gap-1"><AlertTriangle size={11} /> Areas to Improve</p>
              {evaluation.weaknesses.map((w, i) => <p key={i} className="text-xs text-ink-700 mb-0.5">• {w}</p>)}
            </div>
          )}
          {evaluation.suggested_answer && (
            <div className="p-3 bg-ivory-200 border border-sand-200 rounded-xl">
              <p className="text-xs font-medium text-ink-500 mb-1 flex items-center gap-1"><Target size={11} /> Model Answer</p>
              <p className="text-sm text-ink-700 leading-relaxed">{evaluation.suggested_answer}</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}


// ══════════════════════════════════════════════════════════════
// MAIN INTERVIEW PAGE
// ══════════════════════════════════════════════════════════════
export default function Interview() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Phase: 'setup' | 'active' | 'completed'
  const [phase, setPhase] = useState('setup');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Interview state
  const [interviewId, setInterviewId] = useState(null);
  const [questions, setQuestions]     = useState([]);
  const [currentIdx, setCurrentIdx]   = useState(0);
  const [mode, setMode]               = useState(searchParams.get('mode') || 'text');
  const [answer, setAnswer]           = useState('');
  const [evaluation, setEvaluation]   = useState(null);
  const [submitting, setSubmitting]   = useState(false);
  const [avatarState, setAvatarState] = useState('thinking');
  const [showHint, setShowHint]       = useState(false);

  const timer = useTimer();
  const tts   = useTTS();

  // Speak a question and sync avatar state
  const speakQuestion = useCallback((text) => {
    tts.speak(text, {
      onStart: () => setAvatarState('speaking'),
      onEnd:   () => setAvatarState('listening'),
    });
  }, [tts]);

  // Voice
  const onTranscript = useCallback(t => setAnswer(t), []);
  const speech = useSpeechRecognition(onTranscript);

  // Webcam (active in video mode)
  const webcam = useWebcam(mode === 'video' && phase === 'active');

  // Face analysis (active in video mode during interview)
  const faceAnalysis = useFaceAnalysis({
    videoRef:  webcam.videoRef,
    canvasRef: webcam.canvasRef,
    enabled:   mode === 'video' && phase === 'active',
  });

  const currentQ = questions[currentIdx];
  const progress = questions.length > 0 ? ((currentIdx) / questions.length) * 100 : 0;

  // ── Start interview ──────────────────────────────────────
  const handleStart = async (config) => {
    setMode(config.mode);
    const res = await interviewAPI.start(config);
    const { interview_id, questions: qs } = res.data;
    setInterviewId(interview_id);
    setQuestions(qs);
    setCurrentIdx(0);
    setPhase('active');
    setEvaluation(null);
    setAnswer('');
    timer.start();

    // Speak first question after a short intro delay
    setTimeout(() => speakQuestion(qs[0].text), 600);
  };

  // ── Submit answer ────────────────────────────────────────
  const handleSubmit = async () => {
    if (!answer.trim()) { toast.error('Please provide an answer.'); return; }
    if (submitting) return;
    setSubmitting(true);
    speech.stop();
    setAvatarState('thinking');
    timer.stop();

    try {
      const res = await interviewAPI.submitAnswer({
        interview_id:   interviewId,
        question_text:  currentQ.text,
        question_topic: currentQ.topic,
        answer,
        time_taken_seconds: timer.seconds,
      });
      setEvaluation(res.data.evaluation);
    } catch {
      toast.error('Could not evaluate answer.');
    } finally {
      setSubmitting(false);
      setAvatarState('idle');
    }
  };

  // ── Next question ────────────────────────────────────────
  const handleNext = async () => {
    const nextIdx = currentIdx + 1;
    if (nextIdx >= questions.length) {
      // Complete interview
      try {
        tts.cancel();
        await interviewAPI.complete(interviewId);
        toast.success('Interview complete!');
        navigate(`/results/${interviewId}`);
      } catch { toast.error('Could not complete interview.'); }
      return;
    }
    setCurrentIdx(nextIdx);
    setEvaluation(null);
    setAnswer('');
    setShowHint(false);
    timer.reset();

    // Speak next question after transition
    setTimeout(() => { speakQuestion(questions[nextIdx].text); timer.start(); }, 500);
  };

  // ── Complete early ───────────────────────────────────────
  const handleFinishEarly = async () => {
    if (!window.confirm(`Finish interview after ${currentIdx} questions?`)) return;
    try {
      await interviewAPI.complete(interviewId);
      navigate(`/results/${interviewId}`);
    } catch { toast.error('Could not complete interview.'); }
  };

  // ══════════════════════════════════════════════════════════
  return (
    <div className="flex min-h-screen bg-ivory-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-h-screen">

        {/* ── Header ─────────────────────────────────────── */}
        <header className="sticky top-0 z-30 bg-white border-b border-sand-200 px-6 py-3">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-sand-400 hover:text-ink-700">
              <Menu size={20} />
            </button>

            {/* Mode badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-ivory-100 border border-sand-200 rounded-lg">
              {mode === 'text'  && <Type  size={14} className="text-ink-500" />}
              {mode === 'voice' && <Mic   size={14} className="text-ink-500" />}
              {mode === 'video' && <Video size={14} className="text-ink-500" />}
              <span className="text-xs font-medium text-ink-600 capitalize">{mode} Interview</span>
            </div>

            {phase === 'active' && (
              <>
                {/* Progress */}
                <div className="flex-1 flex items-center gap-3">
                  <div className="flex-1 progress-track max-w-sm">
                    <motion.div
                      className="progress-fill"
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                  <span className="text-xs text-sand-500 shrink-0">
                    {currentIdx + (evaluation ? 1 : 0)}/{questions.length}
                  </span>
                </div>

                {/* Timer */}
                <div className="flex items-center gap-1.5 text-xs text-sand-500">
                  <Clock size={13} />
                  <span className="font-mono">{timer.fmt}</span>
                </div>

                <button onClick={handleFinishEarly} className="btn-ghost text-xs text-danger-600 hover:bg-danger-50">
                  End Interview
                </button>
              </>
            )}
          </div>
        </header>

        {/* ── Main content ───────────────────────────────── */}
        <main className="flex-1 p-6">
          <AnimatePresence mode="wait">

            {/* Setup */}
            {phase === 'setup' && (
              <motion.div key="setup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <SetupScreen onStart={handleStart} />
              </motion.div>
            )}

            {/* Active interview */}
            {phase === 'active' && currentQ && (
              <motion.div
                key={`q-${currentIdx}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-4xl mx-auto space-y-4"
              >
                {/* Video layout (interviewer + cam + analysis) */}
                {mode === 'video' && (
                  <VideoLayout
                    avatarState={avatarState}
                    analysis={faceAnalysis.analysis}
                    faceDetected={faceAnalysis.faceDetected}
                    modelsLoaded={faceAnalysis.modelsLoaded}
                    loadError={faceAnalysis.loadError}
                    videoRef={webcam.videoRef}
                    canvasRef={webcam.canvasRef}
                    webcamActive={webcam.active}
                    webcamError={webcam.error}
                  />
                )}

                {/* Text / Voice compact avatar bar */}
                {mode !== 'video' && (
                  <div className="card p-3 flex items-center gap-3">
                    {/* Compact SVG face — fixed 48x48, no overflow */}
                    <div className="relative shrink-0">
                      <div className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all duration-500 ${
                        avatarState === 'speaking'  ? 'border-amber-400'  :
                        avatarState === 'listening' ? 'border-green-400'  :
                        avatarState === 'thinking'  ? 'border-sand-300'   : 'border-sand-200'
                      }`}>
                        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                          <circle cx="60" cy="60" r="60" fill="#F5F0E8"/>
                          <ellipse cx="60" cy="108" rx="36" ry="20" fill="#2D2D2D"/>
                          <path d="M44 96 L60 104 L76 96 L80 120 H40 Z" fill="#363330"/>
                          <rect x="52" y="88" width="16" height="14" rx="4" fill="#D4B896"/>
                          <ellipse cx="60" cy="62" rx="28" ry="30" fill="#E8C9A0"/>
                          <path d="M33 52 Q36 30 60 28 Q84 30 87 52 Q80 38 60 36 Q40 38 33 52 Z" fill="#2D2D2D"/>
                          <circle cx="48" cy="63" r="6" fill="white"/>
                          <circle cx="49" cy="63" r="3.5" fill="#2D2D2D"/>
                          <circle cx="72" cy="63" r="6" fill="white"/>
                          <circle cx="73" cy="63" r="3.5" fill="#2D2D2D"/>
                          <path d="M41 56 Q47 54 54 56" stroke="#2D2D2D" strokeWidth="2.5" strokeLinecap="round"/>
                          <path d="M66 56 Q73 54 79 56" stroke="#2D2D2D" strokeWidth="2.5" strokeLinecap="round"/>
                          <rect x="40" y="58" width="16" height="10" rx="5" fill="none" stroke="#2D2D2D" strokeWidth="1.5" opacity="0.6"/>
                          <rect x="64" y="58" width="16" height="10" rx="5" fill="none" stroke="#2D2D2D" strokeWidth="1.5" opacity="0.6"/>
                          <path d="M56 63 H64" stroke="#2D2D2D" strokeWidth="1.5" opacity="0.6"/>
                          {avatarState === 'speaking'
                            ? <ellipse cx="60" cy="80" rx="7" ry="4" fill="#5C3A1E"/>
                            : <path d="M53 79 Q60 82 67 79" stroke="#5C3A1E" strokeWidth="2" strokeLinecap="round" fill="none"/>
                          }
                        </svg>
                      </div>
                      {/* Tiny status dot */}
                      <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                        avatarState === 'speaking'  ? 'bg-amber-400'  :
                        avatarState === 'listening' ? 'bg-green-400'  :
                        avatarState === 'thinking'  ? 'bg-sand-400 animate-pulse' : 'bg-sand-300'
                      }`}/>
                    </div>

                    {/* Name + status */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-ink-700">Alex &middot; AI Interviewer</p>
                      <p className="text-xs text-sand-500 mt-0.5">
                        {avatarState === 'speaking'  ? 'Asking the question…'       :
                         avatarState === 'listening' ? 'Listening to your answer…'  :
                         avatarState === 'thinking'  ? 'Evaluating your response…'  : 'Ready'}
                      </p>
                    </div>

                    {/* Live audio wave — only when speaking */}
                    {avatarState === 'speaking' && (
                      <div className="flex items-center gap-0.5 shrink-0 text-amber-500">
                        {[...Array(5)].map((_, i) => <div key={i} className="wave-bar" />)}
                      </div>
                    )}
                  </div>
                )}

                {/* Question card */}
                <div className="card p-6">
                  <div className="flex items-start justify-between gap-4 mb-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="chip text-xs">Q{currentIdx + 1} of {questions.length}</span>
                      {currentQ.topic && <span className={`tag tag-medium`}>{currentQ.topic}</span>}
                      {currentQ.type === 'behavioral' && <span className="chip text-xs">Behavioral</span>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Repeat Question button */}
                      <button
                        onClick={() => speakQuestion(currentQ.text)}
                        title="Repeat question"
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all"
                        style={tts.speaking
                          ? { backgroundColor: '#FEF9EC', borderWidth: 1, borderStyle: 'solid', borderColor: '#C49030', color: '#9E7325' }
                          : { backgroundColor: '#F5F0E8', borderWidth: 1, borderStyle: 'solid', borderColor: '#E8DFD0', color: '#524D47' }
                        }
                      >
                        {tts.speaking
                          ? <><VolumeX size={12} /> Stop</>  
                          : <><Volume2 size={12} /> Repeat</>}
                      </button>
                      <button
                        onClick={() => setShowHint(h => !h)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all"
                        style={{ backgroundColor: '#F5F0E8', borderWidth: 1, borderStyle: 'solid', borderColor: '#E8DFD0', color: '#524D47' }}
                      >
                        <Lightbulb size={12} />
                        {showHint ? 'Hide Hint' : 'Show Hint'}
                      </button>
                    </div>
                  </div>

                  <p className="text-lg font-semibold text-ink-800 leading-relaxed mt-3">
                    {currentQ.text}
                  </p>

                  <AnimatePresence>
                    {showHint && currentQ.hint && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-4 p-3 bg-amber-500/5 border border-amber-300/30 rounded-xl"
                      >
                        <p className="text-xs font-medium text-amber-700 mb-1 flex items-center gap-1">
                          <Lightbulb size={11} /> Hint
                        </p>
                        <p className="text-sm text-ink-600">{currentQ.hint}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Answer area */}
                {!evaluation && (
                  <div className="card p-5">
                    <label className="label">Your Answer</label>

                    {/* Voice controls */}
                    {(mode === 'voice' || mode === 'video') && (
                      <div className="flex items-center gap-3 mb-3">
                        <button
                          onClick={speech.listening ? speech.stop : speech.start}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all border-2 ${
                            speech.listening
                              ? 'border-danger-500 bg-danger-50 text-danger-600 animate-pulse-soft'
                              : 'border-sand-300 bg-white text-ink-700 hover:border-ink-400'
                          }`}
                        >
                          {speech.listening ? <><MicOff size={14} /> Stop Recording</> : <><Mic size={14} /> Start Speaking</>}
                        </button>
                        {speech.listening && (
                          <div className="flex items-center gap-1 text-danger-500">
                            {[...Array(5)].map((_, i) => <div key={i} className="wave-bar" />)}
                          </div>
                        )}
                      </div>
                    )}

                    <textarea
                      rows={mode === 'video' ? 4 : 6}
                      placeholder={
                        mode === 'voice' || mode === 'video'
                          ? 'Your spoken answer will appear here. You can also type directly…'
                          : 'Type your answer here. Be specific, use examples, and structure your response clearly…'
                      }
                      value={answer}
                      onChange={e => setAnswer(e.target.value)}
                      className="input-field resize-none custom-scroll text-sm leading-relaxed"
                    />

                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-sand-400">{answer.trim().split(/\s+/).filter(Boolean).length} words</span>
                      <button
                        onClick={handleSubmit}
                        disabled={submitting || !answer.trim()}
                        className="btn-primary flex items-center gap-2"
                      >
                        {submitting ? <><div className="spinner w-4 h-4" /> Evaluating…</> : <><Send size={15} /> Submit Answer</>}
                      </button>
                    </div>
                  </div>
                )}

                {/* Evaluation */}
                {evaluation && (
                  <>
                    <EvaluationCard evaluation={evaluation} />
                    <div className="flex justify-end">
                      <button onClick={handleNext} className="btn-primary flex items-center gap-2">
                        {currentIdx + 1 >= questions.length
                          ? <><CheckCircle size={15} /> See Full Results</>
                          : <><ChevronRight size={15} /> Next Question</>
                        }
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

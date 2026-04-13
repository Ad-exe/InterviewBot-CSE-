import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BrainCircuit, Mic, Video, Code2, FileText, BarChart3,
  ArrowRight, CheckCircle, Zap, Shield, Users
} from 'lucide-react';

const features = [
  { icon: <BrainCircuit size={22} />, title: 'AI-Powered Questions', desc: 'Dynamic question generation based on your role, difficulty, and topics using GPT-4o.' },
  { icon: <Mic size={22} />, title: 'Voice Mode', desc: 'Practice with speech-to-text responses for a realistic, natural interview experience.' },
  { icon: <Video size={22} />, title: 'Live Interviewer + Face Analysis', desc: 'Webcam-enabled sessions with an AI interviewer avatar and real-time expression coaching.' },
  { icon: <Code2 size={22} />, title: 'Live Coding', desc: 'Monaco editor with sandbox code execution for technical coding rounds.' },
  { icon: <FileText size={22} />, title: 'Resume Analysis', desc: 'Upload your PDF resume and receive personalised questions tailored to your background.' },
  { icon: <BarChart3 size={22} />, title: 'Deep Analytics', desc: 'Score breakdowns, topic-wise radar charts, trend lines, and downloadable PDF reports.' },
];

const stats = [
  { value: '50+', label: 'Question Topics' },
  { value: '3', label: 'Interview Modes' },
  { value: 'Real-time', label: 'AI Evaluation' },
  { value: 'Free', label: 'To Use' },
];

const steps = [
  { n: '01', title: 'Set Up', desc: 'Choose role, difficulty, and topics. Upload your resume for personalised questions.' },
  { n: '02', title: 'Practice', desc: 'Answer via text, voice, or video. The AI interviewer is on screen analysing your responses and expressions in real time.' },
  { n: '03', title: 'Improve', desc: 'Review scores, facial analysis tips, topic breakdowns, and download a comprehensive PDF report.' },
];

const roles = ['Software Engineer', 'Data Scientist', 'Full Stack Dev', 'DevOps Engineer', 'Product Manager'];

export default function Landing() {
  return (
    <div className="min-h-screen bg-ivory-50 overflow-hidden">

      {/* ── Navbar ─────────────────────────────────────────── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-sand-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-ink-800 rounded-lg flex items-center justify-center">
              <BrainCircuit size={17} className="text-white" />
            </div>
            <span className="font-bold text-lg text-ink-800">
              InterviewBot <span className="text-amber-500">AI</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost text-sm">Sign In</Link>
            <Link to="/signup" className="btn-primary text-sm py-2">Get Started Free</Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative pt-36 pb-24 px-6 text-center">
        {/* Subtle pattern */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
          <div className="absolute top-24 left-1/4 w-96 h-96 rounded-full bg-amber-300/20 blur-3xl" />
          <div className="absolute bottom-12 right-1/4 w-80 h-80 rounded-full bg-sand-300/30 blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
          className="relative max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-400/30 rounded-full text-amber-700 text-sm font-medium mb-8">
            <Zap size={13} /> Powered by GPT-4o · Real-time Face Analysis
          </div>

          <h1 className="text-5xl md:text-[5.5rem] font-extrabold text-ink-900 mb-6 leading-[1.05] tracking-tight">
            Ace Your Next<br />
            <span className="text-amber-500">Interview</span>
          </h1>

          <p className="text-xl text-sand-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            Practice realistic interviews with an AI interviewer on screen, live facial expression coaching,
            voice interaction, coding rounds, and detailed analytics.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup" className="btn-primary flex items-center gap-2 text-base px-8 py-3.5">
              Start Free Practice <ArrowRight size={17} />
            </Link>
            <Link to="/login" className="btn-secondary flex items-center gap-2 text-base px-8 py-3.5">
              Sign In
            </Link>
          </div>

          {/* Role chips */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-10">
            {roles.map(r => (
              <span key={r} className="chip text-xs">{r}</span>
            ))}
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.25 }}
          className="flex flex-wrap justify-center gap-12 mt-20"
        >
          {stats.map(s => (
            <div key={s.label} className="text-center">
              <div className="text-3xl font-extrabold text-ink-800">{s.value}</div>
              <div className="text-sand-500 text-sm mt-1 font-medium">{s.label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ── Features ───────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-ink-800 mb-4">
              Everything You Need to <span className="text-amber-500">Succeed</span>
            </h2>
            <p className="text-sand-500 text-lg max-w-xl mx-auto">
              A complete interview preparation platform built for modern professionals
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                viewport={{ once: true }}
                className="card-hover p-6 group"
              >
                <div className="w-11 h-11 bg-ink-900 rounded-xl flex items-center justify-center text-white mb-4
                                group-hover:bg-amber-500 transition-colors duration-300">
                  {f.icon}
                </div>
                <h3 className="text-ink-800 font-semibold text-base mb-2">{f.title}</h3>
                <p className="text-sand-500 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────── */}
      <section className="py-24 px-6 bg-ivory-100">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-ink-800 mb-16">
            How It <span className="text-amber-500">Works</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: i * 0.12 }}
                viewport={{ once: true }}
              >
                <div className="text-6xl font-black text-sand-300 mb-4 font-display">{s.n}</div>
                <h3 className="text-ink-800 font-bold text-xl mb-3">{s.title}</h3>
                <p className="text-sand-600 leading-relaxed text-sm">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center"
        >
          <div className="w-14 h-14 bg-ink-800 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Shield size={26} className="text-white" />
          </div>
          <h2 className="text-4xl font-bold text-ink-800 mb-4">Ready to Practice?</h2>
          <p className="text-sand-600 mb-8 text-lg">
            Join developers and professionals who have sharpened their interview skills with AI-powered coaching.
          </p>
          <Link to="/signup" className="btn-primary inline-flex items-center gap-2 text-base px-10 py-3.5">
            Start Practising Now <ArrowRight size={17} />
          </Link>
        </motion.div>
      </section>

      {/* ── Footer ────────────────────────────────────────── */}
      <footer className="bg-ivory-100 border-t border-sand-200 py-8 px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-6 h-6 bg-ink-800 rounded-md flex items-center justify-center">
            <BrainCircuit size={12} className="text-white" />
          </div>
          <span className="text-ink-700 font-semibold text-sm">InterviewBot AI</span>
        </div>
        <p className="text-sand-400 text-xs">Built with ❤️ for developers everywhere</p>
      </footer>
    </div>
  );
}

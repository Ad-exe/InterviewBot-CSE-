import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { BrainCircuit, User, Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const benefits = [
  'AI-powered question generation tailored to your role',
  'Live AI interviewer with facial expression coaching',
  'Voice & video interview modes',
  'Detailed analytics and PDF reports',
];

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm]         = useState({ name: '', email: '', password: '' });
  const [showPass, setShowPass]  = useState(false);
  const [loading, setLoading]    = useState(false);

  const strengthLevel = () => {
    const l = form.password.length;
    if (l === 0) return 0;
    if (l < 6)   return 1;
    if (l < 10)  return 2;
    if (l < 14)  return 3;
    return 4;
  };
  const strColors = ['bg-sand-200', 'bg-danger-500', 'bg-warning-500', 'bg-amber-500', 'bg-success-500'];
  const strLabels = ['', 'Too short', 'Weak', 'Good', 'Strong'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password);
      toast.success('Account created! Welcome 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const sl = strengthLevel();

  return (
    <div className="min-h-screen bg-ivory-100 flex items-center justify-center px-4 py-12">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-amber-300/12 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 rounded-full bg-sand-300/20 blur-3xl" />
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center relative">

        {/* ── Left panel ──────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55 }}
          className="hidden lg:block"
        >
          <Link to="/" className="flex items-center gap-2.5 mb-10">
            <div className="w-10 h-10 bg-ink-800 rounded-xl flex items-center justify-center">
              <BrainCircuit size={21} className="text-white" />
            </div>
            <span className="font-bold text-xl text-ink-800">
              InterviewBot <span className="text-amber-500">AI</span>
            </span>
          </Link>

          <h2 className="text-4xl font-bold text-ink-800 mb-4 leading-tight">
            Prepare smarter.<br />
            <span className="text-amber-500">Interview better.</span>
          </h2>
          <p className="text-sand-600 mb-10 leading-relaxed">
            Join professionals who practise with our AI-powered platform to land their dream roles.
          </p>

          <div className="space-y-4">
            {benefits.map((b, i) => (
              <motion.div
                key={b}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.1 }}
                className="flex items-start gap-3"
              >
                <CheckCircle size={17} className="text-success-500 mt-0.5 shrink-0" />
                <span className="text-ink-700 text-sm">{b}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── Form ────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1 }}
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="w-10 h-10 bg-ink-800 rounded-xl flex items-center justify-center">
              <BrainCircuit size={21} className="text-white" />
            </div>
            <span className="font-bold text-xl text-ink-800">InterviewBot AI</span>
          </div>

          <div className="card p-8">
            <h1 className="text-2xl font-bold text-ink-800 mb-1">Create your account</h1>
            <p className="text-sand-500 text-sm mb-8">Free forever · No credit card required</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name */}
              <div>
                <label className="label">Full Name</label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-400" />
                  <input
                    type="text" required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="label">Email address</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-400" />
                  <input
                    type="email" required
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-400" />
                  <input
                    type={showPass ? 'text' : 'password'} required minLength={6}
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    placeholder="Min. 6 characters"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sand-400 hover:text-ink-600"
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {/* Strength bar */}
                {form.password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4].map(i => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                            sl >= i ? strColors[sl] : 'bg-sand-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs font-medium ${
                      sl <= 1 ? 'text-danger-600' : sl === 2 ? 'text-warning-600' : 'text-success-600'
                    }`}>
                      {strLabels[sl]}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit" disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3"
              >
                {loading
                  ? <><div className="spinner w-5 h-5" /> Creating account…</>
                  : <>Create Account <ArrowRight size={16} /></>
                }
              </button>
            </form>

            <p className="text-center text-sand-500 text-sm mt-6">
              Already have an account?{' '}
              <Link to="/login" className="text-ink-800 font-semibold hover:text-amber-600 transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  Users, BarChart3, BookOpen, ShieldCheck, Search, Menu,
  TrendingUp, Trophy, Plus, Trash2, Edit, ChevronRight,
  CheckCircle, XCircle, RefreshCw, Star
} from 'lucide-react';

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-xl transition-all ${
        active ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30' : 'text-gray-400 hover:text-white hover:bg-white/5'
      }`}
    >
      {children}
    </button>
  );
}

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm mb-1">{label}</p>
          <p className="text-3xl font-bold text-white">{value}</p>
          {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
        </div>
        <div className={`text-${color}-400`}>{icon}</div>
      </div>
    </div>
  );
}

function AddQuestionModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ text: '', topic: 'DSA', difficulty: 'medium', role: 'Software Engineer', type: 'technical', sample_answer: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onAdd(form);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-6 w-full max-w-lg"
      >
        <h3 className="text-white font-bold text-lg mb-5">Add New Question</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 mb-1 block">Question Text *</label>
            <textarea
              required
              value={form.text}
              onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
              className="input-field resize-none"
              rows={3}
              placeholder="Enter the interview question..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Topic *</label>
              <select value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} className="input-field bg-surface-800">
                {['DSA', 'DBMS', 'OS', 'HR', 'ML/AI', 'System Design'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Difficulty *</label>
              <select value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))} className="input-field bg-surface-800">
                {['easy', 'medium', 'hard'].map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Role *</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} className="input-field bg-surface-800">
                {['Software Engineer', 'Data Scientist', 'Full Stack Developer', 'Any'].map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Type *</label>
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="input-field bg-surface-800">
                {['technical', 'behavioral', 'coding'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400 mb-1 block">Sample Answer</label>
            <textarea value={form.sample_answer} onChange={e => setForm(f => ({ ...f, sample_answer: e.target.value }))} className="input-field resize-none" rows={2} placeholder="Optional model answer..." />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? <div className="spinner w-4 h-4 mx-auto" /> : 'Add Question'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function AdminPanel() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tab, setTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAddQuestion, setShowAddQuestion] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [usersRes, analyticsRes, questionsRes] = await Promise.all([
        adminAPI.getUsers(),
        adminAPI.getAnalytics(),
        adminAPI.getQuestions(),
      ]);
      setUsers(usersRes.data.users);
      setAnalytics(analyticsRes.data);
      setQuestions(questionsRes.data.questions);
    } catch {
      toast.error('Could not load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const handleDeleteQuestion = async (id) => {
    if (!confirm('Deactivate this question?')) return;
    try {
      await adminAPI.deleteQuestion(id);
      setQuestions(qs => qs.filter(q => q.id !== id));
      toast.success('Question deactivated');
    } catch {
      toast.error('Failed to delete question');
    }
  };

  const handleAddQuestion = async (data) => {
    try {
      const res = await adminAPI.createQuestion(data);
      setQuestions(qs => [res.data.question, ...qs]);
      toast.success('Question added!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add question');
      throw err;
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminAPI.updateUserRole(userId, newRole);
      setUsers(us => us.map(u => u.id === userId ? { ...u, role: newRole } : u));
      toast.success(`Role updated to ${newRole}`);
    } catch {
      toast.error('Failed to update role');
    }
  };

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex min-h-screen">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {showAddQuestion && <AddQuestionModal onClose={() => setShowAddQuestion(false)} onAdd={handleAddQuestion} />}

      <div className="flex-1 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-surface-900/90 backdrop-blur-md border-b border-white/5">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-400"><Menu size={22} /></button>
            <ShieldCheck size={20} className="text-primary-400" />
            <h1 className="text-white font-bold text-xl">Admin Panel</h1>
          </div>
          <button onClick={loadAll} className="btn-secondary text-sm py-2 flex items-center gap-2">
            <RefreshCw size={14} /> Refresh
          </button>
        </header>

        <main className="flex-1 p-6">
          {/* Tabs */}
          <div className="flex gap-2 mb-6 flex-wrap">
            <TabButton active={tab === 'overview'} onClick={() => setTab('overview')}>
              <BarChart3 size={16} /> Overview
            </TabButton>
            <TabButton active={tab === 'users'} onClick={() => setTab('users')}>
              <Users size={16} /> Users ({users.length})
            </TabButton>
            <TabButton active={tab === 'questions'} onClick={() => setTab('questions')}>
              <BookOpen size={16} /> Questions ({questions.length})
            </TabButton>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="spinner w-10 h-10" />
            </div>
          ) : (
            <>
              {/* Overview tab */}
              {tab === 'overview' && analytics && (
                <div className="space-y-6 animate-fade-in">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard icon={<Users size={22} />} label="Total Users" value={analytics.total_users} sub={`+${analytics.new_users_this_week} this week`} color="primary" />
                    <StatCard icon={<Trophy size={22} />} label="Total Interviews" value={analytics.total_interviews} sub={`${analytics.interviews_this_week} this week`} color="amber" />
                    <StatCard icon={<Star size={22} />} label="Avg Score" value={`${analytics.avg_score}%`} sub={`${analytics.completion_rate}% completion rate`} color="green" />
                    <StatCard icon={<TrendingUp size={22} />} label="Completed" value={analytics.completed_interviews} sub="Fully completed sessions" color="rose" />
                  </div>

                  {/* Topic distribution */}
                  {Object.keys(analytics.topic_distribution || {}).length > 0 && (
                    <div className="glass-card p-6">
                      <h3 className="font-semibold text-white mb-4">Topic Distribution</h3>
                      <div className="space-y-3">
                        {Object.entries(analytics.topic_distribution).sort((a, b) => b[1] - a[1]).map(([topic, count]) => {
                          const total = Object.values(analytics.topic_distribution).reduce((a, b) => a + b, 0);
                          const pct = Math.round((count / total) * 100);
                          return (
                            <div key={topic}>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-300">{topic}</span>
                                <span className="text-gray-500">{count} answers ({pct}%)</span>
                              </div>
                              <div className="progress-bar">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.8 }}
                                  className="progress-fill"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Users tab */}
              {tab === 'users' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="relative">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      type="text"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Search users..."
                      className="input-field pl-10"
                    />
                  </div>

                  <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/5 text-gray-400 text-xs uppercase tracking-wider">
                            <th className="text-left px-5 py-3">User</th>
                            <th className="text-left px-5 py-3">Role</th>
                            <th className="text-left px-5 py-3">Interviews</th>
                            <th className="text-left px-5 py-3">Avg Score</th>
                            <th className="text-left px-5 py-3">Joined</th>
                            <th className="text-right px-5 py-3">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {filteredUsers.map(user => (
                            <tr key={user.id} className="hover:bg-white/3 transition-colors">
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                    {user.name?.[0]?.toUpperCase()}
                                  </div>
                                  <div>
                                    <p className="text-white font-medium">{user.name}</p>
                                    <p className="text-gray-500 text-xs">{user.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-3">
                                <span className={`tag px-2 py-0.5 rounded-md ${user.role === 'admin' ? 'bg-primary-500/20 text-primary-400' : 'bg-white/5 text-gray-400'}`}>
                                  {user.role}
                                </span>
                              </td>
                              <td className="px-5 py-3 text-gray-300">{user.total_interviews}</td>
                              <td className="px-5 py-3">
                                <span className={user.avg_score >= 70 ? 'text-emerald-400' : user.avg_score >= 50 ? 'text-amber-400' : 'text-gray-400'}>
                                  {user.avg_score}%
                                </span>
                              </td>
                              <td className="px-5 py-3 text-gray-500 text-xs">
                                {new Date(user.created_at).toLocaleDateString()}
                              </td>
                              <td className="px-5 py-3 text-right">
                                <button
                                  onClick={() => handleRoleChange(user.id, user.role === 'admin' ? 'candidate' : 'admin')}
                                  className="text-xs text-primary-400 hover:text-primary-300 px-3 py-1 rounded-lg hover:bg-primary-500/10 transition-colors"
                                >
                                  {user.role === 'admin' ? 'Demote' : 'Make Admin'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Questions tab */}
              {tab === 'questions' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex justify-end">
                    <button onClick={() => setShowAddQuestion(true)} className="btn-primary text-sm flex items-center gap-2">
                      <Plus size={16} /> Add Question
                    </button>
                  </div>

                  <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/5 text-gray-400 text-xs uppercase tracking-wider">
                            <th className="text-left px-5 py-3">Question</th>
                            <th className="text-left px-5 py-3">Topic</th>
                            <th className="text-left px-5 py-3">Difficulty</th>
                            <th className="text-left px-5 py-3">Role</th>
                            <th className="text-right px-5 py-3">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {questions.map(q => (
                            <tr key={q.id} className="hover:bg-white/3 transition-colors">
                              <td className="px-5 py-3 max-w-xs">
                                <p className="text-gray-300 text-sm truncate">{q.text}</p>
                              </td>
                              <td className="px-5 py-3">
                                <span className="tag bg-primary-500/10 text-primary-400 border border-primary-500/20">{q.topic}</span>
                              </td>
                              <td className="px-5 py-3">
                                <span className={`tag ${q.difficulty === 'easy' ? 'tag-easy' : q.difficulty === 'medium' ? 'tag-medium' : 'tag-hard'}`}>
                                  {q.difficulty}
                                </span>
                              </td>
                              <td className="px-5 py-3 text-gray-400 text-xs">{q.role}</td>
                              <td className="px-5 py-3 text-right">
                                <button
                                  onClick={() => handleDeleteQuestion(q.id)}
                                  className="text-rose-400 hover:text-rose-300 p-2 rounded-lg hover:bg-rose-500/10 transition-colors"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

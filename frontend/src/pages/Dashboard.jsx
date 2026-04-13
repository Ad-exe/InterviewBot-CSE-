import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { interviewAPI } from '../services/api';
import {
  Play, Trophy, Target, Clock, TrendingUp, Plus, Menu,
  ChevronRight, Flame, BarChart2, BarChart3, Star, Code2, Video
} from 'lucide-react';
import toast from 'react-hot-toast';

function StatCard({ icon, label, value, sub, accent = false }) {
  return (
    <div className={`card p-5 ${accent ? 'border-l-4 border-l-amber-500' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sand-500 text-xs font-medium uppercase tracking-wide mb-1">{label}</p>
          <p className="text-2xl font-bold text-ink-800">{value}</p>
          {sub && <p className="text-xs text-sand-400 mt-1">{sub}</p>}
        </div>
        <div className="w-10 h-10 bg-ivory-200 border border-sand-200 rounded-xl flex items-center justify-center text-ink-600">
          {icon}
        </div>
      </div>
    </div>
  );
}

function ScoreBadge({ score }) {
  if (score >= 80) return <span className="badge badge-success">{score}%</span>;
  if (score >= 60) return <span className="badge badge-warning">{score}%</span>;
  return <span className="badge badge-danger">{score}%</span>;
}

const DIFF_CLASS = { easy: 'tag-easy', medium: 'tag-medium', hard: 'tag-hard' };

const QUICK_ACTIONS = [
  { icon: <Play size={20} />,  title: 'Text Interview',    desc: 'Classic Q&A with AI feedback',         route: '/interview?mode=text'  },
  { icon: <span className="text-xl">🎙️</span>, title: 'Voice Interview', desc: 'Speak your answers naturally', route: '/interview?mode=voice' },
  { icon: <Video size={20} />, title: 'Video + Face Analysis', desc: 'AI interviewer + expression coaching', route: '/interview?mode=video' },
  { icon: <Code2 size={20} />, title: 'Coding Challenge',   desc: 'Monaco editor + sandbox runner',        route: '/coding'               },
];

export default function Dashboard() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [analytics, setAnalytics]     = useState(null);
  const [sessions, setSessions]       = useState([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    Promise.all([interviewAPI.getAnalytics(), interviewAPI.getSessions({ per_page: 5 })])
      .then(([a, s]) => { setAnalytics(a.data); setSessions(s.data.sessions); })
      .catch(() => toast.error('Could not load dashboard data'))
      .finally(() => setLoading(false));
  }, []);

  const radarData = analytics?.topics_breakdown
    ? Object.entries(analytics.topics_breakdown).map(([subject, value]) => ({ subject, value }))
    : [];

  const greeting = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening';

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-sand-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-sand-400 hover:text-ink-700">
                <Menu size={20} />
              </button>
              <div>
                <h1 className="text-lg font-bold text-ink-800">
                  Good {greeting}, {user?.name?.split(' ')[0]}! 👋
                </h1>
                <p className="text-sand-400 text-xs">Here's your interview progress</p>
              </div>
            </div>
            <button onClick={() => navigate('/interview')} className="btn-primary flex items-center gap-2 text-sm py-2">
              <Plus size={15} /> New Interview
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 space-y-6 max-w-6xl w-full mx-auto">
          {loading ? (
            <div className="flex items-center justify-center py-24">
              <div className="spinner w-10 h-10" />
            </div>
          ) : (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={<Trophy size={18} />} label="Total Interviews" value={analytics?.total_interviews ?? 0} sub="All time" />
                <StatCard icon={<Target size={18} />} label="Avg. Score" value={`${analytics?.average_score ?? 0}%`} sub={analytics?.average_score >= 70 ? '🔥 Great progress!' : 'Keep going!'} accent />
                <StatCard icon={<Star size={18} />}   label="Best Score"  value={`${analytics?.best_score ?? 0}%`}    sub="Personal record" />
                <StatCard icon={<Flame size={18} />}  label="Latest"      value={`${analytics?.latest_score ?? 0}%`}  sub="Most recent" />
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                {/* Line chart */}
                <div className="xl:col-span-2 card p-6">
                  <h2 className="text-sm font-semibold text-ink-700 mb-5 flex items-center gap-2">
                    <TrendingUp size={15} className="text-amber-500" /> Score Trend
                  </h2>
                  {analytics?.score_trend?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={analytics.score_trend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                        <XAxis dataKey="date" stroke="#A89680" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 100]} stroke="#A89680" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{ background: '#fff', border: '1px solid #E8DFD0', borderRadius: 10 }}
                          labelStyle={{ color: '#201E1B', fontWeight: 600 }}
                          itemStyle={{ color: '#C09238' }}
                        />
                        <Line
                          type="monotone" dataKey="score"
                          stroke="#C09238" strokeWidth={2.5}
                          dot={{ fill: '#C09238', r: 4 }}
                          activeDot={{ r: 6, fill: '#A57A28' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-44 text-sand-400">
                      <BarChart3 size={36} className="mb-3 opacity-30" />
                      <p className="text-sm">Complete interviews to see your trend</p>
                    </div>
                  )}
                </div>

                {/* Radar chart */}
                <div className="card p-6">
                  <h2 className="text-sm font-semibold text-ink-700 mb-5 flex items-center gap-2">
                    <BarChart2 size={15} className="text-amber-500" /> Topic Performance
                  </h2>
                  {radarData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <RadarChart data={radarData}>
                        <PolarGrid stroke="rgba(0,0,0,0.08)" />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#A89680' }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9, fill: '#C2B5A3' }} />
                        <Radar name="Score" dataKey="value" stroke="#C09238" fill="#C09238" fillOpacity={0.2} />
                      </RadarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-44 text-sand-400">
                      <Target size={36} className="mb-3 opacity-30" />
                      <p className="text-xs text-center">Answer across topics to see breakdown</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Recent sessions */}
              <div className="card p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-sm font-semibold text-ink-700 flex items-center gap-2">
                    <Clock size={15} className="text-amber-500" /> Recent Interviews
                  </h2>
                </div>

                {sessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-sand-400">
                    <Play size={40} className="mb-4 opacity-25" />
                    <p className="text-ink-600 font-medium mb-1">No interviews yet</p>
                    <p className="text-sm text-sand-400 mb-5">Start your first AI-powered practice session</p>
                    <button onClick={() => navigate('/interview')} className="btn-primary text-sm py-2 px-6">
                      Start First Interview
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {sessions.map((s, i) => (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        onClick={() => navigate(`/results/${s.id}`)}
                        className="flex items-center justify-between p-4 bg-ivory-100 hover:bg-ivory-200
                                   rounded-xl cursor-pointer transition-all group border border-sand-200 hover:border-sand-300"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 bg-white border border-sand-200 rounded-xl flex items-center justify-center text-ink-600 shrink-0">
                            <Play size={14} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-ink-800 font-medium text-sm truncate">{s.job_role}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={`tag ${DIFF_CLASS[s.difficulty] || 'tag-medium'}`}>{s.difficulty}</span>
                              <span className="text-sand-400 text-xs">{s.topic || 'All topics'}</span>
                              <span className="text-sand-300 text-xs">·</span>
                              <span className="text-sand-400 text-xs">{s.num_questions}Q</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <ScoreBadge score={s.percentage_score} />
                          <ChevronRight size={14} className="text-sand-300 group-hover:text-sand-500 transition-colors" />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {QUICK_ACTIONS.map(item => (
                  <button
                    key={item.title}
                    onClick={() => navigate(item.route)}
                    className="card-hover p-5 text-left group"
                  >
                    <div className="w-10 h-10 bg-ink-800 group-hover:bg-amber-500 rounded-xl flex items-center justify-center text-white mb-4 transition-colors duration-300">
                      {item.icon}
                    </div>
                    <h3 className="font-semibold text-ink-800 text-sm mb-1">{item.title}</h3>
                    <p className="text-sand-500 text-xs leading-relaxed">{item.desc}</p>
                  </button>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

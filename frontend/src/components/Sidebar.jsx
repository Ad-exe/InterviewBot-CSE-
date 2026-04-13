import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
  BrainCircuit, LayoutDashboard, Play, Code2,
  ShieldCheck, LogOut, ChevronRight, X
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', icon: <LayoutDashboard size={17} />, label: 'Dashboard' },
  { to: '/interview',  icon: <Play size={17} />,            label: 'Practice Interview' },
  { to: '/coding',     icon: <Code2 size={17} />,           label: 'Coding Challenge' },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  const Content = () => (
    <div className="flex flex-col h-full bg-white">
      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-sand-200">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-ink-800 rounded-lg flex items-center justify-center">
            <BrainCircuit size={16} className="text-white" />
          </div>
          <span className="font-bold text-ink-800">
            InterviewBot <span className="text-amber-500">AI</span>
          </span>
        </div>
        {onClose && (
          <button onClick={onClose} className="lg:hidden text-sand-400 hover:text-ink-700 transition-colors">
            <X size={18} />
          </button>
        )}
      </div>

      {/* User info */}
      <div className="mx-4 my-4 p-3 bg-ivory-100 border border-sand-200 rounded-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-ink-800 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-ink-800 font-semibold text-sm truncate">{user?.name}</p>
            <p className="text-sand-400 text-xs truncate">{user?.email}</p>
          </div>
          {user?.role === 'admin' && (
            <ShieldCheck size={14} className="text-amber-500 shrink-0" />
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-0.5">
        <p className="text-xs text-sand-400 uppercase tracking-wider font-semibold px-3 pb-2">Menu</p>
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) => isActive ? 'nav-item-active flex' : 'nav-item flex'}
          >
            {item.icon}
            <span>{item.label}</span>
            <ChevronRight size={13} className="ml-auto opacity-40" />
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <>
            <p className="text-xs text-sand-400 uppercase tracking-wider font-semibold px-3 pt-5 pb-2">Admin</p>
            <NavLink
              to="/admin"
              onClick={onClose}
              className={({ isActive }) => isActive ? 'nav-item-active flex' : 'nav-item flex'}
            >
              <ShieldCheck size={17} />
              <span>Admin Panel</span>
              <ChevronRight size={13} className="ml-auto opacity-40" />
            </NavLink>
          </>
        )}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-sand-200">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-danger-600 text-sm font-medium
                     hover:bg-danger-50 transition-colors"
        >
          <LogOut size={17} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="hidden lg:flex flex-col w-60 h-screen sticky top-0 border-r border-sand-200">
        <Content />
      </aside>

      {/* Mobile */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden"
              onClick={onClose}
            />
            <motion.aside
              initial={{ x: -264 }} animate={{ x: 0 }} exit={{ x: -264 }}
              transition={{ type: 'spring', damping: 26, stiffness: 220 }}
              className="fixed left-0 top-0 h-full w-64 border-r border-sand-200 z-50 lg:hidden"
            >
              <Content />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * InterviewerAvatar — Animated AI interviewer displayed during the interview session.
 * States: 'idle' | 'speaking' | 'listening' | 'thinking'
 */
import { motion, AnimatePresence } from 'framer-motion';

/* ── Speaking audio wave ─────────────────────────────────── */
function AudioWave({ color = '#C09238' }) {
  return (
    <div className="flex items-center gap-0.5" style={{ color }}>
      {[...Array(7)].map((_, i) => (
        <div key={i} className="wave-bar" style={{ color }} />
      ))}
    </div>
  );
}

/* ── Thinking dots ───────────────────────────────────────── */
function ThinkingDots() {
  return (
    <div className="flex items-center gap-1.5">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-sand-400"
          animate={{ scale: [0.6, 1, 0.6], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.4, delay: i * 0.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

/* ── Professional SVG Avatar (gender-neutral) ────────────── */
function AvatarFace({ state }) {
  const speaking = state === 'speaking';
  const thinking = state === 'thinking';

  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Background circle */}
      <circle cx="60" cy="60" r="60" fill="#F5F0E8" />

      {/* Shirt / collar */}
      <ellipse cx="60" cy="108" rx="36" ry="20" fill="#2D2D2D" />
      <path d="M44 96 L60 104 L76 96 L80 120 H40 Z" fill="#363330" />

      {/* Neck */}
      <rect x="52" y="88" width="16" height="14" rx="4" fill="#D4B896" />

      {/* Head */}
      <ellipse cx="60" cy="62" rx="28" ry="30" fill="#E8C9A0" />

      {/* Hair */}
      <path d="M33 52 Q36 30 60 28 Q84 30 87 52 Q80 38 60 36 Q40 38 33 52 Z" fill="#2D2D2D" />

      {/* Ears */}
      <ellipse cx="32" cy="64" rx="5" ry="7" fill="#E0BD90" />
      <ellipse cx="88" cy="64" rx="5" ry="7" fill="#E0BD90" />

      {/* Eyes */}
      <g>
        {/* Left eye */}
        <ellipse cx="48" cy="63" rx="6" ry="6" fill="white" />
        <motion.ellipse
          cx="48" cy="63" rx="6" ry={(thinking || state === 'idle') ? 6 : 4}
          fill="white"
          animate={{ ry: [6, 0.3, 6] }}
          transition={{ duration: 3, delay: 1, repeat: Infinity, ease: 'easeInOut', times: [0, 0.5, 1] }}
        />
        <circle cx="49" cy="63" r="3.5" fill="#2D2D2D" />
        <circle cx="50" cy="61.5" r="1.2" fill="white" opacity="0.8" />
      </g>
      <g>
        {/* Right eye */}
        <ellipse cx="72" cy="63" rx="6" ry="6" fill="white" />
        <motion.ellipse
          cx="72" cy="63" rx="6" ry={6}
          fill="white"
          animate={{ ry: [6, 0.3, 6] }}
          transition={{ duration: 3, delay: 1.1, repeat: Infinity, ease: 'easeInOut', times: [0, 0.5, 1] }}
        />
        <circle cx="73" cy="63" r="3.5" fill="#2D2D2D" />
        <circle cx="74" cy="61.5" r="1.2" fill="white" opacity="0.8" />
      </g>

      {/* Eyebrows */}
      <path
        d={thinking ? "M41 55 Q47 52 54 54" : "M41 56 Q47 54 54 56"}
        stroke="#2D2D2D" strokeWidth="2.5" strokeLinecap="round"
        style={{ transition: 'all 0.3s ease' }}
      />
      <path
        d={thinking ? "M66 54 Q73 52 79 55" : "M66 56 Q73 54 79 56"}
        stroke="#2D2D2D" strokeWidth="2.5" strokeLinecap="round"
        style={{ transition: 'all 0.3s ease' }}
      />

      {/* Nose */}
      <path d="M57 68 Q60 74 63 68" stroke="#C4956A" strokeWidth="1.5" strokeLinecap="round" fill="none" />

      {/* Mouth */}
      {speaking ? (
        <motion.ellipse
          cx="60" cy="80"
          rx="7"
          animate={{ ry: [2, 5, 2, 4, 1.5] }}
          transition={{ duration: 0.5, repeat: Infinity, ease: 'easeInOut' }}
          fill="#5C3A1E"
        />
      ) : (
        <path
          d={state === 'listening' ? "M53 79 Q60 83 67 79" : "M53 79 Q60 81 67 79"}
          stroke="#5C3A1E" strokeWidth="2" strokeLinecap="round" fill="none"
        />
      )}

      {/* Glasses (optional, adds professionalism) */}
      <rect x="40" y="58" width="16" height="10" rx="5" fill="none" stroke="#2D2D2D" strokeWidth="1.5" opacity="0.6" />
      <rect x="64" y="58" width="16" height="10" rx="5" fill="none" stroke="#2D2D2D" strokeWidth="1.5" opacity="0.6" />
      <path d="M56 63 H64" stroke="#2D2D2D" strokeWidth="1.5" opacity="0.6" />
    </svg>
  );
}

/* ── Main component ──────────────────────────────────────── */
const STATE_CONFIG = {
  idle: {
    label: 'Ready',
    labelColor: 'text-sand-500',
    dotColor: 'bg-sand-400',
    ringClass: '',
    description: 'Waiting to start...',
  },
  speaking: {
    label: 'Speaking',
    labelColor: 'text-amber-600',
    dotColor: 'bg-amber-500',
    ringClass: 'avatar-ring-speaking',
    description: 'Asking the question...',
  },
  listening: {
    label: 'Listening',
    labelColor: 'text-success-600',
    dotColor: 'bg-success-500',
    ringClass: 'avatar-ring-listening',
    description: 'Analysing your answer...',
  },
  thinking: {
    label: 'Thinking',
    labelColor: 'text-ink-500',
    dotColor: 'bg-ink-400',
    ringClass: 'avatar-ring-thinking',
    description: 'Processing...',
  },
};

export default function InterviewerAvatar({
  state = 'idle',
  name = 'Alex',
  title = 'AI Interviewer',
}) {
  const cfg = STATE_CONFIG[state] || STATE_CONFIG.idle;

  return (
    <div className="flex flex-col items-center select-none">
      {/* Avatar circle */}
      <div
        className={`relative w-36 h-36 rounded-full transition-all duration-500 ${cfg.ringClass}`}
      >
        <motion.div
          className="w-full h-full rounded-full overflow-hidden"
          animate={state === 'listening' ? { rotateX: [0, 5, -3, 0] } : {}}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <AvatarFace state={state} />
        </motion.div>

        {/* Speaking wave overlay — bottom of avatar */}
        <AnimatePresence>
          {state === 'speaking' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="absolute -bottom-7 left-1/2 -translate-x-1/2"
            >
              <AudioWave color="#C09238" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Thinking dots below avatar */}
      <div className="mt-9 h-6 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {state === 'thinking' ? (
            <motion.div key="dots" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ThinkingDots />
            </motion.div>
          ) : (
            <motion.div
              key={state}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <span className={`w-2 h-2 rounded-full animate-pulse-soft ${cfg.dotColor}`} />
              <span className={`text-sm font-medium ${cfg.labelColor}`}>{cfg.label}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Name + title */}
      <div className="text-center mt-3">
        <p className="font-semibold text-ink-800 text-base">{name}</p>
        <p className="text-sand-500 text-xs mt-0.5">{title}</p>
      </div>

      {/* Description pill */}
      <div className="mt-3 px-3 py-1 bg-sand-100 border border-sand-200 rounded-full">
        <p className="text-xs text-ink-500">{cfg.description}</p>
      </div>
    </div>
  );
}

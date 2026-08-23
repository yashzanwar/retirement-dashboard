import { motion } from 'framer-motion';
import { useCountUp } from '../hooks/useCountUp';
import { CRORE } from '../format';
import type { SolverResult } from '../model/solver';

export function PowerAgeHero({ result }: { result: SolverResult }) {
  const feasible = result.earliestAge !== null;
  const age = useCountUp(feasible ? result.earliestAge! : 0, 1400);
  const corpusCr = useCountUp(feasible ? result.corpusAtRetirement / CRORE : 0, 1600, 1);
  const baseAge = result.rows[0]?.age ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-400 via-sky-500 to-cyan-600 p-8 text-white shadow-2xl"
    >
      <motion.div
        className="pointer-events-none absolute -right-10 -top-10 text-[180px] opacity-15"
        animate={{ y: [0, -12, 0] }}
        transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
      >
        🏖️
      </motion.div>

      <div className="text-sm font-medium uppercase tracking-widest text-sky-100">Your Power Age</div>

      {feasible ? (
        <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <motion.span
            className="text-7xl font-extrabold tabular-nums"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.15 }}
          >
            {Math.round(age)}
          </motion.span>
          <motion.span
            className="text-4xl font-bold text-yellow-300"
            initial={{ opacity: 0, rotate: -20 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={{ delay: 0.5 }}
          >
            ⚡
          </motion.span>
          <motion.span
            className="text-4xl font-bold tabular-nums"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            {corpusCr.toFixed(1)} Cr
          </motion.span>
        </div>
      ) : (
        <div className="mt-2 text-3xl font-bold">
          Not feasible yet — tweak the plan to get there 💪
        </div>
      )}

      {feasible ? (
        <motion.div
          className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-sky-100"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <span>{result.earliestAge! - baseAge} years of work left</span>
          <span>·</span>
          <span>investable corpus at retirement</span>
          <span>·</span>
          <span>
            left at {result.rows[result.rows.length - 1]?.age ?? 90}: {((result.leftoverAtEnd ?? 0) / CRORE).toFixed(1)} Cr
          </span>
        </motion.div>
      ) : null}

      {result.leanAge !== null && result.earliestAge !== null && result.leanAge < result.earliestAge ? (
        <motion.div
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-yellow-300/40 bg-white/10 px-4 py-2 text-sm text-yellow-100"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
        >
          🔥 Lean FIRE: retire at <strong>{result.leanAge}</strong> if you spend down to ~₹0 by {result.rows[result.rows.length - 1]?.age ?? 90} (no safety margin)
        </motion.div>
      ) : null}
    </motion.div>
  );
}

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../lib/utils.js';

const TONES = {
  success: {
    box: 'bg-lime',
    icon: CheckCircle2,
  },
  error: {
    box: 'bg-crimson',
    icon: AlertTriangle,
  },
  info: {
    box: 'bg-paper',
    icon: Info,
  },
};

/**
 * Small aria-live notification. Deliberately no progress bar — the toast just
 * appears, waits, and leaves via framer-motion.
 */
export default function Toast({ toast, onDismiss, duration = 2800 }) {
  const activeId = toast?.id ?? null;

  useEffect(() => {
    if (activeId === null) return undefined;
    const timer = window.setTimeout(() => onDismiss?.(activeId), duration);
    return () => window.clearTimeout(timer);
  }, [activeId, duration, onDismiss]);

  const tone = TONES[toast?.tone] || TONES.info;
  const Icon = tone.icon;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[max(5.5rem,env(safe-area-inset-bottom,0px))] z-[70] flex justify-center px-3 sm:bottom-6"
      aria-live="polite"
      aria-atomic="true"
      role="status"
    >
      <AnimatePresence initial={false}>
        {toast ? (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
            className={cn(
              'pointer-events-auto flex w-full max-w-sm items-start gap-2.5 border-[3px] border-black px-3 py-2.5',
              'text-ink shadow-[5px_5px_0_#000]',
              tone.box,
            )}
          >
            <Icon className="mt-0.5 shrink-0" size={17} strokeWidth={3} aria-hidden="true" />
            <p className="min-w-0 flex-1 text-[11px] font-extrabold uppercase leading-snug tracking-wide">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              className="-mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center border-2 border-black bg-paper/80 transition-transform duration-75 hover:-translate-y-[1px] active:translate-y-[1px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-black"
              aria-label="Dismiss notification"
            >
              <X size={13} strokeWidth={3.5} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

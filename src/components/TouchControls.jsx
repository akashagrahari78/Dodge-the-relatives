import { useEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';

/**
 * Touch-only helper: a chunky bottom-right duck thumb button. Pointer capture
 * keeps the hold alive if the thumb slides off the button; release always ends
 * the duck. Auto-pause on tab blur is owned by useGameEngine.
 */
export default function TouchControls({ onDuckStart, onDuckEnd }) {
  const activePointerRef = useRef(null);

  useEffect(
    () => () => {
      activePointerRef.current = null;
      onDuckEnd?.();
    },
    [onDuckEnd],
  );

  const handlePointerDown = (event) => {
    event.preventDefault();
    if (activePointerRef.current !== null) return;
    activePointerRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort; pointerup on the button still releases.
    }
    event.currentTarget.dataset.pressed = 'true';
    onDuckStart?.();
  };

  const handleRelease = (event) => {
    if (activePointerRef.current !== null && event.pointerId !== activePointerRef.current) {
      return;
    }
    activePointerRef.current = null;
    if (event.currentTarget?.dataset) event.currentTarget.dataset.pressed = 'false';
    onDuckEnd?.();
  };

  return (
    <>
      <p className="touch-hint pointer-events-none fixed bottom-[max(0.9rem,env(safe-area-inset-bottom,0px))] left-[max(0.75rem,env(safe-area-inset-left,0px))] z-20 border-2 border-black bg-paper/95 px-2 py-1.5 text-[9px] font-extrabold uppercase leading-none tracking-wide shadow-[2px_2px_0_#000]">
        Tap = jump · Swipe down = duck
      </p>
      <button
        type="button"
        aria-label="Hold to duck under high questions"
        className="duck-button fixed z-20 min-h-[76px] min-w-[92px] touch-none select-none flex-col items-center justify-center gap-1 border-[3px] border-black bg-crimson px-4 py-3 text-[13px] font-extrabold uppercase leading-none tracking-wider text-ink shadow-[4px_4px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none data-[pressed=true]:translate-x-[2px] data-[pressed=true]:translate-y-[2px] data-[pressed=true]:bg-lime data-[pressed=true]:shadow-none"
        style={{
          right: 'max(1rem, env(safe-area-inset-right, 0px))',
          bottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handleRelease}
        onPointerCancel={handleRelease}
        onLostPointerCapture={handleRelease}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span>Duck</span>
        <ArrowDown size={18} strokeWidth={3.5} />
      </button>
    </>
  );
}

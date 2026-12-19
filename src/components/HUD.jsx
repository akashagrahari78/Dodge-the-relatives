import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Pause, PhoneCall, Volume2, VolumeX } from 'lucide-react';
import { formatScore } from '../lib/format.js';

function setText(element, text) {
  if (element && element.textContent !== text) element.textContent = text;
}

function formatHudTime(snapshot) {
  return snapshot.overtime
    ? `${snapshot.time.toFixed(1)}s`
    : `${Math.min(snapshot.time, 30).toFixed(1)}s / 30s`;
}

/**
 * Imperative HUD. React owns the structure once; the engine's 80ms snapshots
 * mutate textContent / transforms directly through the forwarded handle so the
 * game never re-renders 12 times a second.
 */
const HUD = forwardRef(function HUD(
  { visible = false, bestScore = 0, muted = false, onToggleMute, onPause },
  ref,
) {
  const scoreRef = useRef(null);
  const bestElRef = useRef(null);
  const timeBoxRef = useRef(null);
  const timeLabelRef = useRef(null);
  const timeValueRef = useRef(null);
  const multBadgeRef = useRef(null);
  const progressFillRef = useRef(null);
  const shieldChipRef = useRef(null);
  const shieldTimeRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      update(snapshot) {
        if (!snapshot) return;

        setText(scoreRef.current, formatScore(snapshot.score));
        setText(timeLabelRef.current, snapshot.overtime ? 'OVERTIME' : 'TIME');
        setText(timeValueRef.current, formatHudTime(snapshot));

        if (multBadgeRef.current) {
          const display = snapshot.overtime ? 'inline-flex' : 'none';
          if (multBadgeRef.current.style.display !== display) {
            multBadgeRef.current.style.display = display;
          }
        }

        if (timeBoxRef.current) {
          const overtimeFlag = snapshot.overtime ? 'true' : 'false';
          if (timeBoxRef.current.dataset.overtime !== overtimeFlag) {
            timeBoxRef.current.dataset.overtime = overtimeFlag;
          }
        }

        if (progressFillRef.current) {
          progressFillRef.current.style.transform = `scaleX(${Math.max(
            0,
            Math.min(1, Number(snapshot.progress) || 0),
          )})`;
          const overtimeFlag = snapshot.overtime ? 'true' : 'false';
          if (progressFillRef.current.dataset.overtime !== overtimeFlag) {
            progressFillRef.current.dataset.overtime = overtimeFlag;
          }
        }

        if (shieldChipRef.current) {
          const display = snapshot.shield > 0 ? 'inline-flex' : 'none';
          if (shieldChipRef.current.style.display !== display) {
            shieldChipRef.current.style.display = display;
          }
        }
        if (shieldTimeRef.current && snapshot.shield > 0) {
          setText(shieldTimeRef.current, `${snapshot.shield.toFixed(1)}s`);
        }
      },
    }),
    [],
  );

  useEffect(() => {
    setText(bestElRef.current, bestScore > 0 ? formatScore(bestScore) : '—');
  }, [bestScore]);

  return (
    <div
      className={`hud-safe pointer-events-none fixed inset-x-0 top-0 z-20 flex justify-center px-2 transition-opacity duration-150 ${
        visible ? 'visible opacity-100' : 'invisible opacity-0'
      }`}
      aria-hidden={!visible}
    >
      <div className="w-full max-w-2xl">
        <div className="flex items-stretch gap-1.5 sm:gap-2">
          {/* Score */}
          <div className="flex min-w-0 flex-1 flex-col justify-center border-2 border-black bg-paper px-2 py-1.5 shadow-[2px_2px_0_#000] sm:px-3">
            <span className="text-[9px] font-extrabold uppercase leading-none tracking-[0.14em] opacity-70">
              Score
            </span>
            <span
              ref={scoreRef}
              className="mt-1 text-[15px] font-extrabold leading-none tabular-nums sm:text-lg"
            >
              0
            </span>
          </div>

          {/* Time + overtime badge */}
          <div
            ref={timeBoxRef}
            data-overtime="false"
            className="time-box flex min-w-0 flex-[1.45] flex-col justify-center border-2 border-black bg-paper px-2 py-1.5 shadow-[2px_2px_0_#000] sm:px-3"
          >
            <div className="flex items-center gap-1.5">
              <span
                ref={timeLabelRef}
                className="time-label text-[9px] font-extrabold uppercase leading-none tracking-[0.14em] opacity-80"
              >
                Time
              </span>
              <span
                ref={multBadgeRef}
                style={{ display: 'none' }}
                className="items-center border border-black bg-paper px-1 py-[1px] text-[9px] font-extrabold leading-none"
              >
                2×
              </span>
            </div>
            <span
              ref={timeValueRef}
              className="mt-1 whitespace-nowrap text-[13px] font-extrabold leading-none tabular-nums sm:text-[15px]"
            >
              0.0s / 30s
            </span>
          </div>

          {/* Best */}
          <div className="hidden min-w-0 flex-1 flex-col justify-center border-2 border-black bg-paper px-2 py-1.5 shadow-[2px_2px_0_#000] min-[420px]:flex sm:px-3">
            <span className="text-[9px] font-extrabold uppercase leading-none tracking-[0.14em] opacity-70">
              Best
            </span>
            <span
              ref={bestElRef}
              className="mt-1 text-[15px] font-extrabold leading-none tabular-nums sm:text-lg"
            >
              {bestScore > 0 ? formatScore(bestScore) : '—'}
            </span>
          </div>

          {/* Sound */}
          <button
            type="button"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={muted}
            onClick={onToggleMute}
            className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center border-2 border-black bg-paper shadow-[2px_2px_0_#000] transition-transform duration-75 hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            {muted ? (
              <VolumeX size={18} strokeWidth={3} />
            ) : (
              <Volume2 size={18} strokeWidth={3} />
            )}
          </button>

          {/* Pause */}
          <button
            type="button"
            aria-label="Pause game"
            onClick={onPause}
            className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center border-2 border-black bg-paper shadow-[2px_2px_0_#000] transition-transform duration-75 hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <Pause size={18} strokeWidth={3} />
          </button>
        </div>

        {/* Progress to the 30s cake + shield chip */}
        <div className="mt-1.5 flex items-center gap-2">
          <div className="relative h-3.5 flex-1 overflow-hidden border-2 border-black bg-paper shadow-[2px_2px_0_#000]">
            <div
              ref={progressFillRef}
              data-overtime="false"
              style={{ transform: 'scaleX(0)' }}
              className="progress-fill h-full w-full"
            />
            <span className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[7px] font-extrabold uppercase leading-none tracking-wider text-black/60">
              Cake
            </span>
          </div>

          <div
            ref={shieldChipRef}
            style={{ display: 'none' }}
            className="items-center gap-1 border-2 border-black bg-lime px-2 py-1 text-[10px] font-extrabold uppercase leading-none shadow-[2px_2px_0_#000]"
          >
            <PhoneCall size={12} strokeWidth={3} />
            <span>Fake Call</span>
            <span ref={shieldTimeRef} className="tabular-nums">
              3.5s
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});

HUD.displayName = 'HUD';

export default HUD;

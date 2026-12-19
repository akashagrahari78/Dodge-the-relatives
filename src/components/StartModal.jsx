import { ArrowRight, PhoneCall, Trophy } from 'lucide-react';
import Button from './ui/button.jsx';
import { formatScore, formatSeconds } from '../lib/format.js';

function Keycap({ children }) {
  return (
    <kbd className="inline-flex h-7 min-w-[28px] items-center justify-center border-2 border-black bg-paper px-1.5 text-[11px] font-extrabold leading-none shadow-[2px_2px_0_#000]">
      {children}
    </kbd>
  );
}

function ControlRow({ keys, title, description }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="flex shrink-0 gap-1">{keys}</div>
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold uppercase leading-none">{title}</p>
        <p className="mt-1 text-[10px] font-medium leading-snug opacity-75">{description}</p>
      </div>
    </div>
  );
}

export default function StartModal({ best, onStart, onOpenLeaderboard }) {
  const bestScore = Math.max(0, Number(best?.bestScore) || 0);
  const bestTime = Math.max(0, Number(best?.bestTime) || 0);

  return (
    <div className="overlay-backdrop overlay-safe fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/35">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-title"
        className="card-in relative my-auto w-full max-w-[520px] overflow-hidden border-[3px] border-black bg-paper shadow-[8px_8px_0_#000]"
      >
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-black bg-lime px-3 py-2">
          <span className="text-[9.5px] font-extrabold uppercase leading-tight tracking-[0.11em] sm:text-[10.5px]">
            Dodge the Relatives // Xmas Edition 2026
          </span>
          <span className="shrink-0 border-2 border-black bg-paper px-1.5 py-0.5 text-[9px] font-extrabold leading-none">
            v1.0
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-crimson">
            Christmas party survival run
          </p>
          <h1
            id="start-title"
            className="mt-1.5 text-[30px] font-extrabold uppercase leading-none tracking-[-0.02em] sm:text-[40px]"
          >
            Dodge the{' '}
            <span className="mt-1 inline-block -rotate-1 border-2 border-black bg-lime px-1.5 pb-0.5 shadow-[3px_3px_0_#000]">
              Relatives
            </span>
          </h1>
          <p className="mt-3 text-[12.5px] font-medium leading-relaxed sm:text-[13px]">
            Survive <strong className="font-extrabold">30 seconds</strong> of awkward small
            talk to reach the Plum Cake table. Jump the nosy questions, duck the invasive
            ones, and grab chai for a 3.5s fake-phone-call shield.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5 border-[3px] border-black bg-white p-3 shadow-[4px_4px_0_#000] sm:grid-cols-2">
            <ControlRow
              keys={
                <>
                  <Keycap>SPACE</Keycap>
                  <Keycap>↑</Keycap>
                </>
              }
              title="Jump"
              description="Hold for a higher jump. Clear lime ground bubbles."
            />
            <ControlRow
              keys={
                <>
                  <Keycap>↓</Keycap>
                  <Keycap>S</Keycap>
                </>
              }
              title="Duck"
              description="Slide under crimson overhead bubbles. Jumping never clears them."
            />
            <div className="border-t-2 border-dashed border-black/25 pt-2.5 sm:col-span-2">
              <p className="text-[10px] font-bold uppercase leading-relaxed tracking-wide">
                <span className="mr-1 inline-block border-2 border-black bg-paper px-1.5 py-0.5 font-extrabold shadow-[2px_2px_0_#000]">
                  Touch
                </span>{' '}
                Tap = jump · Hold = higher · Swipe ↓ or hold DUCK = duck
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[9.5px] font-extrabold uppercase leading-none">
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 shadow-[2px_2px_0_#000]">
              <span className="h-2.5 w-2.5 border-2 border-black bg-lime" />
              Ground = jump
            </span>
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 shadow-[2px_2px_0_#000]">
              <span className="h-2.5 w-2.5 border-2 border-black bg-crimson" />
              Overhead = duck
            </span>
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 shadow-[2px_2px_0_#000]">
              <PhoneCall size={11} strokeWidth={3} />
              Chai = 3.5s shield
            </span>
          </div>

          <Button
            type="button"
            autoFocus
            onClick={onStart}
            size="xl"
            className="mt-4 w-full"
          >
            Start Survival
            <ArrowRight size={20} strokeWidth={3} />
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={onOpenLeaderboard}
            size="lg"
            className="mt-2.5 w-full"
          >
            <Trophy size={17} strokeWidth={3} />
            Leaderboard
          </Button>

          <div className="mt-3 flex items-center justify-between gap-2 text-[9.5px] font-bold uppercase tracking-wide opacity-75">
            <span>
              {bestScore > 0
                ? `Your best: ${formatScore(bestScore)} (${formatSeconds(bestTime)})`
                : 'No best yet — set the bar.'}
            </span>
            <span className="hidden sm:inline">Space / Enter to start</span>
          </div>
        </div>
      </section>
    </div>
  );
}

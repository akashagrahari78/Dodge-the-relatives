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
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-h-7 shrink-0 flex-wrap items-center gap-1">{keys}</div>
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
            Survive the Relatives // Xmas Edition 2026
          </span>
          <span className="shrink-0 border-2 border-black bg-paper px-1.5 py-0.5 text-[9px] font-extrabold leading-none">
            v1.0
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-crimson">
            Christmas party survival game
          </p>
          <h1
            id="start-title"
            className="mt-1.5 text-[28px] font-extrabold uppercase leading-none tracking-[-0.02em] sm:text-[36px]"
          >
            Survive the{' '}
            <span className="mt-1 inline-block -rotate-1 border-2 border-black bg-lime px-1.5 pb-0.5 shadow-[3px_3px_0_#000]">
              Relatives
            </span>
          </h1>
          <p className="mt-3 text-[12.5px] font-medium leading-relaxed sm:text-[13px]">
            Survive <strong className="font-extrabold">30 seconds</strong> of awkward family
            questions to reach the Rasgulla &amp; Plum Cake table. Jump over low questions,
            duck under high ones, and grab Chai for a fake phone call shield.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 border-[3px] border-black bg-white p-3 shadow-[4px_4px_0_#000] sm:grid-cols-3">
            <ControlRow
              keys={
                <>
                  <Keycap>SPACE</Keycap>
                  <Keycap>↑</Keycap>
                </>
              }
              title="JUMP"
              description="Tap or press Up/Space to jump over low questions."
            />
            <ControlRow
              keys={
                <>
                  <Keycap>↓</Keycap>
                  <Keycap>S</Keycap>
                </>
              }
              title="DUCK"
              description="Hold Down or tap Duck to slide under high red questions."
            />
            <ControlRow
              keys={
                <Keycap>
                  <PhoneCall size={13} strokeWidth={3} aria-hidden="true" />
                </Keycap>
              }
              title="CHAI SHIELD"
              description="Grab Chai to trigger a 3.5s Fake Phone Call and smash through questions."
            />
            <div className="border-t-2 border-dashed border-black/25 pt-2.5 sm:col-span-3">
              <p className="text-[10px] font-bold uppercase leading-relaxed tracking-wide">
                <span className="mr-1 inline-block border-2 border-black bg-paper px-1.5 py-0.5 font-extrabold shadow-[2px_2px_0_#000]">
                  Touch
                </span>{' '}
                Tap = jump · Hold = higher jump · Swipe down or hold DUCK = duck
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[9.5px] font-extrabold uppercase leading-none">
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 shadow-[2px_2px_0_#000]">
              <span className="h-2.5 w-2.5 border-2 border-black bg-lime" />
              Green = jump over
            </span>
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 shadow-[2px_2px_0_#000]">
              <span className="h-2.5 w-2.5 border-2 border-black bg-crimson" />
              Red = duck under
            </span>
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 shadow-[2px_2px_0_#000]">
              <PhoneCall size={11} strokeWidth={3} />
              Chai = 3.5s fake call shield
            </span>
          </div>

          <Button
            type="button"
            autoFocus
            onClick={onStart}
            size="xl"
            className="mt-4 w-full"
          >
            Start Game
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
            View Leaderboard
          </Button>

          <div className="mt-3 flex items-center justify-between gap-2 text-[9.5px] font-bold uppercase tracking-wide opacity-75">
            <span>
              {bestScore > 0
                ? `Your best: ${formatScore(bestScore)} (${formatSeconds(bestTime)})`
                : 'No best score yet — play your first game!'}
            </span>
            <span className="hidden sm:inline">Press Space or Enter to start</span>
          </div>
        </div>
      </section>
    </div>
  );
}

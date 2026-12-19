import { forwardRef } from 'react';
import { displayNickname, formatScore, formatSeconds } from '../lib/format.js';
import { FONT_STACK } from '../game/constants.js';
import { speakerQuestion } from '../game/quotes.js';

export const SCORECARD_WIDTH = 360;

function TreeMark() {
  return (
    <svg
      width="34"
      height="40"
      viewBox="0 0 34 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <polygon points="17,1 28,15 6,15" fill="#16A34A" stroke="#000" strokeWidth="2.5" />
      <polygon points="17,10 31,26 3,26" fill="#16A34A" stroke="#000" strokeWidth="2.5" />
      <polygon points="17,20 33,36 1,36" fill="#16A34A" stroke="#000" strokeWidth="2.5" />
      <rect x="13" y="36" width="8" height="4" fill="#8C5A2B" stroke="#000" strokeWidth="2" />
      <circle cx="17" cy="6" r="2" fill="#D4FF00" stroke="#000" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Fixed-width, self-contained social scorecard. No external images so
 * html-to-image can serialize it to a crisp 2x PNG in one shot.
 */
const ScoreShareCard = forwardRef(function ScoreShareCard({ result, nickname }, ref) {
  const score = Math.max(0, Number(result?.score) || 0);
  const time = Math.max(0, Number(result?.time) || 0);
  const rankTitle = result?.rankTitle || 'Trapped in the Corner';
  const smashCount = Math.max(0, Math.round(Number(result?.smashCount) || 0));
  const reachedCake = Boolean(result?.reachedCake);
  const fatalQuote = result?.fatalQuote || 'Beta, look how much weight you gained!';
  const fatalSpeaker = result?.fatalSpeaker || 'RELATIVE';
  const lane = result?.lane;
  const safeName = displayNickname(nickname);

  const laneHint =
    lane === 'ground'
      ? 'Should have jumped'
      : lane === 'overhead'
        ? 'Should have ducked'
        : 'Cornered by small talk';

  return (
    <div
      ref={ref}
      className="relative overflow-hidden bg-paper text-ink"
      style={{ width: SCORECARD_WIDTH, fontFamily: FONT_STACK }}
      data-scorecard="true"
    >
      <div className="p-3 pb-4 pr-4">
        <div className="relative border-[3px] border-black bg-paper shadow-[6px_6px_0_#000]">
          {/* Top strip */}
          <div className="flex items-center justify-between gap-2 bg-ink px-3 py-1.5 text-paper">
            <span className="text-[8px] font-extrabold uppercase leading-none tracking-[0.14em]">
              Official Party Survival Scorecard
            </span>
            <span className="border border-paper/70 px-1 py-[1px] text-[7.5px] font-extrabold uppercase leading-none">
              2026
            </span>
          </div>

          {/* Brand header */}
          <div className="flex items-center gap-2.5 border-b-[3px] border-black bg-lime px-3 py-2.5">
            <TreeMark />
            <div className="min-w-0">
              <p className="text-[8px] font-extrabold uppercase leading-none tracking-[0.16em]">
                North Pole // Dodge the Relatives
              </p>
              <p className="mt-1.5 text-[18px] font-extrabold uppercase leading-none tracking-[-0.02em]">
                Party Survival Report
              </p>
            </div>
            <span className="ml-auto shrink-0 border-2 border-black bg-paper px-1.5 py-1 text-[8px] font-extrabold uppercase leading-none shadow-[2px_2px_0_#000]">
              Xmas
            </span>
          </div>

          <div className="flex flex-col gap-2.5 p-3">
            {/* Survivor + rank */}
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[8px] font-extrabold uppercase leading-none tracking-[0.16em] opacity-60">
                  Survivor
                </p>
                <p className="mt-1 truncate text-[13px] font-extrabold uppercase leading-none">
                  {safeName}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[8px] font-extrabold uppercase leading-none tracking-[0.16em] opacity-60">
                  Shield Smashes
                </p>
                <p className="mt-0.5 text-[18px] font-extrabold leading-none tabular-nums">
                  {smashCount}
                </p>
              </div>
            </div>

            <div className="border-2 border-black bg-lime px-2.5 py-2 shadow-[3px_3px_0_#000]">
              <p className="text-[8px] font-extrabold uppercase leading-none tracking-[0.16em] opacity-65">
                Rank Title
              </p>
              <p className="mt-1.5 text-[15px] font-extrabold uppercase leading-[1.05]">
                {rankTitle}
              </p>
            </div>

            {/* Headline numbers */}
            <div className="grid grid-cols-2 gap-2">
              <div className="border-2 border-black bg-white px-2.5 py-2 shadow-[3px_3px_0_#000]">
                <p className="text-[8px] font-extrabold uppercase leading-none tracking-[0.14em] opacity-60">
                  Survival Time
                </p>
                <p className="mt-1.5 text-[25px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
                  {formatSeconds(time)}
                </p>
              </div>
              <div className="border-2 border-black bg-white px-2.5 py-2 shadow-[3px_3px_0_#000]">
                <p className="text-[8px] font-extrabold uppercase leading-none tracking-[0.14em] opacity-60">
                  Final Score
                </p>
                <p className="mt-1.5 text-[25px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
                  {formatScore(score)}
                </p>
              </div>
            </div>

            {/* Fatal question */}
            <div className="border-2 border-black bg-white px-2.5 py-2 shadow-[3px_3px_0_#000]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[8px] font-extrabold uppercase leading-none tracking-[0.16em] text-crimson">
                  Fatal Question
                </p>
                <span className="max-w-[62%] truncate border border-black bg-paper px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase leading-none">
                  {speakerQuestion(fatalSpeaker)}
                </span>
              </div>
              <p className="mt-2 text-[12.5px] font-bold leading-snug">
                &ldquo;{fatalQuote}&rdquo;
              </p>
              <p className="mt-2 text-[8px] font-extrabold uppercase leading-none tracking-[0.12em] opacity-55">
                {laneHint} · {reachedCake ? 'Plum Cake reached' : 'Plum Cake denied'}
              </p>
            </div>
          </div>

          {/* Footer CTA */}
          <div className="flex items-center justify-between gap-3 border-t-[3px] border-black bg-ink px-3 py-2.5 text-paper">
            <div className="min-w-0">
              <p className="text-[9.5px] font-extrabold uppercase leading-tight tracking-[0.04em]">
                Think you can dodge better?
              </p>
              <p className="mt-1 text-[8px] font-bold uppercase leading-none tracking-[0.08em] opacity-70">
                Beat my score · Dodge the Relatives
              </p>
            </div>
            <span className="shrink-0 rotate-[-2deg] border-2 border-black bg-crimson px-2 py-1.5 text-[9px] font-extrabold uppercase leading-none text-ink shadow-[2px_2px_0_#D4FF00]">
              Challenge
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});

ScoreShareCard.displayName = 'ScoreShareCard';

export default ScoreShareCard;

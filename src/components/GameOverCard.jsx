import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Trophy,
} from 'lucide-react';
import Button from './ui/button.jsx';
import Input from './ui/input.jsx';
import ScoreShareCard, { SCORECARD_WIDTH } from './ScoreShareCard.jsx';
import { rankDescriptor } from '../game/physics.js';
import { speakerQuestion } from '../game/quotes.js';
import { getGameOverRoast } from '../game/roasts.js';
import {
  displayNickname,
  formatScore,
  formatSeconds,
  sanitizeNickname,
} from '../lib/format.js';
import {
  buildChallengeMessage,
  copyText,
  downloadScoreCard,
  getShareUrl,
  scoreCardFilename,
} from '../services/shareService.js';

const NICKNAME_MAX_LENGTH = 24;

function StatCell({ label, value, sub, highlight = false }) {
  return (
    <div
      className={`flex min-w-0 flex-col justify-center border-2 border-black px-2 py-1.5 shadow-[2px_2px_0_#000] ${
        highlight ? 'bg-lime' : 'bg-paper'
      }`}
    >
      <span className="text-[9px] font-extrabold uppercase leading-none tracking-[0.1em] opacity-70">
        {label}
      </span>
      <span className="mt-1 truncate text-[15px] font-extrabold leading-none tabular-nums">
        {value}
      </span>
      {sub ? (
        <span className="mt-1 truncate text-[8.5px] font-bold leading-none line-through opacity-60">
          {sub}
        </span>
      ) : null}
    </div>
  );
}

/** Shrinks the fixed-width scorecard to fit narrow modals without changing export size. */
function ScaledPreview({ children }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const [metrics, setMetrics] = useState({ scale: 1, height: 0 });

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return undefined;

    const update = () => {
      const width = outer.clientWidth || SCORECARD_WIDTH;
      const scale = Math.min(1, width / SCORECARD_WIDTH);
      const height = inner.offsetHeight * scale;
      setMetrics((previous) =>
        Math.abs(previous.scale - scale) < 0.001 &&
        Math.abs(previous.height - height) < 0.5
          ? previous
          : { scale, height },
      );
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={outerRef}
      className="relative w-full overflow-hidden"
      style={metrics.height > 0 ? { height: `${metrics.height}px` } : undefined}
    >
      <div
        ref={innerRef}
        style={{
          width: `${SCORECARD_WIDTH}px`,
          transform: `scale(${metrics.scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export default function GameOverCard({
  result,
  armed,
  nickname,
  onNicknameChange,
  onSubmitScore,
  submission,
  onPlayAgain,
  onOpenLeaderboard,
  onToast,
}) {
  const exportRef = useRef(null);
  const manualRef = useRef(null);
  const nicknameRef = useRef(null);
  const [busy, setBusy] = useState(null);
  const [manualCopy, setManualCopy] = useState(null);

  const submitted = Boolean(submission);
  const shareNickname = displayNickname(
    submission?.entry?.name || nickname || result.defaultNickname,
  );
  const isNewBest = Boolean(result.isNewBest);

  useEffect(() => {
    if (!manualCopy) return undefined;
    const frame = window.requestAnimationFrame(() => {
      manualRef.current?.focus();
      manualRef.current?.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [manualCopy]);

  const handleDownload = async () => {
    if (busy) return;
    setBusy('download');
    try {
      await downloadScoreCard(exportRef.current, scoreCardFilename(result));
      onToast?.('Scorecard downloaded — post it in the group chat.', 'success');
    } catch (error) {
      console.error('[ScoreShareCard] export failed', error);
      onToast?.('Could not export the scorecard. Try once more.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleChallenge = async () => {
    if (busy) return;
    setBusy('copy');
    const message = buildChallengeMessage({
      nickname: shareNickname,
      score: result.score,
      time: result.time,
      rankTitle: result.rankTitle,
      smashCount: result.smashCount,
      roast: getGameOverRoast(result),
      fatalQuote: result.fatalQuote,
      fatalSpeaker: result.fatalSpeaker,
      url: getShareUrl(),
    });
    const outcome = await copyText(message);
    setBusy(null);

    if (outcome.ok) {
      setManualCopy(null);
      onToast?.('Challenge copied — paste it in the group chat.', 'success');
    } else {
      setManualCopy(message);
      onToast?.('Clipboard blocked — copy the message manually below.', 'error');
    }
  };

  const selectManualCopy = () => {
    manualRef.current?.focus();
    manualRef.current?.select();
  };

  const handleSubmit = (event) => {
    event?.preventDefault?.();
    if (submitted) return;

    const clean = sanitizeNickname(nickname, NICKNAME_MAX_LENGTH);
    if (!clean) {
      onToast?.('Type a nickname before joining the leaderboard.', 'error');
      nicknameRef.current?.focus();
      return;
    }

    onSubmitScore?.(clean);
  };

  return (
    <div className="overlay-backdrop overlay-safe fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/50">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        className="card-in relative my-auto w-full max-w-[520px] border-[3px] border-black bg-paper shadow-[8px_8px_0_#000]"
      >
        <div className="flex items-center justify-between gap-2 border-b-[3px] border-black bg-crimson px-3 py-2.5">
          <h2
            id="gameover-title"
            className="text-[14px] font-extrabold uppercase leading-none tracking-[0.04em] sm:text-[15px]"
          >
            Game Over // Cornered!
          </h2>
          {isNewBest ? (
            <span className="sticker shrink-0 -rotate-3 border-2 border-black bg-lime px-2 py-1 text-[9.5px] font-extrabold uppercase leading-none shadow-[2px_2px_0_#000]">
              New Best!
            </span>
          ) : null}
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[10px] font-extrabold uppercase leading-relaxed tracking-[0.08em]">
            Cornered at {formatSeconds(result.time)} by{' '}
            {speakerQuestion(result.fatalSpeaker)}:
          </p>
          <div className="relative mt-2 border-[3px] border-black bg-white p-3.5 shadow-[5px_5px_0_#000]">
            <p className="text-[15px] font-bold leading-snug sm:text-base">
              &ldquo;{result.fatalQuote}&rdquo;
            </p>
            <p className="mt-2 text-[9.5px] font-extrabold uppercase tracking-[0.1em] opacity-60">
              {result.fatalSpeaker} ·{' '}
              {result.lane === 'ground' ? 'Should have jumped' : 'Should have ducked'}
            </p>
          </div>

          <div className="mt-4">
            <p className="text-[9.5px] font-extrabold uppercase tracking-[0.16em] opacity-65">
              Your rank
            </p>
            <p className="mt-1 inline-block border-2 border-black bg-lime px-2 py-1 text-[16px] font-extrabold uppercase leading-tight shadow-[3px_3px_0_#000] sm:text-[18px]">
              {result.rankTitle}
            </p>
            <p className="mt-2 text-[11.5px] font-medium leading-relaxed opacity-80">
              {rankDescriptor(result.rankTitle)}
            </p>
            <p className="mt-2 border-l-[3px] border-crimson pl-2 text-[10.5px] font-bold leading-snug">
              <span className="mr-1 font-extrabold uppercase tracking-[0.12em] text-crimson">
                Family verdict:
              </span>
              {getGameOverRoast(result)}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-2">
            <StatCell label="Time" value={formatSeconds(result.time)} />
            <StatCell
              label="Score"
              value={formatScore(result.score)}
              highlight={isNewBest}
            />
            <StatCell label="Smashes" value={String(result.smashCount)} />
            <StatCell
              label="Best"
              value={formatScore(result.bestScore)}
              sub={
                isNewBest && result.previousBest > 0
                  ? `was ${formatScore(result.previousBest)}`
                  : undefined
              }
            />
          </div>

          {result.reachedCake ? (
            <p className="mt-3 border-2 border-black bg-lime px-2.5 py-2 text-[10px] font-extrabold uppercase leading-snug shadow-[2px_2px_0_#000]">
              You reached the Plum Cake table! Overtime scores 2× — go again?
            </p>
          ) : null}

          <Button
            type="button"
            disabled={!armed}
            onClick={onPlayAgain}
            size="xl"
            className="mt-4 w-full"
          >
            <RotateCcw size={18} strokeWidth={3} />
            Play Again
          </Button>
          <p className="mt-2 text-center text-[9.5px] font-bold uppercase tracking-wide opacity-65">
            {armed
              ? 'Press Space / Enter to restart'
              : 'Give your relatives a second to gloat…'}
          </p>

          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={handleDownload}
              disabled={Boolean(busy)}
              className="w-full px-2.5 text-[13px]"
            >
              {busy === 'download' ? (
                <Loader2 size={16} strokeWidth={3} className="animate-spin" />
              ) : (
                <Download size={16} strokeWidth={3} />
              )}
              {busy === 'download' ? 'Rendering…' : 'Download Scorecard'}
            </Button>
            <Button
              type="button"
              variant="dark"
              size="lg"
              onClick={handleChallenge}
              disabled={Boolean(busy)}
              className="w-full px-2.5 text-[13px]"
            >
              {busy === 'copy' ? (
                <Loader2 size={16} strokeWidth={3} className="animate-spin" />
              ) : (
                <MessageCircle size={16} strokeWidth={3} />
              )}
              {busy === 'copy' ? 'Copying…' : 'Challenge Group Chat'}
            </Button>
          </div>

          {manualCopy ? (
            <div className="mt-2.5 border-[3px] border-black bg-white p-2.5 shadow-[4px_4px_0_#000]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-extrabold uppercase leading-tight tracking-wide text-crimson">
                  Clipboard blocked — copy manually
                </p>
                <Button type="button" variant="secondary" size="sm" onClick={selectManualCopy}>
                  Select All
                </Button>
              </div>
              <textarea
                ref={manualRef}
                readOnly
                rows={6}
                value={manualCopy}
                aria-label="Challenge message to copy manually"
                onFocus={(event) => event.currentTarget.select()}
                className="mt-2 w-full resize-none border-2 border-black bg-paper p-2 font-mono text-[10px] font-medium leading-relaxed text-ink focus:outline-none"
              />
            </div>
          ) : null}

          {/* Live scorecard preview */}
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-[9.5px] font-extrabold uppercase tracking-[0.16em] opacity-65">
                Scorecard preview
              </p>
              <span className="border-2 border-black bg-white px-1.5 py-0.5 text-[8px] font-extrabold uppercase leading-none">
                PNG @ 2×
              </span>
            </div>
            <div className="border-[3px] border-black bg-white p-2 shadow-[4px_4px_0_#000]">
              <ScaledPreview>
                <ScoreShareCard result={result} nickname={shareNickname} />
              </ScaledPreview>
            </div>
          </div>

          {/* Leaderboard submission */}
          <form
            onSubmit={handleSubmit}
            className="mt-4 border-t-2 border-dashed border-black/25 pt-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="leaderboard-nickname"
                className="text-[9.5px] font-extrabold uppercase tracking-[0.16em] opacity-70"
              >
                Leaderboard nickname
              </label>
              <span className="shrink-0 border-2 border-black bg-paper px-1.5 py-0.5 text-[8px] font-extrabold uppercase leading-none">
                Top 10
              </span>
            </div>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <Input
                ref={nicknameRef}
                id="leaderboard-nickname"
                value={nickname}
                onChange={(event) => onNicknameChange?.(event.target.value)}
                maxLength={NICKNAME_MAX_LENGTH}
                placeholder="e.g. Sharma Ji Ka Beta"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck="false"
                disabled={submitted}
                className="h-[50px] flex-1"
              />
              <Button
                type="submit"
                variant={submitted ? 'secondary' : 'primary'}
                size="lg"
                disabled={submitted}
                className="w-full shrink-0 sm:w-auto"
              >
                {submitted ? (
                  <>
                    <Check size={16} strokeWidth={3} />
                    Submitted
                  </>
                ) : (
                  <>
                    <Send size={15} strokeWidth={3} />
                    Submit to Leaderboard
                  </>
                )}
              </Button>
            </div>
            <p className="mt-2 text-[9px] font-bold uppercase leading-relaxed tracking-wide opacity-65">
              {submitted
                ? `On the board as ${submission.entry.name} — #${submission.rank} of ${submission.total}.`
                : 'One submission per run. Saved on this device, seeds included.'}
            </p>
          </form>

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onOpenLeaderboard}
            className="mt-2.5 w-full"
          >
            <Trophy size={15} strokeWidth={3} />
            View Leaderboard
          </Button>
        </div>
      </section>

      {/* Offscreen full-size scorecard used for the 2x PNG export */}
      <div
        className="pointer-events-none fixed left-[-10000px] top-0"
        aria-hidden="true"
      >
        <ScoreShareCard ref={exportRef} result={result} nickname={shareNickname} />
      </div>
    </div>
  );
}

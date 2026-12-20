import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import GameCanvas from './components/GameCanvas.jsx';
import HUD from './components/HUD.jsx';
import StartModal from './components/StartModal.jsx';
import PauseOverlay from './components/PauseOverlay.jsx';
import TouchControls from './components/TouchControls.jsx';
import GameOverCard from './components/GameOverCard.jsx';
import LeaderboardModal from './components/LeaderboardModal.jsx';
import Toast from './components/Toast.jsx';
import { soundEngine } from './game/soundEngine.js';
import {
  getNickname,
  getPersonalBest,
  prefetchLeaderboard,
  saveNickname,
  savePersonalBest,
  submitScore,
} from './services/leaderboardService.js';
import { readString, writeString } from './services/storage.js';
import { randomFunnyNickname } from './lib/funnyNames.js';

const MUTED_KEY = 'dtr:muted:v1';
const RESTART_ARM_MS = 250;

function readMuted() {
  return readString(MUTED_KEY, 'false') === 'true';
}

function writeMuted(muted) {
  writeString(MUTED_KEY, muted ? 'true' : 'false');
}

export default function App() {
  const gameRef = useRef(null);
  const hudRef = useRef(null);

  /* ------------------------------ State ------------------------------- */
  const [best, setBest] = useState(getPersonalBest);
  const [phase, setPhase] = useState('idle');
  const [result, setResult] = useState(null);
  const [muted, setMuted] = useState(readMuted);
  const [armed, setArmed] = useState(false);
  const [nickname, setNickname] = useState(getNickname);
  const [submission, setSubmission] = useState(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardVersion, setLeaderboardVersion] = useState(0);
  const [toast, setToast] = useState(null);

  /* ------------------------------- Refs ------------------------------- */
  const bestRef = useRef(best);
  const armTimerRef = useRef(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    bestRef.current = best;
  }, [best]);

  useEffect(() => {
    soundEngine.setMuted(muted);
    writeMuted(muted);
  }, [muted]);

  // Warm the leaderboard SDK + cache during idle time so opening the board
  // and submitting a score don't pay the cold-start cost.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      prefetchLeaderboard();
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(
    () => () => {
      if (armTimerRef.current) clearTimeout(armTimerRef.current);
    },
    [],
  );

  /* ------------------------------ Toasts ------------------------------ */

  const showToast = useCallback((message, tone = 'success') => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      message,
      tone,
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToast((previous) => (previous && previous.id === id ? null : previous));
  }, []);

  /* --------------------------- Engine callbacks ----------------------- */

  const handleHud = useCallback((snapshot) => {
    hudRef.current?.update(snapshot);
  }, []);

  const handlePhaseChange = useCallback((nextPhase) => {
    setPhase(nextPhase);
    if (nextPhase === 'playing') setLeaderboardOpen(false);
  }, []);

  const handleGameOver = useCallback((rawResult) => {
    const previous = bestRef.current;
    const isNewBest = rawResult.score > previous.bestScore;
    const nextBest = {
      bestScore: Math.max(previous.bestScore, rawResult.score),
      bestTime: Math.max(previous.bestTime, rawResult.time),
    };

    if (
      nextBest.bestScore !== previous.bestScore ||
      nextBest.bestTime !== previous.bestTime
    ) {
      const saved = savePersonalBest(nextBest);
      bestRef.current = saved;
      setBest(saved);
    }

    submittedRef.current = false;
    setSubmission(null);
    const funnyName = randomFunnyNickname();
    setNickname((current) => (String(current || '').trim() ? current : funnyName));
    setResult({
      ...rawResult,
      defaultNickname: funnyName,
      isNewBest,
      previousBest: previous.bestScore,
      bestScore: nextBest.bestScore,
      bestTime: nextBest.bestTime,
    });

    setArmed(false);
    if (armTimerRef.current) clearTimeout(armTimerRef.current);
    armTimerRef.current = setTimeout(() => {
      armTimerRef.current = null;
      setArmed(true);
    }, RESTART_ARM_MS);
  }, []);

  const callbacks = useMemo(
    () => ({
      onHud: handleHud,
      onGameOver: handleGameOver,
      onPhaseChange: handlePhaseChange,
    }),
    [handleHud, handleGameOver, handlePhaseChange],
  );

  /* ------------------------------ Actions ----------------------------- */

  const startRun = useCallback(() => {
    if (armTimerRef.current) {
      clearTimeout(armTimerRef.current);
      armTimerRef.current = null;
    }
    setArmed(false);
    setResult(null);
    setSubmission(null);
    setLeaderboardOpen(false);
    submittedRef.current = false;
    // Unlock audio inside the user gesture before the engine schedules sounds.
    soundEngine.unlock();
    soundEngine.resume();
    gameRef.current?.startRun();
  }, []);

  const pauseRun = useCallback(() => {
    gameRef.current?.pause();
    soundEngine.suspend();
  }, []);

  const resumeRun = useCallback(() => {
    soundEngine.unlock();
    soundEngine.resume();
    gameRef.current?.resume();
  }, []);

  const toggleMute = useCallback((event) => {
    event?.currentTarget?.blur?.();
    soundEngine.unlock();
    setMuted((previous) => !previous);
  }, []);

  const pauseFromHud = useCallback(
    (event) => {
      event?.currentTarget?.blur?.();
      pauseRun();
    },
    [pauseRun],
  );

  const openLeaderboard = useCallback(() => setLeaderboardOpen(true), []);

  /* ---------------------------- Touch duck ---------------------------- */

  const handleDuckStart = useCallback(() => {
    gameRef.current?.getInput()?.setVirtualDuck('touch-duck', true);
  }, []);

  const handleDuckEnd = useCallback(() => {
    gameRef.current?.getInput()?.setVirtualDuck('touch-duck', false);
  }, []);

  useEffect(() => {
    if (phase !== 'playing') {
      gameRef.current?.getInput()?.setVirtualDuck('touch-duck', false);
    }
  }, [phase]);

  /* ------------------------- Leaderboard submit ----------------------- */

  const handleSubmitScore = useCallback(
    async (cleanNickname) => {
      if (!result || submittedRef.current) return;
      submittedRef.current = true;

      try {
        const savedName = saveNickname(cleanNickname);
        if (savedName) setNickname(savedName);

        const outcome = await submitScore({
          name: savedName || cleanNickname,
          score: result.score,
          survivalTime: result.time,
        });

        setSubmission(outcome);
        setLeaderboardVersion((version) => version + 1);

        const rankLabel = outcome.inTopTen
          ? `you are #${outcome.rank} of ${outcome.total}`
          : `you are #${outcome.rank} overall`;
        if (outcome.source === 'supabase') {
          showToast(`Score added to the global leaderboard — ${rankLabel}.`, 'success');
        } else {
          showToast(`Score saved on this device — ${rankLabel}.`, 'info');
        }
      } catch (error) {
        console.error('[Leaderboard] submit failed', error);
        submittedRef.current = false;
        showToast('Could not save your score. Try again.', 'error');
      }
    },
    [result, showToast],
  );

  /* -------------------------- Keyboard shortcuts ---------------------- */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      // Radix Dialog handles its own focus + Escape while the board is open.
      if (leaderboardOpen) return;

      const target = event.target;
      const tag = target?.tagName;
      const interactive =
        tag === 'BUTTON' ||
        tag === 'A' ||
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (event.code === 'Escape') {
        if (phase === 'playing') {
          event.preventDefault();
          pauseRun();
        } else if (phase === 'paused') {
          event.preventDefault();
          resumeRun();
        }
        return;
      }

      if (event.code === 'KeyP' && phase === 'playing' && !interactive) {
        event.preventDefault();
        pauseRun();
        return;
      }

      // Focused buttons/links/inputs handle Space/Enter natively.
      if (interactive) return;

      if (event.code === 'Space' || event.code === 'Enter') {
        if (phase === 'idle') {
          event.preventDefault();
          startRun();
        } else if (phase === 'paused') {
          event.preventDefault();
          resumeRun();
        } else if (phase === 'gameover' && armed && !event.repeat) {
          event.preventDefault();
          startRun();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, armed, startRun, pauseRun, resumeRun, leaderboardOpen]);

  /* ------------------------------- Render ----------------------------- */

  const hudVisible = phase === 'playing' || phase === 'paused' || phase === 'dying';

  return (
    <>
      <main className="relative h-[100dvh] w-full overflow-hidden bg-paper font-mono text-ink">
        <GameCanvas ref={gameRef} callbacks={callbacks} />

        <HUD
          ref={hudRef}
          visible={hudVisible}
          bestScore={best.bestScore}
          muted={muted}
          onToggleMute={toggleMute}
          onPause={pauseFromHud}
        />

        {phase === 'playing' ? (
          <TouchControls onDuckStart={handleDuckStart} onDuckEnd={handleDuckEnd} />
        ) : null}

        {phase === 'idle' ? (
          <StartModal best={best} onStart={startRun} onOpenLeaderboard={openLeaderboard} />
        ) : null}

        {phase === 'paused' ? (
          <PauseOverlay onResume={resumeRun} onRestart={startRun} />
        ) : null}

        {phase === 'gameover' && result ? (
          <GameOverCard
            result={result}
            armed={armed}
            nickname={nickname}
            onNicknameChange={setNickname}
            onSubmitScore={handleSubmitScore}
            submission={submission}
            onPlayAgain={startRun}
            onOpenLeaderboard={openLeaderboard}
            onToast={showToast}
          />
        ) : null}

        <LeaderboardModal
          open={leaderboardOpen}
          onOpenChange={setLeaderboardOpen}
          refreshKey={leaderboardVersion}
          highlightId={submission?.entry?.id ?? null}
        />

        <Toast toast={toast} onDismiss={dismissToast} />
      </main>
      <Analytics />
      <SpeedInsights />
    </>
  );
}

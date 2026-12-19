import { useCallback, useEffect, useMemo, useRef } from 'react';
import { GameEngine } from '../game/engine.js';
import { InputController } from '../game/input.js';
import { soundEngine } from '../game/soundEngine.js';
import { invalidateBubbleLayouts } from '../game/bubbleLayout.js';

/**
 * Owns the imperative game engine for a mounted canvas:
 * creates InputController + GameEngine, keeps them sized to the canvas, wires
 * auto-pause on hidden/blur, and tears everything down cleanly (StrictMode-safe).
 *
 * Callbacks are read through a ref, so passing fresh closures each render never
 * recreates the engine. Per-frame HUD data flows through onHud snapshots instead
 * of React state.
 */
export function useGameEngine({ canvasRef, callbacks, debug = false }) {
  const engineRef = useRef(null);
  const inputRef = useRef(null);
  const callbacksRef = useRef(callbacks || {});
  callbacksRef.current = callbacks || {};

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let cancelled = false;

    const emit = (name, ...args) => {
      const fn = callbacksRef.current?.[name];
      if (typeof fn === 'function') fn(...args);
    };

    const input = new InputController();
    input.attach(canvas);

    const engine = new GameEngine({
      canvas,
      input,
      sound: soundEngine,
      debug,
      callbacks: {
        onHud: (snapshot) => emit('onHud', snapshot),
        onGameOver: (result) => emit('onGameOver', result),
        onOvertime: () => emit('onOvertime'),
        onPhaseChange: (phase) => emit('onPhaseChange', phase),
        onShieldChange: (active) => emit('onShieldChange', active),
      },
    });

    engineRef.current = engine;
    inputRef.current = input;

    /* ----------------------------- sizing ----------------------------- */

    const applyResize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width || window.innerWidth || 1);
      const cssH = Math.max(1, rect.height || window.innerHeight || 1);
      engine.resize(cssW, cssH, window.devicePixelRatio || 1);
    };
    applyResize();

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(applyResize);
      resizeObserver.observe(canvas);
    }
    window.addEventListener('resize', applyResize);
    window.addEventListener('orientationchange', applyResize);
    window.visualViewport?.addEventListener('resize', applyResize);

    /* --------------------------- auto-pause --------------------------- */

    const pauseIfPlaying = () => {
      if (engine.phase === 'playing' && !engine.paused) {
        engine.pause();
        soundEngine.suspend();
      }
    };
    const handleVisibility = () => {
      if (document.hidden) pauseIfPlaying();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', pauseIfPlaying);

    /* --------------------------- font cache --------------------------- */

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) invalidateBubbleLayouts();
        })
        .catch(() => {});
    }

    /* ------------------------- debug + start loop --------------------- */

    let debugEnabled = Boolean(debug);
    try {
      debugEnabled =
        debugEnabled || new URLSearchParams(window.location.search).has('debug');
    } catch {
      // ignore malformed URLs
    }
    if (debugEnabled) window.__ENGINE__ = engine;

    engine.start();

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', pauseIfPlaying);
      window.removeEventListener('resize', applyResize);
      window.removeEventListener('orientationchange', applyResize);
      window.visualViewport?.removeEventListener('resize', applyResize);
      resizeObserver?.disconnect();

      engine.destroy();
      input.detach();

      if (debugEnabled && window.__ENGINE__ === engine) delete window.__ENGINE__;
      if (engineRef.current === engine) engineRef.current = null;
      if (inputRef.current === input) inputRef.current = null;
    };
    // canvasRef is a stable ref object; debug is a static flag.
  }, [canvasRef, debug]);

  const startRun = useCallback(() => {
    engineRef.current?.startRun();
  }, []);

  const pause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const resume = useCallback(() => {
    engineRef.current?.resume();
  }, []);

  const getEngine = useCallback(() => engineRef.current, []);

  const getInput = useCallback(() => inputRef.current, []);

  return useMemo(
    () => ({ startRun, pause, resume, getEngine, getInput }),
    [startRun, pause, resume, getEngine, getInput],
  );
}

export default useGameEngine;

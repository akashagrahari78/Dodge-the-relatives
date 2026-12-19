import { forwardRef, useImperativeHandle, useRef } from 'react';
import { useGameEngine } from '../hooks/useGameEngine.js';

/**
 * Permanent full-viewport canvas layer. The engine runs behind every overlay;
 * App talks to it through the forwarded ref (startRun / pause / resume / getInput).
 */
const GameCanvas = forwardRef(function GameCanvas({ callbacks, debug = false }, ref) {
  const canvasRef = useRef(null);
  const { startRun, pause, resume, getEngine, getInput } = useGameEngine({
    canvasRef,
    callbacks,
    debug,
  });

  useImperativeHandle(
    ref,
    () => ({ startRun, pause, resume, getEngine, getInput }),
    [startRun, pause, resume, getEngine, getInput],
  );

  return (
    <div
      className="fixed inset-0 z-0 h-[100dvh] w-screen select-none overflow-hidden bg-paper"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />
    </div>
  );
});

export default GameCanvas;

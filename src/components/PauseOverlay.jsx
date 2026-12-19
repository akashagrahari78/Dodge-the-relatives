import { Pause, Play, RotateCcw } from 'lucide-react';
import Button from './ui/button.jsx';

export default function PauseOverlay({ onResume, onRestart }) {
  return (
    <div className="overlay-backdrop overlay-safe fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/45">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="card-in my-auto w-full max-w-[380px] border-[3px] border-black bg-paper shadow-[8px_8px_0_#000]"
      >
        <div className="flex items-center gap-2 border-b-[3px] border-black bg-lime px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em]">
          <Pause size={14} strokeWidth={3} />
          Run Paused
        </div>
        <div className="p-4">
          <h2 id="pause-title" className="text-[22px] font-extrabold uppercase leading-[1.02]">
            BRB — relatives are waiting.
          </h2>
          <p className="mt-2 text-[12px] font-medium leading-relaxed opacity-80">
            They froze mid-question. Auto-pause kicks in whenever you switch tabs or blur
            the window, so your run is safe. Resume when you are ready to face the aunties
            again.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Button type="button" autoFocus onClick={onResume} size="lg" className="w-full">
              <Play size={17} strokeWidth={3} />
              Resume Run
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onRestart}
              size="lg"
              className="w-full"
            >
              <RotateCcw size={16} strokeWidth={3} />
              Restart Run
            </Button>
          </div>
          <p className="mt-3 text-center text-[9.5px] font-bold uppercase tracking-wide opacity-65">
            Space / Enter / Esc to resume
          </p>
        </div>
      </section>
    </div>
  );
}

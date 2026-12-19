import { useEffect, useState } from 'react';
import { Crown, Globe, Trophy } from 'lucide-react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from './ui/dialog.jsx';
import Button from './ui/button.jsx';
import {
  getBoardStatus,
  getCachedLeaderboard,
  getPersonalBest,
  refreshLeaderboard,
} from '../services/leaderboardService.js';
import { getRankTitle } from '../game/physics.js';
import { formatScore, formatSeconds } from '../lib/format.js';

const RANK_STYLES = ['bg-lime', 'bg-sun', 'bg-crimson', 'bg-white'];

function LeaderboardRow({ entry, rank, highlighted }) {
  const isTopThree = rank <= 3;
  const rankClass = RANK_STYLES[Math.min(rank - 1, RANK_STYLES.length - 1)];
  const rankTitle = getRankTitle(entry.survivalTime);

  return (
    <li
      className={`flex items-center gap-2 border-2 border-black px-2 py-2 shadow-[2px_2px_0_#000] ${
        highlighted ? 'bg-lime' : 'bg-paper'
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center border-2 border-black text-[12px] font-extrabold leading-none ${
          isTopThree ? rankClass : 'bg-white'
        }`}
      >
        {rank}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {isTopThree ? (
            <Crown size={11} strokeWidth={3} className="shrink-0" aria-hidden="true" />
          ) : null}
          <p className="truncate text-[11.5px] font-extrabold uppercase leading-none">
            {entry.name}
          </p>
          {entry.seed ? (
            <span className="shrink-0 border border-black bg-black/10 px-1 py-[1px] text-[7.5px] font-extrabold uppercase leading-none opacity-60">
              NPC
            </span>
          ) : entry.source === 'local' ? (
            <span className="shrink-0 border border-black bg-lime px-1 py-[1px] text-[7.5px] font-extrabold uppercase leading-none">
              You
            </span>
          ) : (
            <Globe
              size={11}
              strokeWidth={2.5}
              className="shrink-0 opacity-45"
              aria-label="Live"
            />
          )}
        </div>
        <p className="mt-1 truncate text-[8.5px] font-bold uppercase leading-none opacity-60">
          {rankTitle}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-[12.5px] font-extrabold leading-none tabular-nums">
          {formatSeconds(entry.survivalTime)}
        </p>
        <p className="mt-1 text-[8.5px] font-bold uppercase leading-none opacity-60 tabular-nums">
          {formatScore(entry.score)} pts
        </p>
      </div>
    </li>
  );
}

export default function LeaderboardModal({
  open,
  onOpenChange,
  refreshKey = 0,
  highlightId = null,
}) {
  const [entries, setEntries] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    const cached = getCachedLeaderboard(10);

    if (cached) {
      // Paint the cached board immediately, then quietly revalidate.
      setEntries(cached.entries);
      setStatus(cached.source);
      setLoading(false);
    } else {
      setLoading(true);
    }

    refreshLeaderboard(10)
      .then((board) => {
        if (cancelled) return;
        setEntries(board);
        setStatus(getBoardStatus());
      })
      .catch(() => {
        if (cancelled) return;
        if (!cached) {
          setEntries([]);
          setStatus('local');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, refreshKey]);

  const connected = status === 'supabase';
  const best = getPersonalBest();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0" showClose>
        <div className="border-b-[3px] border-black bg-lime px-3 py-2.5 pr-14">
          <div className="flex items-center gap-2">
            <Trophy size={16} strokeWidth={3} aria-hidden="true" />
            <DialogTitle className="text-[13px] font-extrabold uppercase leading-none tracking-[0.08em]">
              Leaderboard // Top 10
            </DialogTitle>
            {status ? (
              <span
                className={`inline-flex items-center gap-1 border-2 border-black px-1.5 py-0.5 text-[8px] font-extrabold uppercase leading-none ${
                  connected ? 'bg-paper' : 'bg-white/70 opacity-70'
                }`}
              >
                {connected ? (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-pine" aria-hidden="true" />
                    Live Global Board
                  </>
                ) : (
                  'Local Board'
                )}
              </span>
            ) : null}
          </div>
          <DialogDescription
            id="leaderboard-desc"
            className="mt-1.5 text-[9px] font-bold uppercase leading-snug tracking-wide opacity-70"
          >
            {connected
              ? 'Live global scores synced from Supabase, plus local legends when the board is thin.'
              : 'Saved on this device. Connect Supabase to go global.'}
          </DialogDescription>
        </div>

        <div className="p-3 sm:p-4">
          {loading ? (
            <p className="border-2 border-dashed border-black/30 px-3 py-6 text-center text-[11px] font-bold uppercase tracking-wide opacity-60">
              Loading scores…
            </p>
          ) : entries.length === 0 ? (
            <p className="border-2 border-dashed border-black/30 px-3 py-6 text-center text-[11px] font-bold uppercase tracking-wide opacity-60">
              No survivors yet. Be the first.
            </p>
          ) : (
            <ol className="flex flex-col gap-1.5">
              {entries.map((entry, index) => (
                <LeaderboardRow
                  key={entry.id}
                  entry={entry}
                  rank={index + 1}
                  highlighted={highlightId === entry.id}
                />
              ))}
            </ol>
          )}

          <div className="mt-3 flex flex-col gap-2 border-t-2 border-dashed border-black/25 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[9px] font-bold uppercase leading-relaxed tracking-wide opacity-65">
              {best.bestScore > 0
                ? `Your best: ${formatScore(best.bestScore)} pts (${formatSeconds(best.bestTime)})`
                : 'Your best: not set yet.'}
            </p>
            <DialogClose asChild>
              <Button type="button" variant="secondary" size="sm" className="w-full sm:w-auto">
                Close Board
              </Button>
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

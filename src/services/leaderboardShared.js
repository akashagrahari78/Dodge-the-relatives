import { sanitizeNickname } from '../lib/format.js';

/** Shared helpers + the canonical leaderboard entry shape used by every adapter. */

export const NAME_MAX_LENGTH = 24;
export const SCORE_MAX = 25000;
export const TIME_MAX = 300;

export function toFiniteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function createId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `run-${crypto.randomUUID()}`;
    }
  } catch {
    // fall through
  }
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Trimmed, single-spaced nickname, 1..24 characters. */
export function sanitizeName(raw) {
  return sanitizeNickname(raw, NAME_MAX_LENGTH);
}

/** Highest score first, then longest survival, then earliest arrival. */
export function compareScoreDesc(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  if (b.survivalTime !== a.survivalTime) return b.survivalTime - a.survivalTime;
  return a.createdAt - b.createdAt;
}

/** Keep each player's best row (case-insensitive name). */
export function dedupeByName(entries) {
  const best = new Map();
  for (const entry of entries) {
    if (!entry || !entry.name) continue;
    const key = entry.name.toLowerCase();
    const existing = best.get(key);
    if (
      !existing ||
      entry.score > existing.score ||
      (entry.score === existing.score && entry.survivalTime > existing.survivalTime)
    ) {
      best.set(key, entry);
    }
  }
  return [...best.values()];
}

export function normalizeSeedEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = sanitizeName(raw.nickname);
  if (!name) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `seed-${name.toLowerCase()}`,
    name,
    score: Math.max(0, Math.round(toFiniteNumber(raw.score))),
    survivalTime: Math.max(0, toFiniteNumber(raw.time)),
    createdAt: toFiniteNumber(raw.createdAt, 0),
    seed: true,
    source: 'seed',
  };
}

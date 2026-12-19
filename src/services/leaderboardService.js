import { localLeaderboardAdapter } from './localLeaderboardAdapter.js';
import { supabaseLeaderboardAdapter } from './supabaseLeaderboardAdapter.js';
import { sanitizeNickname } from '../lib/format.js';
import { readJson, readString, writeJson, writeString } from './storage.js';
import { NAME_MAX_LENGTH, toFiniteNumber } from './leaderboardShared.js';

export const NICKNAME_KEY = 'dtr:nickname:v1';
export const BEST_KEY = 'dtr:best:v1';
export const NICKNAME_MAX_LENGTH = NAME_MAX_LENGTH;

const BOARD_CACHE_TTL_MS = 15_000;

let memoryBest = null;
let memoryNickname = '';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Last-known board source after a successful (or fallback) fetch. */
let boardSource = null;

/** Short-lived board cache so opening the modal is instant after a fetch. */
let boardCache = null; // { entries, source, at }
let boardRequest = null;
let boardGeneration = 0;

function hasSupabaseConfig() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

let activeAdapter = null;
function resolveAdapter() {
  if (!activeAdapter) {
    activeAdapter = hasSupabaseConfig()
      ? supabaseLeaderboardAdapter
      : localLeaderboardAdapter;
  }
  return activeAdapter;
}

function sliceBoard(entries, limit) {
  if (!Array.isArray(entries)) return [];
  return limit > 0 ? entries.slice(0, limit) : entries;
}

/** 'supabase' | 'local' | null — lets the UI show the LIVE badge after a fetch. */
export function getBoardStatus() {
  return boardSource;
}

export function isSupabaseConfigured() {
  return hasSupabaseConfig();
}

/**
 * Cached board (if any) without touching the network. Lets the leaderboard
 * modal paint immediately while a background refresh confirms/updates it.
 */
export function getCachedLeaderboard(limit = 10) {
  if (!boardCache) return null;
  const ageMs = Math.max(0, Date.now() - boardCache.at);
  return {
    entries: sliceBoard(boardCache.entries, limit),
    source: boardCache.source,
    ageMs,
    stale: ageMs > BOARD_CACHE_TTL_MS,
  };
}

async function loadBoard() {
  const adapter = resolveAdapter();
  const startedAt = boardGeneration;
  let source = adapter.source;
  let board;

  try {
    board = await adapter.getTopScores();
  } catch (error) {
    console.warn('[Leaderboard] remote board unavailable, using local:', error);
    source = localLeaderboardAdapter.source;
    board = await localLeaderboardAdapter.getTopScores();
  }

  boardSource = source;

  // If a submit updated the cache while this read was in flight, keep the
  // fresher post-submit board instead of overwriting it with this snapshot.
  if (startedAt !== boardGeneration && boardCache) {
    return boardCache.entries;
  }

  boardCache = { entries: board, source, at: Date.now() };
  return board;
}

/**
 * Always hits the network (single-flight), updates the cache, and falls back
 * to local scores if the remote call fails.
 */
export async function refreshLeaderboard(limit = 10) {
  if (!boardRequest) {
    boardRequest = loadBoard().finally(() => {
      boardRequest = null;
    });
  }
  const board = await boardRequest;
  return sliceBoard(board, limit);
}

/**
 * Top 10 board. Returns the warm cache when fresh, otherwise fetches. Uses
 * Supabase when env vars are present, otherwise the local store; any network
 * failure falls back to local so the game never blocks.
 */
export async function getLeaderboard(limit = 10) {
  if (boardCache && Date.now() - boardCache.at < BOARD_CACHE_TTL_MS) {
    return sliceBoard(boardCache.entries, limit);
  }
  return refreshLeaderboard(limit);
}

/** Warm the SDK + board cache during idle time so the first open feels instant. */
export function prefetchLeaderboard() {
  if (boardCache && Date.now() - boardCache.at < BOARD_CACHE_TTL_MS) {
    return Promise.resolve(boardCache.entries);
  }
  return refreshLeaderboard(10).catch((error) => {
    console.warn('[Leaderboard] prefetch failed:', error);
    return [];
  });
}

export async function submitScore({ name, score, survivalTime } = {}) {
  const adapter = resolveAdapter();
  let result;

  try {
    result = await adapter.submitScore({ name, score, survivalTime });
    boardSource = adapter.source;
  } catch (error) {
    console.warn('[Leaderboard] remote submit failed, saving locally:', error);
    result = await localLeaderboardAdapter.submitScore({ name, score, survivalTime });
    boardSource = localLeaderboardAdapter.source;
  }

  const { board, ...outcome } = result;
  boardGeneration += 1;
  boardCache = Array.isArray(board)
    ? { entries: board, source: boardSource, at: Date.now() }
    : null;

  return { ...outcome, source: boardSource };
}

export function getPersonalBest() {
  const raw = readJson(BEST_KEY, null);
  const best = {
    bestScore: Math.max(0, Math.round(toFiniteNumber(raw?.bestScore))),
    bestTime: Math.max(0, toFiniteNumber(raw?.bestTime)),
  };
  if (best.bestScore > 0 || best.bestTime > 0) return best;
  return memoryBest || best;
}

export function savePersonalBest(best = {}) {
  const next = {
    bestScore: Math.max(0, Math.round(toFiniteNumber(best.bestScore))),
    bestTime: Math.max(0, toFiniteNumber(best.bestTime)),
  };
  memoryBest = next;
  writeJson(BEST_KEY, next);
  return next;
}

export function getNickname() {
  const stored = sanitizeNickname(readString(NICKNAME_KEY, ''), NICKNAME_MAX_LENGTH);
  return stored || memoryNickname;
}

export function saveNickname(nickname) {
  const clean = sanitizeNickname(nickname, NICKNAME_MAX_LENGTH);
  if (!clean) return '';
  memoryNickname = clean;
  writeString(NICKNAME_KEY, clean);
  return clean;
}

export default {
  getLeaderboard,
  refreshLeaderboard,
  getCachedLeaderboard,
  prefetchLeaderboard,
  getBoardStatus,
  isSupabaseConfigured,
  submitScore,
  getPersonalBest,
  savePersonalBest,
  getNickname,
  saveNickname,
};

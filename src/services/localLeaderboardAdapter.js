import { seedLeaderboard } from '../data/seedLeaderboard.js';
import { readJson, writeJson } from './storage.js';
import {
  SCORE_MAX,
  TIME_MAX,
  compareScoreDesc,
  createId,
  dedupeByName,
  normalizeSeedEntry,
  sanitizeName,
  toFiniteNumber,
} from './leaderboardShared.js';

const LEADERBOARD_KEY = 'dtr:leaderboard:v1';
const MAX_STORED_ENTRIES = 100;

/** Session fallback so a blocked storage quota never hides a fresh submission. */
let memoryEntries = [];

function normalizeStored(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = sanitizeName(raw.name ?? raw.nickname);
  if (!name) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createId(),
    name,
    score: Math.max(0, Math.round(toFiniteNumber(raw.score))),
    survivalTime: Math.max(0, toFiniteNumber(raw.time ?? raw.survivalTime)),
    createdAt: toFiniteNumber(raw.createdAt, Date.now()),
    seed: false,
    source: 'local',
  };
}

function readStoredEntries() {
  const raw = readJson(LEADERBOARD_KEY, []);
  const stored = Array.isArray(raw)
    ? raw.map(normalizeStored).filter(Boolean)
    : [];
  return [...stored, ...memoryEntries];
}

export const localLeaderboardAdapter = {
  source: 'local',

  async getTopScores() {
    const seeds = seedLeaderboard.map(normalizeSeedEntry).filter(Boolean);
    const local = dedupeByName(readStoredEntries());
    return [...seeds, ...local].sort(compareScoreDesc).slice(0, 10);
  },

  async submitScore({ name, score, survivalTime } = {}) {
    const cleanName = sanitizeName(name);
    if (!cleanName) throw new Error('A nickname is required to join the leaderboard.');

    const safeScore = Math.round(toFiniteNumber(score));
    const safeTime = Number(toFiniteNumber(survivalTime).toFixed(1));
    if (safeScore < 0 || safeScore > SCORE_MAX) throw new Error('Score is out of range.');
    if (safeTime < 0 || safeTime > TIME_MAX) throw new Error('Survival time is out of range.');

    const entry = {
      id: createId(),
      name: cleanName,
      score: safeScore,
      survivalTime: safeTime,
      createdAt: Date.now(),
      seed: false,
      source: 'local',
    };

    const stored = readStoredEntries();
    const next = [entry, ...stored].slice(0, MAX_STORED_ENTRIES);
    const persisted = writeJson(LEADERBOARD_KEY, next);
    if (persisted) {
      memoryEntries = [];
    } else {
      memoryEntries = [entry, ...memoryEntries].slice(0, MAX_STORED_ENTRIES);
    }

    const seeds = seedLeaderboard.map(normalizeSeedEntry).filter(Boolean);
    const board = [...seeds, ...dedupeByName(next)].sort(compareScoreDesc);
    const index = board.findIndex(
      (item) => item.name.toLowerCase() === cleanName.toLowerCase(),
    );
    const rank = index >= 0 ? index + 1 : board.length + 1;

    return {
      entry,
      rank,
      total: board.length,
      inTopTen: rank > 0 && rank <= 10,
      persisted,
      board: board.slice(0, 10),
    };
  },
};

export default localLeaderboardAdapter;

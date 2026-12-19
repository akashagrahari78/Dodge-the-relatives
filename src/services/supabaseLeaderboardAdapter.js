import { seedLeaderboard } from '../data/seedLeaderboard.js';
import {
  SCORE_MAX,
  TIME_MAX,
  compareScoreDesc,
  dedupeByName,
  normalizeSeedEntry,
  sanitizeName,
  toFiniteNumber,
} from './leaderboardShared.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const LIVE_LIMIT = 25;
const BOARD_SIZE = 10;

let clientPromise = null;

/** Lazily import the SDK so it is code-split out of the main bundle. */
function getClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase is not configured.');
  }
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }),
    );
  }
  return clientPromise;
}

function normalizeRemoteRow(row) {
  if (!row || typeof row !== 'object') return null;
  const name = sanitizeName(row.name);
  if (!name) return null;
  return {
    id: String(row.id),
    name,
    score: Math.max(0, Math.round(toFiniteNumber(row.score))),
    survivalTime: Math.max(0, toFiniteNumber(row.survival_time)),
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    seed: false,
    source: 'remote',
  };
}

/** Top 10 from live rows, topped up with the funny college archetypes. */
function buildBoard(liveEntries) {
  const live = dedupeByName(liveEntries).sort(compareScoreDesc);
  if (live.length < BOARD_SIZE) {
    const seeds = seedLeaderboard.map(normalizeSeedEntry).filter(Boolean);
    return [...live, ...seeds].sort(compareScoreDesc).slice(0, BOARD_SIZE);
  }
  return live.slice(0, BOARD_SIZE);
}

async function fetchLiveScores() {
  const client = await getClient();
  const { data, error } = await client
    .from('scores')
    .select('id, name, score, survival_time, created_at')
    .order('score', { ascending: false })
    .limit(LIVE_LIMIT);

  if (error) throw error;
  return (data || []).map(normalizeRemoteRow).filter(Boolean);
}

export const supabaseLeaderboardAdapter = {
  source: 'supabase',

  async getTopScores() {
    return buildBoard(await fetchLiveScores());
  },

  async submitScore({ name, score, survivalTime } = {}) {
    const cleanName = sanitizeName(name);
    if (!cleanName) throw new Error('A nickname is required to join the leaderboard.');

    const safeScore = Math.round(toFiniteNumber(score));
    const safeTime = Number(toFiniteNumber(survivalTime).toFixed(1));
    if (safeScore < 0 || safeScore > SCORE_MAX) throw new Error('Score is out of range.');
    if (safeTime < 0 || safeTime > TIME_MAX) throw new Error('Survival time is out of range.');

    const client = await getClient();

    // Insert and refresh the live scores in parallel: one network round-trip
    // instead of two sequential ones. The fetched list may or may not contain
    // the new row yet, so we merge the inserted row in ourselves.
    const insertPromise = client
      .from('scores')
      .insert({ name: cleanName, score: safeScore, survival_time: safeTime })
      .select('id, name, score, survival_time, created_at')
      .single();

    const livePromise = fetchLiveScores().catch(() => null);

    const [{ data, error }, fetchedLive] = await Promise.all([
      insertPromise,
      livePromise,
    ]);

    if (error) throw error;

    const entry = normalizeRemoteRow(data);
    const live = dedupeByName([...(fetchedLive || []), entry]).sort(compareScoreDesc);
    const index = live.findIndex(
      (item) => item.name.toLowerCase() === cleanName.toLowerCase(),
    );
    const rank = index >= 0 ? index + 1 : live.length + 1;

    return {
      entry,
      rank,
      total: live.length,
      inTopTen: rank > 0 && rank <= BOARD_SIZE,
      persisted: true,
      board: buildBoard(live),
    };
  },
};

export default supabaseLeaderboardAdapter;

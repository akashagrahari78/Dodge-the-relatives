import { toPng } from 'html-to-image';
import { formatScore, formatSeconds } from '../lib/format.js';

/** Current page URL without debug/query noise, safe to paste in a group chat. */
export function getShareUrl() {
  if (typeof window === 'undefined' || !window.location) return '';
  try {
    const { origin, pathname } = window.location;
    if (origin && origin !== 'null') return `${origin}${pathname}`;
    return window.location.href;
  } catch {
    return '';
  }
}

export function buildChallengeMessage({
  nickname = 'Anonymous Santa',
  score = 0,
  time = 0,
  rankTitle = 'Caught Early',
  smashCount = 0,
  roast = '',
  fatalQuote = '',
  fatalSpeaker = 'RELATIVE',
  url = getShareUrl(),
} = {}) {
  const speaker = String(fatalSpeaker || 'RELATIVE').toUpperCase();
  const saves = Math.max(0, Math.round(Number(smashCount) || 0));
  const headline = fatalQuote
    ? `${nickname} survived ${formatSeconds(time)} in Survive the Relatives before getting caught by ${speaker}: "${fatalQuote}"`
    : `${nickname} survived ${formatSeconds(time)} in Survive the Relatives!`;
  const lines = [
    '🎄 SURVIVE THE RELATIVES — XMAS RUN',
    '',
    headline,
    `Score: ${formatScore(score)} points`,
    `Title: ${String(rankTitle).toUpperCase()}`,
    `Chai saves: ${saves}`,
  ];

  if (roast) {
    lines.push(`Family says: ${roast}`);
  }

  lines.push(
    '',
    'Can you reach the Rasgulla table? Beat my score:',
    url || 'Survive the Relatives',
    '',
    '— Survive the Relatives // Xmas Edition 2026',
  );

  return lines.join('\n');
}

export function scoreCardFilename({ score = 0, time = 0 } = {}) {
  const safeScore = Math.max(0, Math.round(Number(score) || 0));
  const safeTime = Math.max(0, Number(time) || 0).toFixed(1);
  return `survive-the-relatives_${safeScore}pts_${safeTime}s.png`;
}

/**
 * Render the scorecard node to a crisp 2x PNG and trigger a download.
 * Font embedding occasionally fails in locked-down browsers, so retry with
 * system fonts before surfacing the error to the player.
 */
export async function downloadScoreCard(node, filename = 'survive-the-relatives-scorecard.png') {
  if (!node) throw new Error('Scorecard is not ready yet.');

  const options = {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#F8F8F5',
  };

  let dataUrl;
  try {
    dataUrl = await toPng(node, options);
  } catch {
    dataUrl = await toPng(node, { ...options, skipFonts: true });
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();

  return filename;
}

/**
 * Clipboard API first; hidden-textarea + execCommand fallback for insecure
 * contexts or browsers that deny clipboard permissions. Returns the text on
 * failure so the caller can show a manual-copy panel.
 */
export async function copyText(text) {
  if (!text) return { ok: false, method: 'none', text: '' };

  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard?.writeText &&
      (typeof window === 'undefined' || window.isSecureContext !== false)
    ) {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: 'clipboard', text };
    }
  } catch {
    // fall through to execCommand
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.left = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return { ok, method: ok ? 'execCommand' : 'manual', text };
  } catch {
    return { ok: false, method: 'manual', text };
  }
}

export default {
  getShareUrl,
  buildChallengeMessage,
  scoreCardFilename,
  downloadScoreCard,
  copyText,
};

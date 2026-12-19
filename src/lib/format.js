export function formatScore(value) {
  return Math.round(Number(value) || 0).toLocaleString('en-US');
}

export function formatSeconds(value) {
  return `${Math.max(0, Number(value) || 0).toFixed(1)}s`;
}

export function formatTimeLabel(value) {
  return `${Math.max(0, Number(value) || 0).toFixed(1)}s`;
}

export function sanitizeNickname(raw, maxLength = 24) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function displayNickname(raw) {
  return sanitizeNickname(raw) || 'Anonymous Santa';
}

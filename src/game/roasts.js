/** One-liner verdict shown on the game-over screen, based on how the run went. */
export function getGameOverRoast(result = {}) {
  const time = Math.max(0, Number(result.time) || 0);
  const score = Math.max(0, Number(result.score) || 0);
  const smashes = Math.max(0, Math.round(Number(result.smashCount) || 0));
  const reachedCake = Boolean(result.reachedCake);

  if (time < 5) return 'You got caught before you even sat down.';
  if (smashes >= 3) return 'Your chai was so strong, the relatives got scared.';
  if (reachedCake && smashes === 0) return 'You reached the table and forgot to eat.';
  if (reachedCake && score >= 5000) return 'Sharma ji ka beta is taking notes.';
  if (time >= 30) return 'You survived the party. Now survive the group chat.';
  if (smashes === 0 && time >= 20) return 'The chai was right there, beta.';
  if (smashes > 0 && time < 10) return 'At least you fought back with your chai.';
  if (score < 1000) return 'Aunty 1, Beta 0.';
  return 'The relatives will remember this.';
}

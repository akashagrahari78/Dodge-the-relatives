/**
 * Relative small-talk arsenal. Texts are verbatim and must not be paraphrased.
 * `lane: 'ground'` bubbles must be jumped; `lane: 'overhead'` bubbles must be ducked.
 */

export const GROUND_QUOTES = Object.freeze([
  Object.freeze({ id: 'g-placement', text: 'Placement laga kya?', speaker: 'UNCLE' }),
  Object.freeze({ id: 'g-sharma', text: 'Sharma ji ka beta got 40 LPA!', speaker: 'AUNTY' }),
  Object.freeze({ id: 'g-weight', text: 'Beta, look how much weight you gained!', speaker: 'AUNTY' }),
  Object.freeze({ id: 'g-cgpa', text: 'What is your CGPA right now?', speaker: 'UNCLE' }),
  Object.freeze({ id: 'g-single', text: 'Still single or found someone?', speaker: 'COUSIN' }),
]);

export const OVERHEAD_QUOTES = Object.freeze([
  Object.freeze({ id: 'o-graduation', text: 'So what are your plans after graduation?', speaker: 'UNCLE' }),
  Object.freeze({ id: 'o-shaadi', text: 'Shaadi kab kar rahe ho?', speaker: 'AUNTY' }),
  Object.freeze({ id: 'o-call', text: 'You never call us anymore!', speaker: 'GRANDMA' }),
  Object.freeze({ id: 'o-govt', text: "Why didn't you take government exam?", speaker: 'UNCLE' }),
  Object.freeze({ id: 'o-remember', text: 'Remember me? I held you when you were 2!', speaker: 'RELATIVE' }),
]);

export const QUOTES_BY_LANE = Object.freeze({
  ground: GROUND_QUOTES,
  overhead: OVERHEAD_QUOTES,
});

export const ALL_QUOTES = Object.freeze([...GROUND_QUOTES, ...OVERHEAD_QUOTES]);

/** "AUNTY" -> "AUNTY'S QUESTION" */
export function speakerQuestion(speaker) {
  return `${String(speaker || 'RELATIVE').toUpperCase()}'S QUESTION`;
}

/**
 * Shuffle-bag selector. Every item is drawn once per cycle in random order, and the
 * first item of a new cycle is rearranged when it would match the previous draw.
 * `peek()` lets the spawner test spacing without consuming a quote; `next()` commits it.
 */
export function createShuffleBag(items, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('createShuffleBag needs a non-empty array');
  }

  const source = items.slice();
  let bag = [];
  let last = null;

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function refill() {
    bag = shuffle(source.slice());
    // Draw from the end so `pop()` is O(1); keep the next draw different from `last`.
    if (bag.length > 1 && bag[bag.length - 1] === last) {
      const swapIndex = Math.floor(rng() * (bag.length - 1));
      [bag[bag.length - 1], bag[swapIndex]] = [bag[swapIndex], bag[bag.length - 1]];
    }
  }

  function peek() {
    if (bag.length === 0) refill();
    return bag[bag.length - 1];
  }

  function next() {
    const item = peek();
    bag.pop();
    last = item;
    return item;
  }

  function reset() {
    bag = [];
    last = null;
  }

  return {
    peek,
    next,
    reset,
    get remaining() {
      return bag.length;
    },
  };
}

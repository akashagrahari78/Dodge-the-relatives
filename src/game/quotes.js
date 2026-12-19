/**
 * Relative small-talk arsenal. Texts are verbatim and must not be paraphrased.
 * `shortLabel` is the 2–4 word ALL-CAPS label rendered inside the moving bubble;
 * the full `text` is reserved for the pinned chatter bar, fatal question and scorecard.
 * `lane: 'ground'` bubbles must be jumped; `lane: 'overhead'` bubbles must be ducked.
 *
 * Quotes escalate with the run:
 * - 0–10s: polite small talk
 * - 10–20s: comparison damage (Sharma ji ka beta)
 * - 20–30s: marriage + weight interrogation
 * - 30s+: full overtime chaos
 */

function quotes(items) {
  return Object.freeze(items.map((quote) => Object.freeze(quote)));
}

export const QUOTE_TIERS = Object.freeze([
  Object.freeze({
    id: 'warmup',
    at: 0,
    label: 'Polite small talk',
    ground: quotes([
      { id: 'g-placement', text: 'Placement laga kya?', shortLabel: 'PLACEMENT LAGA?', speaker: 'UNCLE' },
      { id: 'g-eat', text: 'Beta, eat something na.', shortLabel: 'EAT SOMETHING NA', speaker: 'AUNTY' },
      { id: 'g-thin', text: 'You have become so thin!', shortLabel: 'SO THIN NOW?', speaker: 'GRANDMA' },
      { id: 'g-college', text: 'How is college going?', shortLabel: 'HOW IS COLLEGE?', speaker: 'UNCLE' },
      { id: 'g-sit', text: 'Come, sit with the elders.', shortLabel: 'SIT WITH ELDERS', speaker: 'GRANDMA' },
    ]),
    overhead: quotes([
      { id: 'o-call', text: 'You never call us anymore!', shortLabel: 'NEVER CALL ANYMORE', speaker: 'GRANDMA' },
      { id: 'o-remember', text: 'Remember me? I held you when you were 2!', shortLabel: 'REMEMBER ME?', speaker: 'RELATIVE' },
      { id: 'o-journey', text: 'How was the journey?', shortLabel: 'HOW WAS JOURNEY?', speaker: 'UNCLE' },
      { id: 'o-hi', text: 'Say hi to everyone properly.', shortLabel: 'SAY HI PROPERLY', speaker: 'AUNTY' },
      { id: 'o-eat', text: 'Did you eat before coming?', shortLabel: 'ATE BEFORE COMING?', speaker: 'GRANDMA' },
    ]),
  }),
  Object.freeze({
    id: 'comparison',
    at: 10,
    label: 'Comparison hour',
    ground: quotes([
      { id: 'g-sharma', text: 'Sharma ji ka beta got 40 LPA!', shortLabel: '40 LPA BETA?', speaker: 'AUNTY' },
      { id: 'g-cgpa', text: 'What is your CGPA right now?', shortLabel: 'CGPA BATAO', speaker: 'UNCLE' },
      { id: 'g-car', text: "My neighbour's son just bought a car.", shortLabel: 'NEIGHBOUR BOUGHT CAR?', speaker: 'AUNTY' },
      { id: 'g-upsc', text: 'Are you preparing for UPSC also?', shortLabel: 'UPSC PREP?', speaker: 'UNCLE' },
      { id: 'g-govt-job', text: 'Your cousin got a government job, you know.', shortLabel: 'COUSIN GOVT JOB', speaker: 'GRANDMA' },
    ]),
    overhead: quotes([
      { id: 'o-graduation', text: 'So what are your plans after graduation?', shortLabel: 'PLANS AFTER GRAD?', speaker: 'UNCLE' },
      { id: 'o-govt', text: "Why didn't you take government exam?", shortLabel: 'GOVT EXAM?', speaker: 'UNCLE' },
      { id: 'o-mba', text: 'You should also do an MBA.', shortLabel: 'DO AN MBA', speaker: 'UNCLE' },
      { id: 'o-package', text: 'What package are you expecting?', shortLabel: 'PACKAGE KITNA?', speaker: 'COUSIN' },
      { id: 'o-resume', text: 'Beta, send me your resume.', shortLabel: 'SEND YOUR RESUME', speaker: 'UNCLE' },
    ]),
  }),
  Object.freeze({
    id: 'rishta',
    at: 20,
    label: 'Rishta radar',
    ground: quotes([
      { id: 'g-weight', text: 'Beta, look how much weight you gained!', shortLabel: 'WEIGHT GAINED?', speaker: 'AUNTY' },
      { id: 'g-single', text: 'Still single or found someone?', shortLabel: 'STILL SINGLE?', speaker: 'COUSIN' },
      { id: 'g-marriage', text: 'When are you getting married?', shortLabel: 'MARRIAGE WHEN?', speaker: 'AUNTY' },
      { id: 'g-match', text: 'I know a very nice match for you.', shortLabel: 'NICE MATCH FOR YOU', speaker: 'AUNTY' },
      { id: 'g-engaged', text: 'Your cousin is getting engaged, you know.', shortLabel: 'COUSIN ENGAGED?', speaker: 'GRANDMA' },
    ]),
    overhead: quotes([
      { id: 'o-shaadi', text: 'Shaadi kab kar rahe ho?', shortLabel: 'SHAADI KAB?', speaker: 'AUNTY' },
      { id: 'o-biodata', text: 'Should I share your biodata?', shortLabel: 'SHARE BIODATA?', speaker: 'AUNTY' },
      { id: 'o-younger', text: "You're not getting any younger.", shortLabel: 'NOT GETTING YOUNGER', speaker: 'GRANDMA' },
      { id: 'o-photo', text: 'Send me a good photo of yourself.', shortLabel: 'SEND GOOD PHOTO', speaker: 'AUNTY' },
      { id: 'o-family', text: 'Come, meet this family.', shortLabel: 'MEET THIS FAMILY', speaker: 'UNCLE' },
    ]),
  }),
  Object.freeze({
    id: 'overtime',
    at: 30,
    label: 'Full chaos',
    ground: quotes([
      { id: 'g-still-here', text: 'Beta, why are you still here? Eat something!', shortLabel: 'WHY STILL HERE?', speaker: 'AUNTY' },
      { id: 'g-beta-left', text: 'Sharma ji ka beta already left.', shortLabel: 'BETA ALREADY LEFT', speaker: 'UNCLE' },
      { id: 'g-match-lock', text: 'You are not leaving until I find you a match.', shortLabel: 'FIND YOU A MATCH', speaker: 'AUNTY' },
      { id: 'g-plum-cake', text: 'Did you eat all the plum cake?', shortLabel: 'ALL PLUM CAKE?', speaker: 'GRANDMA' },
    ]),
    overhead: quotes([
      { id: 'o-instagram', text: 'Beta, give me your Instagram.', shortLabel: 'GIVE INSTAGRAM', speaker: 'COUSIN' },
      { id: 'o-guests', text: 'The guests are leaving, and you are still here?', shortLabel: 'GUESTS LEAVING?', speaker: 'UNCLE' },
      { id: 'o-one-photo', text: 'One more photo, na!', shortLabel: 'ONE MORE PHOTO', speaker: 'AUNTY' },
      { id: 'o-single-told', text: "I have already told everyone you're single.", shortLabel: 'TOLD EVERYONE SINGLE', speaker: 'AUNTY' },
      { id: 'o-phone', text: 'Why is your phone always in your hand?', shortLabel: 'PHONE IN HAND?', speaker: 'UNCLE' },
    ]),
  }),
]);

export const GROUND_QUOTES = Object.freeze(
  QUOTE_TIERS.flatMap((tier) => tier.ground),
);

export const OVERHEAD_QUOTES = Object.freeze(
  QUOTE_TIERS.flatMap((tier) => tier.overhead),
);

export const QUOTES_BY_LANE = Object.freeze({
  ground: GROUND_QUOTES,
  overhead: OVERHEAD_QUOTES,
});

export const ALL_QUOTES = Object.freeze([...GROUND_QUOTES, ...OVERHEAD_QUOTES]);

/** 0 = warmup, 1 = comparison, 2 = rishta, 3 = overtime. */
export function quoteTierIndexAt(gameTime) {
  const time = Math.max(0, Number(gameTime) || 0);
  if (time >= 30) return 3;
  if (time >= 20) return 2;
  if (time >= 10) return 1;
  return 0;
}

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

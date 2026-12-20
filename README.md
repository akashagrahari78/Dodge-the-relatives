# 🎄 Dodge the Relatives // Xmas Edition 2026

**Survive 30 seconds of desi family-party small talk, dodge invasive questions, grab chai for a Fake Call shield, and reach the Plum Cake table. Then keep going into 2× overtime.**

A neo-brutalist browser survival game built with React, Vite, and a custom Canvas 2D engine. Playable on desktop and mobile — no downloads, no accounts.

![Dodge the Relatives — Xmas Edition 2026 cover](public/og-cover.png)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=fff)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=fff)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D-000?logo=html5&logoColor=fff)
![Supabase optional](https://img.shields.io/badge/Supabase-optional-3ECF8E?logo=supabase&logoColor=fff)

---

## The Game

You are the designated beta at the Christmas party. The relatives are armed with questions you cannot answer. Jump the **lime ground bubbles**, duck under the **crimson overhead bubbles**, and survive until the **30-second** mark to reach the Plum Cake table.

The run doesn't have to end there — surviving past 30s unlocks **overtime**, where everything speeds up and all points are **doubled**.

## Features

- **One-button-feel arcade controls** — jump, duck, hold for a higher jump, and swipe down on touch.
- **39 escalating relative quotes** across four time-based tiers, from polite small talk to full overtime chaos.
- **Readability-first obstacle design** — moving bubbles show short, high-contrast labels, while a pinned **Live Relative Chatter** bar shows the full quote and speaker for 1.5 seconds after every spawn.
- **Chai = Fake Call shield** — grab the chai pickup for a 3.5s shield. Any bubble that hits you while shielded gets smashed for bonus points instead of ending the run.
- **Escalating difficulty** — speed increases and gaps tighten every 5 seconds, with a bigger squeeze during overtime.
- **Game Over with personality** — survival-time rank titles, a stat-based _"Family verdict"_ roast, and the full fatal question.
- **Global or local leaderboard** — a live Top 10 via Supabase when configured, with a local seeded board as an automatic fallback.
- **Shareable results** — download a 2× PNG scorecard or copy a ready-to-paste challenge message for the group chat.
- **8-bit Web Audio soundtrack of beeps** — jump, duck, pickup, smash, overtime, and hit sounds are synthesized in-browser with zero audio files.
- **Responsive and touch-ready** — procedural canvas art scales from phones to desktops, with DPR-aware rendering and auto-pause when the tab loses focus.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| **Jump** | `Space`, `↑`, or `W` — hold for a higher jump | Tap the play area — hold for a higher jump |
| **Duck** | `↓` or `S` | Swipe down, or press and hold the **DUCK** button |
| **Pause / Resume** | `P` or `Esc` | Pause button in the HUD |
| **Start / Restart** | `Space` or `Enter` when a button isn't focused | On-screen buttons |

> Lime ground bubble = **jump**. Crimson overhead bubble = **duck**. Jumping will never clear an overhead bubble.

## Scoring & Progression

| Event | Points |
| --- | --- |
| Survive | **100 pts / second** |
| Overtime (past 30s) | **2× multiplier** — 200 pts / second |
| Smash a bubble with the chai shield | **150 pts × multiplier** (300 in overtime) |

### Survival Rank Titles

Your **rank title** is based on how long you survived. Leaderboard position is separate and is based on **score**.

| Survival time | Rank title |
| --- | --- |
| Under 10s | Trapped in the Corner |
| 10s – 19.9s | Polite Smile & Nod |
| 20s – 29.9s | Kitchen Escape Artist |
| 30s and beyond | Certified Plum Cake Champion |

### Quote Tiers

| Time | Tier | Vibe |
| --- | --- | --- |
| 0–10s | Polite small talk | Warm-up questions from elders |
| 10–20s | Comparison hour | Sharma ji ka beta and CGPA comparisons |
| 20–30s | Rishta radar | Marriage, weight, and biodata interrogations |
| 30s+ | Full chaos | The guests are leaving. You are still here. |

### Chai Shield

- A chai glass pickup appears periodically on the track.
- Collecting it starts a **3.5-second Fake Call shield** (shown as a timer chip in the HUD).
- While shielded, colliding with any relative bubble **smashes** it, awards bonus points, and adds to your smash count.
- When the shield runs out, the next hit ends the run.

## Leaderboard & Sharing

- **Top 10 board** with live refresh, cached loads, and automatic fallback to a local board if Supabase isn't configured or the network fails.
- In **live mode**, real scores come from Supabase. Funny college-archetype entries such as _"Sharma Ji Ka Beta"_ and _"Hostel Topper"_ are frontend-only seed filler that top up a thin board — they are never written to the database.
- In **local mode**, submissions are stored in `localStorage` alongside the seed entries.
- Nicknames are sanitized (trimmed, single-spaced, max 24 characters), remembered on your device, and locked after submitting for that run.
- **Download Scorecard** exports a self-contained 2× PNG (`html-to-image`) with your rank title, time, score, smashes, fatal question, and family verdict.
- **Challenge Group Chat** copies a formatted survival report to the clipboard, including your family verdict, fatal question, and a link back to the game, with a manual-copy fallback if clipboard access is blocked.
- Open Graph and Twitter Card meta tags point at `public/og-cover.png` for rich link previews.

## Tech Stack

- **React 18** + **Vite 5**
- **Tailwind CSS 3** for the neo-brutalist UI, with **Radix Dialog** primitives
- **Custom Canvas 2D game engine** — fixed 120 Hz timestep, procedural environment and characters, cached text layout, DPR-capped rendering
- **Web Audio API** synthesizer for all sound effects (no audio assets)
- **Supabase JS** (lazily loaded, optional) for the live leaderboard; `localStorage` fallback adapter otherwise
- **html-to-image** for scorecard PNG export
- **Lucide React** icons and **JetBrains Mono** (bundled via Fontsource)
- **Vitest** configured in `vite.config.js` for `src/**/*.test.js` tests

## Project Structure

```text
.
├── public/
│   ├── favicon.svg
│   └── og-cover.png             # 1200×630 social share cover
├── src/
│   ├── components/              # HUD, start/pause/game-over/leaderboard UI, touch controls, scorecard
│   ├── data/
│   │   └── seedLeaderboard.js   # Fictional local leaderboard archetypes
│   ├── game/
│   │   ├── engine.js            # Game loop, spawning, collisions, scoring, run state
│   │   ├── physics.js           # Jump/duck physics, hitboxes, speed curve, rank titles
│   │   ├── input.js             # Keyboard + touch gesture normalization
│   │   ├── soundEngine.js       # Zero-dependency Web Audio 8-bit synth
│   │   ├── quotes.js            # 39 tiered quotes (full text + short bubble labels)
│   │   ├── roasts.js            # Game-over "Family verdict" lines
│   │   ├── bubbleLayout.js      # Canvas text wrapping and layout cache
│   │   ├── constants.js         # Gameplay tuning, design units, palette
│   │   └── render/              # Canvas layers: environment, student, obstacles, effects
│   ├── hooks/
│   │   └── useGameEngine.js     # Connects the engine to React and handles resize/auto-pause
│   ├── services/                # Leaderboard adapters, sharing/clipboard, storage
│   ├── lib/                     # Formatting helpers, funny nickname generator
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── index.html                   # Meta tags + OG/Twitter placeholders
├── vite.config.js               # Vite + React + site URL injection
└── package.json
```

## Getting Started

### Prerequisites

- **Node.js 18+** (Node 20 recommended)
- **npm**

### Run Locally

```bash
git clone <your-repo-url>
cd dodge-the-relatives
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Open **http://localhost:5173** in your browser. The game works immediately without any environment variables — the leaderboard runs in local mode.

### Available Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server at `http://localhost:5173` |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build locally |

## Environment Variables

Copy `.env.example` to `.env` and fill in only what you need:

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | No | Supabase project URL. Enables the live leaderboard together with the anon key. |
| `VITE_SUPABASE_ANON_KEY` | No | Supabase **anon / publishable** key. Never use a `service_role` key in a Vite app. |
| `VITE_SITE_URL` | No | Public absolute URL used for Open Graph / Twitter meta tags (for example `https://your-domain.com`). Useful on custom domains or non-Vercel hosts. |

Only variables prefixed with `VITE_` are exposed to the browser. `.env` files are gitignored.

## Optional: Supabase Leaderboard Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, create the `scores` table and enable public read/insert access with Row Level Security:

```sql
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  score integer not null,
  survival_time numeric not null,
  created_at timestamptz not null default now()
);

alter table public.scores enable row level security;

create policy "Public read access"
  on public.scores for select
  using (true);

create policy "Public insert access"
  on public.scores for insert
  with check (true);

grant select, insert on table public.scores to anon;
```

3. Copy your **Project URL** and **anon public key** from **Project Settings → API** into `.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

4. Restart `npm run dev`. The leaderboard modal should show the **Live Global Board** badge, and the game will fall back to the local board automatically if a request fails.

> The anon key is designed to be public; RLS policies control what it can do. The insert policy above accepts scores from the client, so it's fine for a casual party game. For a competitive board, move score validation into a Supabase Edge Function.

## Build & Deploy

```bash
npm run build
npm run preview
```

The production site is emitted to `dist/`.

### Deploying to Vercel

1. Push the repository to GitHub.
2. Import it into [Vercel](https://vercel.com/new) — the **Vite** preset will use `npm run build` and `dist/`.
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and (optionally) `VITE_SITE_URL` in the project's environment variables.
4. Deploy.

During builds, `vite.config.js` injects the absolute site URL into the `%SITE_URL%` placeholders in `index.html` for link previews. On Vercel it uses the deployment URL automatically (production URL on production builds); set `VITE_SITE_URL` if you use a custom domain.

## Debug Mode

Append `?debug=1` to the URL (for example `http://localhost:5173/?debug=1`) to enable collision-box debug overlays and expose the running engine as `window.__ENGINE__` in DevTools.

## Credits

- **Font:** JetBrains Mono via [`@fontsource/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono) (SIL Open Font License 1.1)
- **Icons:** [Lucide](https://lucide.dev/) (ISC)
- **Artwork:** Procedurally drawn on Canvas 2D at runtime; social cover in `public/og-cover.png`

## License

No license file has been added to this project yet. Add one (for example, MIT) if you'd like others to reuse the code.

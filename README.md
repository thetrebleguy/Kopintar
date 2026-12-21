# Kopintar — Study Cafe OS

Kopintar is an adaptive study companion styled as a minimalist pixelated coffee shop Desktop OS. It pairs a **React + TypeScript + Tailwind CSS** retro window shell (with **Supabase Auth**, **15 pixel cafe scenes**, and profile/streak sync) with a **FastAPI** hybrid AI backend that tailors focus block durations, soundscapes, actionable study milestones, and active-recall quizzes.

---

## Hybrid AI Architecture

Kopintar splits decision-making across three complementary layers:

1. **Heuristic Duration Engine (`backend/decision_engine.py` → `calculate_dynamic_duration`)**
   - Starts from a cognitive category baseline (`analytical: 42m`, `creative: 38m`, `reading: 35m`, `administrative: 26m`).
   - Reduces duration based on fatigue (`1 - energy_level`) and `stress_level`.
   - Scales a caffeine alertness boost from `caffeine_mg` (`Coffee 95mg`, `Matcha 70mg`, `Tea 40mg`, `Mineral Water / No Drink 0mg`), attenuated by stress and clamped to `[15, 50]` minutes (with `-5m / +5m` manual overrides in the UI).

2. **7-Feature LinUCB Contextual Audio Bandit (`backend/decision_engine.py` & `linucb_model.pkl`)**
   - Context vector (`7` features): 4 one-hot task category flags (`analytical`, `reading`, `creative`, `administrative`), `fatigue`, `stress`, and `has_caffeine`.
   - Selects among **4 discrete audio arms** (`deep_focus_ambient`, `moderate_lofi`, `energetic_instrumental`, `silence_mode`), returning `arm_index`, `ucb_score`, `all_ucb_scores`, hydration guidance, and curated tracks from `clean_music_pool.csv`.
   - **Active Feedback Loop:** Post-session ratings in `QuizCheckoutWindow` (`Struggled = 0.25`, `Steady = 0.65`, `In the Flow = 1.0`) call `POST /api/session/feedback`, updating `A` and `b` matrices in `linucb_model.pkl` and returning `previous_ucb` → `updated_ucb` to the **AI Log** window.

3. **Ephemeral Dynamic RAG + Groq Decomposition (`backend/rag_engine.py`)**
   - Extracts text from uploaded PDFs (`pypdf`) and/or `raw_text`, splitting content into overlapping chunks (`800` chars, `120` overlap).
   - Indexes chunks in an **ephemeral in-memory `chromadb.Client()`** collection per request, retrieves the **top 5** chunks for `task_title`, and deletes the collection in a `finally` block (zero persistent vector disk usage).
   - Calls **Groq** (`response_format={"type": "json_object"}`, `temperature=0.3`, with automatic model fallback on 404/429 and deterministic `_fallback_response` offline) to generate:
     - `micro_steps`: 2–4 actionable steps whose `duration_minutes` sum strictly to `recommended_minutes`.
     - `quiz`: 3–5 active-recall MCQs scaled to context density (or reflection & scope-validation MCQs when no PDF is attached to `creative` / `administrative` tasks), with optional `quiz_count`.

---

## Project Structure

```text
Kopintar/
├── backend/
│   ├── main.py                      # FastAPI app, CORS, /recommend, /decompose, /feedback
│   ├── decision_engine.py           # LinUCB bandit, 7-feature context & duration heuristic
│   ├── rag_engine.py                # pypdf + ephemeral ChromaDB + Groq JSON pipeline
│   ├── train_linucb.py              # Offline LinUCB training script -> linucb_model.pkl
│   ├── linucb_model.pkl             # Pre-trained LinUCB weights
│   ├── clean_music_pool.csv         # Categorized Spotify URIs per audio arm
│   ├── requirements.txt             # Python dependencies
│   └── .env.example                 # Environment variable template (GROQ_API_KEY)
├── frontend/
│   ├── public/assets/
│   │   ├── images/                  # 15 pixel cafe GIF wallpapers (theme1–theme15) & SVG icons
│   │   └── audio/                   # Optional drop-in .mp3 SFX (click, bell, cafe, rain)
│   ├── src/
│   │   ├── AuthScreen.tsx           # Login / Register screen with visual 2-column Theme picker
│   │   ├── data/                    # Drink menu (caffeine_mg), 15 theme scenes & QUIET_STATION
│   │   ├── hooks/                   # useSoundEffect, useAudioPlaylist, useSpotifyPlayer
│   │   ├── os/                      # DesktopShell, RetroWindow, DesktopShortcuts, PixelIcons, StatusPill, CafeBackdrop, ThemePickerModal
│   │   ├── screens/
│   │   │   ├── lobby/               # CheckInWindow, ProfileWindow (seat name, cups brewed, logout), ThemeWindow, AILogWindow
│   │   │   ├── focus/               # TimerStepsWindow, CafeRadioWindow, FreeRadioDeck, SpotifyDeck, CafeMenu, QuickNotesWindow, QuizCheckoutWindow
│   │   │   └── register/            # RegisterScreen placeholder
│   │   ├── services/                # api.ts, authService.ts, supabase.ts, jamendo.ts, spotify.ts, spotifyAuth.ts
│   │   ├── types/index.ts           # Shared TypeScript interfaces
│   │   ├── index.css                # Light & dark cafe UI palettes (Morning Latte, Rainy Matcha, Midnight Espresso)
│   │   ├── App.tsx                  # Auth session guard & synced theme/profile state
│   │   └── pages/Home.tsx           # Dashboard entry wrapping DesktopShell
│   ├── .env.local.example           # Template for Spotify, Jamendo, and Supabase frontend env vars
│   ├── package.json
│   └── vite.config.ts               # Vite dev server (port 5173)
├── design.md                        # Kopintar design specification
└── README.md
```

---

## Local Setup

### 1. Environment Variables (`backend/.env`)

Copy the example file and add your Groq API key:

```bash
# Windows (PowerShell)
Copy-Item backend\.env.example backend\.env

# Mac / Linux
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
```

> If `GROQ_API_KEY` is omitted, `/api/session/decompose` cleanly falls back to deterministic study steps and recall questions.

### 2. Backend (FastAPI on Port `8000`)

Requires **Python 3.10+**.

```bash
cd backend

# Create & activate virtual environment
python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# Mac / Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run backend server
uvicorn main:app --reload --port 8000
```

- API Base URL: `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`

### 3. Frontend (Vite on Port `5173`)

Requires **Node.js 18+**.

```bash
cd frontend
npm install
npm run dev
```

- Web App: `http://localhost:5173`
- Build & Lint checks: `npm run build` and `npm run lint`

### 4. Free Radio Music (Jamendo)

The **Cafe Radio** window opens on its **Free Radio** tab, which streams
Creative Commons tracks from Jamendo. It needs no listener account, no
subscription and plays no ads, so it is the tier every user gets. Enabling it
takes one free developer key.

1. Register an application at [devportal.jamendo.com](https://devportal.jamendo.com) and copy its **Client ID**.
   - If the form asks for a Redirect URI, any value works. Kopintar only reads
     the public catalogue and never runs Jamendo's OAuth flow, so the field is
     unused — `http://127.0.0.1:5173/` is a fine placeholder.
   - Ignore the Client Secret. A secret must never reach frontend code.
2. Create `frontend/.env.local` (git-ignored; see `frontend/.env.local.example`):

   ```env
   VITE_JAMENDO_CLIENT_ID=your_client_id_here
   ```

3. Restart `npm run dev`. The **Free Radio** tab appears and is selected by default.

A single Client ID serves the whole team: unlike Spotify, Jamendo has no
per-listener registration and no 25-user cap. The free tier covers 35,000
requests a month for non-commercial use.

**How the bandit drives it.** Each LinUCB audio arm maps to its own Jamendo
query in `frontend/src/services/jamendo.ts`, so the model's decision is
audible for every visitor rather than only for Spotify Premium subscribers:

| Audio arm | Jamendo query |
| :--- | :--- |
| `deep_focus_ambient` | `ambient`, `meditation`, `soundscape` at `verylow`–`low` speed |
| `moderate_lofi` | `lounge`, `chillout`, `jazz` at `low`–`medium` speed |
| `energetic_instrumental` | `electronic`, `pop`, `funk` at `high`–`veryhigh` speed |
| `silence_mode` | No request; the Quiet Corner marker is shown instead |

Every query is filtered to instrumental tracks between 2 and 7 minutes and
grouped by artist, so a batch of 20 comes from 20 different musicians.
**Reshuffle** fetches a new batch from a random offset.

Each playing track credits its artist with a link to their Jamendo page
alongside the track's Creative Commons licence, as those licences require.

> Without this key the Free Radio tab stays hidden and only the Spotify tab is
> offered. `VITE_SPOTIFY_CLIENT_ID` is a separate and entirely optional key
> that unlocks full-track playback for Spotify Premium accounts.

### 5. Authentication, Themes & Profile Sync (Supabase)

Kopintar uses **Supabase Auth** (Email + Password) to authenticate users and persist their **Cafe Seat Name** (`display_name`), **chosen theme** (`theme_id` across 15 pixel scenes), and **Cups Brewed** counter (`cups_brewed`) across refreshes and devices.

> Without Supabase keys configured, Kopintar automatically falls back to browser-local `localStorage` auth so you can still run the full app locally.

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard) and copy your **Project URL** and **Publishable / Anon public key** from **Project Settings → API** (never use the `service_role` secret key in the frontend).
2. Add them to `frontend/.env.local` (git-ignored; see `frontend/.env.local.example`) and restart `npm run dev`:

   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your_publishable_or_anon_key_here
   ```

3. In **Authentication → URL Configuration**, set **Site URL** to `http://localhost:5173` and add `http://localhost:5173/**` (and `http://127.0.0.1:5173/**`) to **Redirect URLs**.
   - *(Optional for local dev)* Toggle **Authentication → Providers → Email → Confirm email** off if you want new signups to enter the Lobby immediately without confirming via email.
4. Run the following SQL in **Supabase → SQL Editor** to create the `profiles` table, Row Level Security policies, and automatic signup trigger:

   ```sql
   create table if not exists public.profiles (
     id uuid primary key references auth.users (id) on delete cascade,
     display_name text,
     theme_id text not null default 'theme1',
     cups_brewed integer not null default 0,
     updated_at timestamptz not null default now()
   );

   alter table public.profiles enable row level security;

   create policy "Users can view own profile"
     on public.profiles for select
     using (auth.uid() = id);

   create policy "Users can insert own profile"
     on public.profiles for insert
     with check (auth.uid() = id);

   create policy "Users can update own profile"
     on public.profiles for update
     using (auth.uid() = id);

   create or replace function public.handle_new_user()
   returns trigger
   language plpgsql
   security definer set search_path = ''
   as $$
   begin
     insert into public.profiles (id, display_name, theme_id, cups_brewed)
     values (
       new.id,
       coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
       coalesce(new.raw_user_meta_data ->> 'theme_id', 'theme1'),
       0
     )
     on conflict (id) do nothing;
     return new;
   end;
   $$;

   drop trigger if exists on_auth_user_created on auth.users;
   create trigger on_auth_user_created
     after insert on auth.users
     for each row execute procedure public.handle_new_user();
   ```

**Theme Selection & Account Controls**
- **Login / Register:** Click the **Theme** button in the header to open a visual 2-column preview modal of all 15 themes (`theme1`–`theme15`) with live background switching.
- **Lobby:** Click the **Theme** desktop icon to open the scrollable `ThemeWindow`, or open **Profile** to edit your Cafe Seat Name, view your synced **Cups Brewed**, or **Log Out**.

---

## Key API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Backend health check |
| `POST` | `/api/session/recommend` | Returns `recommended_minutes`, `audio_strategy`, `ucb_score`, `all_ucb_scores`, `hydration_tip`, `spotify_tracks`, `context_vector` |
| `POST` | `/api/session/decompose` | Accepts `multipart/form-data` (`recommended_minutes`, `task_title`, `task_category`, optional `raw_text`, `quiz_count`, `file` PDF) and returns `micro_steps` + `quiz` |
| `POST` | `/api/session/feedback` | Updates `LinUCB` with `{ context_vector, arm_index, reward }` and returns `previous_ucb`, `updated_ucb`, `all_ucb_scores` |

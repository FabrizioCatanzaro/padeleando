# CLAUDE.md — PADELEANDO

## Project Overview

PADELEANDO is a full-stack web app for managing padel tennis tournaments. It supports three tournament formats (Liga/Americano/Copa), two modes (Free players/Fixed pairs), live match tracking, standings, stats, invitations, and public sharing of tournaments. Users have public profiles with personal stats (win %, streaks, recent matches, frequent partners, americano championships). Paid plans go by role (Jugador+, Organizador, Combo, Club) and unlock extra features; playing and signing up are always free. Profile photos are free for everyone. An admin dashboard is available to users with `role = 'admin'`.

---

## Current Status (updated 2026-12-20)

- **In progress: Logros** — branch `feat/logros` (both repos). The four stages done: achievements on the profile, the notification, the closest one in Inicio and sharing as a story (see [Logros](#logros)). `user_achievements` is already in production. Plan: https://claude.ai/artifact/XcsrrZVc9VKvkxQxPCY2PX · mockup: https://claude.ai/artifact/Ly99JxPCq5jt5CdSpokysC
- **In progress: Clubes base** — branch `feat/clubes-base` (both repos), stage A of the plan Club (Project doc `claude/plan-club.md`). Province and locality for clubs, the location filter, "Solicitar club" with the owner claim and the admin location review (see [Clubes y ubicación](#clubes-y-ubicación)). Mockup: https://claude.ai/artifact/6UySQdZE4u4ReJxggKXUxW. Pending: the real test, and "Completar con Georef" once in Admin › Clubes › Ubicaciones after the deploy.
- **In progress: Reservas v2** — branch `feat/reservas-v2` (both repos), stage B of the club plan (Project doc `claude/plan-club.md`). B1 and B2 done: price bands, courts without light and the light fee (see [Precios de reservas](#precios-de-reservas)); club staff with permissions by area (see [Encargados de club](#encargados-de-club)). B3 done: online full payment, deposit or pay at the club, 10-min hold, cancellation deadline and refunds (see [Cobro de reservas](#cobro-de-reservas)). B4 done: weekly fixed turns (see [Turnos fijos](#turnos-fijos)). B5 done: booking mails, 24 h reminder and daily agenda (sent by the API). B6 done: club panel (see [Panel del club](#panel-del-club)).
- **In progress: Caja, bar y stock (etapa C)** — branch `feat/club-caja` (both repos), its own PR after A+B. C1a done: Configuración › Caja y bar and the panel's Stock › Productos (see [Catálogo del club](#catálogo-del-club)). C1b done: panel › Caja (see [Caja del club](#caja-del-club)). C1c done: Caja › Vender. C1d done: offline queue and phone layout. C1e done: the Club plan is on (see [Plan Club](#plan-club)). C1 is complete. Mockup: https://claude.ai/artifact/X1TFBbPrmGcNQKXDyaocFY
- **In progress: Panel de admin** — branch `feat/admin` (both repos). Administración is a module with Resumen · Usuarios · Torneos · Clubes · Notificaciones (see [Administración](#administración)). Plan: Project doc `claude/admin-plan.md`. Mockup: https://claude.ai/artifact/LZVgbwzhvAVnmdGcDLRwLT
- **In progress: Ayuda** — branch `feat/ayuda` (front only). The footer keeps only the logo, "© year Padeleando" and the version; its links moved to `/ayuda`, which replaces the tutorial with screenshots and the old FAQ (see [Ayuda](#ayuda)).
- **In progress: Editar categoría** — branch `feat/categoria-editar` (front only, no API change). The category edit moved to its own page, `/cat/:id/editar`, and every on/off setting uses one switch (see [Editar categoría](#editar-categoría)).
- **In progress: Vista del torneo** — branch `feat/torneo-vista` (both repos). The seven stages done: live match on the server, the match number on every card, live scoring inside the tournament, the new header, the live bar, the Info/Resumen tabs, and the real test with performance (CLS 0 on the tournament, the public view and Inicio) (see [Número de partido](#número-de-partido) and [En vivo](#en-vivo)). Plan: Project doc `claude/torneo-vista-plan.md`. Mockups: https://claude.ai/artifact/PV5BG3fPkNN1TXBDZyN9We
- **In progress: Perfil de club** — branch `feat/club-perfil` (both repos), the six stages committed, pending the real test. Resumen · Reservar · Fotos · Gestión, `/club/:id/torneos`, `/club/:id/editar`, gallery, follow, floor color per court and opening hours past midnight (see [Perfil de club](#perfil-de-club)). Mockup: https://claude.ai/artifact/M7X6TF6Pdi8pCbkXiYND9m
- **In progress: Cards de torneo** — branch `feat/cards-torneo` (both repos). One card system for every tournament list plus a Calendario tab (see [Cards de torneo](#cards-de-torneo)). Mockup: https://claude.ai/artifact/BtVLoLqXkyWLei3ogEyLYT
- **In progress: Home público** — branch `feat/home-publico` (both repos). New landing for visitors at `/` (see [Portada del visitante](#portada-del-visitante)). Mockup: https://claude.ai/artifact/NQ7phGaJwe1fwSHBSA4FTY
- **In progress: Planes por rol** — branch `feat/planes` (both repos). Stages 1 and 2 of 5 done: plans by role (Jugador+, Organizador, Combo; Club is given by the admin, see [Plan Club](#plan-club)) and online signup payment with commission (see [Cobro online](#cobro-online)). Next: launch period, boost, referrals. Business model: Project doc `claude/modelo-de-negocio.md`. Pending before release: the six Mercado Pago preapproval plans (`MP_PLAN_ID_<PLAN>_<PERIOD>`).
- **Previous: Perfil** — branch `feat/perfil`, the five stages done and merged into `staging`. The API carries the new profile (see the API's CLAUDE.md › Perfil), `/perfil/editar` is live, the register form asks for Nombre/s and Apellido/s, `/u/:username` has the new header (vertical photo, name on two lines, attribute strip) and an old username redirects through `moved_to`. Organizers open the player sheet from Jugadores, Gestión and Inscripciones; Seguridad connects or disconnects Google; the admin corrects the gender and lifts the username wait. Mockups: https://claude.ai/artifact/3EXHdQ9P3uexvEc99tTa8U
- **Last sprint: Navegación por módulos** — on `staging`, PR `staging` → `main` pending. The same PR carries the americano from 4 to 32 pairs. Logged-in users get a left sidebar (≥1024 px) and a glass bottom bar (mobile) with Inicio · Partidos · Torneos · Padeleros · Perfil, a Crear menu, a new Inicio and one screen per module. No schema change: every new endpoint is read-only. See [Navegación](#navegación). Plan: https://claude.ai/artifact/GC9aYGdjAfUNyqHRokNKKT · mockups: https://claude.ai/artifact/2m1JUEys3vakLZaFwjF23o
- **Previous sprint: Amistosos** — merged to `main` (front PR #45, API PR #38). Friendly 2 vs 2 matches outside any tournament that count toward the profile once the rival team accepts the result: open matches people join from `/amistosos`, played matches loaded with their result, proposals and counter-proposals, guests who claim their slot by link, reminders generated on read, the profile filter Todos / Torneos / Amistosos, an edit screen and a club-name search. Design doc: https://claude.ai/artifact/2y4oNfCD6oWt2FewGrzHC1
- **The friendly schema is in production since that deploy**: `db:init` creates `friendly_matches`, `friendly_match_players` and `friendly_match_proposals`, widens `notifications_type_check` and adds `uq_friendly_reminder`. It was tested on a Neon branch that has been deleted.
- **Sprint before: Copa** — merged to `main` (front PR #44, API PR #37). It shipped the Copa format (groups + playoffs, or direct bracket, copa de plata, prizes, per-player WhatsApp/availability), the redesigned tournament setup (`Setup.jsx`: format cards with photos, config/info sub-steps, segmented `StepBar`, one-row pair loader, summary aside), WhatsApp for the multi-day liga, and the mail domain change to `soporte@padeleando.ar` (Resend now sends from `padeleando.ar`). Design doc: https://claude.ai/artifact/X8KtqZZQamuNXRxhBDqftw
- **Production DB already has the Copa schema** (`copa_config`, `bracket_plata`, `pairs.zona`, `tournament_players` data columns, `court_id`, `tournament_prizes`). `db:init` re-applies it as a no-op.
- **Local dev points at the production database** (`padeleando-api/.env`, backed up in `produccion.env`). For risky work, create a Neon branch of `production` (project `weathered-morning-55905272`), point `.env` at it, and delete the branch when done. Test data is named `TEST …` and deleted at the end.
- **Git flow:** feature branch from `staging` → commits authored by Fabrizio Catanzaro → `merge --ff-only` into `staging` → Fabrizio pushes and opens the PR `staging` → `main`. Never commit `.claude/` or `.mcp.json`.
- **Open items:**
  - Navegación follow-ups: Feed and Ranking in Padeleros (shown as "Próximamente"); unconfirmed club bookings in Inicio › Pendientes once bookings ship; a player directory with a category filter in Padeleros › Jugadores.
  - Amistosos follow-ups: playing data (dominant hand, preferred side) on the user's profile; a locality filter once clubs carry their locality (`GET /friendlies/localities` is kept for it); email reminders through a scheduled GitHub Actions workflow; linking a friendly to a club booking.
  - Super tie-break as a match format (left out of the Copa sprint on purpose, "option b").
  - TV mode (`TvOverlay`) shows the main bracket only, not the copa de plata.
  - Fecha generation can still warn "ya no se completa el todos contra todos" mid-season after a withdrawal (the last fecha was fixed; the general case is a pessimistic warning, not a wrong fixture).
  - Pre-existing test rows in production, not from the Copa sprint: players "Test Jugador Uno", "Test Jugador Dos", "Test Claude".

---

## Repositories

| Repo | Path | Purpose |
|------|------|---------|
| Frontend | `c:\Users\Fabry\Programacion\padeleando` | React + Vite SPA |
| Backend API | `c:\Users\Fabry\Programacion\padeleando-api` | Express REST API |

Both repos are independent — they are **not** a monorepo.

---

## Tech Stack

**Frontend**
- React 19.2 + React Router 7.13
- Vite 6.3 (build tool)
- Tailwind CSS 4.2 (via `@tailwindcss/vite` plugin — no `tailwind.config.js`)
- Lucide React (icons)

**Backend**
- Node.js + Express 5.2
- Neon serverless PostgreSQL (`@neondatabase/serverless`)
- JWT authentication (1h access token, 6h opaque refresh token — both httpOnly cookies; the refresh token is stored hashed and rotated on every use)
- Bcrypt for password hashing
- Resend for transactional email (password reset, email verification)
- Cloudinary for image uploads (avatars, tournament photos)
- Mercado Pago for subscriptions (routes live; list prices not final yet), plus OAuth Connect so a Premium club owner can link their own MP account and collect booking payments in-app

---

## Dev Commands

### Frontend (`padeleando/`)
```bash
npm run dev       # Start Vite dev server (http://localhost:5173)
npm run build     # Production build → dist/
npm run preview   # Preview production build
npm run lint      # Run ESLint
```

### Backend (`padeleando-api/`)
```bash
npm run dev       # Start Express server with nodemon (http://localhost:3001)
npm start         # Start without hot reload
```

---

## Environment Variables

### Frontend (`.env.local`)
| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Backend base URL (`http://localhost:3001` in dev, `https://padeleando-api.onrender.com` in prod) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID |

### Backend (`.env`)
| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `PORT` | API port (default: 3001) |
| `CORS_ORIGIN` | Allowed frontend origin |
| `FRONTEND_URL` | Used in email links (verification, password reset) |
| `JWT_SECRET` | Signs access tokens |
| `GOOGLE_CLIENT_ID` | Google OAuth verification |
| `RESEND_API_KEY` | Transactional email service |
| `MAIL_FROM` | Sender address for emails (default: `Padeleando <onboarding@resend.dev>`) |
| `SURVEY_URL` | Link to the satisfaction survey in the account-deletion goodbye email (falls back to `FRONTEND_URL`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud for image uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `MP_ACCESS_TOKEN` | Mercado Pago token (subscriptions) |
| `NODE_ENV` | `production` or `development` |

---

## Architecture

```
Browser
  └── React App (AuthContext + ThemeContext)
        └── React Router routes
              └── Components
                    └── useTournament hook  ←→  src/utils/api.js  →  Express API  →  Neon DB
                                                                                  →  Cloudinary (images)
```

- **`src/utils/api.js`** is the single API client. It handles auth token refresh on 401 automatically. All HTTP calls must go through it.
- **`src/context/AuthContext.jsx`** wraps the entire app and provides `user`, `login()`, `logout()`, `isLoggedIn`.
- **`src/hooks/useTournament.js`** is the central hook for all tournament operations (matches, players, pairs, scores, bracket). Components should use this hook rather than calling `api.js` directly.
- **`src/utils/helpers.js`** normalizes API responses (`adaptTournament`, `adaptMatch`, `adaptPair`), patches stale bracket names (`patchBracketNames`), and calculates standings client-side (`calcStandings`).

---

## Key Conventions

### Code style

- **No multi-line comments.** Comment only when the context is impossible to grasp otherwise, and in a single short line.
- The long reasoning — why a criterion was chosen, what measurement backs it, what bug motivated the change — goes in the commit message or in this file, never in the source.

### API Calls
- **Never use `fetch()` directly in components.** All API calls go through `src/utils/api.js`.
- The api wrapper handles 401 → token refresh → retry automatically.
- Multipart (file upload) calls use `reqMultipart()` internally — exposed as `api.auth.uploadAvatar`, `api.photos.upload`.

### Data Normalization
- API responses are always normalized through adapter functions in `helpers.js` before use:
  - `adaptTournament(t)` — normalize tournament; resolves `linked_name`, patches bracket names
  - `adaptMatch(m)` — normalize match
  - `adaptPair(p)` — normalize pair

### Name Resolution (`linked_name` pattern)
- When a user accepts an invitation, their player slot gains a `user_id` link. From that point on, the backend returns `u.name AS linked_name` alongside `p.name` for all player queries.
- `adaptTournament` resolves every player to `linked_name ?? name`, so components always show the real account name.
- Bracket names are baked into the stored JSONB. `patchBracketNames` (called inside `adaptTournament`) re-derives all pair/winner names from the current player list, fixing stale stored names retroactively.
- Consequence: **all name resolution happens in `adaptTournament`**. Backend queries must include `LEFT JOIN users u ON u.id = p.user_id` and `u.name AS linked_name` wherever players are fetched.

### Standings
- Always calculated **client-side** with `calcStandings(players, matches)` from `helpers.js`.
- Sorted by: wins → point differential → points for.
- In americano format, the champion is determined by `bracket.final.winner_id`, not the standings table.
- **A match never ends in a draw.** There is no such thing in padel: `MatchForm` won't let you save one, `POST/PUT /matches` reject `score1 === score2`, and `calcStandings` discards any equal score it finds (legacy rows only) instead of awarding it to anyone.

### Stats
Three surfaces, all fed from the same primitives — keep them consistent with each other:

- **Tournament** (`Stats.jsx` › "Este torneo") and **category** (› "Históricas", premium gates the advanced block) are computed client-side from `players` + `matches`.
- **Profile** (`GET /groups/user/:username`) is computed in SQL, plus in-memory merges in `lib/profileStats.js`.

**Evolución de las parejas** (`Stats/EvolucionParejas.jsx`, rules and tests in `utils/evolucion.js`): place or points of each pair after each fecha, only in the multi-day liga with pairs, gated by the category owner's Organizador plan. Up to three pairs carry the `--color-chart-*` colors, the rest stay gray, and a pair keeps its color while selected.

Rules that keep the three from drifting:

- **Knockout matches are not in the `matches` table** — americano and copa keep them inside `tournaments.bracket` (JSONB), and the copa's consolation draw inside `tournaments.bracket_plata`. Any stat that counts matches must expand them: `bracketNodes` (every round, including `dieciseisavos` and `tercer`) and `getAllMatches` on the client, `expandBracketMatches` on the profile. Forgetting this is why the profile used to show a championship whose matches didn't exist.
- **Group historical stats must key on player identity, not on `players.id` or on the name.** The same person gets a new `players` row per jornada, and names repeat: use `linked_username` when the slot is linked, the normalized name otherwise (`playerKey` in `Stats.jsx`).
- **Never re-derive a winner by parsing a label** — `getTournamentWinners(t)` returns the winning player ids; `getTournamentWinnerLabel` is just its join. Names contain `&`.
- **Titles count every format.** `stats.titulos` = `titulos_liga` (finished liga standings, or the liga playoffs final) + `campeon_americano` + `campeon_copa` (both from `bracket.final`). Winning the copa de plata is not a title.
- **At 3 sets, `score1`/`score2` are sets won, not games.** Anything that counts or compares games (table difference, biggest win, close matches, totals) goes through `utils/games.js` (`gamesDe`, `margenDe`, `esAjustado`, `resultadoDelGanador`), mirrored in the API's `lib/games.js` (`gamesJoin` for SQL). The winner still comes from the score. The copa table keeps the set difference before the game difference.
- **The winrate ranking is smoothed** (`rankedWinRate`, prior of 2 matches toward the category mean) so a 1-0 record doesn't outrank an 18-4 one. The table still displays the real percentage.
- Neon returns `DATE` columns as JS `Date` objects: use `dayKey()` before comparing or sorting them as strings.
- **A tournament's date is `tournamentDate(t)`**, not `created_at` — the jornada is usually loaded a few days after it was played (13 of 28 tournaments differ, by up to 13 days). Order is `event_date` → first `played_at` → `created_at`.
- Anything that walks the whole history per jornada (rank-per-jornada, head to head) must accumulate in **one** pass; recomputing the ranking for each jornada is quadratic. `buildRankHistory` and `buildHeadToHead` measure 1 ms at 100 jornadas.

**Check the data before building a stat**, and when the data isn't there yet, ship the stat hidden rather than wrong. Three of these currently compute to zero on purpose and light up on their own:

- **Sets** (`countSetStats`) only counts best-of-three matches and returns `disponible: false` while none exist — with one set, "sets won" equals "matches won" and a comeback is impossible. `sets` is filled on 18% of matches and none has used the 3-set format yet.
- **Blowout** = 6-0, or every set 6-0 in a best-of-three (`countBlowouts`). No 6-0 exists yet: matches are played to 3, 4 or 6 games, so the shutouts on record are 1-0, 3-0 and 5-0. Do **not** replace this with a games-difference threshold — that was tried and a `>= 4` matched 2% of matches while "loser scored zero" would flag a 1-0.
- **Follow ranking** (`buildFollowRanking`) compares the user against the people they follow; it needs 2+ people with matches to render, and today there are 2 follows in the whole database. It adds each user's knockout matches so the numbers match their profile.
- **Confirmed friendlies count in the profile** (not in tournament or category stats). They never add titles. See [Amistosos](#amistosos).
- `ajustados` (1-game margin) is the one "close match" measure that means the same at any match length — 41% of matches qualify.
- `duration_seconds` covers 69% of matches, so anything derived from it must say how many matches it measured.
- Leagues run on a fixed weekday: the profile's weekday chart only renders with 3+ active days, otherwise it is five empty bars.

**The profile's advanced stats are gated server-side.** `GET /groups/user/:username` returns them only to the owner, or to anyone if a premium user opted in via `users.advanced_stats_public` (default `false`). The queries that only feed that block are skipped entirely when it won't render. The frontend's `canSeeAdvanced` mirrors the same rule for the UI and the profile snapshot, but it is cosmetic — the payload is the source of truth, so don't put those fields back into the public response.

### Encabezado del torneo

- `Main/TournamentHero.jsx`: the gallery cover (`cover_url`, Cloudinary 1600×900) or `/formatos/<format>-1200.webp` behind a scrim made from `--color-base`, so it works in both themes. Level tag, format pill, state pill, the name, date and club, organizer, rules and flyer.
- The state card on the right depends on the state and on who looks: the viewer's registration before the tournament starts (`RegistrationCard`, see [Cobro online](#cobro-online)), organizer before starting (loaded pairs against the capacity in the same unit, pending registrations, Gestionar), in progress (played of total, the next fixture match, "Empezar el próximo" through `acciones.vivo`), live (each match with number, court, games and clock) and finished (champions from `getTournamentWinners`, the final's score, "Ver las fotos" scrolls to `#fotos`). A tournament that didn't start and has no signup shows no card to the public.
- Below, four data cells that also depend on the state. Total matches = played + fixture not live + live.
- **Resumen** (`Tournament/ResumenTab.jsx`) is the first tab of a finished tournament: podium (champions; runners-up, third or semifinalists from the bracket; a liga links to its final table), highlights that only show with data (longest match with its number, matches won by one game, time on court with how many had a duration) and the final and semis with their number.
- **Info** (`Tournament/InfoTab.jsx`) is for whoever doesn't manage: first tab before the tournament starts, last after. Format explained, category, price, courts, when and where, organizer, prizes and rules. The roster stays hidden until it starts, so it doesn't list pairs.
- **Antes de arrancar** (`Tournament/AntesDeArrancar.jsx`): the organizer's steps before the first match (created, inscription, roster, fixture) in one slim strip, each pending one with its shortcut. With every step done it disappears, except for one line in Gestión.
- **Which match goes next** is decided in one place, `utils/cola.js` (tests in `test/cola.test.js`): `porJugar` orders the fixture (the fecha in play or without dates, then overdue ones, then the ones that haven't started, postponed last) and `siguientesPorCancha` never offers a later fecha or ronda while an earlier one has matches left. `GET /me/live` mirrors the order in SQL.
- **Unconfirmed work survives leaving the tab** (`utils/borrador.js`, localStorage with a signature of the pairs): the group draw and its seeds, new pairs being placed, a new fecha and a bracket being reorganized. It is dropped on confirm, on cancel or when the pairs change.
- **Canchas ahora** (`Tournament/CanchasAhora.jsx`) goes in `AdRail`'s new `extra` (above the ad from 1280 px, above the content below): each court with its live match, or free with the next fixture match (assigned to it, or unassigned) and "Empezar" there. `Live/cuerpoVivo.js` builds the live body from a fixture match, shared with the header. A free court with nothing queued offers "Cargar" (not in a liga por fechas): `TournamentPage` sets `pedidoNuevo` `{ court, n }`, switches to Partidos, and `Matches`/`Previa` open a draft `c<n>` on that court.

### En vivo

- A match in play lives on the server (`tournament.live_match`, see the API's CLAUDE.md › En vivo). The browser keeps only drafts: the load forms of `Matches` and `Previa` (localStorage) before a match starts.
- `useTournament` exposes `handleLiveStart`, `handleLiveOps` (sends a batch and answers `{ entry }`, `{ reintentar }` or `{ error }`; it never touches the local score), `handleLiveCancel` and `handleLiveFinish` (saves with `liveId`, the API removes the entry). `Main` passes them as `acciones.vivo`.
- `components/Live/LiveMatchCard.jsx` is the one live card: number, phase, court, clock with pause, games per set and, with `canEdit`, the +/− buttons, pause, next set, finish and cancel. Liga and previa show it in "En juego" above the drafts; the bracket below the tree; the spectator in `SpectatorLive`.
- **Taps never go out one by one.** `LiveMatchCard` keeps the unsent taps in `hooks/useLiveQueue.js` (pure rules and tests in `utils/liveQueue.js`): the card repaints alone, and the batch leaves 1.5 s after the last tap (at once for the clock, on finish, on unmount and when the tab hides), with one request in flight at most. Sending each tap let an old answer overwrite a newer score and repainted the whole tournament twice per tap. Without a connection the score stays and is resent every 5 s as absolute sets, so a lost answer never counts a game twice.
- Server lists go through `fusionarVivos` (highest `version` per entry wins): a late poll can't bring back an old score.
- The format (1 set / 3 sets) is chosen on the live card, in any tournament and bracket, only while the first set is in play: going back to 1 set would drop games. A set stops at 7 games (`MAX_GAMES`, mirrored in the API).
- Starting: "Empezar" on a fixture match or on a draft (or its timer) calls `handleLiveStart`; in the bracket, "Empezar partido" on the match card. "Cargar resultado" still opens a draft for a match that was not followed live.
- Whoever manages also refreshes every 30 s while there are live matches: another organizer or the live bar may change them.
- At 3 sets, every surface shows the games of each set, never the sets won alone: `setsVivo(entry)` (closed sets with their winner, the one in play last) and `SetsLinea` ("4–6 6–3", the set in play in white). The card labels its columns S1, S2… with the set in play in red.
- Every clock reads `pausedAt`/`pausedMs`. Never compute elapsed time from `startedAt` alone.
- **Live bar** (`Shell/LiveDock.jsx`, mounted by `LiveDockGate` in the Layout only when `useSummary().live > 0` and the route shows the bottom nav; lazy). It reads `GET /me/live` every 15 s while visible and edits with the same endpoints as the tournament, through `LiveMatchCard` (`grande`, with `numero` = `played` + order by start). From 1024 px a floating bar with one chip per match and a panel above; below, a pill over the bottom nav that opens a sheet. It hides the tournament whose page is open (`/cat/:g/torneo/:id`, `/view/:id`) and is mounted after the Footer and adds its own spacer, so the footer stays above the bar. "Empezar" starts the next fixture match the API sends in `next`.

### Número de partido

- Every match card shows its number in the order it was played: `utils/matchNumbers.js` (tests in `test/matchNumbers.test.js`). The number covers the `matches` table, both brackets and the live entries; a W.O. was not played and shows "W.O." instead.
- The start time is `started_at` (matches and bracket nodes, set by the API from the live entry). Older matches fall back to `created_at` minus the duration; older bracket nodes without a time go after everything, by round.
- A live match is numbered by its start, so it keeps its number when it ends.
- `MatchCard` computes its own number (`numeroDeMatch`, cached per tournament object) and exports `MatchNumber`, the left column. `BracketPlayedCard` uses the same column; the bracket tree shows `#n` in its header. Lists sort with `porNumeroDesc`.

### Día y hora del partido

- `utils/cuando.js` (tests in `test/cuando.test.js`) writes the text of every match card: "dom 20/12 · 18:00 h". Never format it by hand in a card.
- **What the organizer scheduled always wins** (Fabrizio, 2026-12-20), before, during and after the match. The real start (`started_at`) shows only when nothing was scheduled.
- `cuandoVivo` reads the fixture or the bracket node's `programado`. A played match carries its own `scheduled_date` and `scheduled_at`, because the fixture row is deleted on save.
- `groupMatchesByDate` groups by that same day. The match number still follows the real order of play.

### Americano

- 4 to 32 fixed pairs (`AMERICANO_MIN_PAIRS` / `AMERICANO_MAX_PAIRS` in `helpers.js`, mirror of the API's `lib/americano.js`). Below the minimum it is a draft.
- Every pair enters the bracket. When the count doesn't fill a round (4, 8, 16, 32), the best pairs of the previa skip the first round. `americanoDirectas(n)` computes how many and which rounds; `AvisoDirectas` shows the warning in `Setup`, `PairManager` and `Bracket` before generating it.
- Below 8 or above 16 the bracket comes in the copa shape (byes, `dieciseisavos`), which `Bracket` already renders.

### Copa

- Two variants in `copa_config.mode`: `zonas` (groups by fechas, then playoffs) and `cuadro` (direct elimination). Always fixed pairs, up to 32.
- **The API calls the groups `zonas`; the UI always says "grupos".** `pairs.zona` is 1-8; `grupoNombre(n)` renders "Grupo A".
- Group tables use `copaStandings` (points → wins → set diff → game diff → games for → pair id), not `calcStandings`. `src/utils/copa.js` mirrors `src/lib/copa.js` in the API.
- Playoffs: `ArmarCuadro` asks `POST /tournaments/:id/copa/cuadro` for a proposal (seeds, `pendientes`, `sin_grupo`), lets the organizer reorder, and confirms with `PUT`. The organizer reorders by dragging the grip (pointer events on `window`, auto-scroll near the edges) or with the arrow keys on it. The order is kept in localStorage (`padeleando:cuadro:<id>`) and reapplied while the proposal has the same pairs, because the API draws a new order on every POST: leaving the tab no longer re-draws. "Sortear de nuevo" / "Recalcular" and arming the bracket clear it. `crucesPrimeraRonda(n)` must match the API's `primeraRonda`. Once armed, the group phase is frozen (409).
- `Copa/PlataTip.jsx` explains the copa de plata; put it next to the name wherever the organizer or a player first meets it.
- The bracket tree sits on a dotted surface (`FONDO_CUADRO`, `background-attachment: local`); phase titles are chips so they don't band over the dots. On mobile a Lista / Cuadro completo toggle (remembered in `padeleando:cuadro-vista-movil`) switches between the round selector and the full tree, scrollable in both axes.
- Every bracket match shows its day and time (see [Día y hora del partido](#día-y-hora-del-partido)); a played one also shows its duration.
- `Bracket` takes `cup="plata"` for the consolation draw; every bracket endpoint selects it with `?copa=plata`. Bracket matches carry day, time and court in `programado`.
- Per-player availability and WhatsApp live in `tournament_players` (one row per tournament), not `players`. The API filters them by viewer: organizer sees all, a player in the tournament sees visible WhatsApps, nobody else sees any.
- Quota: free owners get 1 copa per month per category, and it also counts toward the 2 monthly tournaments.

### Amistosos

- Routes: `/partidos` and `/partidos/mios` (Partidos › Explorar / Mis partidos; old `/amistosos` redirects to `/partidos`), `/amistosos/nuevo` (4-step wizard with `StepBar`), `/amistoso/:id` (detail, "duelo" layout) and `/amistoso/invitacion/:token` (a guest claims their slot). Components in `src/components/Friendly/`, helpers in `src/utils/friendlies.js`, client in `api.friendlies`.
- **The UI says "amistoso"**; the API and the code say `friendly`.
- The status shown is the one the API derives (`abierto`, `completo`, `falta_resultado`, `por_confirmar`, `confirmado`, `cancelado`, `vencido`). Don't re-derive it on the client.
- A `link` (private) match shows "Privado" with a lock on its card. Its share URL carries `?t=share_token`.
- Without a session, "Sumarme" opens a sheet with login/register and `?redirect=` back to the match, never a hard redirect.
- The creator invites a guest with the "Invitar" pill on their row: `ShareFriendlyModal` with `guest` builds the invite message.
- `/amistoso/:id/editar` (`FriendlyEdit`) shows only when `viewer.can_edit`. A played match edits its data but not the format; the result stays. Pickers shared with the wizard (`DurationPicker`, `MoneyInput`, `VisibilityPicker`, `ChoiceChip`, `TimePicker`) live in `parts.jsx`. `TimePicker` is one list from 00:00 to 23:30 every half hour with a short scrolling dropdown: the native time input built its list from the device's current time.
- The open list filters by "Cerca de mí", date and club name (debounced search). There is no locality filter yet.
- **Profile**: when `data.amistosos > 0`, `ProfileView` shows the Todos / Torneos / Amistosos selector over Resumen, Partidos and Estadísticas. Each source is fetched once (`api.groups.byUsername(username, source)`) and cached. The header, the rail and the snapshot always show the total. A friendly row in the match list opens `/amistoso/:id` (`profileMatchHref`).
- Notifications: `friendly_*` types go through `FRIENDLY_TEXT` in `notifText.js`; `friendly_reminder` picks its text from `n.body` and shows an `AlarmClock` icon.

### Navegación

- The logged-in frame lives in `src/components/Shell/`. `navConfig.js` is the single source of the modules, their routes, icons, badge counters and the routes that hide the bottom bar (`HIDE_BOTTOM_NAV`: full-screen forms such as `/amistosos/nuevo`).
- `Sidebar` shows from 1024 px: icons only up to 1279 px, full from 1280 px. It carries the Crear button, the modules and "Tus clubes" (only when the user owns a club). `BottomNav` is the glass bar below 1024 px; its `＋` opens `CreateMenu` as a sheet. `SectionTabs` is the header and tab row of every module; a tab with `soon` renders "Próximamente".
- `<main>` is `min-h-screen`, so the footer never shows on the first screen while a page loads: before, it showed and then jumped down, 0.03–0.23 CLS on every mobile page.
- On mobile the Layout adds `pb-[calc(104px+env(safe-area-inset-bottom))]`. Anything fixed to the bottom (sticky bars, `InstallPrompt`) must sit above the bar with the same offset. `GroupView` and `TournamentPage` show their own tabs at the top for this reason.
- Ads: `AdBanner` keeps the real proportion of the originals (2304:1856, 300×242 at 300 px): Cloudinary `c_limit` with a 300/600/900 `srcset` and `object-contain`, so a banner is never cropped; one in another proportion gets bars. It mounts only the active image and the next one, starts on a random banner, rotates every 7 s only while on screen and stays still with `prefers-reduced-motion`. The images live in Cloudinary under `ads/`, and every banner links to `publicidad@padeleando.ar`.
- **Where ads go.** From 1280 px, a 300 px right column. `AdRail` wraps the content below the page's header and tabs: Partidos, Torneos › Explorar and Mis torneos, Padeleros › Organizadores and Clubes, Notificaciones and the legal pages, plus the wide pages (category, tournament and `/view`, profile), whose hero and tabs stay full width. Inicio, Organizar, Jugadores, Ayuda, the club's Resumen and `/club/:id/torneos` have their own right column with the ad at the bottom; the club's Reservar tab shows the banner at the end, at every width, so the grid gets the full width; `FriendlyDetail` puts it at the foot of its 320 px column. The Layout has no ad column.
- Below 1280 px, `AdInline` shows the banner centered at 300 px at the end of the content, before the footer: Inicio, Torneos, Partidos, Padeleros › Organizadores and Clubes, category, tournament (only when the viewer can't manage it, so `/view` and players), profile, club and Ayuda. Not in Notificaciones, nor in a tournament you manage. Never a fixed bar: the bottom nav owns the bottom edge.
- No ads on full-screen forms (`HIDE_BOTTOM_NAV`), Setup, `/nivel`, login and register, admin, subscription or TV mode.
- Put `AdInline` inside the view, after its data arrived: content loading above it would push it down and count as CLS. Wide content inside `AdRail` must scroll inside its column (the bracket uses `xl:overflow-x-auto`): at 1280 px with a session the central column is about 630 px.
- Counters come from one request: `useSummary()` is a shared store over `GET /me/summary`, refreshed on route change and on tab focus (15 s apart at most). Call `refreshSummary()` after an action that changes a pending count. No module asks for its counters separately.
- Routes: `/partidos`, `/partidos/mios`, `/torneos`, `/torneos/calendario`, `/torneos/mios`, `/torneos/organizar`, `/torneos/cobros`, `/padeleros/jugadores`, `/padeleros/organizadores`, `/padeleros/clubes`. `/amistosos` redirects to `/partidos` and `/#categorias` to `/torneos/organizar`; `/amistoso/:id` didn't change.
- **Inicio**: `StatRail`, `LiveBand`, `PerfilIncompleto`, `Pendientes` and `Agenda` (`GET /me/agenda`, shared rows in `shared/AgendaList.jsx`), then `ParaSumarte`: open friendlies (within 15 km when location is granted) and tournaments with open signup. Right column: `ResumenCard`, `ClubesCerca`, `ParaSeguir` (people to follow from `GET /padeleros/players`: companions you don't follow, then suggested, then organizers) and the ad. The category list of the old "Panel" home is gone.
- **Torneos**: Explorar (the `/api/home` showcase plus "Tus categorías": favorites and categories where you play, minus your own), Mis torneos (`GET /me/tournaments`, flat list, phases in `utils/tournamentList.js`) and Organizar (`GET /me/organize`). Organizar links into `GroupView` with `?tab=jugadores|estadisticas` and `?accion=editar|coorg` (owner only). Its quota bar uses the category owner's plan, like every plan gate.
- **Padeleros**: Jugadores (`GET /padeleros/players`), Organizadores (`GET /padeleros/organizers`, "Cerca de mí" sends lat/lon) and Clubes (`api.clubs.browse` / `nearbyStats`, i.e. `?stats=1`). Location goes through `hooks/useGeolocation.js`: it asks on tap, or on mount when the permission is already granted. The club page opens on the booking tab with `?tab=reservar`.
- The search lives in the header for every logged-in page: a bar from 1024 px, an icon below, and ⌘K / Ctrl+K anywhere (`shared/HeaderSearch.jsx`, palette loaded lazily). "Ver todos" opens the full results on Inicio with `/?q=`.
- The avatar menu hides "Tus clubes" and "Mis categorías" on desktop (the sidebar has them); the mobile sheet keeps them.

### Cards de torneo

- One system in `src/components/shared/tournament/`: `TournamentRow` (lists: category, Mis torneos) and `TournamentTile` (grids with photo: Explorar, Inicio › Para sumarte, Calendario). `cardModel(t, { group })` in `utils/tournamentCard.js` normalizes any endpoint's tournament; components never read raw rows.
- Every card shows the level tag (`LevelTag`, white: C7, Mixto 6, Suma 11 via `levelShort`, the tournament's `level` or the category's), the format pill and the status text. The status comes from `tournamentDisplayStatus`, plus `live`; a close upcoming date reads "Hoy", "Mañana" or "En N días".
- The tile's photo: flyer, then the gallery cover (`cover_url`), then `/formatos/<format>-600.webp`. Cloudinary crops it to 3:4 (`ownImage`). The row shows a photo only when there is a flyer or cover; otherwise the `DateStub`, because a category would repeat the same format photo on every row.
- The tile is an `<article>` whose title link stretches over it (`after:absolute`); links inside it (contacts) carry `relative z-10`. Never nest an `<a>` in the card link.
- A card never links to `/view/:id` by hand: `useTournamentPath()` (pure rule in `utils/tournamentPath.js`) sends the owner and the co-organizers to `/cat/:g/torneo/:id` and everyone else to `/view/:id`. It reads the owner from the row and the managed categories from `useSummary().managed_groups`. `/view/:id` doesn't redirect managers: "ver como espectador" opens it on purpose.
- The tile shows the organizer (avatar, name, category) and the club (logo, name, address).
- Categories follow the same language: `shared/category/CategoryTile` (Explorar › Categorías activas and the Home search; replaced `GroupCard`) and `shared/CategoryRow` (Tus categorías and the profile). Both show the category's `level` with `LevelTag` and the organizer by name; the role pill (`ROLE_META`) is in sentence case.
- `/torneos/calendario` (`Torneos/Calendario.jsx`, public): one `GET /api/home/calendar` per month, cached per month. From 1024 px a month grid; below, a strip of the month's days and "Ver mes". Dots use the format colors.

### Perfil de club

- `/club/:id` (`ClubProfileView`): `ClubHero` (cover or `padelcourt.webp`, open status, price from, Reservar, Seguir, WhatsApp, maps), the rail, and the tabs Resumen · Reservar · Fotos (only with photos) · Gestión de reservas (`can_manage_bookings`). `?tab=` opens any of them. Reservar and Gestión load with `React.lazy`.
- Resumen (`components/Club/Resumen/`): `ClubNextUp`, `ClubEvents` (3 tournaments, open friendlies, canchas abiertas "Pronto"), `ClubFreeToday`, `ClubActivityCharts` (CSS bars; the owner also sees the occupancy heatmap from `GET /clubs/:id/bookings/occupancy`), `ClubCourts`, `ClubChampions`, the gallery and ranking "Próximamente". `ClubAside` carries hours, contact, services, how to get there, Mercado Pago, owner and the change request.
- Everything the Resumen shows comes in `GET /clubs/:id/events` (`friendlies`, `champions`, `activity`) and `GET /clubs/:id`. "Jugadores" is `activity.jugadores_total`: people by identity, not `players` rows.
- `/club/:id/torneos` (`ClubTournamentsView`) replaces the old Agenda and Categorías tabs: state chips with counts, format, category, organizer and year, grouped by month, 10 at a time. Pure filters in `utils/clubTournaments.js`.
- The club's data (cover, logo, data, services, courts, photos, visibility) is edited in the panel's Configuración › Datos del club (`ClubEdit/ClubDatosForm.jsx`). `/club/:id/editar` only redirects there; `ClubEditModal` is only the admin's "new club". Courts and photos save on the spot; the rest with the sticky save bar, which compares against the loaded data. A court carries no price: it is loaded in Configuración › Precios.
- Services are a fixed catalog (`AMENITIES` in `utils/clubProfile.js`, mirror of the API's `lib/clubProfile.js`, icons in `amenityIcons.js`) plus free text. `courtSummary`, `courtFloorColor` and `priceFrom` live there too: never duplicate the court labels again.
- Floor color: 6 quick swatches or the system picker. Without one, the floor type decides. `CourtGlyph` draws the court.
- Gallery: 4 photos free, 16 with the Club plan or its trial (the category owner rule, here the club owner). A downgrade keeps the photos.
- **A club day can end after midnight.** A closing time lower than the opening is the next day; equal means 24 h (`dayWindow`). `businessDaySlots` gives `{ date, time, nextDay }` with the real date of each slot, and the next day starts after that early-morning spill. "Hoy" stays on the previous club day until it closes (`businessToday`). The API gets the real date of the first slot and the times in order.

### Portada del visitante

- `/` without a session renders `LandingView` (`src/components/Landing/`); `HomeView` only renders with one. On that route the Layout drops the `Header` and the `max-w-7xl` cap: the hero carries its own navigation.
- Own palette, the same in both themes: the `--color-land-*` tokens in `index.css`. Don't use `white`, `brand` or `surface` there; they change with the theme.
- One request: `GET /api/home` brings totals, tournaments with open signup (or the upcoming ones when there are none), open friendlies and the latest champions.
- Champions are bracket finals (americano, copa, liga with playoffs). The card shows the pair's photos (initials without an account), the category, the organizer and the tournament's `is_cover` photo as background; without a cover it stays plain.
- The signup quota is a label (`DISPONIBILIDAD`), never numbers, same as the tournament page.
- The live match in the hero and the profile in "Cada partido suma" are samples and say so ("ejemplo").
- The hero fills the screen (`min-h-svh`). From 1024 px it ends with a "Conocé más" cue that scrolls to the numbers; on short screens (≤ 820 px tall) the title and spacing shrink so the cue stays visible. On mobile the hero is taller than the screen and the live card peeking at the bottom invites the scroll.
- Motion: the hero enters once (`land-rise` with delays); headings reveal on scroll with `land-reveal`, a CSS `animation-timeline: view()` that leaves the text static where unsupported. `prefers-reduced-motion` turns everything off and the champions carousel becomes a plain scroll.
- Below 1024 px a "Crear cuenta gratis" bar appears once the hero leaves the screen; the Layout adds bottom padding and `InstallPrompt` sits above it.

### Perfil

- `/perfil/editar` (`components/ProfileEdit/`) loads `api.auth.profile()` and saves only the changed keys with one `PATCH /auth/me`. After saving it merges only the session fields into `login()`: document, address and emergency contacts never go to localStorage.
- Every field carries who sees it (`VisTag`: PÚBLICO, ORGANIZADORES, SOLO VOS). Changing the username or setting the gender for the first time asks for confirmation; both are irreversible for the user.
- **Avisos**: `notify_matches` turns off the in-app `match_scheduled` notifications (match scheduled, changed or postponed, new fecha, court assigned). Their text comes from `matchText` in `notifText.js` (the body is JSON from the API) and they open `/view/:id`.
- Countries come from `utils/countries.js` (ISO codes, Spanish names from `Intl`). Flags are local SVGs in `src/assets/flags/` (country-flag-icons, MIT), loaded one at a time by `CountryFlag`.
- Argentina's provinces and localities come from Georef (`utils/georef.js`, cached per session); if it fails, the fields fall back to free text.
- The page hides the bottom nav (`HIDE_BOTTOM_NAV`) because its save bar owns the bottom edge.
- **Ficha del jugador** (`shared/PlayerSheet.jsx`, `api.groups.ficha`): the private data a player loaded, for whoever manages the category. It opens from `GroupPlayers`, `PlayerManager` and `RegistrationsPanel` for players with an account. The API decides who may see it.
- Google Identity loads from `utils/googleIdentity.js` (`renderGoogleButton`), shared by login and Seguridad. Connecting may use another Google email; disconnecting needs a password.
- Registration prefills the WhatsApp visibility from `user.whatsapp_public`.
- **Perfil incompleto** (`Home/Inicio/PerfilIncompleto.jsx`, rules in `utils/perfilIncompleto.js`): Inicio lists the missing data from `summary.profile.missing` (nationality, birth date, gender, document, WhatsApp, hand, side, emergency contact), each linking to its section with `/perfil/editar#<section>`. The X hides it 7 days. Inicio waits for the summary (2 s at most) so the card doesn't push the page. A new checklist field goes in both mirrors.

### Logros

- 37 achievements: 31 for players, 5 for organizers and Padelero (bought a plan). The rules, goals and dates live in the API (`lib/achievements.js`); names, texts and groups in `utils/achievements.js`, icons in `components/Achievements/icons.js`. A new one goes in all three; the front skips a key it doesn't know.
- They are computed from the history and never stored: correcting a result corrects the achievement.
- `data.achievements` comes in `GET /groups/user/:username` (only without a `source` filter): `earned` and `total` count the players' 31. The owner also gets the pending ones with their progress; anyone else only gets the earned ones.
- `AchievementsStrip` (profile › Resumen, with the filter on Todos) shows the last four and, to the owner, the closest one. `/u/:username/logros` (`AchievementsView`) shows them all by group.
- `Medal` is a padel racket: lima for players, gold for titles, cyan for organizers, black with the logo for Padelero, gray when pending. Its `--color-medal-*` tokens are in a `@theme static` block because their names are built at runtime.
- **Inicio** asks `GET /me/achievements` (`useLogros`), which also creates the `achievement_unlocked` notification for the new ones. When it brings `unlocked`, it fires `NOTIFS_CHANGED` and the header shows the alert at once. `ProximoLogro` shows the closest pending one; Inicio waits for it (2 s at most) so it doesn't push the page.
- The notification text is `achievementText` in `notifText.js` (the body is JSON: `keys`, `first`): one with its rule, several by name, or the total the first time.
- **Sharing**: on your own `/logros` page each earned achievement opens `ShareAchievementModal` (lazy: it brings `html-to-image`) with `Snapshot/AchievementStory`, 1080×1920. The export clones an SVG's children without their classes, so the medal's number sets its font as an attribute.
- Padelero counts a subscription paid through Mercado Pago or a Club plan loaded by the admin; trials and plans given for free don't. It is kept after cancelling.

### Ayuda

- `/ayuda` (`Ayuda/AyudaView.jsx`): the FAQ grouped in Jugar, Organizar and Cuenta y planes, the contact card (WhatsApp and email) and the links that lived in the footer (Sobre nosotros, Contacto, Términos, Privacidad, Invitar amigos). The questions live in `Ayuda/ayudaFaq.js`.
- `/ayuda#<id>` opens and scrolls to that question. Several can stay open.
- The tutorial with screenshots is gone: the app had changed too much since they were taken. Its images are still in Cloudinary (`PAD-tutoriales/`). Help videos on YouTube will go here later.
- The footer carries no links: everything it linked to is in Ayuda, which the avatar menu opens.
- When a feature changes, check whether a question in `ayudaFaq.js` stops being true.
- Sobre nosotros, Contacto, Términos and Privacidad share `Legal/LegalParts.jsx`: `LegalHeader` (back to Ayuda, title, one line) and, for the two legal texts, `Documento` (date in force, "En pocas palabras" summary, numbered sections with an index that follows the scroll from 1280 px and a collapsible one below, ad under the index). `Tabla` stacks its rows below 640 px.
- `/privacidad#derechos` and any section id open at that section. Update `VIGENCIA` when a legal text changes.
- The privacy table of who sees each field must match the `VisTag` of `/perfil/editar` and the API's `publicProfileFields` and ficha rules.

### Cobro online

- The owner links Mercado Pago with `shared/MercadoPagoCard.jsx` (state, account email, link, change, unlink). It shows in Torneos › Cobros and in the tournament's Gestión, always visible and outside the collapsed sections; co-organizers see the state only. `connectMercadoPago(back)` returns to the page it left, with `?mp=connected|error`. The avatar menu has "Cobros", and Inscripciones and "Antes de arrancar" show the state in one line.
- Pagar asks for the link on tap (`api.registrations.checkout`): never open `mp_init_point`, the owner may have changed account since the signup.
- The tournament turns it on in Gestión › Inscripción: `SignupEditor` takes `cobro` (`connected`, `organizerPlan`, `isOwner`, `onConnect`) only in a tournament, with the calculator from `utils/commission.js` (mirror of the API's `lib/commission.js`, plus `priceForNet`). Setup shows the block but the owner links later from the tournament's Gestión, so the wizard isn't lost.
- **One place to sign up.** `RegistrationCard` (price, conditions, Inscribirme, or the state of your registration with Pagar, data and Cancelar) lives in the hero card until the tournament starts; after that it is a full-width row under the hero (`franja`). It returns null when there is nothing to show and the hero's aside hides with `empty:hidden`. Its modals go through `createPortal`, because the hero clips and blurs. Don't add a second Inscribirme button on the page.
- **The player sees one final price, without a breakdown** (Fabrizio, 2026-12-20): never mention the service charge outside the organizer's calculator. Use `finalPrice(signup)` with a signup that carries `online_quote`, or `playerPrice` (`utils/commission.js`) with the raw fields; the home, calendar and profile endpoints already send the final price. The organizer's own hero shows the price they loaded.
- `RegistrationsPanel` (Inscripciones tab) takes the full column: four figures, filters and one list of rows. It uses container queries (`@container`, `@xl:`), because the column is about 630 px at 1280 with the sidebar; its modals stay outside the container.
- `signup.online_quote` (`solo`/`pair`: `total`) is what the player pays; the API only sends it when the owner's MP is linked. `RegistrationFlow` redirects to `checkout_url`; `RegistrationCard` shows `awaiting_payment` with a Pagar button and the deadline, reads `?pago=` on the way back and shows the payment or refund. `RegistrationsPanel` shows the payment state, warns that rejecting refunds, and has "reintegrar todo".
- **Deposit and paying at the club** (Fabrizio, 2026-12-20), per tournament, inside `SignupEditor` › Cobro por la app: pay everything or at least a deposit (`deposit_type` `percent`/`amount`, `deposit_value`), whether the deposit comes back when the player cancels (`deposit_refundable`), and `pay_later`. `signup.online_quote` then also brings `deposit: { total, balance }` and `club` per kind; read it with `unitQuote(signup)`. `RegistrationFlow` shows `PaymentOptions` in the summary only when there is more than one way to pay (`opcionesDePago`) and sends `pay` (`full`, `deposit`, `club`).
- What is paid at the club comes from `montoClub(reg)` (`Registration/format.js`): the deposit's balance or the whole price. The organizer marks it with the switch in `RegistrationsPanel`; `paid` means nothing is left to pay. A `pay_at_club` registration starts in the waitlist without a payment, and "Sumar" adds it.
- Refunds are always total over what was paid by the app, except a non-refundable deposit when the player cancels (`pierdeSena`, mirror of the API's `keepsDeposit`). Say so wherever the player pays or cancels.
- **No split:** the whole payment goes to the owner and Padeleando's commission is paid later, one settlement per tournament once its signup closes (see the API's CLAUDE.md). **Torneos › Cobros** (`Torneos/Cobros.jsx`, `api.payments.summary`) is the organizer's financial summary: account state (al día, con deuda, vencida), settlements to pay with `settlementCheckout`, collected, accruing, paid and credit, the Mercado Pago card and one row per tournament. It reads `?liquidacion=` on the way back. Organizar only links to it with one line (`CobrosFila`). An overdue settlement blocks creating tournaments (403 `settlement_due`) and turning online payment on; running tournaments keep working. The calculator says the commission is paid afterwards.
- `SignupEditor` is three sections (Quién se anota, Precio y cobro, Contacto) of `Fila` rows: what it is and one line of help on the left, the control on the right (switches stay on the right on mobile with `enLinea`). Long explanations go in an `InfoTip`, never as a paragraph. The ways to pay (total, seña, club) are rows with a switch each, in the order the player sees them.
- `shared/CobroDetalle.jsx` shows one card per way to pay with "Te queda, aprox." as the big number; the fee breakdown and the "monto justo" tool sit under "Ver cómo se calcula". "Te queda" is what the player pays, minus Mercado Pago's fee and Padeleando's, plus what is paid at the club. Mercado Pago's fee is approximate: `MP_PLAZOS` in `utils/commission.js` holds its published Checkout rates (+ IVA) by release term, the organizer picks the term (kept in localStorage) and `priceForNet` includes it. Update `MP_PLAZOS` when Mercado Pago changes them.
- **Mercado Pago's logo** goes through `shared/MercadoPagoLogo.jsx`: the full logo, `MercadoPagoSimbolo` (the symbol, only where the name is written next to it) and `PagasConMercadoPago`. The files come from their official WooCommerce plugin. Their brand manual asks for the original colors on white, so the plate stays white in both themes: never recolor, stretch or put effects on it.
- **Explanations go in `shared/InfoTip.jsx`**: a question-mark button that opens on hover, and stays open with a tap or Enter. It may hold links; it closes on scroll, Escape or a tap outside.
- Navigate with `window.location.assign(url)`: the React Compiler lint rejects assigning `window.location.href` inside a component.

### Editar categoría

- `/cat/:groupId/editar` (`Group/GroupEditView.jsx`) replaces the inline edit that lived in `GroupView`. Owner only (`is_owner`); anyone else is sent back to `/cat/:groupId`. It hides the bottom nav (`HIDE_BOTTOM_NAV`).
- `?accion=editar` on `/cat/:groupId` redirects to it, and Torneos › Organizar links straight there.
- Cards: Nombre e íconos (counters, emoji grid in the page, no modal, 2 max), Quién la ve (Pública / Privada as two radio options with what each changes), Club and Inscripción (`SignupEditor`, inherited by every tournament).
- A live preview ("Así la ven los jugadores") mirrors `GroupHero`'s identity, pills and signup state with the unsaved changes: sticky on the right from 1024 px, on top below.
- The save bar is sticky at the bottom: "Cambios sin guardar" compares the payload against the loaded one, Guardar stays disabled without changes, and leaving with changes triggers `beforeunload`. One `PUT /groups/:id`, then back to the category, which refetches.

### Administración

- `/admin` (`Admin/AdminView.jsx`): `SectionTabs` with Resumen, Usuarios (`/admin/users`), Torneos (`/admin/tournaments`), Clubes (`/admin/clubs`, with `/requests` and `/claims` as inner sections) and Notificaciones (`/admin/notifications`). Each tab loads with `React.lazy`. Admins see "Administración" in the sidebar with `summary.admin_pending`; the avatar menu keeps it below 1024 px.
- Pure rules and copy in `utils/admin.js` (tests in `test/admin.test.js`); shared controls (filter chips, search, pager, table classes) in `Admin/parts/ui.jsx`.
- Resumen reads `GET /admin/overview` in one request: "Para revisar" (club requests, claims, failed refunds, overdue settlements), "Ahora", totals, plans by role, online payments of the month and the latest activity. The chart reads `/admin/timeseries` on its own.
- Usuarios, Torneos and Clubes keep their filters in the URL (`?q`, `?filter`, `?status`, `?sort`, `?page`). `?u=<id>` opens the user sheet (`UserSheet`): a right column from 1280 px, a bottom sheet below.
- A tournament opens with `useTournamentPath()`: the admin who doesn't manage it lands on `/view/:id`.
- Clubs edit in their panel (`/club/:id/panel?tab=config&sec=datos`); `ClubEditModal` is only for a new club.
- Notificaciones: recipients by segment (todos, plan, rol, personas), the count comes from `POST /admin/broadcast/estimate`, "Enviarme una prueba" sends only to the admin, and sending asks for confirmation. The history shows how many read it (only broadcasts sent after `broadcast_id` existed).

### Clubes y ubicación

- A club carries `province_id`, `province`, `department` and `locality` from Georef. `utils/georef.js#ubicacionDesdeMapa(lat, lon)` gives the province and partido of the point and the locality of that partido with the closest centroid (`utils/ubicacion.js#localidadMasCercana`, tested). Locality names always go through `prettyName`, so the filter, the forms and the backfill write the same text.
- **Zona** (`hooks/useZona.js`): the last province/locality picked, in localStorage (`padeleando:zona`, "todo el país" is `{ todo: true }`), or else the user's own from `summary.zone` (country AR only, never the address). Shared by Padeleros › Clubes, Padeleros › Organizadores and Partidos.
- `shared/ZonaFiltro.jsx`: a chip that opens a panel (a sheet below 640 px); with `inline`, the two selects show from 640 px. `ZonaSelects` is the pair of selects, reused by the club forms and the admin. "Cerca" and the zona exclude each other: picking one turns the other off, the zona stays stored.
- `/clubes/solicitar` (`Club/SolicitarClubView.jsx`, hides the bottom nav): name, map, province and locality (required, filled from the map), optional data, and "Soy el dueño o encargado" with relationship, phone and the 3 claim photos (multipart, `api.clubs.requests.createWithClaim`). `?nombre=` prefills the name: the empty search and the "¿No encontrás tu club?" card send it.
- `ClubFormFields` shows the province and locality under the address, filled when the map is confirmed. `ClubRequestModal` requires them for a new club.
- Admin › Clubes › Ubicaciones (`Admin/ClubUbicaciones.jsx`): "Completar con Georef" runs in the admin's browser, like every Georef call, 4 at a time, and saves in batches of 100. The API marks for review the clubs whose address doesn't name the detected locality; the admin confirms or corrects them. Solicitudes approve with or without owner when the request carries a claim.

### Precios de reservas

- Every booking price goes through `utils/bookingPrice.js` (mirror of the API's `lib/bookingPrice.js`, tests in `test/bookingPrice.test.js`): `priceForSlots(court, club.price_bands, slots)`. Never price a booking from the court alone.
- `Club/Precios/PreciosEditor.jsx` edits the bands and the light fee, with "Probá un precio". It lives in the panel's Configuración › Precios.
- `isSlotTaken(bookings, court, slot)` takes the whole court: a court without light (`no_light_from`) counts as taken from that time, and the desktop grid shows it as "Sin luz".
- The light fee (`club.light_fee`) is charged by hand at the club; the booking only says "Incluye luz" when a band has `with_light`.
- `club.booking_horizon_days` (7, 14, 21, 30, 60 or 90; edited in the panel's Configuración › Reservas) limits how far ahead a player books. `ClubBooking` shows 7 days and an "Otra fecha" select for the rest; managers get 180 days. Bookings are fetched one day at a time (plus the early morning of the next).
- The booking detail (`ClubPanel/ReservaDetalle.jsx`) shows who blocked, confirmed, rejected or freed each booking (`created_by_name`, `decided_by_name`; no name and a paid booking = "por el pago online").

### Encargados de club

- `club_staff` (club, user, `perms`) and `club_staff_invitations` (by user, email or single-use link, like co-organizers). Perms: `reservas`, `caja`, `stock`, `config` (`utils/clubStaff.js`, mirror of the API's `lib/clubStaff.js`).
- `GET /clubs/:id` returns `can_manage` (owner, admin or `config`), `viewer_perms` and `can_manage_bookings` (also `reservas`). Use those, never `is_owner`, to show management UI. Mercado Pago and the owner's visibility stay owner-only.
- `user.owned_clubs` includes the clubs where the user is staff (`is_owner`, `perms`), so "Tus clubes" lists them too.
- `Club/Encargados/EncargadosEditor.jsx` lives in the panel's Configuración › Encargados. Invites arrive as `club_staff_invite` notifications (accept/reject like `collab_invite`) or through `/invitacion/:token` (`kind: 'club_staff'`).

### Cobro de reservas

- `utils/bookingPolicy.js` mirrors the API's `lib/bookingPolicy.js`; use `payConfig(club)` and `payOptions(...)` instead of reading `club.mp_connected` to decide how a player pays.
- `BookingFormModal` lets the player pick "Pagar todo ahora", "Pagar una seña" or "Pagar en el club" (only when there is more than one), shows the cancellation rule and goes to `checkout_url` with `window.location.assign`.
- Editar perfil › Avisos turns off the player's booking mails (`mail_bookings`) and the 24 h reminder (`mail_reminders`). The link in each mail lands on `/mails/baja` (`Mail/MailBajaView.jsx`, public).
- `Club/ReservasConfig/` is the panel's Configuración › Reservas (confirmation, ways to pay, deposit, horizon, cancellation deadline and mail notices: daily agenda and one mail per booking), saved with `PATCH /clubs/:id/booking-settings`. Helpers in `reservasForm.js`.
- The booking detail shows how each booking was paid, the balance with "Marcar el saldo como cobrado", refunds, and `awaiting_payment` as "Pagando". The player's lists show `pagoTexto(g)`, a "Pagar" link while the hold lasts and `cancelPreview(g)` before cancelling (`utils/bookings.js`).

### Turnos fijos

- **Mis reservas** (`Club/MyBookingsView.jsx`, the profile's Reservas tab, own profile only): Próximas (pending, waiting for payment or confirmed, not over yet, by date) and Historial (the rest, newest first). Each card: a date block, the time, one status pill, the club, and one line with court and payment; Pagar and Cancelar are full-size buttons. Rules in `utils/bookings.js` (`yaPaso`, `partirMisReservas`, `estadoMiReserva`, `pagoCorto`, tests in `test/myBookings.test.js`). Keep the card to those lines: the request and decision dates live only in the club's panel.
- `Club/TurnosFijos/`: `TurnosFijos` (panel › Reservas › TURNOS FIJOS: next dates with Saltear / Liberar / Sumar, the player's absence notices and Terminar), `TurnoFijoModal` (client with or without account, court, day, start, duration, from and until, price, next dates with their clashes) and `MisTurnosFijos` (top of the player's bookings: 4 dates and "Ver las N fechas", "No voy" with a confirmation `Modal` and "Voy igual"). Shared texts in `fijos.js`.
- `TurnoFijoModal` also edits a turn (`turn` prop): a started turn changes from today. The public bookings list brings fixed turns as `confirmed` rows with `fixed: true`. Everyone sees them as "Fijo" in `cyan` ("Turno fijo" on mobile); other taken slots read "Eventual" for managers and "Ocupado" for players.

### Panel del club

- `/club/:id/panel` (`ClubPanel/ClubPanelView.jsx`) lives outside the Layout: its own sidebar (from 1024 px) or top bar with tabs, no ads, no bottom nav. Sections by permission: Agenda and Reservas (`can_manage_bookings`), Configuración (`can_manage` or admin), Caja and Bar (caja permission), Stock; Reportes shows "Pronto". `?tab=` and `?sec=` keep the place.
- Agenda (`Agenda.jsx`, one `GET /clubs/:id/agenda` per day): day strip and `OtraFecha` (180 days), KPIs (turns, occupancy, pending, collected by the app), a timeline per court from 1024 px (blocks Fijo / Eventual / Por confirmar / Pagando, past and "Sin luz" shaded, free half hours open "Marcar como reservado") and a list below. Right column: Por confirmar and Avisos de falta. Pure rules in `agendaBlocks.js` (tests in `test/clubPanelAgenda.test.js`): never name a file in that folder like a component in lowercase (`agenda.js` next to `Agenda.jsx` breaks the import on Windows).
- `ReservaDetalle.jsx` is the side sheet of a booking (player, WhatsApp, payment and balance, cancellation, history, confirm, reject or free) or of a fixed-turn date (skip or release). `NuevaReservaModal.jsx` picks court, start and duration before the manual block.
- Agenda has three views: Día (the day by court, to work the day), Semana and Mes (`ClubPanel/Calendario/Calendario.jsx`, lazy, `GET /clubs/:id/bookings/calendar`): the week by day and hour, or the month with the chosen day's list and "Ver el día". Overlapping turns share the day's width (`layoutDay`) and closed days show hatched; pure rules in `utils/reservasCal.js` (tests in `test/reservasCal.test.js`).
- Reservas (`ClubPanel/Reservas/Reservas.jsx`) is the list to manage: Próximas · Pendientes · Confirmadas · Rechazadas · Pasadas · Turnos fijos (the `TurnosFijos` editor), a name search without accents, rows grouped by day with time, court, name, App or Manual, the payment line and the state, and Confirmar on pending rows. It reads `bookings/manage` from 30 days back to 90 ahead; rules in `utils/reservasLista.js` (tests in `test/reservasLista.test.js`).
- A tap in either opens `ReservaDetalle`: how it was booked (`metodoReserva`: by the app, with or without an account, or by hand and by whom), the way to pay, the deposit and what was paid, the balance and the history (`historial`: requested or loaded, payment, confirmation or rejection with reason, balance collected, refunds).
- Every form in the panel saves with `ClubPanel/SaveBar.jsx`: a floating bar fixed to the bottom with "Cambios sin guardar", Descartar and Guardar, like Editar perfil. It reports the unsaved state through `panelGuard.js`: leaving the section, the tab or the panel asks first (`Modal`), and closing the page warns with `beforeunload`. A new form in the panel uses the same bar.
- The public profile has no management tab anymore: owner and staff get "Abrir panel" (new tab) in the hero, `?tab=gestion` redirects to the panel, "Tus clubes" opens the panel in a new tab, and manager notifications (`booking_requested`, `booking_cancelled`, `fixed_turn_absence`) open it (`bookingNotifHref`). The hero's "Editar club" and the admin's Clubes open Configuración › Datos del club.


### Catálogo del club

- `ClubPanel/Shop/`: `CajaBarConfig` (Configuración › Caja y bar: cajas with opening float and one principal, payment methods with switches and own ones, bar tables, court tabs and kitchen orders, food extras with price, categories with the Adicionales and Cocina switches and their order), `Stock` (panel › Stock: Productos, Compras and Proveedores, see [Stock del club](#stock-del-club)) and `ProductoModal` (photo, category, price, optional cost with the margin, stock control, registers where it sells, archive).
- Rules in `utils/clubShop.js` (tests in `test/clubShop.test.js`): `shopPerms` (caja, stock, config from `viewer_perms`; owner and admin everything), `shopForm` / `shopPayload` / `shopError`, `productForm` / `productPayload` / `productError`, `marginText`, `stockState`.
- One `GET /clubs/:id/shop` feeds both screens; Caja y bar saves everything with one `PUT` and the panel's `SaveBar`. Products save on the spot, photo after the product exists.
- The panel shows Stock to whoever has stock or config; Reportes stays "Pronto" until its stage.

### Stock del club

- `Stock` has three tabs in `?sec=`: Productos (default), `compras` and `proveedores`. It loads `GET /clubs/:id/shop` and `GET /clubs/:id/stock` (suppliers, last purchases, registers with their open session) in parallel.
- **Ajustar** (`AjusteModal`, only for products that track stock): − / + or a typed difference, a reason (Rotura, Vencimiento, Consumo del club, Conteo, Otro, which asks for a note) and what is left.
- **Cargar compra** (`CompraModal`): supplier (or a new one created right there, or none), date (no future), one row per product with quantity and unit cost (prefilled with the product's last cost) and the total. Pay now from an open register with a method (an egreso "Pago a proveedor"), or leave it as a debt with the supplier, which needs a supplier. Saving adds the units to the products that track stock and updates every product's cost.
- **Proveedores** (`Proveedores`): what is owed in total and to each one, a row that opens its purchases and payments, Registrar un pago (from an open register or "por fuera de la caja", never above the debt), Nueva compra for that supplier, edit and archive. **Compras** (`Compras`): the last 50, "A cuenta" or "Pagada" with register and method.
- Rules in `utils/purchases.js` (tests in `test/purchases.test.js`): `purchaseLine`, `purchaseTotals`, `purchaseError`, `purchasePayload`, `purchaseNote`, `adjustPreview`, `ledgerText`, `arToday`.
- An absolutely positioned child (`sr-only` included) inside an `overflow-x-auto` box needs a `relative` box, or it widens the page on mobile: the products table had it.

### Plan Club

- `CLUB_PLAN_ENABLED` is `true`, but the club plan is not bought in the app. In `PremiumModal` the club card says "Quiero el plan Club" and opens `shared/ClubPlanContact.jsx`: it reads `api.me.clubPlan()`, asks for the club (or its name and place when the user has none), WhatsApp and a note, and shows the pending request once sent. WhatsApp and mail of Padeleando live in `utils/contacto.js`.
- `club.club_plan` comes from `GET /clubs/:id`. Rules in `utils/clubPlan.js` (tests in `test/clubPlan.test.js`): `planLocked` and `planBanner`.
- `ClubPanel/PlanClub.jsx`: `PlanBanner` at the top of the panel (trial days left, trial over, active plan with its amount and dates for the owner), `PedirPlan` (WhatsApp and a note, `api.clubs.planRequest`), `PlanLockNote` and `StaffSinPlan` (a staff member of a club without the plan sees only that).
- Without the plan: Caja keeps the list, the closes and Cerrar, and disables Abrir, Ingreso, Egreso and Vender; Stock disables new and edit; Configuración › Caja y bar wraps the form in a disabled `fieldset` and hides the save bar.
- Admin › Clubes › Plan Club (`/admin/clubs/plan`, `Admin/ClubPlanRequests.jsx`): each request with the owner's contact, courts, trial state and `ClubGrantForm`; a request without a club first shows `AsignarClub` (search among clubs without owner, Asignar) (monthly or annual, from a date, amount suggested from the courts). The user sheet shows the subscription's amount and dates, Renovar un mes/año and Dar el plan Club for any club owner. Rules in `utils/admin.js`: `clubGrantForm`, `clubGrantError`, `trialText`.
- Notifications `club_trial_ending`, `club_plan_request`, `club_plan_granted` and `club_plan_price` (to the admin when courts or prices change the abono; it opens the owner's sheet) share `clubPlanText` and `clubPlanHref` (`utils/notifText.js`).
- The abono is active courts × the 1 h price of the most expensive court (`clubMonthlyPrice` in `utils/plan.js`, mirror of the API). The user sheet shows the abono with today's courts when it differs, and "Renovar" charges it.

### Caja del club

- `ClubPanel/Caja/`: `Caja` (panel › Caja, for the caja permission: register chips with their state, Turno actual and Cierres anteriores, total and one card per method, the movement list and the low-stock aside), `AbrirCaja` (float prefilled with the last close's), `Movimiento` (ingreso or egreso: amount, method, reason, note), `Cierre` (arqueo per method with the difference as you type, a required note when anything differs, the float that stays and what is withdrawn) and `Historial`. `ModalShell` is their frame: a bottom sheet below 640 px, centered above.
- Rules in `utils/cash.js` (tests in `test/cash.test.js`): `movementText`, `movementAmount`, `cashMethods` (active plus used in the session), `closePreview` (the same checks as the API) and `whenText`, which writes dates by hand because Node and the browser format `es-AR` differently.
- Every write answers the whole cash state and replaces it: no refetch.
- The arqueo stacks each method on mobile (name and expected over a full-width input) and is a four-column table from 640 px.
- Children of a scrolling flex column need `shrink-0`, or they shrink to their visible part and clip their rows: `ModalShell` sets it on all of them.
- **Vender** (`Caja/Venta/`, lazy, only with the register open): `Venta` (search, category chips and product tiles for that register, with stock left; "Producto sin cargar" at the end), `Ticket` (lines with −/+, Editar for products of a category with extras, total, method, Recibe with Justo and round amounts and the change, Dividir en dos medios, Cobrar and what leaves the stock), `Adicionales` (configured extras, another one with its price, what is taken out, kitchen note, quantity) and `ProductoLibre` (name, price, quantity, and "Guardarlo en el catálogo" for whoever has stock or config).
- Rules in `utils/sale.js` (tests in `test/sale.test.js`): `addLine` groups a plain product and keeps one with extras apart, `lineDetail`, `removalText` ("manteca" → "Sin manteca"), `quickAmounts`, `stockNote`, `salePayments`, `paymentError`, `salePayload`.
- The open sale survives a reload in `sessionStorage` (`padeleando:venta:<register>`); what was taken out of each product is suggested next time from `localStorage` (`padeleando:quitar:<club>`).
- Below 1024 px the sale is a bar at the bottom ("Ver venta · n") that opens a sheet with Cobrar sticky at its foot. The `Ticket` remounts after each sale so Recibe starts empty. Below 640 px the Caja shows Ingreso, Egreso and Cerrar in one row and Vender as a bar at the bottom; methods at $0 other than Efectivo hide.
- **Offline queue** (`hooks/useCashQueue.js`, pure rules and tests in `utils/cashQueue.js`): a sale or a movement that fails without a server answer (`isNetworkError`) goes to `localStorage` (`padeleando:cola-caja:<club>`) with its `client_id` and `queued_at`. The queue sends one at a time on `online`, on tab focus and every 10 s; a rejection (4xx) stays with its message and Reintentar / Descartar.
- Every sale and movement carries a `client_id` from the first try, so a lost answer retried never charges twice.
- The Caja adds the queue to the expected totals and lists it first ("En cola"); the banner says how many are waiting. Opening and closing need the network, and closing waits until the session's queue is empty.
- Vender keeps the last catalog in `localStorage` (`padeleando:catalogo:<club>`) and uses it when the network drops; a queued sale lowers the stock shown on the spot.
- The panel itself still needs the network to load: there is no service worker for it.

### Días especiales del club

- Configuración › Días especiales (`Club/Cierres/CierresEditor.jsx`): a date or a range (up to 120 days) that closes all day or opens with other hours, with a reason the player sees (Feriado, Vacaciones, Mantenimiento or free text). They save on the spot; deleting one brings back the fixed turns it skipped.
- `GET /clubs/:id` brings `closures` (the ones not over yet). `utils/clubClosures.js` (tests in `test/clubClosures.test.js`, mirror of the API's `lib/clubClosures.js`): `closureOn`, `gridWithClosures(grid, closures, date)` (replaces that day and the day before in the weekly grid, so `businessDaySlots` gives the special hours) and the texts.
- The booking grid, Turnos libres hoy and the open status use `gridWithClosures`; a closed day shows crossed out in red in the date strip. The panel's Agenda keeps the normal grid, so bookings already made still show, with a banner for the day. The aside lists the next special days under Horarios.
- If the new day leaves bookings out, the editor lists them: the club decides whether to cancel them.

### Reportes

- Panel › Reportes (`ClubPanel/Reportes/Reportes.jsx`, `GET /clubs/:id/reports`): Hoy, 7 días, the current month (compared with the previous month up to the same day), last month, or two dates up to 93 days apart. Sales, courts with their turns, bar and shop with the profit, occupancy, cash differences, sales per day (CSS bars, no Recharts), payment methods, products (6 and "Ver los N") and courts with their % and what was collected.
- The occupancy % is computed here with the club's schedule (`parseScheduleToGrid`): the API sends booked minutes by hour and court, `occupancyStats` (`utils/reports.js`, tests in `test/reports.test.js`) divides them by the open minutes × active courts and picks the fullest 4 h block. Without a schedule it shows booked hours.
- Exportar a Excel loads `write-excel-file/browser` and `utils/reportExcel.js` only on tap (75 KB, its own chunk) and asks the report again with `detail=1`. Sheets: Resumen, Por día, Medios de pago, Productos, Categorías, Canchas, Ocupación por hora, Cierres de caja y Movimientos. Dates go as Excel serials (`excelDate`), money with `"$"#,##0`.
- Owner, admin and staff with the new `reportes` permission (`utils/clubStaff.js`); it needs the Club plan.

### Cuenta corriente

- Caja › Cuenta corriente (`Caja/CuentaCorriente.jsx`, `GET /clubs/:id/customers`): what the customers owe in total, one row per customer with balance and limit, and a side panel with the moves, Registrar un pago (to an open register or "por fuera de la caja", never above the debt), edit or close the account, and "Mandar el resumen por WhatsApp" (`whatsappSummary`, `whatsappLink` adds 549 when the number has no code).
- Charging to an account is choosing the payment method **Cuenta corriente** (off by default, in Configuración › Caja y bar) when charging at the counter or a tab. `Caja/ClientePicker.jsx` picks the customer, creates one right there and says what is left before the limit. `paymentError` takes the account ids and asks for the customer.
- What goes to an account never enters the register: the Caja lists it as "A cuenta corriente · No entra a la caja", out of the totals, the arqueo and the queued expected (`queuedExpected(items, accountIds)`). `Cierre` and `Movimiento` leave the method out.
- Rules in `utils/customers.js` (tests in `test/customers.test.js`): `creditLeft`, `customerOption`, `chargeError`, `usesAccount`, `customerMoveText`, `whatsappSummary`, `whatsappLink`.

### Bar del club

- `ClubPanel/Bar/` (lazy, caja permission): `Bar` (open accounts and what is left to collect, "Vender sin mesa" to Caja › Vender through `?tab=caja&vender=1`, one card per court tab with its time, one card per table, free tables open with an optional name, and Comandas para la cocina with "Marcar entregadas") and `Cuenta` (`?cuenta=<id>`: items with "en cocina" and "sin cargar", Del catálogo, Sin cargar, Luz for a court tab, quitar, Pidió la cuenta, the court balance, the total, Dividir entre N with editable names, Partes iguales or Por consumo, Cobrar per part and Cobrar lo que falta).
- **What goes to the kitchen**: with Comandas para la cocina on, a product of a category with the Cocina switch (Configuración › Caja y bar; Comidas by default), or a product sin cargar with "Va a la cocina" on. Counter sales send theirs too: the comanda reads "Mostrador · 22:36".
- **Court tab**: the API opens it 15 minutes before each confirmed booking and each fixed-turn date, with the booking's balance (or the fixed turn's price). `ReservaDetalle` shows "Ver la cuenta en el bar" or "Abrir la cuenta en el bar" for whoever has the caja permission. A court tab splits in 4 by default. Luz charges the club's light fee for the turn's hours (`lightCharge`).
- `Caja/Venta/Catalogo.jsx` is the product grid shared by Vender and the account; `Adicionales` and `ProductoLibre` take `addLabel`. `linePayload` (`utils/sale.js`) is the line the API expects, for a sale and for a tab.
- Rules in `utils/tabs.js` (tests in `test/tabs.test.js`): `splitEqual` (the remainder goes to the first part), `tabSplit` (the saved split or the default), `partShares` (Por consumo: each one's items plus an equal share of the court and of what is in "Todos"), `tabParts` (a part is paid when a payment carries its name), `defaultNames`, `elapsed`, `tableGrid`, `payRegister` (the chosen open register, else the main one, else the first open), `courtWhen`, `lightCharge` and `kitchenGroups`.
- The split (mode and names) and who each item belongs to are saved on the server, so the bar and the reception see the same thing. Renaming a part sends `rename`, and its items follow. A part's name travels as the payment's `label`, so who paid survives a reload.
- Every write answers `{ bar, tab }` and replaces both. The bar refreshes every 30 s while visible and no account is open.
- Caja › Cuentas abiertas lists `cash.open_tabs` and links to each account.
- **Offline**: a tab payment that fails without a server answer joins the cash queue (`type: 'tab'`, same `localStorage` key and `useCashQueue` as the counter). `Bar` holds the queue and the open account and passes them to `Cuenta`. `withQueuedPayments` (`utils/cashQueue.js`) shows the queued payments "en cola", lowers what is left and marks the part paid. The Caja adds them to its totals and its list. Adding items, opening tables and Luz need the network.
- **Panel badge**: `useBarAvisos` (`ClubPanel/useBarAvisos.js`) reads `GET /clubs/:id/bar/summary` every 30 s with the tab visible, and `Bar` publishes its own counts (`barAvisos`) on every change. The Bar item shows comandas to deliver plus accounts that asked for the bill, with `avisosText` as its label.

### Cargar y programar partidos

- Editing a schedule and loading a result open in place of the match card, never at the top of the list. Only a new match opens on top, and the page scrolls to it.
- Every score is typed with − and + (`Contador` in `MatchForm.jsx`, same as the live card). Don't add arrows.
- `buildFixtureText` (Compartir el calendario, tests in `test/calendario.test.js`) lists the scheduled matches, bracket included, and then the results; the club line only shows with a club. `hayCalendario` decides whether the button shows.

### Interruptores

- **Every on/off setting is a switch, never a checkbox:** `shared/Switch.jsx`. `Switch` is the bare control (`role="switch"`, brand when on, focus ring, no motion with `prefers-reduced-motion`); `SwitchRow` is the whole clickable row with a title and a hint that change with the state.
- `SignupEditor` uses `SwitchRow` for the signup state (Inscripción abierta / cerrada) and for Cobro por la app, so the category, `Setup` and Gestión show the same control. `ProfileEdit/fields.jsx` re-exports `Switch`.
- Checkboxes stay for agreeing to something or picking items from a list.

### Theming
- Theme variables live in `src/index.css` as CSS custom properties under `@theme`.
- Dark mode is the **default**. Light mode adds the `.light` class to `<html>`.
- Use `--color-brand` (lime yellow `#e8f04a`) for primary accent, `--color-surface` for card backgrounds.
- Never hardcode colors — always use the CSS variables.

### Routing & Auth
- Protected routes use the `<PrivateRoute>` component wrapper in `App.jsx`.
- Admin-only routes use `<AdminRoute>` (checks `user.role === 'admin'`).
- Group/tournament URLs use the `/cat/` prefix (e.g. `/cat/:groupId/torneo/:tournamentId`).
- Public routes include: `/`, `/partidos`, `/torneos`, `/torneos/calendario`, `/padeleros/*`, `/login`, `/register`, `/u/:username`, `/view/:id` (old `/readonly/:id` redirects here), `/ayuda` (old `/faq` and `/tutorial` redirect here), `/cat/:groupId`, `/verify-email/:token`, `/reset-password/:token`, `/invitacion/:token`.

### Permissions & Co-organizers
- A category (`groups`) has one **owner** (`groups.user_id`) plus zero or more **co-organizers** (`group_collaborators`). A tournament/jornada has no owner of its own — it inherits from its category.
- Two permission levels, both computed server-side and returned on `GET /groups/:id` and `GET /tournaments/:id`:
  - **`is_owner`** — owner only. Gates owner-exclusive actions: edit/delete the category, transfer ownership, manage co-organizers.
  - **`can_manage`** — owner **or** co-organizer. Gates all jornada management (create/edit/delete jornadas, players, pairs, matches, bracket, photos).
- The frontend `isOwner` returned by `useTournament` now means `can_manage`. In `GroupView`, use `is_owner` for owner-only UI and `can_manage` for jornada management.
- **Authorization is enforced server-side**: mutating tournament/match/pair/player endpoints use `requireAuth` + guards from `middleware/access.js` (`requireTournamentManage`, `requireGroupManage`, etc.), backed by `lib/access.js#canManageGroup`. Do not rely on the frontend alone.
- **Plans by role.** `src/utils/plan.js` mirrors the API's `lib/planCatalog.js`: `userHasRole(user, 'jugador' | 'organizador' | 'club')`, `isPaidPlan`, `planName`, `planPrice`. Jugador+ gates the profile's advanced stats and the badge; Organizador gates quotas, galleries and category advanced stats; any paid plan hides the ads (`useAdFree`, applied inside `AdBanner`, `AdInline` and `AdRail`). Never compare a plan against `'premium'`. `PremiumModal` takes `focus` (`jugador`, `organizador`, `club`) to highlight the plan that fits the reason it opened.
- **Plan gates key off the category owner**, never the acting user: an organizer-plan co-organizer does not bypass a free owner's limits (e.g. the free monthly-tournament cap, photo uploads).
- **Plan quotas live in `lib/plan.js` (API) and mirror in `src/utils/plan.js` (web).** Free allows 2 categories and 2 jornadas per month *per category* (counted on `created_at` of the current calendar month). Both are enforced in `POST /groups` and `POST /tournaments`, which answer `403 { code: 'plan_limit' }` — the frontend checks are only there to save the round-trip.
- **A downgrade never touches what already exists.** A premium user who created 5 categories keeps all 5 fully working when they fall back to free; the quota is compared against the current total, so it just blocks creating a new one. Same for jornadas (the cap resets on the 1st) and for photos already uploaded — the album stays public, only the upload button closes. This is what the `PremiumModal` FAQ promises, so don't make a downgrade archive, hide, or freeze anything.
- **Booking management is free for every club owner.** Only linking Mercado Pago (`ClubInfo`'s COBROS block, gated by `club.owner_is_premium`) to collect payment automatically is Premium — approving/rejecting/blocking turns by hand never was and still isn't.
- Invites (co-organizer and ownership transfer) go by `@username`/email (in-app notification) or by shareable link (`/invitacion/:token`). Ownership transfer is irreversible and only completes when the recipient accepts; the previous owner becomes a co-organizer. See `routes/collaborators.js`.

### Tailwind CSS
- Tailwind 4 is configured via the Vite plugin only — there is no `tailwind.config.js`.
- Custom theme values are defined in `src/index.css` using `@theme {}`.

### Component Organization
- Feature components live in `src/components/<Feature>/`.
- Shared/reusable components live in `src/components/shared/`.
- New components should follow the existing file-per-component pattern.

---

## Performance

A July 2026 audit took the four main routes from 36–78 to 85–95 on mobile Lighthouse. **Every change must be evaluated for performance impact before it is considered done** — those gains disappear on their own if new features reintroduce the patterns below. Each one is a real regression this codebase already paid for.

### Patterns to check before finishing a change

- **Heavy static imports.** Recharts is 111 KB over the wire. If a component sits behind a tab, below the fold, or behind a narrow condition, load it with `React.lazy`. If it also sits at the bottom of a long page, wrap it in `WhenVisible` (`src/components/shared/WhenVisible.jsx`), which mounts it only as it approaches the viewport.
- **Chained `await`s on queries.** With the Neon HTTP driver every `sql` tagged template is its own round-trip to São Paulo. Queries that don't feed each other belong in one `Promise.all`. This was the single most repeated problem in the audit: the public profile went from ~11 serial round-trips to 2, `GET /groups/:id` from 7 to 3.
- **A second request that depends on the first.** Prefer returning those fields in the first response — it saves the round-trip *and* stops the data from arriving late and injecting content. See `/readonly/:id`, which now carries the category's name, emojis and visibility.
- **Content that mounts above something already visible.** It pushes the page down and counts as CLS. Either reserve its height from the first render, or make the data arrive with the rest.
- **Loading states shorter than the real content.** If the placeholder leaves the footer inside the viewport, the real content evicts it and that alone can cost 0.7 CLS. Pages whose content always exceeds the viewport should reserve `min-h-screen` (or `<Loader minHeight="100vh" />`).
- **Images.** Always set `width`/`height`. Cloudinary images go through URL transformations (`f_auto,q_auto,w_N,c_limit`) — untransformed banners were 97% of the mobile page weight.

- **Inicio paints in one go** (`Home/Inicio/useInicio.js`): the skeleton stays until `/api/home` (the live band), Para sumarte (which waits up to 1.5 s for the location when permission is granted, so the general list doesn't turn into the nearby one) and, from 1280 px, Para seguir and the nearby clubs arrived. Each used to arrive on its own and push the page: 0.15 CLS on mobile.
- **The registration card starts from `tournament.viewer`** (see the API's CLAUDE.md › HTTP behavior), and so does the header's registration chip. Don't drop it: the card used to paint open and then collapse or vanish when `/registrations/mine` arrived.

### Verifying

Do not claim an improvement without measuring it — reading the code is not enough, and several "obvious" hypotheses in the audit turned out to be false when executed.

- Measure in a real browser against the **production build**, never the dev server: `npm run preview` serves bundled chunks, the dev server serves loose modules and proves nothing about code splitting. Confirm the HTML requests `/assets/index-*.js`, not `/@vite/client`.
- Confirm the page actually rendered its data before trusting any number. A page that failed to load looks fast.
- Diagnose CLS with `PerformanceObserver` on `layout-shift` entries, reading `previousRect`/`currentRect`. The obvious suspect is usually not the cause.
- When touching an endpoint, diff the response against the previous code with keys normalized — byte-identical output is the bar.

---

## What NOT to Do

- **Don't write multi-line comments** — one short line at most, and only if it's indispensable; the reasoning belongs in the commit message.
- **Don't bypass `api.js`** — the token refresh logic lives there; skipping it breaks auth.
- **Don't hardcode plan prices, features or the comparison table** — they all live in `src/utils/plan.js` (`PLAN_INFO` with promo and list price per plan, `PLAN_COMPARISON`), which `PremiumModal` and `SubscriptionManage` import. A price change also needs the matching Mercado Pago plan. The business model is the Project doc `claude/modelo-de-negocio.md`.
- **Say "torneo", not "jornada", in anything the user reads.** The code and this file still call them jornadas; the UI copy does not.
- **Don't store auth tokens in localStorage** — tokens use httpOnly cookies; only the `user` object (no secrets) is stored in localStorage.
- **Don't use a `tailwind.config.js`** — Tailwind 4 doesn't use one; extend the theme via `@theme {}` in `index.css`.
- **Don't calculate standings server-side** — standings are always derived client-side.
- **Don't allow or model draws** — padel has no draws; a match with `score1 === score2` is invalid data, not a result to display.
- **Don't count matches without expanding the bracket** — americano and copa knockout matches (and `bracket_plata`) are not rows in `matches`. See [Stats](#stats).
- **Don't use a checkbox for an on/off setting** — use `Switch` / `SwitchRow` from `shared/Switch.jsx` so every toggle looks the same.
- **Don't write "Cancha {n}" by hand** — club courts are often named "Cancha 2". Use `canchaTexto` (text), `canchaCorta` (chip) or `canchaNumero` (small box) from `helpers.js`.
- **Don't write "zona" in the UI** — the copa's groups are "grupos" for the user; `zona` is only the API's name.
- **Don't group historical player stats by name** — group by identity (`linked_username` ?? normalized name); a player's `players.id` changes every jornada.
- **Don't show a "CAMPEONES" banner in americano tournaments** — champion is determined by the bracket final, not standings.
- **Don't hardcode player names** — always go through `adaptTournament` / `linked_name` pattern so invited users see their real name.
- **Don't let co-organizers edit or delete a category** — those (plus transfer and managing co-organizers) are owner-only (`is_owner`). Co-organizers manage jornadas only (`can_manage`).
- **Don't gate plan limits on the acting user** — evaluate premium/quota against the **category owner** (`groups.user_id` / `owner_is_premium`).
- **Don't chain `await`ed queries that don't depend on each other** — each one is a separate round-trip on the Neon HTTP driver. Batch them with `Promise.all`. See [Performance](#performance).
- **Don't import charting libraries statically** — Recharts must always be reached through `React.lazy`, otherwise it lands in the initial bundle of every route that touches it.

---

## Deployment

| Layer | Platform | URL |
|-------|----------|-----|
| Frontend | Vercel | `vercel.json` handles SPA rewrites (all → `/index.html`) |
| Backend | Render.com | `https://padeleando-api.onrender.com` |
| Database | Neon (serverless PostgreSQL) | Region: sa-east-1 (São Paulo) |
| Images | Cloudinary | Avatars in `avatars/` folder, tournament photos in `tournament-photos/` |

---

## Database Migrations

Migration files are in `padeleando-api/src/` (flat, alongside routes). Run them manually against Neon when needed. The base schema (all tables + idempotent ALTERs) is in `padeleando-api/src/schema.sql`.

---

## See Also

- [project-structure.md](project-structure.md) — Full component map, routing table, API endpoints, and DB schema reference.

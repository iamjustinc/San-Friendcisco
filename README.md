# San Friendcisco

**A cozy weekend planner for San Francisco.** Browse small local adventures, save the ones you like, build a Saturday/Sunday itinerary that fits your vibe, budget and the real weather forecast, and share the plan with friends as a link.

**Live demo:** https://san-friendcisco-theta.vercel.app

> **Status: front-end prototype.** Maps and weather use real public data. Events, friends and RSVPs are **fictional sample data** placed at real San Francisco locations. There's no backend: everything is saved in your browser.

## Who it's for

People in San Francisco who want low-effort weekend plans with friends. The app is designed to feel playful (pastel, pixel-art mascot, "little adventures") while still doing the practical work: checking timing, travel distance and weather so a plan actually works.

## What you can do

- **Discover** (`/discover`): filter and sort events by category (food, music, art, outdoors, nightlife, markets, wellness, community, hidden gems), price and date, then save them or add them to your weekend.
- **Event details** (`/events/:id`): description, venue, price, timing, how to get there, and related picks.
- **My Weekend** (`/weekend`): a day-by-day Saturday/Sunday planner. Add sample events or your own custom stops, and step between weekends. A **vibe planner** (cozy, artsy, foodie, main character, outdoorsy) fills the day around your stops based on budget and availability, avoiding clashes and allowing travel time.
- **Plan generator** (`/plan`): answer three questions (vibe, group, budget) and get a ready-made Saturday itinerary.
- **Weather-aware suggestions:** a real 16-day San Francisco forecast from Open-Meteo flags rough weather for outdoor events and suggests indoor alternatives.
- **Map** (`/map`): an interactive, clustered San Francisco map (MapLibre GL with OpenFreeMap tiles, no API key).
- **Friends** (`/friends`): an RSVP inbox of sample invitations, and a shareable weekend link.
- **Share a plan:** the whole plan is encoded in a `/shared` link, with no server needed. Incoming links are strictly validated before display.
- **Profile** (`/profile`): saved and past adventures, plus small achievements.

## Tech stack

React 19 · TypeScript · Vite 8 · React Router 7 · Tailwind CSS 4 · MapLibre GL + Supercluster · Open-Meteo API · Vitest · Vercel. The project was scaffolded and iterated in Figma Make (see `.figma/`).

## Run it locally

Requires Node.js and pnpm.

```bash
pnpm install
pnpm dev          # start the Vite dev server
pnpm test         # Vitest suites (plan sharing, recommendations/weather, mascot)
pnpm typecheck
pnpm build        # production build to dist/
```

Optional: copy `.env.example` to `.env` and set `VITE_MAP_STYLE_URL` to use a different basemap style (for example MapTiler). The default OpenFreeMap style needs no key.

## What's mocked or unfinished

- **Events are fictional** sample listings with approximate coordinates, generated relative to the current date. They are not live event data. Event photos are hot-linked from Unsplash.
- **Friends, invitations and RSVPs are fictional** and stored in `localStorage`. Invites are not actually sent.
- **No accounts or backend.** Saved items and plans live in your browser, and the profile is a sample persona.
- "Distance" labels are straight-line estimates, not routed travel times.

## Project layout

```text
src/pages/        Landing, Discover, Detail, Planner, Generator, Friends, Map, Profile, SharedPlan
src/components/   SFMap, VibePlanner, RsvpInbox, WeatherReport, Mascot, EventCard, …
src/lib/          plan model, recommendations, weather, geo, dates, share-link encoding
src/data/         sample events and friends
```

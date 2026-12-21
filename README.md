# Gym Tracker

An installable, offline-first workout and cut tracker. Built for logging sets between rest periods on a phone, weighing in every morning, and knowing exactly what to lift next session.

**Live app:** https://asalin1.github.io/gym-tracker/ (open on your phone → *Add to Home screen*)

## Features

- **Next-session targets** for every exercise using double progression: stay at a weight until every working set hits the top of the rep range, then add the smallest sensible increment. Three sessions without progress trigger a lighter reset.
- **Fast gym logging:** sets prefilled from your targets, +/− steppers, one tap to tick a set (fills in the target reps), automatic rest timer with vibration and a beep, PR badges.
- **Weekly schedule and templates:** the app knows which session is planned today; templates, rep ranges and the schedule are editable. Swap any exercise for an alternative that trains the same muscle.
- **Exercise library** of ~70 movements grouped by muscle and equipment, with coaching cues and alternatives; custom exercises are supported.
- **Adaptive calorie and macro targets:** daily targets for training, rest and out days. A weekly check compares the 7-day weight average with the week before, the strength trend and energy/hunger check-ins, then suggests ±150–200 kcal.
- **Progress:** weight chart with 7-day average and goal line, per-exercise history (sets, estimated max, trend), past workouts.
- **Goals** for body weight, lifts (kg × reps) and anything else, with progress computed from your logs.
- **Weekly review:** headline, what changed and up to four actions for next week, plus a one-tap text export to discuss with a coach.
- **Private by design:** everything is stored on the device in IndexedDB. Export/import a JSON backup to move between devices. No account, no server.

## Tech

Preact + TypeScript, Vite, `vite-plugin-pwa` (Workbox service worker + web manifest), IndexedDB, Vitest. Deployed to GitHub Pages by GitHub Actions on every push to `main`.

```
src/
  lib/          pure logic: progression, nutrition, stats, review, goals, backup, IndexedDB
  data/         exercise library and default templates
  components/   UI pieces: steppers, rest timer, charts, exercise sheets
  views/        Today, Train, Progress, Goals, More
tests/          unit tests for the logic
```

## Development

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests
npm run build      # typecheck + production build in dist/
```

## Deploying your own copy

1. Fork or push this repo to GitHub.
2. Settings → Pages → Source: **GitHub Actions**.
3. Push to `main`. The workflow runs the tests and publishes to `https://<user>.github.io/<repo>/`.

## License

MIT

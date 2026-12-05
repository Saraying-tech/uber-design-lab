# Uber Design Lab

An Expo / React Native research prototype for discreet safety support, shared monitoring with clear authority, graduated responses, and privacy-respecting trip sharing. The current app display name is BoundRide. This is an academic concept, not an official Uber product. Rides, drivers, messages, contact notices and safety responses are simulated; no real ride or emergency services are connected.

## Source layout

- `artifacts/uber-safety/`: mobile and browser prototype, local state, UI and tests.
- `artifacts/api-server/`: API workspace scaffold.
- `artifacts/mockup-sandbox/`: component preview workspace.
- `lib/`: shared workspace packages.

Keep the root package files and workspace configuration when downloading the app.

## Run locally

Use Node.js 24 and pnpm (see packageManager in the root package.json). From the repository root:

```sh
pnpm install --frozen-lockfile
cd artifacts/uber-safety
pnpm exec expo start --web
```

Open the browser address printed by Expo. The simulated app does not require real Uber API credentials. Saved prototype choices are stored on the device/browser, not in this repository.

## Checks

From the repository root:

```sh
pnpm --filter @workspace/uber-safety run typecheck
pnpm --filter @workspace/uber-safety run test
```

Browser regression tests and accessibility notes are under `artifacts/uber-safety/tests/browser/`. See their README for setup.

## Snapshot and privacy

This repository was uploaded as a source snapshot. It does not automatically synchronize future Replit edits. Dependencies, generated builds, reference uploads, agent memory, chat history and environment secrets are excluded. Publishing a live website is separate from storing its source in this private repository.

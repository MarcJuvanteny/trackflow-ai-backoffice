# backoffice

Internal frontend app for TrackFlow operations.

## Scope

- Route `/` provides a basic internal entry dashboard.
- Uses a dedicated layout and style system independent from `uis/website`.
- Integrates TypeScript business logic from Hito 2 imported from `packages/shared/hito2`.

## Run locally

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run lint
npm run build
```

## Integration details

- UI imports shared logic from `@hito2/*` path alias.
- Logic source is in `packages/shared/hito2` (not duplicated inside backoffice).
- Dashboard displays computed results directly in the interface.

> Spanish version: [README.es.md](./README.es.md)

## Public demo and Storybook

The demo is the real backoffice built against an API simulated in the browser (`src/demo/`). It needs no server, keys or AI provider: data is fictional, chat answers are scripted, and everything resets on reload.

| Command | Result |
| --- | --- |
| `npm run dev:demo` | Demo at `http://localhost:3000` |
| `npm run storybook` | Storybook at `http://localhost:6006` |
| `npm run build-storybook && npm run build:kit` | Regenerates `docs/ui-kit/trackflow-ui-kit.pdf` and `.png` (requires `npx playwright install chromium`) |
| `npm run build:portfolio` | `out/`: demo at `/`, Storybook at `/storybook/`, and the PDF |
| `npm run check:demo -- <url>` | Smoke test against a demo that is already being served |

To publish on static hosting: root directory `uis/backoffice`, command `npm run build:portfolio`, output `out`. The build also reads `packages/shared` and `docs/ui-kit`, outside that directory. If served under a subpath, build with `DEMO_BASE_PATH=/subpath`.

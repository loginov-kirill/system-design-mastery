# Contributing to SystemBlocks

Thank you for your interest in contributing to **SystemBlocks** (`https://systemblocks.dev`)! Contributions — from fixing simulation edge cases and accessibility bugs to building brand-new interactive distributed systems or AI architecture labs — are very welcome.

## Getting Started

1. Fork [`loginov-kirill/system-design-mastery`](https://github.com/loginov-kirill/system-design-mastery) and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/system-design-mastery.git
   cd system-design-mastery
   npm install
   npm run dev
   ```
2. Open `http://localhost:5173` to preview changes live.

## Architecture & Design Guidelines

Before writing code, please read:
- [`AGENT_RULES.md`](AGENT_RULES.md) — Architectural design system tokens (Graphite Dark & Architectural Daylight themes, zero neon/glow anti-patterns), shared React Flow node/edge primitives (`src/components/flow`), and responsive split-screen lab layout conventions.
- [`LESSONS_LEARNED.md`](LESSONS_LEARNED.md) — Critical state-purity rules for `requestAnimationFrame` packet loops (never call `pushPacket` or `setState` inside React state updaters), browser auto-translate DOM guards (`<span>` wrappers next to conditional icons), and dual-theme contrast invariants.

## Adding a New Interactive Lab

1. Create `src/labs/<Topic>Lab.jsx` using `SharedNodeTypes` and `SharedEdgeTypes` from `src/components/flow`.
2. Register the lazy route in `src/routes.jsx` / `src/App.jsx`.
3. Add the lab metadata to `src/data/labsData.jsx` and enable its curriculum entry in `src/components/topics.jsx`.

## Pre-PR Verification Checklist

Please run the local verification suite before opening a Pull Request:

```bash
npm run lint
npm run format:check
npm run test -- --run
npm run build
```

If you modified simulation controls, custom nodes, or theme styles, also run Playwright E2E tests:

```bash
npm run test:e2e
```

## License

By contributing to SystemBlocks, you agree that your contributions will be licensed under the [MIT License](LICENSE).

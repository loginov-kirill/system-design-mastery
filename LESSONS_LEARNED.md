# Lessons Learned: SystemBlocks (`systemblocks.dev`)

## 1. Never Rely Solely on Mocked `reactflow` in Vitest
- **Issue:** Unit/performance tests in `src/components/__tests__/Performance.test.jsx` mock `reactflow` as a shallow `<div>{children}</div>` container. While fast for import/mount timing, this completely skips rendering custom `nodeTypes`, `edgeTypes`, `<Handle>` bindings, and scenario tabs.
- **Impact:** Bugs such as undefined JSX icons inside non-default tabs (`<Trash />` in `CdcDebeziumLab`), missing source/target handles (`error#008` in `BTreeLab` sibling leaf edges), and mismatched edge/node IDs (`ServerlessScalingLab`, `KappaArchitectureLab`, `SerializationLab`, `TransactionalOutboxLab`) passed unit tests undetected.
- **Rule:** Always run `npm run test:e2e` (Playwright Chromium against real ReactFlow DOM) and `npm run lint` (which enforces `jsx-scope/jsx-uses-and-no-undef` across all `src/` files) when adding or modifying labs.

## 2. Never Trigger Side Effects (`pushPacket`, `addLog`, Other `setState`s) Inside React State Updaters
- **Issue:** Several labs placed `pushPacket()`, `addLog()`, or nested `setOtherState()` calls inside state updater callbacks (e.g., `setTokens(prev => { pushPacket(...); return prev - 1; })`, `setLogs(prev => { setIsCrashed(c => { ... }); return prev; })`, or `return setConsumer2Status(...)` inside `setConsumer1Status(...)`).
- **Impact:**
  1. `<React.StrictMode>` intentionally invokes state updater functions **twice** in development, causing duplicate flying packets, doubled counters, and race conditions.
  2. Returning `setConsumer2Status(...)` (`undefined`) from `setConsumer1Status(...)` overwrote `consumer1Status` with `undefined`.
  3. Calling `addLog()` inside `setLogs(prev => { ...; return prev; })` lost log entries or triggered nested state update issues.
- **Rule:** Keep `setState(prev => next)` updaters 100% pure. When asynchronous intervals, timeouts, or packet `onComplete` callbacks need synchronous access to mutable simulation state (tokens, queue items, crash flags, concurrency counts), mirror that state in a `useRef` and perform `pushPacket()` / `addLog()` outside state updaters.

## 3. Clean Up All `setInterval` & `setTimeout` Handles on Lab Reset and Unmount
- **Issue:** Labs with streaming loops, countdowns, or traffic bursts (`BackpressureLab`, `ServerlessScalingLab`, `SseStreamLab`, `WriteBehindLab`, `SpaceBasedArchitectureLab`, `ActivePassiveFailoverLab`, `CompetingConsumersLab`, `CacheStampedeLab`, `KappaArchitectureLab`) left intervals/timeouts running if the user clicked Reset or navigated to another lab mid-simulation.
- **Rule:** Track all simulation intervals/timeouts in refs (or use `usePacketSimulation`'s `schedule` / `resetPackets`) and clear them in both `handleReset` and a `useEffect` unmount cleanup.

## 4. JSX Copy Must Not Use Raw Markdown (`**bold**`) or Raw LaTeX (`$O(N)$`)
- **Issue:** Lab descriptions are rendered directly as React JSX, not through Markdown/KaTeX. Writing `**Supervisor Agent**` or `$O(\log N)$` renders literal asterisks and dollar/backslash characters in the UI.
- **Rule:** Always use semantic JSX tags (`<strong>`, `<em>`, `<code>O(log N)</code>`) in lab panels and overlays.

## 5. Whiteboard `localStorage` Persistence Edge Cases
- **Issue:** Checking `if (parsed?.nodes?.length)` on load and `if (nodes.length > 0)` on save broke persistence when choosing the `Blank Slate` template or deleting the last node on the canvas, and saving on every `edges` state tick serialized transient flying `packets` 60 times/sec during simulation.
- **Rule:** Check `Array.isArray(parsed?.nodes)` on load, persist empty arrays (`[]`) when clearing or deleting the last node, and strip `packets: []` before serializing edges to `localStorage`.

## 6. Disable Default `deleteKeyCode` in `<ReactFlow>` When Using Custom Undo/Redo History
- **Issue:** By default, `<ReactFlow>` listens for `deleteKeyCode="Backspace"` and dispatches `onNodesChange([{ type: 'remove', id }])` directly, bypassing any custom `window` `keydown` handler that records Undo/Redo snapshots (`pushStateToHistory`) and cleans up connected edges.
- **Rule:** Pass `deleteKeyCode={null}` to `<ReactFlow>` whenever node/edge deletion is managed by a custom Undo/Redo history stack.

## 7. Filter `completedLabs` Against Enabled Curriculum Paths
- **Issue:** When labs or challenges are marked `disabled: true` ("Coming soon") in `topics.jsx`, `totalLabsCount` excludes them, so reading raw `completedLabs.length` in `Navbar` could drift from `Home`'s `activeCompletedCount` or exceed `totalLabsCount`.
- **Rule:** Always filter `completedLabs` against `enabledLabPaths` (`!item.disabled`) when computing user progress badges and percentages.

## 8. Cross-Platform Keyboard Shortcuts & ARIA Landmarks Inside `<main>`
- **Issue 1 (`cmdOrCtrl`):** Gating shortcuts with `isMac ? e.metaKey : e.ctrlKey` via deprecated `navigator.platform` broke `Ctrl+Z` / `Ctrl+C` / `Ctrl+V` on macOS even though UI tooltips advertise `Ctrl+Z` / `Ctrl+Y`. Always use `e.metaKey || e.ctrlKey` (consistent with `CommandPalette.jsx`).
- **Issue 2 (`<footer>` inside `<main>`):** Because `<Outlet />` renders inside `<main>` in `Layout.jsx`, real browsers strip the implicit `contentinfo` ARIA role from a nested `<footer>` (even though `jsdom` in Vitest still reports it). Add explicit `role="contentinfo"` to the page-level footer rendered inside `<Outlet />`.

## 9. Custom React Flow Edges Must Include a `.react-flow__edge-interaction` Hit Path
- **Issue:** `PacketEdge` in `SharedEdges.jsx` rendered only a `2px` `<path className="react-flow__edge-path">`, making connections nearly impossible to click/select in the Whiteboard Inspector, and omitted rendering static `edge.data.label` when idle.
- **Rule:** Every custom interactive edge that does not use `<BaseEdge>` must render a transparent `<path className="react-flow__edge-interaction" strokeWidth={20} strokeOpacity={0} fill="none" />` alongside the visible stroke path.

## 10. Browser Auto-Translate (`<font>` Wrapping) & Conditional JSX Icons (`NotFoundError: insertBefore`)
- **Issue:** In production Sentry (`SYSTEM-DESIGN-MASTERY-3`), international users with Chrome Google Translate enabled crashed on `/learn/b-tree` and `/learn/cap-theorem` with `NotFoundError: Failed to execute 'insertBefore' on 'Node': The node before which the new node is to be inserted is not a child of this node`.
- **Root Cause:** Buttons rendered a conditionally swapped Lucide `<svg>` icon (`{isPlaying ? <Pause /> : <Play />}` or `{isPartitioned ? <><CheckCircle2 /> Fix</> : <><Unplug /> Break</>}`) directly before a bare `HostText` node. Chrome Translate wrapped the bare `Text` node inside `<font><font>...</font></font>`, detaching it as a direct child of `<button>`, so React's `button.insertBefore(newSvg, textNode)` threw `NotFoundError` (and dynamic bare text next to static icons also failed to update visually).
- **Rule:**
  1. Always wrap text siblings next to icons or conditional elements inside `<span>...</span>` so `<button>` has only Element children and React updates text via `span.textContent` instead of bare `HostText` nodes.
  2. Keep `installDomTranslateGuard()` (`src/lib/domTranslateGuard.js`) active in `src/main.jsx` before mounting React as a defense-in-depth safeguard against browser translators and DOM-mutating extensions.

## 11. Gate Sentry & Amplitude Telemetry Against Local Dev & Automated Headless Browsers
- **Issue:** Running Playwright (`HeadlessChrome` on `127.0.0.1`) or local `vite dev` with `.env` populated sent local development exceptions (`SYSTEM-DESIGN-MASTERY-4`) and synthetic E2E pageviews to production Sentry and Amplitude, triggering false-positive email alerts.
- **Rule:** Disable Sentry and Amplitude network initialization when `navigator.webdriver === true` / `HeadlessChrome` or `import.meta.env.DEV === true`, unless explicitly opted in via `VITE_SENTRY_ENABLE_DEV=true` / `VITE_AMPLITUDE_ENABLE_DEV=true`.

## 12. Production Deployment (`wrangler.jsonc`) & Amplitude Browser SDK v2 `autocapture`
- **Issue 1:** Production `systemblocks.dev` is served via Cloudflare Worker static assets (`system-design-mastery`). Deploying a bundle built without `VITE_AMPLITUDE_API_KEY` in `.env` silently disabled Amplitude in production (`0` events ingested).
- **Issue 2:** Passing legacy `defaultTracking: { pageViews: false }` alongside `autocapture: true` in `@amplitude/analytics-browser` v2 suppressed native `[Amplitude] Page Viewed` and UTM attribution charts in Amplitude Web Analytics.
- **Rule:** Always build with `.env` populated (`npm run deploy` via `wrangler.jsonc`), verify `VITE_AMPLITUDE_API_KEY` is baked into `dist/assets/*.js`, and configure `autocapture: { attribution: true, pageViews: true, sessions: true, ... }` without overriding `defaultTracking.pageViews` to `false`.

## 13. Build-Time Per-Lab SEO HTML Prerendering (`prerender-seo-meta.mjs`) & Curriculum Discovery
- **Issue 1 (SEO Canonical Trap):** Serving a single raw `dist/index.html` with `<link rel="canonical" href="https://systemblocks.dev/" />` across all `/learn/*` SPA routes caused Wave-1 search crawlers and social link unfurlers (X, Threads, Telegram, Slack, AI search bots) to treat all 136 lab URLs as duplicates of `/`.
- **Issue 2 (Linear Sidebar Drop-Off):** Amplitude telemetry showed a steep linear top-down funnel (`DNS: 182` -> `Client-Server: 132` -> `Microservices: 82`), starving `13. AI Engineering` (`29` labs buried at position #13) of discovery.
- **Rule:** Keep `node scripts/prerender-seo-meta.mjs` in `npm run build` so every `/learn/<slug>/index.html` ships unique static `<title>`, `<meta name="description">`, OpenGraph, and `<link rel="canonical" />` at the Edge, and surface curated high-impact AI & core labs in both `Home.jsx` and the top of `Sidebar.jsx`.


## 14. Architectural UI Design Standard (Zero Cyberpunk / Neon / AI-Slop Tells)
- **Before:** Early styling used `#050510` / `#0a0f1e` navy-purple backgrounds, 4 ambient `blur-[140px]` glow orbs, `#00ffff` / `#ff0055` neon accents, `shadow-[0_0_...]` glowing buttons/nodes, rainbow card gradients, `<Sparkles />` icons, and monospace-everywhere node boxes that looked visibly neon and AI-generated.
- **After / Rule:** Always maintain the **SystemBlocks Architectural Design System** (`src/index.css` + `src/lib/themePalette.js`) supporting both **Graphite Dark** (`#0d0e11` / `#14161b` / `#181b21`) and **Architectural Daylight** (`#f7f7f5` / `#ffffff`):
  1. Zero neon hexes (`#00ffff`, `#0ff`, `#ff0055`), zero glowing outer shadows/drop-shadows, zero ambient blur orbs, zero gradient clip-text headlines, and zero rainbow card gradients.
  2. Use `Inter` (`500`/`600`, tight `-0.03em` tracking) for headings and node titles, `JetBrains Mono` strictly for technical telemetry/IPs/logs, crisp `1px` hairline borders (`var(--sb-border)`), high-contrast monochrome primary CTAs (`.sb-btn-primary`), and top-accented precision node cards (`SharedNodes.jsx`).

## 15. Allow Tunnel Host Headers (`server.allowedHosts: true`) for Mobile Remote Previews
- **Issue:** Previewing local Vite `:5173` from a mobile device over a tunnel host header returned `Blocked request. This host is not allowed`.
- **Rule:** Keep `server.allowedHosts: true` and `preview.allowedHosts: true` in `vite.config.js` (while binding dev server to `127.0.0.1` locally) so mobile tunnel previews always load cleanly without host-header rejection.

## 16. Dual-Theme Contrast Traps & Silent Dynamic `edgeId` Drops in Diagrams
- **Issue 1 (Light-Mode Contrast Inversion Traps):** Because `[data-theme='light']` inverts `--color-slate-950/900` to light surfaces and `--color-slate-300/400` to dark ink, leaving `bg-black` or `bg-[#0f172a]` on inputs/cards (`JwtLab`, `ShardingLab`, `ReplicationLab`, `ChatAppLab`, `Whiteboard`) rendered unreadable `1.04:1`–`1.13:1` dark-on-dark text in Daylight mode, while `bg-amber-500 text-slate-950` (`BTreeLab`) rendered white-on-amber.
- **Issue 2 (Silent Dynamic `edgeId` Mismatches & Node Overlaps):** Template-literal packet IDs (`e-lb-${id}` vs declared `e-lb-s1` in `ScalingLab`, and `e-lb-${targetApp}` vs `e-lb-a1` in `UrlShortenerLab`) silently dropped flying packets without throwing runtime errors because `onComplete` still fired at `progress >= 1`. Tight `90px` vertical spacing on tall 2-line `ServerNode`/`ServiceNode` stacks also caused 17%–26% node overlaps (`ConnectionPoolingLab`, `BlueGreenDeploymentLab`, `OrchestratorWorkersLab`).
- **Rule:**
  1. Never use `bg-black`, `bg-[#0f172a]`, or `bg-*-950` on cards/inputs; use `bg-[var(--sb-surface)]` / `bg-[var(--sb-surface-subtle)]` and keep `e2e/design-system-and-themes.spec.js` (canvas `getImageData` RGBA contrast >= `2.8` in both `dark` and `light` themes + `390x844` mobile canvas bounds) green.
  2. Space vertically stacked `ServerNode` / `ServiceNode` / `DatabaseNode` rows at least `130px–145px` apart and verify zero `.react-flow__node` bounding-box collisions plus real downstream state updates in `e2e/all-labs.spec.js`.

## 17. Creator Resources Navigation Pattern (`Navbar.jsx`, `Sidebar.jsx`, `Home.jsx`)
- **Rule:** Keep resource links to `solotounicorn.com` understated and theme-token-compliant (`var(--sb-surface)`, `var(--sb-border)`, zero neon/glow) across desktop `Navbar`, curriculum `Sidebar`, and `Home` footer/banner (`rel="noopener"`).

## 18. Architecture Whiteboard Studio Patterns (`src/components/whiteboard/*`)
- **Non-Blocking Boundary Containers & Group Dragging:** In React Flow, setting `zIndex: -1` inside a custom node's inner `<div>` does not prevent the outer `.react-flow__node` wrapper from intercepting clicks over enclosed child nodes. Always set `zIndex: -10` on the React Flow boundary node object, sort boundaries ahead of foreground nodes, and apply `.react-flow__node-boundary { pointer-events: none !important; }` with `pointer-events: auto` only on the boundary header bar and `<NodeResizer />` handles. In `onNodeDragStart` / `onNodeDrag`, detect enclosed foreground nodes (`findBoundaryEnclosedNodeIds`) so dragging a VPC header moves the entire cluster together (unless `Alt` is held to adjust only the frame).
- **Default Pointer Panning & Mobile Tab Mount (`error#004` Prevention):** Never default `<ReactFlow>` to `panOnDrag={[1, 2]}` + `selectionOnDrag={true}`, which blocks left-click trackpad and 1-finger mobile touch panning. Default to `Pointer` mode (`panOnDrag={true}`, `selectionOnDrag={false}`, `selectionKeyCode="Shift"`, `zoomOnDoubleClick={false}`) alongside an explicit `Box` marquee mode (`B`) and optional 2-finger `panOnScroll` Trackpad mode. Keep the `<ReactFlow>` container mounted (`flex-1`) on mobile and layer `Toolbox` / `Inspector` tabs as `absolute inset-0` overlays so React Flow never collapses to `0x0` (`error#004`).
- **Native `<select>` Intrinsic Width in Responsive Headers:** A `<select>` inside a flex row defaults its intrinsic `min-width` to its longest `<option>` string, overflowing sibling buttons on `1024px`–`1280px` viewports unless given an explicit width (`w-[96px] xl:w-[132px] min-w-0`) inside an `overflow-hidden shrink-0` container.
- **Derived Selection by ID:** Store `selectedNodeId` / `selectedEdgeId` instead of duplicating entire node/edge objects into separate `useState` variables, preventing stale inspector fields during live packet simulations and multi-select transforms.
- **Causal Hop-by-Hop Traffic Simulation:** Whiteboard simulations must originate from active entry nodes (`client` or in-degree-0 roots) and propagate downstream on arrival (`progress >= 1`), routing around `isCrashed` nodes via Load Balancer Round-Robin failover and returning reverse `503 ERR` / `429 BUSY` / `CACHE HIT` / `200 OK` packets.

## 19. Cloudflare Workers Builds Redeploys Every Push Without `.env` (Silent Telemetry Outage)
- **Issue:** From `2026-12-16` Amplitude and Sentry went quiet while Cloudflare traffic stayed flat. The Worker is connected to GitHub, so every push to `master` ran `Workers Builds`, built with no `VITE_*` variables, and replaced the keyed bundle from a local `npm run deploy` about a minute later. The live bundle was byte-identical to a build of `HEAD` with no `.env`.
- **Rule:** `npm run build` ends with `scripts/verify-telemetry-env.mjs`. It fails on Cloudflare builders (`WORKERS_CI=1` / `CF_PAGES=1`) and in `npm run deploy` (`--strict`) when `VITE_AMPLITUDE_API_KEY` or `VITE_SENTRY_DSN` is missing from the bundle, so a keyless build can never replace a working one. Keep all `VITE_*` values from `.env.example` in the Worker under `Settings > Build > Variables and secrets`. After a deploy, compare Amplitude active users with Cloudflare visitors: a gap means telemetry is off.

## 20. Wall-Clock Performance Tests Judge the Fastest of 3 Samples
- **Issue:** `Performance.test.jsx` asserted on one cold render. On GitHub runners the same Home page measured `100-260 ms`, so CI failed at random (`201.6 ms` against a `200 ms` budget) and the budget kept getting raised.
- **Rule:** Measure through `measureFastest()`, which re-measures a sample over budget up to 3 times and judges the fastest one. A real regression is slow on every sample. Do not raise a budget to quiet a flake.

## 21. Telemetry SDKs Load After First Paint, Never in the Entry Bundle
- **Issue:** `@sentry/react` and `@amplitude/analytics-browser` were imported statically and made up about 60% of the entry chunk (`908 kB`, `271 kB` gzip). Every visitor parsed them before the first lab could render. A production build opened on `127.0.0.1` through `vite preview` also reported into the production Amplitude project, because only `import.meta.env.DEV` was checked.
- **Rule:**
  1. `src/lib/sentry.js` and `src/lib/analytics.js` are thin facades. The SDKs live in `src/lib/errorClient.js` and `src/lib/eventsClient.js` and load through `whenIdle()` after the first paint. Never import `@sentry/react` or `@amplitude/analytics-browser` anywhere else. The entry chunk is now `421 kB` (`123 kB` gzip).
  2. Calls made before the SDK arrives are queued and replayed in order (events, tags, handled errors, and uncaught errors caught by a temporary `window` listener).
  3. Load an optional chunk through `importOptional()` from `chunkLoadRecovery.js`. A failed dynamic import fires `vite:preloadError`, and without the guard an ad blocker that blocks the chunk would force a page reload on every visit. The chunk file names stay neutral for the same reason: filter lists match `sentry`, `amplitude` and `analytics` in script URLs.
  4. `shouldSkipTelemetry()` in `src/lib/telemetryEnv.js` keeps telemetry off on loopback, `*.localhost`, `*.local` and private LAN hosts as well as in dev and headless browsers. `VITE_SENTRY_ENABLE_DEV=true` / `VITE_AMPLITUDE_ENABLE_DEV=true` opt back in.

## 22. Cloudflare `_headers` Rules Also Apply to the SPA Fallback
- **Issue:** Hashed files in `/assets` shipped with `Cache-Control: public, max-age=0, must-revalidate`, so every repeat visit waited on a revalidation round trip per chunk. The textbook fix, `max-age=31536000, immutable`, is unsafe here. With `not_found_handling: "single-page-application"` a request for a deleted `/assets/*.js` returns `index.html` with status `200`, and `wrangler dev` shows the `/assets/*` header rule is applied to that response too. A tab left open across a deploy would cache HTML under a chunk URL for a year, and a rollback that restores the same file name would then load HTML instead of JavaScript.
- **Rule:** Keep `public/_headers` at `max-age=3600, stale-while-revalidate=31536000` for `/assets/*`. Cached chunks are served at once and refreshed in the background, and a wrong copy heals on the next refresh. Use `immutable` only if a Worker script starts returning a real `404` for missing assets. Check header changes locally with `npx wrangler dev` and `curl -I` before pushing.

## 23. The Run Button Goes Under the Intro, and Every Page Has One `<h1>`
- **Issue 1 (hidden run button):** Amplitude showed `/learn/dns` with `126` views and `19` control clicks, and `/learn/client-server` with `113` views and `6`, while `/learn/scaling` had `66` views and `380` clicks. In `DnsLab` the only run button sat at the bottom of the info panel, below the fold on a `390x844` phone. In `ClientServerLab` the run buttons were dim outlines next to the bright `Next` button, so visitors pressed `Next`. `AgentSwarmLab` had the same below-the-fold problem.
- **Issue 2 (no page heading):** `135` of `137` labs and the Whiteboard rendered no `<h1>`. Lab titles were `<h2>` elements, which hurts both screen reader navigation and how crawlers read the page.
- **Rule:** The primary run control sits directly under the intro paragraph and uses `sb-btn-primary`. The lab title is the page's single `<h1>`. When a lab looks under-used in Amplitude, load it at `390x844` first and check that a control is clickable without scrolling. The `33` labs with long intros got the same fix, and at `390x844` every lab now has a clickable control on the first screen. `12` more labs that still needed a scroll on a `360x740` phone got the fix as well, so the audit is at zero for both sizes.

## 24. Prerendered Pages Ship Real Content Inside `#root`
- **Issue:** `scripts/prerender-seo-meta.mjs` wrote unique `<head>` tags per route but left `<div id="root"></div>` empty, so crawlers and AI bots that do not run JavaScript saw no heading, no text and no links. The script also regex-parsed `labsData.jsx` and `topics.jsx`, and a formatting change could silently drop routes.
- **Rule:** The prerenderer loads the real catalog through Vite (`ssrLoadModule`) and writes a static shell into `#root` for every lab, the Whiteboard and the home page: category, `<h1>`, description, and links to the neighbouring labs. React replaces the shell on mount, so keep it presentational (`.sb-shell*` in `src/index.css`) and never put state or handlers in it. Page titles come from `src/lib/seo.js`, shared by the SPA and the prerenderer. The script throws when a tag it rewrites is missing from `dist/index.html`.

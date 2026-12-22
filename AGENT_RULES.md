# System Design Mastery - AI Agent Rules & Guidelines

Welcome to the `system-design-mastery` project. If you are an AI agent, coding assistant, or developer working on this codebase, you **MUST** adhere to the following rules, conventions, and patterns to maintain architectural consistency.

## 1. Project Context
This is an interactive, educational platform built to teach System Design visually. It uses React Flow to simulate network traffic, scaling, and database operations.

**Core Stack:**
- **Framework:** React 19 + Vite
- **Routing:** `react-router-dom`
- **Styling:** Tailwind CSS v4
- **Diagrams/Simulations:** `reactflow` (v11)
- **Icons:** `lucide-react`
- **Animations:** `framer-motion` (UI) and `requestAnimationFrame` (Canvas)

## 2. Visual Aesthetic & Theme (Architectural Precision — Zero Neon / Zero AI Slop)
The platform uses a clean, understated **Architectural Engineering UI** (inspired by Linear, Vercel, and Stripe Docs) with instant switching between **Graphite Dark** (`data-theme="dark"`, `#0d0e11` / `#14161b` / `#181b21`) and **Architectural Daylight** (`data-theme="light"`, `#f7f7f5` / `#ffffff`).
- **Strictly Banned ("Neon / AI-Generated" Anti-Patterns):**
  - Never use blue-purple cyberpunk backgrounds (`#050510`, `#0a0f1e`), floating ambient blur orbs, rainbow card background gradients, gradient `bg-clip-text` headlines, `<Sparkles />` icons, or screaming `font-black` (`900`) uppercase headers.
  - Never use neon hexes (`#00ffff`, `#0ff`, `#ff0055`, `#ec4899`) or glowing `box-shadow: 0 0 20px ...` / `drop-shadow(...)` halos on buttons, cards, nodes, or edges.
- **Surfaces & Borders:** Use semantic design tokens (`sb-canvas`, `sb-panel`, `sb-card`, `sb-hud-overlay`, `sb-btn-primary`, `sb-btn-secondary`) and crisp `1px` hairline borders (`var(--sb-border)` / `var(--sb-border-strong)`).
- **Typography:** `Inter` (`font-sans`, `500`–`600` weights, tight `-0.025em` to `-0.035em` display tracking) for UI and node titles; `JetBrains Mono` (`font-mono`, `tabular-nums`) strictly for IPs, ports, SQL, latencies, packet tags, and event traces.
- **Calibrated Semantic Accents (`src/lib/themePalette.js`):**
  - `Sky / Cobalt (#0ea5e9 / #3b82f6)`: Clients, edge/CDN, standard services.
  - `Emerald (#10b981)`: Load balancers, queues, healthy state transitions.
  - `Violet / Indigo (#8b5cf6 / #6366f1)`: Gateways, workers, vector/replica stores.
  - `Amber (#f59e0b)`: Primary relational databases, storage buckets, degraded warnings.
  - `Crimson (#ef4444)`: Failures, network partitions, offline nodes, dropped packets.

## 3. React Flow Architecture (CRITICAL)
**DO NOT** create custom nodes or edges inside individual lab files unless absolutely unavoidable (e.g., a highly specific architecture like the `MonolithNode`).

**Always use the Shared Components:**
Import them from `src/components/flow/index.js`.
```javascript
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
```

### Available Shared Nodes:
- `client`: `ClientNode` - Represents a user/browser. Icon: MonitorSmartphone.
- `server`: `ServerNode` - Represents a backend server. Supports `load`, `maxLoad` (progress bar), `size='large'`, and `showSpecs` (CPU/RAM).
- `proxy`: `ProxyNode` - Circular node representing LBs, API Gateways, or Reverse Proxies.
- `db`: `DatabaseNode` - Represents data storage.
- `service`: `ServiceNode` - Represents a microservice. Supports `load` bars.

### Shared Edges & Packet Animation:
All moving traffic must use `SharedEdgeTypes.packetEdge`.
To animate packets, you must use a `requestAnimationFrame` loop that mutates a `packetsRef`.
Packets have the following properties:
- `id`: unique string/number
- `edgeId`: The ID of the edge it travels on.
- `progress`: Number `0` to `1`.
- `speed`: Float (usually `0.015` to `0.03`).
- `reverse`: Boolean. If true, packet travels from target back to source.
- `color`: Hex color of the packet glow.
- `isError`: Boolean. If true, turns red.
- `label`: Optional short string hovering above the packet.
- `onComplete`: Callback function when `progress >= 1`.

## 4. UI Layout & Responsiveness
All new interactive labs must follow the standard split-screen layout, which gracefully collapses into a stacked view on mobile:

```jsx
<div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
  
  {/* 1. Canvas Area (Order 2 on mobile, Order 1 on Desktop) */}
  <div className="flex-1 relative order-2 md:order-1 h-[45vh] md:h-full">
      <ReactFlow className="sb-canvas" ...>
        <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
      </ReactFlow>
  </div>

  {/* 2. Educational Info Panel (Order 1 on mobile, Order 2 on Desktop) */}
  <div className="w-full md:w-[400px] lg:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 shrink-0 md:h-full overflow-y-auto custom-scrollbar">
      {/* Educational content, dynamic explanation boxes, and simulation control buttons go here */}
  </div>
</div>
```

**Two rules for the info panel, both enforced by production data:**
- Render the lab title as the page's only `<h1>`, at the top of the info panel. Sub-sections use `<h2>` and below.
- Put the primary run control directly under the intro paragraph and style it `sb-btn-primary`. It has to be on screen without scrolling on a `390x844` phone. A run button at the bottom of the panel does not get pressed (see `LESSONS_LEARNED.md` #23).

## 5. Adding a New Lab (Workflow)
When instructed to add a new system design concept:
1. Create `src/labs/[Topic]Lab.jsx`.
2. Implement the split-screen UI and the `ReactFlow` canvas using `SharedNodeTypes`.
3. Add the route to `src/App.jsx`.
4. Add the navigation link to the curriculum array in `src/components/Sidebar.jsx` (setting `disabled: false`).
5. Update `src/pages/Home.jsx` to feature the new lab in the grid (if there is space/relevance).

## 6. Component & Educational Copy Guidelines
- Use React functional components.
- Use `lucide-react` for all iconography.
- Avoid large monolithic components; if an explanation panel gets too complex, extract it.
- Never write text walls. Break explanations into steps, visually tied to the current animation state (e.g., highlighting Step 1 when the packet is flying for Step 1).
- **100% Plain Human Developer Copy (Zero AI Typography / Tells):** Write all lab titles, tooltips, packet labels, and explanation steps in crisp, direct English like a real systems engineer. Never use em-dashes (`—`), en-dashes (`–`), decorative AI sparkles (`✦`, `✨`), contrast clichés (`"It's not X, it's Y"`), or AI filler buzzwords (`delve`, `tapestry`, `game-changer`, `unleash`, `seamless`, `leverage`).
- **Creator Attribution (`Kirill Login`):** Whenever displaying or referencing the creator's name across `systemblocks.dev` (footer, metadata, OpenGraph, docs), write **`Kirill Login`** (`https://solotounicorn.com`, GitHub `https://github.com/loginov-kirill/system-design-mastery`).

## 7. Version Control
- Prepend commits with standard semantic prefixes (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).

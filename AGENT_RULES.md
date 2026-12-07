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

## 2. Visual Aesthetic & Theme
The platform uses a dark, modern, "cyberpunk/neon" aesthetic.
- **Backgrounds:** Global background is `#050510`. UI panels/sidebars use `#0a0f1e` with varying opacities and `backdrop-blur`.
- **Borders:** Thin, semi-transparent colored borders (e.g., `border-cyan-500/20`).
- **Glows:** Heavy use of `box-shadow` and `drop-shadow` to create glowing neon effects around active nodes and packets.
- **Typography:** Standard sans-serif for UI, `font-mono` exclusively for code, logs, IPs, and technical node data.
- **Color Meanings:**
  - `Cyan (#0ff / #22d3ee)`: Clients, frontend, standard traffic.
  - `Blue (#3b82f6)`: Standard backend servers.
  - `Emerald (#10b981)`: Load balancers, success states, healthy syncs.
  - `Purple (#a855f7)`: API Gateways, scaled-up vertical servers, document databases.
  - `Yellow (#eab308 / #facc15)`: Relational databases, warnings, monoliths.
  - `Red/Rose (#ff0055 / #f43f5e)`: Errors, network partitions, offline nodes, blocked requests.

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
<div className="w-full h-full bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
  
  {/* 1. Canvas Area (Order 2 on mobile, Order 1 on Desktop) */}
  <div className="flex-1 relative order-2 md:order-1 h-[50vh] md:h-full">
      <ReactFlow ... />
  </div>

  {/* 2. Educational Info Panel (Order 1 on mobile, Order 2 on Desktop) */}
  <div className="w-full md:w-[400px] lg:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 shrink-0 md:h-full overflow-y-auto custom-scrollbar">
      {/* Educational content, dynamic explanation boxes, and simulation control buttons go here */}
  </div>
</div>
```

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
- **Canonical Public Creator Name (`Kirill Login`):** Whenever displaying or referencing the creator's name on `systemblocks.dev` (footer, metadata, OpenGraph, docs), **always write `Kirill Login`** (`https://solotounicorn.com`, GitHub `https://github.com/loginov-kirill`).

## 7. Version Control
- Prepend commits with standard semantic prefixes (`feat:`, `fix:`, `refactor:`).

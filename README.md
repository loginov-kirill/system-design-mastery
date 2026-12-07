# SystemBlocks.dev

Interactive System Design and AI Architecture simulator built for software engineers. Explore **136+ live browser simulations** and design custom distributed topologies with real-time packet propagation and fault injection in the **Architecture Whiteboard**.

**Live Platform:** [https://systemblocks.dev](https://systemblocks.dev) · **Interactive Whiteboard:** [https://systemblocks.dev/whiteboard](https://systemblocks.dev/whiteboard)

![SystemBlocks Interactive System Design & AI Architecture Simulator](public/og-image.png)

## Highlights

- **136+ Interactive Architecture Labs** across 15 engineering domains:
  - **Foundations & Networking:** DNS resolution, HTTP lifecycle, mTLS handshakes, CDN edge caching, L4/L7 load balancing, API gateways, BFF, GraphQL federation, WebSockets, SSE.
  - **Data, Storage & Indexing:** B-Trees, LSM-Trees, WAL durability, ACID isolation levels, primary-replica replication, consistent hashing, sharding, CDC with Debezium, materialized views.
  - **Caching & Performance:** Cache-aside, write-through, write-behind, refresh-ahead, cache stampede locks, Bloom filters, connection pooling.
  - **Messaging, Streaming & Microservices:** Kafka partitions, competing consumers, transactional outbox, saga orchestration, CQRS, event sourcing, DLQ redrive, backpressure, fan-out/fan-in.
  - **Consensus & Resilience:** Raft leader election, CAP theorem, PACELC, vector clocks, gossip protocol, two-phase commit, circuit breakers, token/leaky buckets, load shedding, chaos engineering.
  - **AI Systems Engineering (29 Modules):** RAG pipelines, GraphRAG, HNSW & IVF vector indexes, hybrid search, semantic caching, ReAct tool loops, multi-agent swarms, supervisor-worker routing, MoE routing, speculative decoding, KV-cache paged attention, LLM-as-a-Judge, prompt injection guardrails.
- **Interactive Architecture Whiteboard (`/whiteboard`):**
  - **23 Distributed & AI Blocks:** Clients, CDN, WAF, Load Balancers, API Gateways, Microservices, Serverless Workers, AI Agent Routers, LLM GPU Pools, Vector Databases, Primary/Replica SQL, Redis Cache, Kafka Streams, S3 Object Stores, resizable VPC boundaries, and specification notes.
  - **Causal Hop-by-Hop Traffic Simulator:** Run single trace bursts or continuous live traffic (`1x` / `2x` / `4x`), crash individual nodes mid-flight to observe automatic Load Balancer failover and `503` / `429` error responses, and inspect live req/s and latency telemetry.
  - **Precision Layout & Sharing:** 4-side loose connection ports, inline double-click renaming, one-click topological auto-layout (`Tidy`), multi-node alignment & VPC wrapping, zero-backend shareable URLs (`#board=...`), and vector `.svg` / `.json` diagram export.
- **Dual Architectural Themes:** Instant zero-FOUC switching between **Graphite Dark** (`#0d0e11`) and **Architectural Daylight** (`#f7f7f5`).
- **100% Client-Side & Zero Login:** Runs entirely in the browser with progress, favorites, and custom boards persisted locally.

## Tech Stack

- **UI Framework:** React 19 + Vite 8
- **Styling:** Tailwind CSS v4 + CSS Custom Properties (`src/index.css`)
- **Graph & Canvas Engine:** React Flow v11 + `requestAnimationFrame` packet state machines
- **Icons:** Lucide React
- **Testing:** Vitest + Testing Library (unit & `<100ms` mount benchmarks) and Playwright (end-to-end Chromium simulation & WCAG contrast verification)

## Quick Start

### Prerequisites

- Node.js `20+` and `npm`

### Local Development

```bash
git clone https://github.com/loginov-kirill/system-design-mastery.git
cd system-design-mastery
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. No `.env` variables are required to run the full platform locally (telemetry variables in `.env.example` are optional and disabled in local dev).

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start local Vite development server |
| `npm run build` | Generate `sitemap.xml`, bundle production assets, and prerender per-route SEO HTML |
| `npm run preview` | Preview the production `dist/` bundle locally |
| `npm run test -- --run` | Run Vitest unit and component mount performance tests |
| `npm run test:e2e` | Run Playwright Chromium E2E and dual-theme contrast test suites |
| `npm run lint` | Run ESLint across `src/`, `scripts/`, and `e2e/` |
| `npm run format:check` | Check Prettier formatting across `src/` |

## Project Structure

```text
src/
  components/
    flow/           # Shared React Flow node & packet-edge primitives for labs
    whiteboard/     # Architecture Whiteboard catalog, templates, layout, SVG/URL codecs & causal simulator
  context/          # Global theme, progress, favorites & command palette state
  data/             # Lab catalog metadata, categories, and tags
  hooks/            # Reusable packet simulation and step-controller hooks
  labs/             # 136+ interactive system design & AI engineering lab simulators
  lib/              # Semantic theme palette resolver, browser-translate DOM guard, chunk recovery
  pages/            # Home directory and interactive Architecture Whiteboard studio
e2e/                # Playwright end-to-end and dual-theme contrast test suites
scripts/            # Build-time sitemap generator and static per-route SEO HTML prerenderer
```

## Contributing

Contributions, bug fixes, and new interactive architecture simulations are welcome. Please review [`AGENT_RULES.md`](AGENT_RULES.md) and [`LESSONS_LEARNED.md`](LESSONS_LEARNED.md) for the design system tokens, React Flow conventions, and simulation state-purity rules before opening a pull request.

## License & Author

Released under the [MIT License](LICENSE).

Created by **[Kirill Login](https://solotounicorn.com)** ([@solotounicorn](https://x.com/solotounicorn)).

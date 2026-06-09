import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Network, Server, Database, Zap, Shield, GitBranch, Globe, Monitor, 
  Activity, Layers, ArrowRightLeft, Triangle, Lock, MessageSquare, 
  Mail, Radio, Search, SlidersHorizontal, Brain, Sliders, Share2, Cpu, ShieldCheck, Users, Award, Code, RefreshCw, Timer, Heart, LayoutGrid, Star 
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const categories = [
  'All',
  'Foundations',
  'Compute & Scaling',
  'Data & Storage',
  'Performance',
  'Messaging & Events',
  'Advanced Concepts',
  'System Cases',
  'Algorithms (DSA)',
  'Security & Auth',
  'Dev Workflows',
  'Challenges',
  'AI Engineering'
];

const labsData = [
  // 1. Foundations
  {
    category: 'Foundations',
    icon: <Globe className="w-6 h-6 text-blue-400" />,
    title: 'DNS & Networking',
    desc: 'Visualize how domains translate to IPs and how browsers connect to servers.',
    link: '/learn/dns',
    color: 'from-blue-500/20 to-indigo-500/5',
    borderColor: 'group-hover:border-blue-500/40',
    tags: ['dns', 'ip', 'network', 'browser', 'internet']
  },
  {
    category: 'Foundations',
    icon: <Monitor className="w-6 h-6 text-blue-400" />,
    title: 'Client-Server Model',
    desc: 'Understand the basic request-response cycle between clients and servers.',
    link: '/learn/client-server',
    color: 'from-blue-500/20 to-indigo-500/5',
    borderColor: 'group-hover:border-blue-400/40',
    tags: ['client', 'server', 'http', 'request', 'response']
  },
  {
    category: 'Foundations',
    icon: <Layers className="w-6 h-6 text-blue-400" />,
    title: 'Monolith to Microservices',
    desc: 'Explore the trade-offs between monolithic architectures and microservices.',
    link: '/learn/microservices',
    color: 'from-blue-500/20 to-indigo-500/5',
    borderColor: 'group-hover:border-indigo-400/40',
    tags: ['monolith', 'microservices', 'service', 'decoupling']
  },

  // 2. Compute & Scaling
  {
    category: 'Compute & Scaling',
    icon: <Activity className="w-6 h-6 text-cyan-400" />,
    title: 'Vertical vs Horizontal Scaling',
    desc: 'Compare vertical and horizontal scaling and see their impact on performance.',
    link: '/learn/scaling',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-cyan-500/40',
    tags: ['scaling', 'horizontal', 'vertical', 'cpu', 'ram']
  },
  {
    category: 'Compute & Scaling',
    icon: <Server className="w-6 h-6 text-cyan-400" />,
    title: 'Load Balancing',
    desc: 'See how horizontal scaling distributes traffic to prevent single points of failure.',
    link: '/learn/load-balancing',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-teal-400/40',
    tags: ['load balancer', 'round robin', 'traffic', 'scaling']
  },
  {
    category: 'Compute & Scaling',
    icon: <ArrowRightLeft className="w-6 h-6 text-cyan-400" />,
    title: 'Reverse Proxy',
    desc: 'Learn how reverse proxies handle routing, caching, and load distribution.',
    link: '/learn/reverse-proxies',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-blue-400/40',
    tags: ['reverse proxy', 'nginx', 'routing', 'caching']
  },
  {
    category: 'Compute & Scaling',
    icon: <GitBranch className="w-6 h-6 text-cyan-400" />,
    title: 'API Gateway',
    desc: 'See how an API Gateway manages authentication, rate limiting, and routing.',
    link: '/learn/api-gateway',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-sky-400/40',
    tags: ['gateway', 'api', 'auth', 'rate limit', 'routing']
  },

  // 3. Data & Storage
  {
    category: 'Data & Storage',
    icon: <Database className="w-6 h-6 text-purple-400" />,
    title: 'SQL vs NoSQL',
    desc: 'Understand the differences between relational and document databases.',
    link: '/learn/databases',
    color: 'from-purple-500/20 to-fuchsia-500/5',
    borderColor: 'group-hover:border-purple-500/40',
    tags: ['sql', 'nosql', 'relational', 'document', 'database']
  },
  {
    category: 'Data & Storage',
    icon: <Network className="w-6 h-6 text-purple-400" />,
    title: 'B-Tree Indexing',
    desc: 'Visualize index traversals and see how B-Trees accelerate query lookup speeds.',
    link: '/learn/b-tree',
    color: 'from-purple-500/20 to-fuchsia-500/5',
    borderColor: 'group-hover:border-pink-500/40',
    tags: ['b-tree', 'indexing', 'database', 'search', 'query']
  },
  {
    category: 'Data & Storage',
    icon: <Shield className="w-6 h-6 text-purple-400" />,
    title: 'ACID Transactions',
    desc: 'Simulate isolation levels and learn how Atomicity, Consistency, Isolation, and Durability protect data.',
    link: '/learn/acid',
    color: 'from-purple-500/20 to-fuchsia-500/5',
    borderColor: 'group-hover:border-fuchsia-500/40',
    tags: ['acid', 'transactions', 'isolation', 'concurrency', 'database']
  },
  {
    category: 'Data & Storage',
    icon: <Triangle className="w-6 h-6 text-purple-400" />,
    title: 'CAP Theorem',
    desc: 'Visualize the trade-offs between Consistency, Availability, and Partition Tolerance.',
    link: '/learn/cap-theorem',
    color: 'from-purple-500/20 to-fuchsia-500/5',
    borderColor: 'group-hover:border-purple-400/40',
    tags: ['cap', 'consistency', 'availability', 'partition']
  },
  {
    category: 'Data & Storage',
    icon: <Layers className="w-6 h-6 text-purple-400" />,
    title: 'Database Replication',
    desc: 'Learn Leader-Follower replication, sync vs async lag, write availability, and failovers.',
    link: '/learn/replication',
    color: 'from-purple-500/20 to-indigo-500/5',
    borderColor: 'group-hover:border-violet-500/40',
    tags: ['replication', 'leader', 'follower', 'failover', 'lag']
  },
  {
    category: 'Data & Storage',
    icon: <Database className="w-6 h-6 text-purple-400" />,
    title: 'Sharding & Partitioning',
    desc: 'Explore Range-based, Hash-based, and Directory-based sharding along with Scatter-Gather queries.',
    link: '/learn/sharding',
    color: 'from-purple-500/20 to-indigo-500/5',
    borderColor: 'group-hover:border-fuchsia-400/40',
    tags: ['sharding', 'partitioning', 'horizontal partitioning', 'scatter-gather']
  },

  // 4. Performance
  {
    category: 'Performance',
    icon: <Zap className="w-6 h-6 text-yellow-400" />,
    title: 'Caching Strategies',
    desc: 'Learn how Cache-Aside (lazy loading), Write-Through, and asynchronous Write-Back caching work.',
    link: '/learn/caching',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['cache', 'write-through', 'write-back', 'cache-aside', 'redis']
  },
  {
    category: 'Performance',
    icon: <Globe className="w-6 h-6 text-yellow-400" />,
    title: 'Content Delivery (CDN)',
    desc: 'See how anycast routing directs global users to Edge PoPs, and watch Cache hits/misses in action.',
    link: '/learn/cdn',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-orange-500/40',
    tags: ['cdn', 'edge', 'anycast', 'pop', 'latency']
  },

  // 5. Messaging & Events
  {
    category: 'Messaging & Events',
    icon: <Mail className="w-6 h-6 text-emerald-400" />,
    title: 'Message Queues',
    desc: 'Buffer spike traffic, scale with competing consumers, and isolate failures with Dead Letter Queues (DLQ).',
    link: '/learn/message-queues',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-500/40',
    tags: ['message queue', 'dlq', 'rabbitmq', 'decoupling', 'buffer']
  },
  {
    category: 'Messaging & Events',
    icon: <Radio className="w-6 h-6 text-emerald-400" />,
    title: 'Pub/Sub Systems',
    desc: 'Learn about fan-out broadcasting where events are distributed simultaneously to all subscribed consumers.',
    link: '/learn/pub-sub',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-teal-500/40',
    tags: ['pub/sub', 'publish', 'subscribe', 'kafka', 'broadcast']
  },
  {
    category: 'Messaging & Events',
    icon: <Zap className="w-6 h-6 text-emerald-400" />,
    title: 'Event-Driven Design',
    desc: 'Explore CQRS command-query path segregation, immutable event store logs, and full state replays.',
    link: '/learn/event-driven',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['event-driven', 'cqrs', 'event store', 'replay', 'logs']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'DDD Bounded Contexts',
    desc: 'Visualize decomposing legacy monoliths into DDD Bounded Contexts, logical boundaries, and Anti-Corruption Layers.',
    link: '/learn/ddd-bounded-contexts',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['ddd', 'domain-driven design', 'bounded contexts', 'acl', 'context map']
  },
  {
    category: 'Messaging & Events',
    icon: <ArrowRightLeft className="w-6 h-6 text-emerald-400" />,
    title: 'CQRS Engine',
    desc: 'Isolate Command and Query models. Explore projection engines, eventual consistency lag, stale reads, and read scaling.',
    link: '/learn/cqrs',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['cqrs', 'separated paths', 'projection', 'eventual consistency', 'stale reads']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'Event Sourcing Engine',
    desc: 'Learn append-only event store journals, snapshot checkpoint optimization, and Optimistic Concurrency Control (OCC).',
    link: '/learn/event-sourcing',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['event sourcing', 'append-only log', 'immutability', 'reconstitution', 'snapshot']
  },
  {
    category: 'Messaging & Events',
    icon: <Code className="w-6 h-6 text-emerald-400" />,
    title: 'Hexagonal Architecture',
    desc: 'Isolate business domain code from external infrastructure via defined Port interfaces and pluggable Adapters.',
    link: '/learn/hexagonal-architecture',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['hexagonal', 'ports and adapters', 'decoupling', 'domain-centric', 'testing']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Clean Architecture Layers',
    desc: 'Structure codebases in concentric rings. Validate inward dependency flows, DIP, and boundary DTO insulation.',
    link: '/learn/clean-architecture',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['clean architecture', 'dependency rule', 'dto mapper', 'entities', 'usecase']
  },
  {
    category: 'Messaging & Events',
    icon: <Network className="w-6 h-6 text-emerald-400" />,
    title: 'Service Mesh Sidecars',
    desc: 'Offload cross-cutting network features (mutual TLS, canary routing weight, and circuit breaking) to sidecar proxies.',
    link: '/learn/service-mesh',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['service mesh', 'envoy proxy', 'sidecar', 'mtls', 'circuit breaker', 'canary']
  },
  {
    category: 'Messaging & Events',
    icon: <Zap className="w-6 h-6 text-emerald-400" />,
    title: 'Serverless Scaling Mechanics',
    desc: 'Simulate on-demand MicroVM provisioning. Analyze cold starts vs warm starts, concurrency limits, and automatic scale-to-zero.',
    link: '/learn/serverless-scaling',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['serverless', 'cold start', 'keep alive', 'microvm', 'autoscaling']
  },
  {
    category: 'Messaging & Events',
    icon: <LayoutGrid className="w-6 h-6 text-emerald-400" />,
    title: 'Micro-Frontends Composition',
    desc: 'Decompose frontends into sub-apps. Contrast Module Federation (runtime), Build-Time npm, and Server-Side Includes (SSI).',
    link: '/learn/micro-frontends',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['micro-frontends', 'module federation', 'webpack', 'ssi', 'decoupled deployment']
  },
  {
    category: 'Messaging & Events',
    icon: <Share2 className="w-6 h-6 text-emerald-400" />,
    title: 'P2P Gossip Protocols',
    desc: 'Visualize decentralized cluster consensus. Explore epidemic data propagation, anti-entropy healing, and SWIM membership checks.',
    link: '/learn/p2p-gossip',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['peer-to-peer', 'gossip protocol', 'consensus', 'swim protocol', 'decentralized']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'Space-Based Architecture',
    desc: 'Bypass databases via In-Memory Data Grids (IMDG). Explore near-cache writes, active replication grids, and write-behind mirror services.',
    link: '/learn/space-based',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['space-based', 'imdg', 'in-memory data grid', 'write-behind', 'mirror service']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Lambda Architecture',
    desc: 'Solve big data velocity and correctness. Isolate low-latency Speed (stream) paths and high-fidelity Batch paths.',
    link: '/learn/lambda-architecture',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['lambda', 'big data', 'hadoop', 'spark', 'flink', 'speed layer']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'Kappa Architecture',
    desc: 'Unify real-time and historical big data processing. Process everything inside a single stream-recomputation engine.',
    link: '/learn/kappa-architecture',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['kappa', 'stream processing', 'kafka', 'flink', 'log replay']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'WAL Storage Durability',
    desc: 'Understand transactional ACID durability. Observe WAL-first sequential disk writes, RAM dirty pages, and lazy checkpoints.',
    link: '/learn/wal-system',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['wal', 'write-ahead logging', 'storage engine', 'checkpoint', 'recovery']
  },
  {
    category: 'Messaging & Events',
    icon: <Server className="w-6 h-6 text-emerald-400" />,
    title: 'LSM-Tree MemTable Sync',
    desc: 'Demystify write-optimized storage engines. Observe volatile SkipList MemTable RAM inserts, immutable SSTable flushes, and background compactions.',
    link: '/learn/lsm-tree',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['lsm-tree', 'memtable', 'sstable', 'compaction', 'nosql']
  },
  {
    category: 'Messaging & Events',
    icon: <Server className="w-6 h-6 text-emerald-400" />,
    title: 'Saga Orchestration',
    desc: 'Coordinate distributed transactions via a central coordinator. Experience happy path success and cascading compensating rollbacks.',
    link: '/learn/saga-orchestration',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['saga', 'orchestration', 'distributed transaction', 'compensation', 'microservices']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'Saga Choreography',
    desc: 'Integrate distributed microservices reactively without a central coordinator. Observe decentralized events, pub/sub triggers, and fanouts.',
    link: '/learn/saga-choreography',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['saga', 'choreography', 'pub-sub', 'event bus', 'decentralized']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'Two-Phase Commit (2PC)',
    desc: 'Guarantee immediate strong ACID consistency across multiple nodes. Analyze Phase 1 Prepare, Phase 2 Commit, and coordinator crash blocking.',
    link: '/learn/two-phase-commit',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['2pc', 'two-phase commit', 'acid', 'coordination', 'distributed transaction']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Three-Phase Commit (3PC)',
    desc: 'Explore non-blocking atomic distributed commits. Learn Can-Commit, Pre-Commit, Do-Commit, and autonomous cohort recovery via timeout states.',
    link: '/learn/three-phase-commit',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['3pc', 'three-phase commit', 'non-blocking', 'cooperative commit', 'timeout']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Transactional Outbox',
    desc: 'Guarantee atomic message publishing inside local database transactions. Prevent dual-write inconsistencies via background pollers.',
    link: '/learn/transactional-outbox',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['outbox', 'transactional outbox', 'dual-write', 'eventual consistency', 'message publisher']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'CDC Debezium Log Tailing',
    desc: 'Stream database updates dynamically. Observe Debezium reading logical WAL offset changes and pushing JSON events to Kafka.',
    link: '/learn/cdc-debezium',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['cdc', 'change data capture', 'debezium', 'wal tailing', 'binlog']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'Database Read Replica Sync',
    desc: 'Scale queries horizontally. Analyze Synchronous vs Asynchronous database replication lag, availability, and eventual stale reads.',
    link: '/learn/read-replica-sync',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['replication', 'sync replication', 'async replication', 'semi-sync', 'replica lag']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Materialized View Pattern',
    desc: 'Optimize heavy aggregate dashboard query speeds. Observe pre-computed disk caches, manual batch view refreshes, and incremental triggers.',
    link: '/learn/materialized-view',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['materialized view', 'precomputation', 'query performance', 'index refresh', 'trigger sync']
  },
  {
    category: 'Messaging & Events',
    icon: <Server className="w-6 h-6 text-emerald-400" />,
    title: 'Database Connection Pool',
    desc: 'Bypass TCP/SSL socket handshakes. Borrow warmed pre-allocated connections instantly, analyze pool exhaustion queues and timeouts.',
    link: '/learn/connection-pooling',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['pooling', 'hikaricp', 'database sockets', 'queue wait', 'concurrency']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'Sharding Key Routing',
    desc: 'Scale datastores horizontally. Contrast Range-Based sharding hotspots, Modulo re-mapping outages, and Consistent Hashing ring stability.',
    link: '/learn/sharding-key-routing',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['sharding', 'partition key', 'consistent hashing', 'modulo', 'outage migration']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Vector Clocks Consistency',
    desc: 'Map decentralized logical causality. Analyze how physical clock drifts fail, detect concurrent conflicts, and resolve siblings.',
    link: '/learn/vector-clocks',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['vector clock', 'causality', 'eventual consistency', 'sibling conflicts', 'merge resolver']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'Multi-Leader Conflict Resolve',
    desc: 'Scale geographically write-active multi-leader clusters. Contrast Last-Write-Wins (LWW) data loss, CRDT PN-counters, and collaborative OT merges.',
    link: '/learn/multi-leader-conflict',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['multi-leader', 'active-active', 'split-brain', 'crdt', 'lww', 'operational transformation']
  },
  {
    category: 'Messaging & Events',
    icon: <RefreshCw className="w-6 h-6 text-emerald-400" />,
    title: 'Circuit Breaker Machine',
    desc: 'Prevent cascading system failures. Wrap remote microservice calls inside CLOSED, OPEN, and HALF_OPEN state machine conditions.',
    link: '/learn/circuit-breaker',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['circuit breaker', 'resilience4j', 'fault tolerance', 'state machine', 'fallback']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Bulkhead Resource Isolation',
    desc: 'Isolate resource pools to survive outages. Partition thread-pools or semaphore limits individually so slow features cannot crash the gateway.',
    link: '/learn/bulkhead',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['bulkhead', 'thread pool', 'semaphore', 'starvation', 'cascading failure']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'Retry Backoff & Jitter',
    desc: 'Survive transient network glitches. Observe double-time Exponential Backoff delays and randomized Jitter to prevent thundering herds.',
    link: '/learn/retry-pattern',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['retry', 'exponential backoff', 'jitter', 'thundering herd', 'transient fault']
  },
  {
    category: 'Messaging & Events',
    icon: <Timer className="w-6 h-6 text-emerald-400" />,
    title: 'Idempotency Key Handling',
    desc: 'Handle request timeouts without duplicate processing. Intercept client key headers in Redis, returning cached responses safely.',
    link: '/learn/idempotency',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['idempotency', 'idempotency key', 'timeout', 'redis cache', 'double charge']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Graceful Fallback Engine',
    desc: 'Swaps failing primary requests to static stubs, stale cached values, or backup services on the fly to avoid page crashes.',
    link: '/learn/fallback',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['fallback', 'resilience', 'graceful degradation', 'stale cache', 'backup server']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'Idempotent Consumer',
    desc: 'Protect database state from duplicate events. Query and write unique message IDs in Redis to discard duplicate packets safely.',
    link: '/learn/idempotent-consumer',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['idempotence', 'idempotent consumer', 'at-least-once', 'deduplication', 'redis']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'DLQ Re-drive Mechanics',
    desc: 'Isolate failed poison pill messages to avoid Head-of-Line blocking. Deploy software hotfixes and trigger automated log re-drives.',
    link: '/learn/dlq-redrive',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['dlq', 'dead letter queue', 're-drive', 'poison pill', 'blocking']
  },
  {
    category: 'Messaging & Events',
    icon: <Heart className="w-6 h-6 text-emerald-400" />,
    title: 'Heartbeat Health Checking',
    desc: 'Monitor server availability. Observe active load-balancer HTTP ping-pong checks and passive node heartbeat TTL expirations.',
    link: '/learn/heartbeat-health',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['heartbeat', 'ping-pong', 'health check', 'discovery', 'load balancer']
  },
  {
    category: 'Messaging & Events',
    icon: <RefreshCw className="w-6 h-6 text-emerald-400" />,
    title: 'Raft Consensus Visualizer',
    desc: 'Explore distributed leader election. Observe follower randomized timeout expirations, candidate promotion, and quorum vote collections.',
    link: '/learn/raft-consensus',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['raft', 'consensus', 'leader election', 'quorum', 'state machine']
  },
  {
    category: 'Messaging & Events',
    icon: <Cpu className="w-6 h-6 text-emerald-400" />,
    title: 'Load Shedding Prioritize',
    desc: 'Protect server threads from thrashing. Intercept excess traffic at the gateway, and prioritize high-business transactions during spikes.',
    link: '/learn/load-shedding',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['load shedding', 'priority', 'thread pool', 'thrashing', 'concurrency limit']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Active-Active Failover',
    desc: 'Deploy geo-distributed active leaders. Observe geographic Anycast routing, cross-WAN replication, and instant regional disaster failovers.',
    link: '/learn/active-active-failover',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['active-active', 'multi-master', 'anycast', 'cross-region', 'disaster recovery']
  },
  {
    category: 'Messaging & Events',
    icon: <Server className="w-6 h-6 text-emerald-400" />,
    title: 'Active-Passive Standby',
    desc: 'Run a single active leader paired with an idle standby. Observe async database replication and standby leader promotion failover.',
    link: '/learn/active-passive-failover',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['active-passive', 'warm standby', 'leader promotion', 'asynchronous replication', 'failover']
  },
  {
    category: 'Performance',
    icon: <Database className="w-6 h-6 text-yellow-400" />,
    title: 'Cache-Aside Lazy Load',
    desc: 'Understand the industry-standard caching pattern. Observe lazy cache hits and misses, DB transactions, and cache key eviction updates.',
    link: '/learn/cache-aside',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['cache-aside', 'lazy loading', 'redis', 'key eviction', 'stale cache']
  },
  {
    category: 'Performance',
    icon: <Database className="w-6 h-6 text-yellow-400" />,
    title: 'Write-Through Caching',
    desc: 'Guarantee strict data consistency synchronously. Write modifications to both Cache and DB before returning success.',
    link: '/learn/write-through',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['write-through', 'synchronous cache', 'redis', 'acid', 'consistency']
  },
  {
    category: 'Performance',
    icon: <Database className="w-6 h-6 text-yellow-400" />,
    title: 'Write-Behind Caching',
    desc: 'Unleash sub-millisecond writes. Write asynchronously to memory first, and let background flushers commit to disk in batches.',
    link: '/learn/write-behind',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['write-behind', 'write-back', 'asynchronous cache', 'batch flush', 'performance']
  },
  {
    category: 'Performance',
    icon: <Timer className="w-6 h-6 text-yellow-400" />,
    title: 'Refresh-Ahead Caching',
    desc: 'Eliminate cache-miss latency. Trigger asynchronous background refreshes when hot keys are read close to expiration TTL bounds.',
    link: '/learn/refresh-ahead',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['refresh-ahead', 'preemptive cache', 'asynchronous refresh', 'ttl', 'hot key']
  },
  {
    category: 'Performance',
    icon: <RefreshCw className="w-6 h-6 text-yellow-400" />,
    title: 'Cache Stampede Machine',
    desc: 'Mitigate thundering herds on hot keys. Deploy distributed Mutex Locks to force concurrent threads to wait while cache warms.',
    link: '/learn/cache-stampede',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['cache stampede', 'thundering herd', 'mutex lock', 'single flight', 'concurrency control']
  },
  {
    category: 'Performance',
    icon: <Layers className="w-6 h-6 text-yellow-400" />,
    title: 'Bloom Filter DB Shield',
    desc: 'Optimize database lookups against cache penetration. Leverage probabilistic bit arrays to discard non-existent queries in 1ms.',
    link: '/learn/bloom-filter',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['bloom filter', 'probabilistic structure', 'cache penetration', 'disk reads', 'query shield']
  },
  {
    category: 'Performance',
    icon: <Cpu className="w-6 h-6 text-yellow-400" />,
    title: 'Protobuf vs JSON Serialization',
    desc: 'Compare data compression and parsing speeds. Contrast text-string JSON structures against compressed binary Protobuf streams.',
    link: '/learn/serialization',
    color: 'from-yellow-500/20 to-orange-500/5',
    borderColor: 'group-hover:border-yellow-500/40',
    tags: ['serialization', 'protobuf', 'json', 'compression', 'binary']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'Backpressure Stream Handling',
    desc: 'Explore reactive stream flow control. Observe how slow consumers trigger feedback throttle signals to prevent buffer overflows.',
    link: '/learn/backpressure',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['backpressure', 'stream handling', 'reactive streams', 'buffer queue', 'concurrency control']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Fan-Out / Fan-In Messaging',
    desc: 'Leverage concurrent MapReduce batching. Split tasks concurrently across workers and compile results inside a single aggregator.',
    link: '/learn/fan-out-in',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['fan-out', 'fan-in', 'concurrency', 'mapreduce', 'parallel processing']
  },
  {
    category: 'Compute & Scaling',
    icon: <Globe className="w-6 h-6 text-cyan-400" />,
    title: 'Edge Route Optimization',
    desc: 'Offload intelligence closer to users. Observe edge Workers serving cached static assets or dynamically optimizing core routes.',
    link: '/learn/edge-routing',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-cyan-500/40',
    tags: ['edge computing', 'cdn', 'cloudflare workers', 'latency routing', 'anycast']
  },
  {
    category: 'Messaging & Events',
    icon: <Server className="w-6 h-6 text-emerald-400" />,
    title: 'Competing Consumers',
    desc: 'Scale messaging throughput horizontally. Observe queue brokers load-balancing tasks across concurrent workers to resolve lag.',
    link: '/learn/competing-consumers',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['competing consumers', 'message queue', 'scalability', 'load balancing', 'rabbitmq']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'Claim Check Pattern',
    desc: 'Bypass message queue payload size limits. Offload heavy binaries to S3 and route only a tiny reference token through SQS.',
    link: '/learn/claim-check',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['claim check', 'blob storage', 'payload size', 'sqs', 'decoupling']
  },
  {
    category: 'Messaging & Events',
    icon: <Sliders className="w-6 h-6 text-emerald-400" />,
    title: 'Content-Based Router',
    desc: 'Route messages dynamically on-the-fly. Inspect JSON payload fields and re-direct requests to dedicated isolated queues.',
    link: '/learn/content-router',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['content-based routing', 'eip', 'message headers', 'payload inspect', 'broker']
  },
  {
    category: 'Messaging & Events',
    icon: <Database className="w-6 h-6 text-emerald-400" />,
    title: 'Message Aggregator',
    desc: 'Buffer and consolidate high-frequency writes in RAM. Execute high-speed single bulk SQL flushes to PostgreSQL DB.',
    link: '/learn/message-aggregator',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['aggregator', 'batching', 'buffer pool', 'write consolidation', 'bulk flush']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'SSE Unidirectional Stream',
    desc: 'Stream server updates unidirectionally over a single persistent HTTP connection, featuring automatic browser re-connections.',
    link: '/learn/sse-stream',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['sse', 'server-sent events', 'unidirectional stream', 'http streaming', 'reconnection']
  },
  {
    category: 'Messaging & Events',
    icon: <RefreshCw className="w-6 h-6 text-emerald-400" />,
    title: 'WebSockets Full-Duplex',
    desc: 'Establish a persistent, long-lived, full-duplex connection. Experience initial protocol switching upgrade handshakes and live bidirectional chat exchanges.',
    link: '/learn/websockets',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['websockets', 'full-duplex', 'handshake', 'tcp socket', 'bidirectional']
  },
  {
    category: 'Messaging & Events',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'Long Polling Lifecycle',
    desc: 'Bypass short-polling database lock contention. Observe long-poll server thread suspensions and event-driven held socket flushes.',
    link: '/learn/long-polling',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['long polling', 'short polling', 'held connection', 'socket suspension', 'real-time']
  },
  {
    category: 'Messaging & Events',
    icon: <Layers className="w-6 h-6 text-emerald-400" />,
    title: 'GraphQL Federation',
    desc: 'Decouple monolithic API gateways. Compose schemas across independent user, product, and reviews subgraphs dynamically on startup.',
    link: '/learn/graphql-federation',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['graphql', 'federation', 'apollo', 'subgraph', 'schema composition', 'query plan']
  },
  {
    category: 'Messaging & Events',
    icon: <Server className="w-6 h-6 text-emerald-400" />,
    title: 'BFF Pattern Gateway',
    desc: 'Tailor dedicated API gateways to distinct frontends. Compare high-resolution Web payloads with trimmed, compressed Mobile payloads.',
    link: '/learn/bff-pattern',
    color: 'from-emerald-500/20 to-teal-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['bff', 'backend for frontend', 'gateway', 'payload compression', 'payload trimming']
  },

  // 6. Advanced Concepts
  {
    category: 'Advanced Concepts',
    icon: <Activity className="w-6 h-6 text-rose-400" />,
    title: 'Rate Limiting',
    desc: 'Understand Token Bucket algorithms used to protect services from resource abuse and DDoS attacks.',
    link: '/learn/rate-limiting',
    color: 'from-rose-500/20 to-red-500/5',
    borderColor: 'group-hover:border-rose-500/40',
    tags: ['rate limit', 'token bucket', 'security', 'api protection']
  },
  {
    category: 'Advanced Concepts',
    icon: <Cpu className="w-6 h-6 text-rose-400" />,
    title: 'Token Bucket Limiter',
    desc: 'Shape bursting API gateway traffic. Observe pre-warmed token consumption, background refills, and rate-limit drops.',
    link: '/learn/token-bucket',
    color: 'from-rose-500/20 to-red-500/5',
    borderColor: 'group-hover:border-rose-500/40',
    tags: ['rate limit', 'token bucket', 'traffic shaping', 'api protection', 'gateway']
  },
  {
    category: 'Advanced Concepts',
    icon: <Layers className="w-6 h-6 text-rose-400" />,
    title: 'Leaky Bucket Limiter',
    desc: 'Flatten traffic bursts into a steady, constant stream. Observe queue buffer capacity constraints and background leaks.',
    link: '/learn/leaky-bucket',
    color: 'from-rose-500/20 to-red-500/5',
    borderColor: 'group-hover:border-rose-500/40',
    tags: ['rate limit', 'leaky bucket', 'traffic shaping', 'smoothing', 'queue buffer']
  },
  {
    category: 'Advanced Concepts',
    icon: <Network className="w-6 h-6 text-rose-400" />,
    title: 'Consistent Hashing',
    desc: 'See how distributed caches minimize data rebalancing when nodes fail or are added.',
    link: '/learn/consistent-hashing',
    color: 'from-rose-500/20 to-red-500/5',
    borderColor: 'group-hover:border-rose-400/40',
    tags: ['consistent hashing', 'distributed hashing', 'ring', 'cache routing']
  },
  {
    category: 'Advanced Concepts',
    icon: <Lock className="w-6 h-6 text-rose-400" />,
    title: 'Distributed Locking',
    desc: 'Prevent race conditions when multiple clients modify the same data concurrently.',
    link: '/learn/distributed-locking',
    color: 'from-rose-500/20 to-red-500/5',
    borderColor: 'group-hover:border-red-500/40',
    tags: ['distributed lock', 'race condition', 'mutex', 'redis lock']
  },

  // 7. System Cases
  {
    category: 'System Cases',
    icon: <Globe className="w-6 h-6 text-indigo-400" />,
    title: 'URL Shortener',
    desc: 'Design a highly scalable tinyURL system from hashing algorithms to redirect caching.',
    link: '/learn/case-url-shortener',
    color: 'from-indigo-500/20 to-purple-500/5',
    borderColor: 'group-hover:border-indigo-500/40',
    tags: ['url shortener', 'tinyurl', 'hashing', 'base62', 'redirect']
  },
  {
    category: 'System Cases',
    icon: <MessageSquare className="w-6 h-6 text-indigo-400" />,
    title: 'Chat Application',
    desc: 'Architecture of a real-time chat app using WebSockets, Pub/Sub, and connection servers.',
    link: '/learn/case-chat-app',
    color: 'from-indigo-500/20 to-purple-500/5',
    borderColor: 'group-hover:border-purple-400/40',
    tags: ['chat', 'websockets', 'pub/sub', 'real-time', 'scalability']
  },

  // 8. Algorithms (DSA)
  {
    category: 'Algorithms (DSA)',
    icon: <Network className="w-6 h-6 text-orange-400" />,
    title: 'Pathfinding',
    desc: 'Visualize pathfinding algorithms like Dijkstra and A* navigating through grid obstacles.',
    link: '/learn/pathfinding',
    color: 'from-orange-500/20 to-amber-500/5',
    borderColor: 'group-hover:border-orange-500/40',
    tags: ['pathfinding', 'dijkstra', 'a*', 'shortest path', 'graph']
  },
  {
    category: 'Algorithms (DSA)',
    icon: <GitBranch className="w-6 h-6 text-orange-400" />,
    title: 'Tree Traversals',
    desc: 'Interactively explore Pre-order, In-order, Post-order, and Level-order tree traversals.',
    link: '/learn/tree-traversals',
    color: 'from-orange-500/20 to-amber-500/5',
    borderColor: 'group-hover:border-amber-500/40',
    tags: ['tree', 'traversal', 'dfs', 'bfs', 'binary tree']
  },

  // 9. Security & Auth
  {
    category: 'Security & Auth',
    icon: <Lock className="w-6 h-6 text-teal-400" />,
    title: 'JSON Web Tokens (JWT)',
    desc: 'Deconstruct a JWT token into Header, Payload, and Signature. Simulate stateless verification and signature tampering.',
    link: '/learn/jwt',
    color: 'from-teal-500/20 to-emerald-500/5',
    borderColor: 'group-hover:border-teal-500/40',
    tags: ['jwt', 'token', 'auth', 'stateless', 'crypto']
  },
  {
    category: 'Security & Auth',
    icon: <Shield className="w-6 h-6 text-teal-400" />,
    title: 'OAuth 2.0 Flow',
    desc: 'Step through authorization grant flows between Client, Resource Owner, Auth Server, and API.',
    link: '/learn/oauth',
    color: 'from-teal-500/20 to-emerald-500/5',
    borderColor: 'group-hover:border-emerald-500/40',
    tags: ['oauth', 'auth', 'authorization', 'grant', 'tokens']
  },
  {
    category: 'Security & Auth',
    icon: <Lock className="w-6 h-6 text-teal-400" />,
    title: 'TLS Handshake',
    desc: 'Visualize asymmetric/symmetric encryption handshakes that secure client-server communications.',
    link: '/learn/tls',
    color: 'from-teal-500/20 to-emerald-500/5',
    borderColor: 'group-hover:border-teal-400/40',
    tags: ['tls', 'ssl', 'handshake', 'encryption', 'https']
  },
  {
    category: 'Security & Auth',
    icon: <ShieldCheck className="w-6 h-6 text-teal-400" />,
    title: 'Role-Based Access (RBAC)',
    desc: 'Secure distributed resources. Verify user claims from signed JWT role tokens against a cached gatekeeper permission table, blocking unauthorized transactions.',
    link: '/learn/rbac-verification',
    color: 'from-teal-500/20 to-emerald-500/5',
    borderColor: 'group-hover:border-teal-500/40',
    tags: ['rbac', 'role-based access control', 'security', 'gateway interceptor', 'permission rule']
  },
  {
    category: 'Security & Auth',
    icon: <ShieldCheck className="w-6 h-6 text-teal-400" />,
    title: 'Attribute-Based (ABAC)',
    desc: 'Secure resources contextually. Combine Subject (role), Resource (class), and Environment (time/device) attributes to enforce fine-grained access policies.',
    link: '/learn/abac-engine',
    color: 'from-teal-500/20 to-emerald-500/5',
    borderColor: 'group-hover:border-teal-500/40',
    tags: ['abac', 'attribute-based access control', 'security', 'xacml', 'contextual auth']
  },
  {
    category: 'Security & Auth',
    icon: <Lock className="w-6 h-6 text-teal-400" />,
    title: 'Token Introspection',
    desc: 'Leverage instant, centralized token revocation. Query authorization server back-channels to verify opaque reference token session states dynamically.',
    link: '/learn/token-introspection',
    color: 'from-teal-500/20 to-emerald-500/5',
    borderColor: 'group-hover:border-teal-500/40',
    tags: ['introspection', 'oauth 2.0', 'opaque token', 'reference token', 'revocation']
  },
  {
    category: 'Security & Auth',
    icon: <RefreshCw className="w-6 h-6 text-teal-400" />,
    title: 'Mutual TLS (mTLS) Sync',
    desc: 'Enforce Zero-Trust cryptographic network boundaries. Step through bidirectional client-server X.509 certificate root CA verifications.',
    link: '/learn/mtls-handshake',
    color: 'from-teal-500/20 to-emerald-500/5',
    borderColor: 'group-hover:border-teal-400/40',
    tags: ['mtls', 'mutual tls', 'handshake', 'encryption', 'pki', 'zero-trust']
  },

  // 10. Dev Workflows
  {
    category: 'Dev Workflows',
    icon: <GitBranch className="w-6 h-6 text-fuchsia-400" />,
    title: 'CI/CD Pipelines',
    desc: 'Simulate automated integration, building, testing, and deployment pipelines.',
    link: '/learn/ci-cd',
    color: 'from-fuchsia-500/20 to-pink-500/5',
    borderColor: 'group-hover:border-fuchsia-500/40',
    tags: ['ci/cd', 'pipeline', 'github actions', 'testing', 'deployment']
  },

  // 11. Challenges
  {
    category: 'Challenges',
    icon: <Activity className="w-6 h-6 text-red-500" />,
    title: 'Fix the SPOF',
    desc: 'Identify single points of failure in an interactive topology and fix them to build highly available systems.',
    link: '/learn/challenge-spof',
    color: 'from-red-500/20 to-rose-500/5',
    borderColor: 'group-hover:border-red-500/40',
    tags: ['spof', 'high availability', 'failover', 'redundancy', 'challenge']
  },

  // 12. AI Engineering
  {
    category: 'AI Engineering',
    icon: <Brain className="w-6 h-6 text-cyan-400" />,
    title: 'RAG Pipeline',
    desc: 'Ground frozen LLMs with external knowledge search via text embeddings and vector databases.',
    link: '/learn/rag-pipeline',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-cyan-400/40',
    tags: ['rag', 'vector db', 'embeddings', 'qdrant', 'knowledge', 'llm']
  },
  {
    category: 'AI Engineering',
    icon: <Network className="w-6 h-6 text-cyan-400" />,
    title: 'AI Gateway Proxy',
    desc: 'Accelerate latency with semantic vector caching and ensure 100% SLA uptime via LLM failovers.',
    link: '/learn/ai-gateway',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['ai gateway', 'semantic cache', 'failover', 'vector search', 'routing']
  },
  {
    category: 'AI Engineering',
    icon: <Brain className="w-6 h-6 text-cyan-400" />,
    title: 'Agentic ReAct',
    desc: 'Simulate reasoning-and-acting loops where autonomous LLM agents invoke stock and math tools.',
    link: '/learn/agent-react',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-purple-400/40',
    tags: ['agent', 'react', 'tool calling', 'autonomy', 'reasoning']
  },
  {
    category: 'AI Engineering',
    icon: <Search className="w-6 h-6 text-cyan-400" />,
    title: 'Hybrid Search & Reranking',
    desc: 'Combine lexical BM25 search and dense vector search with RRF merge and Cross-Encoder reranking.',
    link: '/learn/hybrid-search',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-pink-400/40',
    tags: ['hybrid search', 'bm25', 'reranker', 'cross-encoder', 'rrf', 'vector search']
  },
  {
    category: 'AI Engineering',
    icon: <Shield className="w-6 h-6 text-cyan-400" />,
    title: 'AI Guardrails & Safety',
    desc: 'Simulate Input and Output safety wrappers designed to prevent PII leaks, prompt injections, and hallucinations.',
    link: '/learn/ai-guardrails',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-blue-400/40',
    tags: ['guardrails', 'alignment', 'jailbreak', 'pii leak', 'hallucination', 'safety']
  },
  {
    category: 'AI Engineering',
    icon: <GitBranch className="w-6 h-6 text-cyan-400" />,
    title: 'Mixture of Experts (MoE)',
    desc: 'Optimize parameter execution compute by dynamically routing query prompts to specialized Expert sub-networks.',
    link: '/learn/moe-routing',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['moe', 'mixture of experts', 'gating', 'router', 'sparsity', 'efficiency']
  },
  {
    category: 'AI Engineering',
    icon: <Cpu className="w-6 h-6 text-cyan-400" />,
    title: 'Speculative Decoding',
    desc: 'Accelerate LLM token generation throughput by drafting tokens on a tiny model and verifying them in parallel on a large model.',
    link: '/learn/speculative-decoding',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-yellow-400/40',
    tags: ['speculative decoding', 'draft model', 'target model', 'throughput', 'optimization']
  },
  {
    category: 'AI Engineering',
    icon: <Sliders className="w-6 h-6 text-cyan-400" />,
    title: 'LoRA PEFT Architecture',
    desc: 'Reduce LLM training parameters by 99% by freezing original base weights and training low-rank adapter matrices.',
    link: '/learn/lora-peft',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-pink-400/40',
    tags: ['lora', 'peft', 'adaptation', 'bottleneck', 'fine-tuning', 'efficiency']
  },
  {
    category: 'AI Engineering',
    icon: <Share2 className="w-6 h-6 text-cyan-400" />,
    title: 'GraphRAG Knowledge Retrieval',
    desc: 'Extract entities and structured relations into Knowledge Graphs to resolve holistic, macro-level thematic questions.',
    link: '/learn/graph-rag',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-purple-400/40',
    tags: ['graphrag', 'knowledge graph', 'relationships', 'traversal', 'neo4j', 'global view']
  },
  {
    category: 'AI Engineering',
    icon: <Brain className="w-6 h-6 text-cyan-400" />,
    title: 'Reasoning Paths (CoT-SC)',
    desc: 'Explore intermediate reasoning steps using Chain of Thought and resolve complex arithmetic or logical decisions with Majority Vote consensus.',
    link: '/learn/reasoning-paths',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-cyan-400/40',
    tags: ['cot', 'chain of thought', 'self-consistency', 'consensus', 'majority vote', 'logic']
  },
  {
    category: 'AI Engineering',
    icon: <ShieldCheck className="w-6 h-6 text-cyan-400" />,
    title: 'DPO Model Alignment',
    desc: 'Align raw LLM policy models with human safety and compliance preferences using Direct Preference Optimization.',
    link: '/learn/dpo-alignment',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['dpo', 'alignment', 'rlhf', 'reward model', 'policy model', 'loss gradient']
  },
  {
    category: 'AI Engineering',
    icon: <Layers className="w-6 h-6 text-cyan-400" />,
    title: 'HNSW Vector Indexing',
    desc: 'Compare brute-force flat vector array scans with hierarchical navigable small world (HNSW) graphs to optimize vector search query speeds.',
    link: '/learn/vector-indexing',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-pink-400/40',
    tags: ['hnsw', 'vector database', 'flat index', 'skip-list', 'ann', 'cosine similarity']
  },
  {
    category: 'AI Engineering',
    icon: <Users className="w-6 h-6 text-cyan-400" />,
    title: 'Agent Swarm Orchestration',
    desc: 'Coordinate multiple specialized, cooperative AI agents (Researcher, Writer, Editor) through a central Supervisor Agent to solve complex, multi-layered objectives.',
    link: '/learn/agent-swarm',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-emerald-400/40',
    tags: ['agent swarm', 'supervisor', 'langgraph', 'swarm', 'collaboration', 'workflows']
  },
  {
    category: 'AI Engineering',
    icon: <Layers className="w-6 h-6 text-cyan-400" />,
    title: 'Structured Outputs',
    desc: 'Force strict JSON schema compliance token-by-token using logit bias masking to guarantee 100% valid syntax in production.',
    link: '/learn/structured-outputs',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-pink-400/40',
    tags: ['structured outputs', 'json schema', 'logit bias', 'outlines', 'enforcement', 'pydantic']
  },
  {
    category: 'AI Engineering',
    icon: <Award className="w-6 h-6 text-cyan-400" />,
    title: 'LLM-as-a-Judge Evaluation',
    desc: 'Implement automated model evaluations (G-Eval) using a larger, highly aligned judge LLM to score factual consistency, relevance, and safety.',
    link: '/learn/llm-judge',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-blue-400/40',
    tags: ['llm-as-a-judge', 'evaluation', 'g-eval', 'factual consistency', 'rubrics', 'scorecard']
  },
  {
    category: 'AI Engineering',
    icon: <Sliders className="w-6 h-6 text-cyan-400" />,
    title: 'DSPy Prompt Optimization',
    desc: 'Bypass manual prompt engineering by using a declarative teleprompter compiler to automatically bootstrap few-shot examples and optimize instructions.',
    link: '/learn/dspy-optimizer',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-yellow-400/40',
    tags: ['dspy', 'prompt optimization', 'bootstrapfewshot', 'teleprompter', 'evaluation', 'declarative']
  },
  {
    category: 'AI Engineering',
    icon: <Cpu className="w-6 h-6 text-cyan-400" />,
    title: 'Agentic Self-Correction',
    desc: 'Simulate automated reflexion and repair loops where coding agents compile draft scripts, capture stack traces, and iteratively correct syntax errors.',
    link: '/learn/self-correction',
    color: 'from-cyan-500/20 to-blue-500/5',
    borderColor: 'group-hover:border-purple-400/40',
    tags: ['self-correction', 'reflexion', 'auto-repair', 'coding agent', 'unit testing', 'compiler']
  }
];

export default function Home() {
  const { isLabFavorite, toggleFavoriteLab } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Filter and search logic
  const filteredLabs = useMemo(() => {
    return labsData.filter((lab) => {
      const matchesCategory = selectedCategory === 'All' || lab.category === selectedCategory;
      const cleanQuery = searchQuery.trim().toLowerCase();
      
      if (!cleanQuery) return matchesCategory;

      const matchesTitle = lab.title.toLowerCase().includes(cleanQuery);
      const matchesDesc = lab.desc.toLowerCase().includes(cleanQuery);
      const matchesTags = lab.tags.some(tag => tag.toLowerCase().includes(cleanQuery));
      const matchesCat = lab.category.toLowerCase().includes(cleanQuery);

      return matchesCategory && (matchesTitle || matchesDesc || matchesTags || matchesCat);
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="h-full overflow-y-auto w-full bg-[#050510] relative custom-scrollbar">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />
      
      <div className="max-w-6xl mx-auto px-6 pt-24 pb-20 relative z-10">
        
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold tracking-widest uppercase mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            Interactive Learning Platform
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-tighter mb-6 leading-tight"
          >
            Master System Design <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Visually.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-slate-400 mb-10 leading-relaxed"
          >
            Stop reading boring text walls. Understand complex backend architectures by playing with live, interactive simulations right in your browser.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link 
              to="/learn/dns"
              className="bg-cyan-500 hover:bg-cyan-400 text-black px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(0,255,255,0.3)] hover:shadow-[0_0_30px_rgba(0,255,255,0.5)] w-full sm:w-auto text-center"
            >
              Start First Lab
            </Link>
            <a 
              href="#curriculum"
              className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-slate-700 px-8 py-4 rounded-lg font-bold text-lg transition-all w-full sm:w-auto text-center"
            >
              Explore curriculum
            </a>
          </motion.div>
        </div>

        {/* Labs Grid */}
        <div id="curriculum" className="mt-20 scroll-mt-24">
          <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-slate-800 pb-6">
            <div>
              <h2 className="text-3xl font-black text-white tracking-tight">Interactive Modules</h2>
              <p className="text-slate-500 mt-2">Pick a topic to start simulating. ({filteredLabs.length} modules found)</p>
            </div>

            {/* Neon Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search labs, technologies..."
                className="w-full pl-10 pr-4 py-2.5 bg-black/40 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all shadow-inner"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs bg-slate-800/80 hover:bg-slate-700 px-1.5 py-0.5 rounded font-bold"
                >
                  CLEAR
                </button>
              )}
            </div>
          </div>

          {/* Categories Pill Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 max-w-full no-scrollbar select-none">
            <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0 hidden md:block mr-2" />
            <div className="flex gap-2 shrink-0">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide border cursor-pointer transition-all ${
                    selectedCategory === category
                      ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400 shadow-[0_0_10px_rgba(0,255,255,0.2)]'
                      : 'bg-[#0a0f1e]/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
          
          {/* Labs Cards List with Layout Animations */}
          <motion.div 
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredLabs.length > 0 ? (
                filteredLabs.map((lab) => (
                  <motion.div
                    key={lab.link}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Link 
                      to={lab.link}
                      className={`block h-full bg-gradient-to-br ${lab.color} border border-slate-800 rounded-2xl p-8 hover:border-slate-600 transition-all group relative overflow-hidden`}
                    >
                      {/* Active glow hover effect */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                      
                      <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center border border-white/5 mb-6 group-hover:scale-110 transition-transform">
                        {lab.icon}
                      </div>
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] text-cyan-500/70 uppercase tracking-widest font-bold">
                          {lab.category}
                        </span>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            toggleFavoriteLab(lab.link);
                          }}
                          className={`p-1.5 rounded-md transition-all cursor-pointer ${
                            isLabFavorite(lab.link) 
                              ? 'text-amber-400 bg-amber-400/10 hover:bg-amber-400/20' 
                              : 'text-slate-500 hover:text-amber-400 hover:bg-white/5'
                          }`}
                        >
                          <Star className="w-4 h-4" fill={isLabFavorite(lab.link) ? "currentColor" : "none"} />
                        </button>
                      </div>
                      
                      <h3 className="text-xl font-bold text-white mb-3 group-hover:text-cyan-400 transition-colors">
                        {lab.title}
                      </h3>
                      
                      <p className="text-slate-400 leading-relaxed text-sm">
                        {lab.desc}
                      </p>
                    </Link>
                  </motion.div>
                ))
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="col-span-full py-16 text-center bg-[#0a0f1e]/20 border border-dashed border-slate-800 rounded-2xl"
                >
                  <p className="text-slate-500 font-mono">No matching labs found for "{searchQuery}"</p>
                  <button 
                    onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                    className="mt-4 text-cyan-400 hover:text-cyan-300 font-bold text-sm underline cursor-pointer"
                  >
                    Reset all filters
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

      </div>
    </div>
  );
}

import { useState, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { Server, Database, Globe, Cpu, X, Mail, Shield, LayoutGrid, CheckCircle2, Lock, GitBranch, TerminalSquare, Code2, Network, Brain, Activity, Search } from 'lucide-react';

const topics = [
  {
    category: '1. Foundations',
    icon: <Globe className="w-4 h-4 text-blue-400" />,
    items: [
      { name: 'DNS & Networking', path: '/learn/dns', disabled: false },
      { name: 'Client-Server Model', path: '/learn/client-server', disabled: false },
      { name: 'Monolith to Microservices', path: '/learn/microservices', disabled: false },
    ]
  },
  {
    category: '2. Compute & Scaling',
    icon: <Server className="w-4 h-4 text-cyan-400" />,
    items: [
      { name: 'Vertical vs Horizontal', path: '/learn/scaling', disabled: false },
      { name: 'Load Balancing', path: '/learn/load-balancing', disabled: false },
      { name: 'Reverse Proxy', path: '/learn/reverse-proxies', disabled: false },
      { name: 'API Gateway', path: '/learn/api-gateway', disabled: false },
    ]
  },
  {
    category: '3. Data & Storage',
    icon: <Database className="w-4 h-4 text-purple-400" />,
    items: [
      { name: 'SQL vs NoSQL', path: '/learn/databases', disabled: false },
      { name: 'B-Tree Indexing', path: '/learn/b-tree', disabled: false },
      { name: 'ACID Transactions', path: '/learn/acid', disabled: false },
      { name: 'CAP Theorem', path: '/learn/cap-theorem', disabled: false },
      { name: 'Replication', path: '/learn/replication', disabled: false },
      { name: 'Sharding & Partitioning', path: '/learn/sharding', disabled: false },
    ]
  },
  {
    category: '4. Performance',
    icon: <Cpu className="w-4 h-4 text-yellow-400" />,
    items: [
      { name: 'Caching Strategies', path: '/learn/caching', disabled: false },
      { name: 'Content Delivery (CDN)', path: '/learn/cdn', disabled: false },
      { name: 'Cache-Aside Lazy Load', path: '/learn/cache-aside', disabled: false },
      { name: 'Write-Through Caching', path: '/learn/write-through', disabled: false },
      { name: 'Write-Behind Caching', path: '/learn/write-behind', disabled: false },
      { name: 'Refresh-Ahead Caching', path: '/learn/refresh-ahead', disabled: false },
      { name: 'Cache Stampede Machine', path: '/learn/cache-stampede', disabled: false },
      { name: 'Bloom Filter DB Shield', path: '/learn/bloom-filter', disabled: false },
    ]
  },
  {
    category: '5. Messaging & Events',
    icon: <Mail className="w-4 h-4 text-emerald-400" />,
    items: [
      { name: 'Message Queues', path: '/learn/message-queues', disabled: false },
      { name: 'Pub/Sub Systems', path: '/learn/pub-sub', disabled: false },
      { name: 'Event-Driven Design', path: '/learn/event-driven', disabled: false },
      { name: 'DDD Bounded Contexts', path: '/learn/ddd-bounded-contexts', disabled: false },
      { name: 'CQRS Engine', path: '/learn/cqrs', disabled: false },
      { name: 'Event Sourcing Engine', path: '/learn/event-sourcing', disabled: false },
      { name: 'Hexagonal Architecture', path: '/learn/hexagonal-architecture', disabled: false },
      { name: 'Clean Architecture Layers', path: '/learn/clean-architecture', disabled: false },
      { name: 'Service Mesh Sidecar', path: '/learn/service-mesh', disabled: false },
      { name: 'Serverless Cold Starts', path: '/learn/serverless-scaling', disabled: false },
      { name: 'Micro-Frontends Composition', path: '/learn/micro-frontends', disabled: false },
      { name: 'P2P Gossip Protocols', path: '/learn/p2p-gossip', disabled: false },
      { name: 'Space-Based Architecture', path: '/learn/space-based', disabled: false },
      { name: 'Lambda Architecture', path: '/learn/lambda-architecture', disabled: false },
      { name: 'Kappa Architecture', path: '/learn/kappa-architecture', disabled: false },
      { name: 'WAL Storage Durability', path: '/learn/wal-system', disabled: false },
      { name: 'LSM-Tree MemTable Sync', path: '/learn/lsm-tree', disabled: false },
      { name: 'Saga Orchestration', path: '/learn/saga-orchestration', disabled: false },
      { name: 'Saga Choreography', path: '/learn/saga-choreography', disabled: false },
      { name: 'Two-Phase Commit (2PC)', path: '/learn/two-phase-commit', disabled: false },
      { name: 'Three-Phase Commit (3PC)', path: '/learn/three-phase-commit', disabled: false },
      { name: 'Transactional Outbox', path: '/learn/transactional-outbox', disabled: false },
      { name: 'CDC Debezium Log Tailing', path: '/learn/cdc-debezium', disabled: false },
      { name: 'Database Read Replica Sync', path: '/learn/read-replica-sync', disabled: false },
      { name: 'Materialized View Pattern', path: '/learn/materialized-view', disabled: false },
      { name: 'Database Connection Pool', path: '/learn/connection-pooling', disabled: false },
      { name: 'Sharding Key Routing', path: '/learn/sharding-key-routing', disabled: false },
      { name: 'Vector Clocks Consistency', path: '/learn/vector-clocks', disabled: false },
      { name: 'Multi-Leader Conflict Resolve', path: '/learn/multi-leader-conflict', disabled: false },
      { name: 'Circuit Breaker Machine', path: '/learn/circuit-breaker', disabled: false },
      { name: 'Bulkhead Resource Isolation', path: '/learn/bulkhead', disabled: false },
      { name: 'Retry Backoff & Jitter', path: '/learn/retry-pattern', disabled: false },
      { name: 'Idempotency Key Handling', path: '/learn/idempotency', disabled: false },
      { name: 'Graceful Fallback Engine', path: '/learn/fallback', disabled: false },
      { name: 'Idempotent Consumer', path: '/learn/idempotent-consumer', disabled: false },
      { name: 'DLQ Re-drive Mechanics', path: '/learn/dlq-redrive', disabled: false },
      { name: 'Heartbeat Health Checking', path: '/learn/heartbeat-health', disabled: false },
      { name: 'Raft Consensus Visualizer', path: '/learn/raft-consensus', disabled: false },
      { name: 'Load Shedding Prioritize', path: '/learn/load-shedding', disabled: false },
      { name: 'Active-Active Failover', path: '/learn/active-active-failover', disabled: false },
      { name: 'Active-Passive Standby', path: '/learn/active-passive-failover', disabled: false },
      { name: 'Protobuf vs JSON Sync', path: '/learn/serialization', disabled: false },
      { name: 'Backpressure Handling', path: '/learn/backpressure', disabled: false },
      { name: 'Fan-Out / Fan-In Flow', path: '/learn/fan-out-in', disabled: false },
      { name: 'Edge Route Optimization', path: '/learn/edge-routing', disabled: false },
      { name: 'Competing Consumers', path: '/learn/competing-consumers', disabled: false },
      { name: 'Claim Check Pattern', path: '/learn/claim-check', disabled: false },
      { name: 'Content-Based Router', path: '/learn/content-router', disabled: false },
      { name: 'Message Aggregator', path: '/learn/message-aggregator', disabled: false },
      { name: 'SSE Unidirectional Stream', path: '/learn/sse-stream', disabled: false },
      { name: 'WebSockets Full-Duplex', path: '/learn/websockets', disabled: false },
      { name: 'Long Polling Lifecycle', path: '/learn/long-polling', disabled: false },
      { name: 'GraphQL Federation', path: '/learn/graphql-federation', disabled: false },
      { name: 'BFF Pattern Gateway', path: '/learn/bff-pattern', disabled: false },
    ]
  },
  {
    category: '6. Advanced Concepts',
    icon: <Shield className="w-4 h-4 text-rose-400" />,
    items: [
      { name: 'Rate Limiting', path: '/learn/rate-limiting', disabled: false },
      { name: 'Token Bucket Limiter', path: '/learn/token-bucket', disabled: false },
      { name: 'Leaky Bucket Limiter', path: '/learn/leaky-bucket', disabled: false },
      { name: 'Sliding Window Log', path: '/learn/sliding-window-log', disabled: false },
      { name: 'Consistent Hashing', path: '/learn/consistent-hashing', disabled: false },
      { name: 'Distributed Locking', path: '/learn/distributed-locking', disabled: false },
    ]
  },
  {
    category: '7. System Cases',
    icon: <LayoutGrid className="w-4 h-4 text-indigo-400" />,
    items: [
      { name: 'URL Shortener', path: '/learn/case-url-shortener', disabled: false },
      { name: 'Chat Application', path: '/learn/case-chat-app', disabled: false },
    ]
  },
  {
    category: '8. Algorithms (DSA)',
    icon: <Code2 className="w-4 h-4 text-orange-400" />,
    items: [
      { name: 'Pathfinding', path: '/learn/pathfinding', disabled: false },
      { name: 'Tree Traversals', path: '/learn/tree-traversals', disabled: false },
    ]
  },
  {
    category: '9. Security & Auth',
    icon: <Lock className="w-4 h-4 text-teal-400" />,
    items: [
      { name: 'JSON Web Tokens (JWT)', path: '/learn/jwt', disabled: false },
      { name: 'OAuth 2.0 Flow', path: '/learn/oauth', disabled: false },
      { name: 'TLS Handshake', path: '/learn/tls', disabled: false },
      { name: 'Role-Based Access (RBAC)', path: '/learn/rbac-verification', disabled: false },
      { name: 'Attribute-Based (ABAC)', path: '/learn/abac-engine', disabled: false },
      { name: 'Token Introspection', path: '/learn/token-introspection', disabled: false },
      { name: 'Mutual TLS (mTLS) Sync', path: '/learn/mtls-handshake', disabled: false },
      { name: 'WAF Traffic Filtering', path: '/learn/waf-filtering', disabled: false },
    ]
  },
  {
    category: '10. Deployment & DevOps',
    icon: <GitBranch className="w-4 h-4 text-fuchsia-400" />,
    items: [
      { name: 'CI/CD Pipelines', path: '/learn/ci-cd', disabled: false },
      { name: 'Blue-Green Deployment', path: '/learn/blue-green-deploy', disabled: false },
      { name: 'Canary Deployment', path: '/learn/canary-deploy', disabled: false },
      { name: 'Rolling Deployment', path: '/learn/rolling-deploy', disabled: false },
      { name: 'GitOps Sync Loop', path: '/learn/gitops-sync', disabled: false },
      { name: 'Shadow Deployments', path: '/learn/shadow-deploy', disabled: false },
      { name: 'Feature Toggling', path: '/learn/feature-toggles', disabled: false },
      { name: 'Database Migrations', path: '/learn/db-migrations', disabled: false },
      { name: 'IaC Drift Detection', path: '/learn/iac-drift', disabled: false },
    ]
  },
  {
    category: '11. Challenges',
    icon: <TerminalSquare className="w-4 h-4 text-red-500" />,
    items: [
      { name: 'Fix the SPOF', path: '/learn/challenge-spof', disabled: false },
    ]
  },
  {
    category: '12. AI Engineering',
    icon: <Brain className="w-4 h-4 text-cyan-400" />,
    items: [
      { name: 'RAG Pipeline', path: '/learn/rag-pipeline', disabled: false },
      { name: 'AI Gateway Proxy', path: '/learn/ai-gateway', disabled: false },
      { name: 'Agentic ReAct', path: '/learn/agent-react', disabled: false },
      { name: 'Hybrid Search & Reranking', path: '/learn/hybrid-search', disabled: false },
      { name: 'AI Guardrails & Safety', path: '/learn/ai-guardrails', disabled: false },
      { name: 'Mixture of Experts (MoE)', path: '/learn/moe-routing', disabled: false },
      { name: 'Speculative Decoding', path: '/learn/speculative-decoding', disabled: false },
      { name: 'LoRA PEFT Architecture', path: '/learn/lora-peft', disabled: false },
      { name: 'GraphRAG Knowledge Retrieval', path: '/learn/graph-rag', disabled: false },
      { name: 'Reasoning Paths (CoT-SC)', path: '/learn/reasoning-paths', disabled: false },
      { name: 'DPO Model Alignment', path: '/learn/dpo-alignment', disabled: false },
      { name: 'HNSW Vector Indexing', path: '/learn/vector-indexing', disabled: false },
      { name: 'Agent Swarm Orchestration', path: '/learn/agent-swarm', disabled: false },
      { name: 'Structured Outputs', path: '/learn/structured-outputs', disabled: false },
      { name: 'LLM-as-a-Judge Evaluation', path: '/learn/llm-judge', disabled: false },
      { name: 'DSPy Prompt Optimization', path: '/learn/dspy-optimizer', disabled: false },
      { name: 'Agentic Self-Correction', path: '/learn/self-correction', disabled: false },
      { name: 'Dynamic Router Agent', path: '/learn/dynamic-router-agent', disabled: false },
      { name: 'Evaluator-Optimizer', path: '/learn/evaluator-optimizer', disabled: false },
      { name: 'Orchestrator-Workers', path: '/learn/orchestrator-workers', disabled: false },
      { name: 'Multi-Agent Debate', path: '/learn/multi-agent-debate', disabled: false },
      { name: 'RAG Semantic Cache', path: '/learn/semantic-cache', disabled: false },
      { name: 'IVF Vector Indexing', path: '/learn/ivf-vector', disabled: false },
      { name: 'GraphRAG Triplet Traversal', path: '/learn/graph-rag-triplet', disabled: false },
      { name: 'Prompt Injection Defenses', path: '/learn/prompt-injection-defenses', disabled: false },
      { name: 'LLM Output Repair', path: '/learn/output-repair', disabled: false },
      { name: 'Tree of Thoughts Search', path: '/learn/tree-of-thoughts', disabled: false },
      { name: 'RAG Query Transformation', path: '/learn/query-transformation', disabled: false },
      { name: 'Prompt Ensembling', path: '/learn/prompt-ensembling', disabled: false },
    ]
  },
  {
    category: '13. Observability & Chaos',
    icon: <Activity className="w-4 h-4 text-emerald-400" />,
    items: [
      { name: 'Distributed Tracing', path: '/learn/distributed-tracing', disabled: false },
      { name: 'Logging Aggregation', path: '/learn/logging-pipeline', disabled: false },
      { name: 'Metrics Collection', path: '/learn/metrics-collection', disabled: false },
      { name: 'Health Check Aggregator', path: '/learn/health-check-aggregation', disabled: false },
      { name: 'Chaos Monkey', path: '/learn/chaos-monkey', disabled: false },
    ]
  }
];

export default function Sidebar({ isOpen, closeSidebar }) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) return topics;
    
    const query = searchQuery.toLowerCase().trim();
    return topics
      .map(topic => {
        // Filter items within this topic
        const filteredItems = topic.items.filter(item => 
          item.name.toLowerCase().includes(query)
        );
        // If the category itself matches the query, keep all its items
        const isCategoryMatch = topic.category.toLowerCase().includes(query);
        const finalItems = isCategoryMatch ? topic.items : filteredItems;

        if (finalItems.length > 0) {
          return {
            ...topic,
            items: finalItems
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [searchQuery]);

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-[#050510]/80 backdrop-blur-sm z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside className={`absolute top-0 left-0 h-full md:relative z-40 w-64 md:w-72 border-r border-cyan-500/20 bg-[#050510] flex flex-col overflow-y-auto custom-scrollbar transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.5)]' : '-translate-x-full'} md:translate-x-0 md:shadow-none`}>
        <div className="p-5 md:p-6 pb-20">
          <div className="flex justify-between items-center mb-6 md:hidden">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Curriculum</h3>
            <button onClick={closeSidebar} className="text-slate-400 hover:text-white cursor-pointer p-1 -mr-1 rounded-md hover:bg-white/5">
              <X className="w-5 h-5" />
            </button>
          </div>
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6 hidden md:block">Course Curriculum</h3>
          
          {/* Sidebar Search Input */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search curriculum..."
              className="w-full pl-9 pr-8 py-2 bg-black/40 border border-slate-800/80 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-[10px] bg-slate-800/60 hover:bg-slate-700/80 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider"
              >
                Clear
              </button>
            )}
          </div>

          {filteredTopics.length > 0 ? (
            <div className="space-y-8">
              {filteredTopics.map((module, idx) => (
                <div key={idx}>
                  <div className="flex items-center gap-2 text-white font-bold text-[13px] tracking-wide mb-3 uppercase">
                    {module.icon}
                    <span>{module.category}</span>
                  </div>
                  <ul className="space-y-1 border-l border-slate-800 ml-2 pl-4">
                    {module.items.map((item, i) => (
                      <li key={i}>
                        {item.disabled ? (
                          <span className="flex items-center py-1.5 text-[13px] text-slate-600 cursor-not-allowed">
                            <span className="truncate">{item.name}</span>
                            <span className="ml-2 text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0">Soon</span>
                          </span>
                        ) : (
                          <NavLink
                            to={item.path}
                            className={({ isActive }) =>
                              `block py-1.5 text-[13px] transition-all ${
                                isActive 
                                  ? 'text-cyan-400 font-bold' 
                                  : 'text-slate-400 hover:text-white'
                              }`
                            }
                          >
                            {item.name}
                          </NavLink>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center bg-[#0a0f1e]/20 border border-dashed border-slate-800/60 rounded-xl">
              <p className="text-slate-500 text-xs font-mono">No matching labs found</p>
              <button 
                onClick={() => setSearchQuery('')}
                className="mt-2 text-cyan-400 hover:text-cyan-300 font-bold text-xs underline cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

import { MarkerType } from 'reactflow';

const makeEdge = (id, source, target, color, label = '', opts = {}) => ({
  id,
  source,
  target,
  sourceHandle: opts.sourceHandle || 'right',
  targetHandle: opts.targetHandle || 'left',
  type: 'packetEdge',
  style: { stroke: color, strokeWidth: 1.75 },
  markerEnd: {
    type: MarkerType?.ArrowClosed || 'arrowclosed',
    width: 14,
    height: 14,
    color,
  },
  data: {
    isAnimated: true,
    color,
    label,
    pathType: opts.pathType || 'bezier',
    lineStyle: opts.lineStyle || 'solid',
    packets: [],
  },
});

export const WHITEBOARD_TEMPLATES = {
  blank: {
    name: 'Blank Slate',
    nodes: [],
    edges: [],
  },

  basic: {
    name: 'Three-Tier Architecture',
    nodes: [
      {
        id: 'client-1',
        type: 'client',
        data: {
          label: 'Client App',
          subLabel: 'Browser / Mobile',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 80, y: 208 },
      },
      {
        id: 'srv-1',
        type: 'server',
        data: {
          label: 'Node Server',
          subLabel: 'REST API · v1.4',
          load: 3,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
          showSpecs: false,
        },
        position: { x: 336, y: 200 },
      },
      {
        id: 'db-1',
        type: 'leaderDb',
        data: {
          label: 'Primary DB',
          subLabel: 'PostgreSQL 17',
          color: '#d97706',
          isInteractive: true,
        },
        position: { x: 608, y: 200 },
      },
    ],
    edges: [
      makeEdge('e-c-s', 'client-1', 'srv-1', '#0ea5e9', 'GET /api/v1'),
      makeEdge('e-s-d', 'srv-1', 'db-1', '#d97706', 'SQL Query'),
    ],
  },

  highAvailability: {
    name: 'High Availability Failover',
    nodes: [
      {
        id: 'vpc-ha',
        type: 'boundary',
        zIndex: -10,
        data: {
          label: 'Production VPC · Multi-AZ',
          subLabel: 'Auto-Failover Compute & Replicated Storage',
          color: '#64748b',
          width: 560,
          height: 448,
          isInteractive: true,
        },
        position: { x: 432, y: 24 },
      },
      {
        id: 'client-1',
        type: 'client',
        data: {
          label: 'Browser Client',
          subLabel: 'HTTPS Traffic',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 32, y: 224 },
      },
      {
        id: 'lb-1',
        type: 'loadBalancer',
        data: {
          label: 'Nginx LB',
          subLabel: 'Health-Checked RR',
          color: '#10b981',
          isInteractive: true,
        },
        position: { x: 240, y: 224 },
      },
      {
        id: 'srv-1',
        type: 'server',
        data: {
          label: 'Web Srv 01',
          subLabel: 'us-east-1a',
          load: 2,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
          showSpecs: true,
        },
        position: { x: 480, y: 112 },
      },
      {
        id: 'srv-2',
        type: 'server',
        data: {
          label: 'Web Srv 02',
          subLabel: 'us-east-1b',
          load: 2,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
          showSpecs: true,
        },
        position: { x: 480, y: 304 },
      },
      {
        id: 'db-1',
        type: 'leaderDb',
        data: {
          label: 'Primary DB',
          subLabel: 'Active Write',
          color: '#d97706',
          isInteractive: true,
        },
        position: { x: 768, y: 112 },
      },
      {
        id: 'db-2',
        type: 'replicaDb',
        data: {
          label: 'Replica DB',
          subLabel: 'Hot Standby Read',
          color: '#8b5cf6',
          isInteractive: true,
          lag: 1,
        },
        position: { x: 768, y: 304 },
      },
    ],
    edges: [
      makeEdge('e-c-lb', 'client-1', 'lb-1', '#0ea5e9', 'HTTPS'),
      makeEdge('e-lb-s1', 'lb-1', 'srv-1', '#10b981', 'AZ-A'),
      makeEdge('e-lb-s2', 'lb-1', 'srv-2', '#10b981', 'AZ-B'),
      makeEdge('e-s1-db1', 'srv-1', 'db-1', '#d97706', 'SQL Write'),
      makeEdge('e-s2-db1', 'srv-2', 'db-1', '#d97706', 'SQL Write'),
      makeEdge('e-db1-db2', 'db-1', 'db-2', '#8b5cf6', 'WAL Sync', {
        sourceHandle: 'bottom',
        targetHandle: 'top',
        lineStyle: 'dashed',
      }),
    ],
  },

  microservices: {
    name: 'Microservices & Cache',
    nodes: [
      {
        id: 'c-1',
        type: 'client',
        data: {
          label: 'Mobile Client',
          subLabel: 'iOS / Android',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 32, y: 224 },
      },
      {
        id: 'gw-1',
        type: 'apiGateway',
        data: {
          label: 'API Gateway',
          subLabel: 'JWT + Rate Limit',
          color: '#10b981',
          isInteractive: true,
        },
        position: { x: 240, y: 224 },
      },
      {
        id: 'svc-1',
        type: 'service',
        data: {
          label: 'Auth Service',
          subLabel: 'gRPC :5001',
          load: 15,
          maxLoad: 100,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 480, y: 80 },
      },
      {
        id: 'svc-2',
        type: 'service',
        data: {
          label: 'Order Service',
          subLabel: 'gRPC :5002',
          load: 42,
          maxLoad: 100,
          color: '#8b5cf6',
          isInteractive: true,
        },
        position: { x: 480, y: 224 },
      },
      {
        id: 'svc-3',
        type: 'service',
        data: {
          label: 'Billing Service',
          subLabel: 'Stripe Webhook',
          load: 12,
          maxLoad: 100,
          color: '#d97706',
          isInteractive: true,
        },
        position: { x: 480, y: 368 },
      },
      {
        id: 'cache-1',
        type: 'cache',
        data: {
          label: 'Redis Cache',
          subLabel: 'Session KV',
          color: '#6366f1',
          cacheHitRate: 70,
          isInteractive: true,
        },
        position: { x: 736, y: 80 },
      },
      {
        id: 'db-1',
        type: 'leaderDb',
        data: {
          label: 'Orders DB',
          subLabel: 'PostgreSQL',
          color: '#d97706',
          isInteractive: true,
        },
        position: { x: 736, y: 224 },
      },
      {
        id: 'q-1',
        type: 'queue',
        data: {
          label: 'Kafka Stream',
          subLabel: 'billing.events',
          color: '#10b981',
          isInteractive: true,
        },
        position: { x: 736, y: 368 },
      },
    ],
    edges: [
      makeEdge('e-c-gw', 'c-1', 'gw-1', '#0ea5e9', 'HTTPS'),
      makeEdge('e-gw-s1', 'gw-1', 'svc-1', '#10b981', '/auth'),
      makeEdge('e-gw-s2', 'gw-1', 'svc-2', '#10b981', '/orders'),
      makeEdge('e-gw-s3', 'gw-1', 'svc-3', '#10b981', '/pay'),
      makeEdge('e-s1-c', 'svc-1', 'cache-1', '#6366f1', 'GET token'),
      makeEdge('e-s2-d', 'svc-2', 'db-1', '#d97706', 'SQL Write'),
      makeEdge('e-s3-q', 'svc-3', 'q-1', '#10b981', 'Emit Event', { lineStyle: 'dashed' }),
    ],
  },

  aiPipeline: {
    name: 'RAG AI Pipeline',
    nodes: [
      {
        id: 'c-1',
        type: 'client',
        data: {
          label: 'Chat Client',
          subLabel: 'SSE Stream UI',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 32, y: 208 },
      },
      {
        id: 'agent-1',
        type: 'aiAgent',
        data: {
          label: 'RAG Orchestrator',
          subLabel: 'Embed + Rerank',
          load: 3,
          maxLoad: 20,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 272, y: 208 },
      },
      {
        id: 'cache-sem',
        type: 'cache',
        data: {
          label: 'Semantic Cache',
          subLabel: 'Redis cos > 0.94',
          color: '#10b981',
          cacheHitRate: 45,
          isInteractive: true,
        },
        position: { x: 544, y: 64 },
      },
      {
        id: 'vec-1',
        type: 'vectorDb',
        data: {
          label: 'Vector Index',
          subLabel: 'Qdrant HNSW',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 544, y: 208 },
      },
      {
        id: 'llm-1',
        type: 'llm',
        data: {
          label: 'LLM Inference',
          subLabel: 'vLLM · GPU Pool',
          load: 6,
          maxLoad: 20,
          color: '#8b5cf6',
          isInteractive: true,
        },
        position: { x: 544, y: 352 },
      },
    ],
    edges: [
      makeEdge('e-c-orch', 'c-1', 'agent-1', '#0ea5e9', 'POST /chat'),
      makeEdge('e-orch-cache', 'agent-1', 'cache-sem', '#10b981', 'Cache Check'),
      makeEdge('e-orch-vec', 'agent-1', 'vec-1', '#6366f1', 'Top-K Search'),
      makeEdge('e-orch-llm', 'agent-1', 'llm-1', '#8b5cf6', 'Grounded Prompt'),
    ],
  },

  eventDriven: {
    name: 'Event-Driven Kafka Outbox',
    nodes: [
      {
        id: 'c-ed',
        type: 'client',
        data: {
          label: 'Checkout UI',
          subLabel: 'Idempotency-Key',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 32, y: 208 },
      },
      {
        id: 'api-ed',
        type: 'server',
        data: {
          label: 'Checkout API',
          subLabel: 'Transactional Outbox',
          load: 3,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 272, y: 208 },
      },
      {
        id: 'db-ed',
        type: 'leaderDb',
        data: {
          label: 'Orders + Outbox',
          subLabel: 'ACID Commit',
          color: '#d97706',
          isInteractive: true,
        },
        position: { x: 528, y: 112 },
      },
      {
        id: 'kafka-ed',
        type: 'queue',
        data: {
          label: 'Kafka Broker',
          subLabel: 'orders.committed',
          color: '#10b981',
          isInteractive: true,
        },
        position: { x: 528, y: 304 },
      },
      {
        id: 'w-inv',
        type: 'worker',
        data: {
          label: 'Inventory Worker',
          subLabel: 'Consumer Group A',
          load: 20,
          maxLoad: 100,
          color: '#8b5cf6',
          isInteractive: true,
        },
        position: { x: 784, y: 224 },
      },
      {
        id: 'w-mail',
        type: 'worker',
        data: {
          label: 'Receipt Worker',
          subLabel: 'Consumer Group B',
          load: 15,
          maxLoad: 100,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 784, y: 368 },
      },
    ],
    edges: [
      makeEdge('e-ed-1', 'c-ed', 'api-ed', '#0ea5e9', 'POST /checkout'),
      makeEdge('e-ed-2', 'api-ed', 'db-ed', '#d97706', 'BEGIN + COMMIT'),
      makeEdge('e-ed-3', 'db-ed', 'kafka-ed', '#10b981', 'CDC Debezium', {
        sourceHandle: 'bottom',
        targetHandle: 'top',
        lineStyle: 'dashed',
      }),
      makeEdge('e-ed-4', 'kafka-ed', 'w-inv', '#8b5cf6', 'Consume', { lineStyle: 'dashed' }),
      makeEdge('e-ed-5', 'kafka-ed', 'w-mail', '#6366f1', 'Consume', { lineStyle: 'dashed' }),
    ],
  },

  agentSwarm: {
    name: 'Multi-Agent Swarm & Tools',
    nodes: [
      {
        id: 'vpc-swarm',
        type: 'boundary',
        zIndex: -10,
        data: {
          label: 'Sandboxed Agent Runtime',
          subLabel: 'MCP Tool Harness + Shared Episodic Memory',
          color: '#6366f1',
          width: 576,
          height: 416,
          isInteractive: true,
        },
        position: { x: 240, y: 48 },
      },
      {
        id: 'c-sw',
        type: 'client',
        data: {
          label: 'Developer CLI',
          subLabel: 'Task Prompt',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 32, y: 224 },
      },
      {
        id: 'sup-sw',
        type: 'aiAgent',
        data: {
          label: 'Supervisor Agent',
          subLabel: 'Task Planner',
          load: 4,
          maxLoad: 20,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 272, y: 224 },
      },
      {
        id: 'code-sw',
        type: 'aiAgent',
        data: {
          label: 'Coder Subagent',
          subLabel: 'AST + Sandbox',
          load: 6,
          maxLoad: 20,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 560, y: 96 },
      },
      {
        id: 'critic-sw',
        type: 'llm',
        data: {
          label: 'Verifier Model',
          subLabel: 'Diff & Test Judge',
          load: 5,
          maxLoad: 20,
          color: '#8b5cf6',
          isInteractive: true,
        },
        position: { x: 560, y: 224 },
      },
      {
        id: 'mem-sw',
        type: 'vectorDb',
        data: {
          label: 'Episodic Memory',
          subLabel: 'Hybrid Graph + Vec',
          color: '#10b981',
          isInteractive: true,
        },
        position: { x: 560, y: 352 },
      },
    ],
    edges: [
      makeEdge('e-sw-1', 'c-sw', 'sup-sw', '#0ea5e9', 'Goal Spec'),
      makeEdge('e-sw-2', 'sup-sw', 'code-sw', '#3b82f6', 'Delegate Patch'),
      makeEdge('e-sw-3', 'sup-sw', 'critic-sw', '#8b5cf6', 'Verify Diff'),
      makeEdge('e-sw-4', 'sup-sw', 'mem-sw', '#10b981', 'Recall Context', { lineStyle: 'dashed' }),
    ],
  },
};

export function cloneTemplate(key) {
  const tpl = WHITEBOARD_TEMPLATES[key] || WHITEBOARD_TEMPLATES.basic;
  return {
    nodes: tpl.nodes.map((n) => JSON.parse(JSON.stringify(n))),
    edges: tpl.edges.map((e) => JSON.parse(JSON.stringify(e))),
  };
}

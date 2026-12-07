import {
  MonitorSmartphone,
  Server,
  Database,
  ArrowRightLeft,
  Blocks,
  Network,
  Cloud,
  Globe,
  CreditCard,
  Box,
  Settings,
  ShieldCheck,
  Brain,
  Bot,
  StickyNote,
  Workflow,
  Zap,
  Radio,
  HardDrive,
} from 'lucide-react';

export const ACCENT_SWATCHES = [
  { hex: '#0ea5e9', family: 'sky', name: 'Sky' },
  { hex: '#3b82f6', family: 'blue', name: 'Blue' },
  { hex: '#10b981', family: 'emerald', name: 'Emerald' },
  { hex: '#8b5cf6', family: 'violet', name: 'Violet' },
  { hex: '#6366f1', family: 'indigo', name: 'Indigo' },
  { hex: '#d97706', family: 'amber', name: 'Amber' },
  { hex: '#ef4444', family: 'rose', name: 'Crimson' },
  { hex: '#64748b', family: 'neutral', name: 'Slate' },
];

export const EDGE_PRESETS = [
  { label: 'GET /api', color: '#0ea5e9', lineStyle: 'solid', tag: 'HTTP GET' },
  { label: 'POST /orders', color: '#3b82f6', lineStyle: 'solid', tag: 'POST JSON' },
  { label: 'gRPC', color: '#10b981', lineStyle: 'solid', tag: 'gRPC' },
  { label: 'SQL Write', color: '#d97706', lineStyle: 'solid', tag: 'SQL Write' },
  { label: 'SQL Read', color: '#8b5cf6', lineStyle: 'solid', tag: 'SQL Read' },
  { label: 'GET key', color: '#6366f1', lineStyle: 'solid', tag: 'Cache' },
  { label: 'Kafka Event', color: '#10b981', lineStyle: 'dashed', tag: 'Async Event' },
  { label: 'WAL Sync', color: '#8b5cf6', lineStyle: 'dashed', tag: 'WAL Sync' },
  { label: 'Top-K Vectors', color: '#6366f1', lineStyle: 'solid', tag: 'Vector Top-K' },
];

export const WHITEBOARD_CATALOG = [
  {
    category: 'Clients & Edge',
    items: [
      {
        id: 'client',
        type: 'client',
        title: 'Client App',
        subtitle: 'Browser / Mobile',
        Icon: MonitorSmartphone,
        family: 'sky',
        keywords: ['browser', 'mobile', 'user', 'frontend', 'web', 'ios', 'android'],
        defaultData: {
          label: 'Client App',
          subLabel: 'HTTPS / WSS',
          color: '#0ea5e9',
        },
      },
      {
        id: 'cdn',
        type: 'cdn',
        title: 'Cloud CDN',
        subtitle: 'Edge Cache',
        Icon: Cloud,
        family: 'sky',
        keywords: ['cloudflare', 'cloudfront', 'edge', 'static', 'cache'],
        defaultData: {
          label: 'Cloud CDN',
          subLabel: 'Edge PoP',
          color: '#0ea5e9',
          cacheHitRate: 70,
        },
      },
      {
        id: 'dns',
        type: 'server',
        title: 'DNS Resolver',
        subtitle: 'Anycast DNS',
        Icon: Globe,
        family: 'blue',
        keywords: ['route53', 'domain', 'anycast', 'ip'],
        defaultData: {
          label: 'DNS Resolver',
          subLabel: 'Anycast UDP:53',
          color: '#3b82f6',
          role: 'dns',
        },
      },
      {
        id: 'security',
        type: 'security',
        title: 'WAF / Auth Gate',
        subtitle: 'Rate Limit & TLS',
        Icon: ShieldCheck,
        family: 'rose',
        keywords: ['firewall', 'ddos', 'jwt', 'oauth', 'rbac', 'mtls', 'security'],
        defaultData: {
          label: 'WAF & Auth',
          subLabel: 'mTLS / Rate Limit',
          color: '#ef4444',
        },
      },
    ],
  },
  {
    category: 'Routing & Gateways',
    items: [
      {
        id: 'loadBalancer',
        type: 'loadBalancer',
        title: 'Load Balancer',
        subtitle: 'Round-Robin HA',
        Icon: Network,
        family: 'emerald',
        keywords: ['nginx', 'envoy', 'alb', 'nlb', 'haproxy', 'balancer', 'failover'],
        defaultData: {
          label: 'Load Balancer',
          subLabel: 'L7 Round-Robin',
          color: '#10b981',
        },
      },
      {
        id: 'apiGateway',
        type: 'apiGateway',
        title: 'API Gateway',
        subtitle: 'Routing & Auth',
        Icon: ArrowRightLeft,
        family: 'emerald',
        keywords: ['kong', 'gateway', 'proxy', 'bff', 'graphql', 'rest'],
        defaultData: {
          label: 'API Gateway',
          subLabel: 'Auth + Routing',
          color: '#10b981',
        },
      },
      {
        id: 'proxy',
        type: 'proxy',
        title: 'Reverse Proxy',
        subtitle: 'Envoy / Sidecar',
        Icon: Workflow,
        family: 'emerald',
        keywords: ['mesh', 'istio', 'sidecar', 'proxy', 'ingress'],
        defaultData: {
          label: 'Envoy Proxy',
          subLabel: 'Service Mesh',
          color: '#10b981',
          size: 96,
        },
      },
    ],
  },
  {
    category: 'Compute & Services',
    items: [
      {
        id: 'server',
        type: 'server',
        title: 'Web Server',
        subtitle: 'Stateful / API Node',
        Icon: Server,
        family: 'blue',
        keywords: ['node', 'go', 'rust', 'api', 'backend', 'ec2', 'pod', 'compute'],
        defaultData: {
          label: 'App Server',
          subLabel: '4 vCPU · 8GB',
          load: 2,
          maxLoad: 10,
          color: '#3b82f6',
          showSpecs: false,
        },
      },
      {
        id: 'service',
        type: 'service',
        title: 'Microservice',
        subtitle: 'Domain Service',
        Icon: Blocks,
        family: 'violet',
        keywords: ['orders', 'billing', 'users', 'auth', 'domain', 'grpc'],
        defaultData: {
          label: 'Domain Service',
          subLabel: 'gRPC :50051',
          load: 18,
          maxLoad: 100,
          color: '#8b5cf6',
        },
      },
      {
        id: 'serverless',
        type: 'serverless',
        title: 'Serverless Fn',
        subtitle: 'Lambda / Worker',
        Icon: Zap,
        family: 'blue',
        keywords: ['lambda', 'cloudflare workers', 'edge function', 'faas'],
        defaultData: {
          label: 'Edge Worker',
          subLabel: 'Auto-Scale Fn',
          load: 10,
          maxLoad: 100,
          color: '#0ea5e9',
        },
      },
      {
        id: 'worker',
        type: 'worker',
        title: 'Worker Node',
        subtitle: 'Async Consumer',
        Icon: Settings,
        family: 'violet',
        keywords: ['job', 'consumer', 'background', 'celery', 'bullmq', 'cron'],
        defaultData: {
          label: 'Async Worker',
          subLabel: 'Queue Consumer',
          load: 12,
          maxLoad: 100,
          color: '#8b5cf6',
        },
      },
    ],
  },
  {
    category: 'AI & Agent Systems',
    items: [
      {
        id: 'aiAgent',
        type: 'aiAgent',
        title: 'AI Agent Router',
        subtitle: 'ReAct / Orchestrator',
        Icon: Bot,
        family: 'indigo',
        keywords: ['agent', 'supervisor', 'orchestrator', 'mcp', 'tool', 'react'],
        defaultData: {
          label: 'Agent Supervisor',
          subLabel: 'ReAct + Tool Router',
          load: 2,
          maxLoad: 20,
          color: '#6366f1',
        },
      },
      {
        id: 'llm',
        type: 'llm',
        title: 'LLM Inference',
        subtitle: 'vLLM / Model GPU',
        Icon: Brain,
        family: 'violet',
        keywords: ['llm', 'vllm', 'gpu', 'model', 'claude', 'openai', 'llama', 'tokens'],
        defaultData: {
          label: 'LLM Inference',
          subLabel: 'vLLM · H100 Cluster',
          load: 4,
          maxLoad: 20,
          color: '#8b5cf6',
        },
      },
      {
        id: 'vectorDb',
        type: 'vectorDb',
        title: 'Vector Index',
        subtitle: 'HNSW / pgvector',
        Icon: Database,
        family: 'indigo',
        keywords: ['qdrant', 'pinecone', 'pgvector', 'embeddings', 'rag', 'hnsw'],
        defaultData: {
          label: 'Vector DB',
          subLabel: 'HNSW · 1536-dim',
          color: '#6366f1',
        },
      },
    ],
  },
  {
    category: 'Data, Cache & Queues',
    items: [
      {
        id: 'leaderDb',
        type: 'leaderDb',
        title: 'Leader DB',
        subtitle: 'Primary Write SQL',
        Icon: Database,
        family: 'amber',
        keywords: ['postgres', 'mysql', 'primary', 'master', 'writer', 'rds', 'acid'],
        defaultData: {
          label: 'Primary DB',
          subLabel: 'PostgreSQL 17',
          color: '#d97706',
        },
      },
      {
        id: 'replicaDb',
        type: 'replicaDb',
        title: 'Replica DB',
        subtitle: 'Async Read Node',
        Icon: Database,
        family: 'violet',
        keywords: ['read replica', 'follower', 'standby', 'slave'],
        defaultData: {
          label: 'Read Replica',
          subLabel: 'Streaming WAL',
          color: '#8b5cf6',
          lag: 1,
        },
      },
      {
        id: 'db',
        type: 'db',
        title: 'Database',
        subtitle: 'SQL / NoSQL Store',
        Icon: Database,
        family: 'amber',
        keywords: ['dynamodb', 'mongodb', 'cassandra', 'sqlite', 'cockroachdb', 'storage'],
        defaultData: {
          label: 'Data Store',
          subLabel: 'Document / KV',
          color: '#d97706',
        },
      },
      {
        id: 'cache',
        type: 'cache',
        title: 'Redis Cache',
        subtitle: 'In-Memory KV',
        Icon: HardDrive,
        family: 'indigo',
        keywords: ['redis', 'memcached', 'valkey', 'kv', 'session', 'semantic cache'],
        defaultData: {
          label: 'Redis Cache',
          subLabel: 'Sub-ms KV Store',
          color: '#6366f1',
          cacheHitRate: 65,
        },
      },
      {
        id: 'queue',
        type: 'queue',
        title: 'Message Queue',
        subtitle: 'Kafka / SQS Stream',
        Icon: Radio,
        family: 'emerald',
        keywords: ['kafka', 'rabbitmq', 'sqs', 'nats', 'pubsub', 'event bus', 'stream'],
        defaultData: {
          label: 'Event Stream',
          subLabel: 'Kafka · 12 Partitions',
          color: '#10b981',
        },
      },
      {
        id: 'storage',
        type: 'storage',
        title: 'Object Store',
        subtitle: 'S3 / Blob Lake',
        Icon: Cloud,
        family: 'amber',
        keywords: ['s3', 'r2', 'gcs', 'blob', 'bucket', 'parquet', 'media'],
        defaultData: {
          label: 'S3 Bucket',
          subLabel: 'Object Storage',
          color: '#d97706',
        },
      },
      {
        id: 'externalApi',
        type: 'externalApi',
        title: 'Third-Party API',
        subtitle: 'Stripe / Webhook',
        Icon: CreditCard,
        family: 'neutral',
        keywords: ['stripe', 'twilio', 'webhook', 'external', 'saas', 'oauth'],
        defaultData: {
          label: 'External API',
          subLabel: 'Stripe / Webhook',
          color: '#64748b',
        },
      },
    ],
  },
  {
    category: 'Layout & Annotations',
    items: [
      {
        id: 'boundary-vpc',
        type: 'boundary',
        title: 'VPC / Region Box',
        subtitle: 'Resizable Zone',
        Icon: Box,
        family: 'neutral',
        keywords: ['vpc', 'region', 'aws', 'subnet', 'group', 'zone', 'container'],
        defaultData: {
          label: 'Production VPC · us-east-1',
          subLabel: '10.0.0.0/16 · Private Network',
          color: '#64748b',
          width: 480,
          height: 340,
        },
      },
      {
        id: 'boundary-cluster',
        type: 'boundary',
        title: 'Cluster / AZ Zone',
        subtitle: 'K8s / Availability Zone',
        Icon: Workflow,
        family: 'blue',
        keywords: ['kubernetes', 'k8s', 'cluster', 'az', 'namespace'],
        defaultData: {
          label: 'K8s Worker Cluster',
          subLabel: 'Auto-Scaling Group',
          color: '#3b82f6',
          width: 360,
          height: 260,
        },
      },
      {
        id: 'note',
        type: 'note',
        title: 'Add Text Annotation',
        subtitle: 'Architecture Note',
        Icon: StickyNote,
        family: 'neutral',
        keywords: ['note', 'comment', 'text', 'sla', 'spec', 'annotation', 'sticky'],
        defaultData: {
          label: 'Design Note',
          subLabel: 'Target SLA: 99.99% · P99 < 45ms',
          color: '#64748b',
          width: 200,
        },
      },
    ],
  },
];

const TYPE_META = {
  client: {
    roleLabel: 'CLIENT',
    Icon: MonitorSmartphone,
    family: 'sky',
    canCrash: false,
    hasLoad: false,
  },
  cdn: {
    roleLabel: 'EDGE CDN',
    Icon: Cloud,
    family: 'sky',
    canCrash: true,
    hasLoad: false,
    hasCacheHit: true,
  },
  security: {
    roleLabel: 'SECURITY',
    Icon: ShieldCheck,
    family: 'rose',
    canCrash: true,
    hasLoad: false,
  },
  loadBalancer: {
    roleLabel: 'LOAD BALANCER',
    Icon: Network,
    family: 'emerald',
    canCrash: true,
    hasLoad: false,
    isBalancer: true,
  },
  apiGateway: {
    roleLabel: 'API GATEWAY',
    Icon: ArrowRightLeft,
    family: 'emerald',
    canCrash: true,
    hasLoad: false,
    isBalancer: true,
  },
  proxy: {
    roleLabel: 'PROXY',
    Icon: ArrowRightLeft,
    family: 'emerald',
    canCrash: true,
    hasLoad: false,
    isCircular: true,
  },
  server: {
    roleLabel: 'SERVER',
    Icon: Server,
    family: 'blue',
    canCrash: true,
    hasLoad: true,
    hasSpecs: true,
  },
  service: {
    roleLabel: 'SERVICE',
    Icon: Blocks,
    family: 'violet',
    canCrash: true,
    hasLoad: true,
  },
  serverless: {
    roleLabel: 'SERVERLESS',
    Icon: Zap,
    family: 'sky',
    canCrash: true,
    hasLoad: true,
  },
  worker: {
    roleLabel: 'WORKER',
    Icon: Settings,
    family: 'violet',
    canCrash: true,
    hasLoad: true,
  },
  aiAgent: {
    roleLabel: 'AI AGENT',
    Icon: Bot,
    family: 'indigo',
    canCrash: true,
    hasLoad: true,
  },
  llm: {
    roleLabel: 'LLM GPU',
    Icon: Brain,
    family: 'violet',
    canCrash: true,
    hasLoad: true,
  },
  vectorDb: {
    roleLabel: 'VECTOR DB',
    Icon: Database,
    family: 'indigo',
    canCrash: true,
    hasLoad: false,
  },
  leaderDb: {
    roleLabel: 'PRIMARY DB',
    Icon: Database,
    family: 'amber',
    canCrash: true,
    hasLoad: false,
    badge: 'PRIMARY',
  },
  replicaDb: {
    roleLabel: 'REPLICA DB',
    Icon: Database,
    family: 'violet',
    canCrash: true,
    hasLoad: false,
    hasLag: true,
    badge: 'REPLICA',
  },
  db: {
    roleLabel: 'DATABASE',
    Icon: Database,
    family: 'amber',
    canCrash: true,
    hasLoad: false,
  },
  database: {
    roleLabel: 'DATABASE',
    Icon: Database,
    family: 'amber',
    canCrash: true,
    hasLoad: false,
  },
  cache: {
    roleLabel: 'CACHE',
    Icon: HardDrive,
    family: 'indigo',
    canCrash: true,
    hasLoad: false,
    hasCacheHit: true,
  },
  queue: {
    roleLabel: 'EVENT STREAM',
    Icon: Radio,
    family: 'emerald',
    canCrash: true,
    hasLoad: false,
  },
  storage: {
    roleLabel: 'OBJECT STORE',
    Icon: Cloud,
    family: 'amber',
    canCrash: true,
    hasLoad: false,
  },
  externalApi: {
    roleLabel: 'EXTERNAL API',
    Icon: CreditCard,
    family: 'neutral',
    canCrash: true,
    hasLoad: false,
  },
  boundary: {
    roleLabel: 'BOUNDARY',
    Icon: Box,
    family: 'neutral',
    canCrash: false,
    hasLoad: false,
    isResizable: true,
    isBoundary: true,
  },
  note: {
    roleLabel: 'NOTE',
    Icon: StickyNote,
    family: 'neutral',
    canCrash: false,
    hasLoad: false,
    isResizable: true,
    isNote: true,
  },
};

export function getComponentVisualMeta(type, data = {}) {
  if (type === 'server' && data?.role === 'dns') {
    return {
      ...TYPE_META.server,
      roleLabel: 'DNS',
      Icon: Globe,
    };
  }
  return (
    TYPE_META[type] || {
      roleLabel: String(type || 'NODE').toUpperCase(),
      Icon: Server,
      family: 'blue',
      canCrash: true,
      hasLoad: false,
    }
  );
}

export const FLAT_CATALOG_ITEMS = WHITEBOARD_CATALOG.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    category: group.category,
  }))
);

const NEXT_SUGGESTIONS_BY_TYPE = {
  client: ['loadBalancer', 'apiGateway', 'cdn', 'server', 'aiAgent'],
  cdn: ['loadBalancer', 'apiGateway', 'storage', 'server'],
  security: ['loadBalancer', 'apiGateway', 'server', 'service'],
  loadBalancer: ['server', 'service', 'serverless', 'aiAgent'],
  apiGateway: ['service', 'server', 'aiAgent', 'cache', 'security'],
  proxy: ['service', 'server', 'cache', 'leaderDb'],
  server: ['leaderDb', 'cache', 'queue', 'service', 'storage'],
  service: ['leaderDb', 'cache', 'queue', 'service', 'externalApi'],
  serverless: ['db', 'cache', 'queue', 'storage', 'externalApi'],
  worker: ['leaderDb', 'db', 'storage', 'externalApi', 'cache'],
  aiAgent: ['llm', 'vectorDb', 'cache', 'service', 'aiAgent'],
  llm: ['cache', 'vectorDb', 'db'],
  vectorDb: ['storage', 'llm'],
  leaderDb: ['replicaDb', 'queue', 'storage'],
  replicaDb: ['cache'],
  db: ['queue', 'cache', 'storage'],
  database: ['queue', 'cache', 'storage'],
  cache: ['leaderDb', 'db'],
  queue: ['worker', 'service', 'serverless', 'storage'],
  storage: ['worker', 'cdn'],
  externalApi: ['queue', 'worker'],
};

const DEFAULT_STARTER_SUGGESTIONS = [
  'client',
  'loadBalancer',
  'server',
  'service',
  'leaderDb',
  'cache',
  'queue',
  'aiAgent',
];

export function getSuggestedCatalogItems(sourceType = null) {
  const ids = (sourceType && NEXT_SUGGESTIONS_BY_TYPE[sourceType]) || DEFAULT_STARTER_SUGGESTIONS;
  const byId = new Map(FLAT_CATALOG_ITEMS.map((it) => [it.id, it]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

export function inferSmartEdgeDefaults(sourceNode, targetType, targetData = {}) {
  const sType = sourceNode?.type || '';
  const fallbackColor = sourceNode?.data?.color || '#3b82f6';

  if (sType === 'client') {
    return { label: 'HTTPS', color: '#0ea5e9', lineStyle: 'solid' };
  }
  if (sType === 'leaderDb' && targetType === 'replicaDb') {
    return { label: 'WAL Sync', color: '#8b5cf6', lineStyle: 'dashed' };
  }
  if ((sType === 'leaderDb' || sType === 'db') && targetType === 'queue') {
    return { label: 'CDC Stream', color: '#10b981', lineStyle: 'dashed' };
  }
  if (targetType === 'cache' || targetType === 'cdn') {
    return { label: 'GET key', color: '#6366f1', lineStyle: 'solid' };
  }
  if (targetType === 'leaderDb' || targetType === 'db' || targetType === 'database') {
    return { label: 'SQL Query', color: '#d97706', lineStyle: 'solid' };
  }
  if (targetType === 'replicaDb') {
    return { label: 'SQL Read', color: '#8b5cf6', lineStyle: 'solid' };
  }
  if (targetType === 'vectorDb') {
    return { label: 'Top-K Search', color: '#6366f1', lineStyle: 'solid' };
  }
  if (targetType === 'llm') {
    return { label: 'Prompt', color: '#8b5cf6', lineStyle: 'solid' };
  }
  if (targetType === 'queue') {
    return { label: 'Emit Event', color: '#10b981', lineStyle: 'dashed' };
  }
  if (sType === 'queue') {
    return { label: 'Consume', color: targetData?.color || '#8b5cf6', lineStyle: 'dashed' };
  }
  if (targetType === 'storage') {
    return { label: 'PUT Object', color: '#d97706', lineStyle: 'solid' };
  }
  if (targetType === 'service' && (sType === 'service' || sType === 'apiGateway')) {
    return { label: 'gRPC', color: '#10b981', lineStyle: 'solid' };
  }
  if (sType === 'loadBalancer' || sType === 'apiGateway' || sType === 'proxy') {
    return { label: 'Forward', color: '#10b981', lineStyle: 'solid' };
  }
  return {
    label: '',
    color: fallbackColor,
    lineStyle: 'solid',
  };
}

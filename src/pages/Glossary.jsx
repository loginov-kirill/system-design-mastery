import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, Search, Filter, ArrowUpRight, ChevronDown, ChevronUp, 
  HelpCircle, Sparkles, Network, Layers, ShieldCheck, Database, 
  KeyRound, RefreshCw, Cpu
} from 'lucide-react';

const categories = [
  'All',
  'Networking & DNS',
  'Scaling & Compute',
  'Data & Storage',
  'Caching & Performance',
  'Messaging & Integration',
  'Security & Auth',
  'Advanced Distributed Systems',
  'AI Engineering'
];

const glossaryTerms = [
  {
    category: 'Networking & DNS',
    term: 'DNS (Domain Name System)',
    definition: 'A hierarchical and decentralized naming system that translates human-readable domain names (like google.com) into machine-readable IP addresses (like 142.250.190.46).',
    details: 'Acts as the "phonebook of the Internet". When you enter a URL, a client queries DNS Resolver, Root Server, TLD Server, and Authoritative Name Servers in sequence to resolve the domain. Key record types include A (IPv4), AAAA (IPv6), CNAME (alias), and MX (mail server). DNS responses are cached extensively to minimize lookup latency.',
    lab: '/learn/dns',
    labName: 'DNS & Networking Lab',
    icon: <BookOpen className="w-5 h-5 text-blue-400" />
  },
  {
    category: 'Networking & DNS',
    term: 'Client-Server Model',
    definition: 'A distributed application structure that partitions tasks or workloads between service providers (servers) and service requesters (clients).',
    details: 'Clients (such as web browsers or mobile apps) initiate communication sessions by sending requests for resources or services. Servers wait for incoming requests, process them, and respond with payload data (e.g., HTML, JSON). This is the fundamental request-response loop upon which modern web applications are built.',
    lab: '/learn/client-server',
    labName: 'Client-Server Lab',
    icon: <BookOpen className="w-5 h-5 text-blue-400" />
  },
  {
    category: 'Scaling & Compute',
    term: 'Horizontal vs Vertical Scaling',
    definition: 'Vertical scaling (Scaling Up) means adding more hardware power (CPU, RAM, Storage) to a single machine. Horizontal scaling (Scaling Out) means adding more physical or virtual server instances to your cluster.',
    details: 'Vertical scaling is simple and requires no architectural changes, but has a hard physical hardware limit and creates a single point of failure (SPOF). Horizontal scaling allows for theoretical infinite scale and high availability, but requires load balancers, distributed databases, and stateless application designs.',
    lab: '/learn/scaling',
    labName: 'Scaling Lab',
    icon: <Cpu className="w-5 h-5 text-cyan-400" />
  },
  {
    category: 'Scaling & Compute',
    term: 'Load Balancer',
    definition: 'A crucial routing component that acts as a traffic cop, distributing incoming client network requests across a pool of healthy backend servers.',
    details: 'Load balancers operate at Layer 4 (Transport: TCP/UDP) or Layer 7 (Application: HTTP/HTTPS). They prevent single servers from becoming bottlenecks, ensure high availability by removing crashed instances via regular health checks, and execute distribution policies like Round Robin, Least Connections, or IP Hashing.',
    lab: '/learn/load-balancing',
    labName: 'Load Balancing Lab',
    icon: <Cpu className="w-5 h-5 text-cyan-400" />
  },
  {
    category: 'Scaling & Compute',
    term: 'Reverse Proxy',
    definition: 'An intermediary proxy server positioned in front of private backend servers to direct client requests and return server responses.',
    details: 'Unlike a forward proxy (which hides client identities), a reverse proxy protects the backend infrastructure by masking server IPs. It serves as a centralized gateway for SSL/TLS termination, compression, caching static content, security mitigation (WAF), and simple load balancing.',
    lab: '/learn/reverse-proxies',
    labName: 'Reverse Proxy Lab',
    icon: <Cpu className="w-5 h-5 text-cyan-400" />
  },
  {
    category: 'Scaling & Compute',
    term: 'API Gateway',
    definition: 'A specialized reverse proxy acting as a single entry point for all client requests, which then routes, aggregates, and controls traffic to microservices.',
    details: 'A critical layer in microservices that handles cross-cutting operational concerns so microservices do not have to. Examples include rate limiting, authentication/authorization checks (JWT/OAuth), logging, metrics collecting, request/response rewriting, and protocol translation (such as REST to gRPC).',
    lab: '/learn/api-gateway',
    labName: 'API Gateway Lab',
    icon: <Cpu className="w-5 h-5 text-cyan-400" />
  },
  {
    category: 'Data & Storage',
    term: 'SQL vs NoSQL Databases',
    definition: 'SQL databases are relational databases that structure data into tables with predefined schemas. NoSQL databases are non-relational systems utilizing flexible formats like Documents, Key-Value, Columns, or Graphs.',
    details: 'SQL databases (e.g., PostgreSQL, MySQL) enforce structural consistency, utilize SQL query languages, and guarantee strict ACID compliance, making them perfect for financial records. NoSQL databases (e.g., MongoDB, Cassandra, Redis) support rapid schema iteration, high-velocity writes, and scale horizontally by default by relaxing relational constraints.',
    lab: '/learn/databases',
    labName: 'SQL vs NoSQL Lab',
    icon: <Database className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'Data & Storage',
    term: 'B-Tree Indexing',
    definition: 'A self-balancing, disk-optimized tree search structure designed to accelerate data retrieval speeds inside databases.',
    details: 'Unlike simple binary search trees, a B-Tree (and its database variant, the B+ Tree) allows nodes to have hundreds or thousands of child pointers. This high fan-out keeps the tree incredibly shallow (usually 3 to 4 levels high even for millions of records), reducing expensive physical disk read operations (I/O) to a minimum.',
    lab: '/learn/b-tree',
    labName: 'B-Tree Indexing Lab',
    icon: <Database className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'Data & Storage',
    term: 'ACID Properties',
    definition: 'A set of fundamental properties that guarantee database transactions are processed reliably, even in the event of crashes or concurrency conflicts.',
    details: '1. Atomicity: "All or nothing" execution. 2. Consistency: Validates schema rules and database constraints before and after execution. 3. Isolation: Keeps concurrent transactions from interfering with each other (simulated via levels like Read Committed or Serializable). 4. Durability: Guarantees committed transaction records survive hardware crashes or power losses.',
    lab: '/learn/acid',
    labName: 'ACID Transactions Lab',
    icon: <Database className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'Data & Storage',
    term: 'CAP Theorem',
    definition: 'A distributed systems principle stating that a shared-data system can simultaneously guarantee at most two of three properties: Consistency, Availability, and Partition Tolerance.',
    details: 'Since physical networks will eventually suffer message loss or network partitions (P), a distributed system MUST choose between: 1. Consistency (C): Rejecting reads/writes until replication catches up, prioritizing accurate data (CP system). 2. Availability (A): Allowing reads/writes instantly, returning stale data from isolated partitions (AP system).',
    lab: '/learn/cap-theorem',
    labName: 'CAP Theorem Lab',
    icon: <Database className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'Data & Storage',
    term: 'Database Replication',
    definition: 'The process of sharing and synchronizing copies of a database across multiple physical servers (nodes) to increase reliability and read capacity.',
    details: 'Typically structured in a Leader-Follower setup. Writes go to the Leader database, which replicates changes to Follower replicas. Sync replication guarantees no data loss but blocks writes. Async replication is fast but causes "replication lag". Followers can be promoted to Leader (failover) if the primary leader crashes.',
    lab: '/learn/replication',
    labName: 'Replication Lab',
    icon: <Database className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'Data & Storage',
    term: 'Database Sharding',
    definition: 'A horizontal database scaling strategy that distributes segments of data (shards) across separate physical database machines.',
    details: 'Unlike vertical scaling, sharding divides tables into rows based on a designated Shard Key (e.g., User ID). Standard models include Range-based, Hash-based, and Directory-based. While it scales write capacity, it adds architectural complexity: cross-shard joins are impossible, and querying across shards requires scatter-gather architectures.',
    lab: '/learn/sharding',
    labName: 'Sharding Lab',
    icon: <Database className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'Caching & Performance',
    term: 'Caching Strategies',
    definition: 'Temporary high-speed in-memory storage (e.g., Redis, Memcached) placed in front of slow disk databases to accelerate response speeds.',
    details: '1. Cache-Aside: Application reads from cache first; on a miss, reads from DB and writes back to cache. 2. Write-Through: Application writes to cache, which updates the DB synchronously before completing. 3. Write-Back (Write-Behind): Application writes to cache instantly; a background scheduler aggregates modifications and writes them to the DB asynchronously, unlocking extreme write speeds.',
    lab: '/learn/caching',
    labName: 'Caching Lab',
    icon: <Sparkles className="w-5 h-5 text-yellow-400" />
  },
  {
    category: 'Caching & Performance',
    term: 'Content Delivery Network (CDN)',
    definition: 'A global network of proxy edge servers designed to cache and serve heavy assets (images, static files, API responses) closer to users.',
    details: 'Saves round-trip request times by hosting content at Edge Points of Presence (PoPs) worldwide. When a user requests an asset, Anycast routing directs them to the geographically closest Edge server. If the Edge has the file cached (Cache Hit), it serves it instantly; on a Cache Miss, it fetches it from the Origin backend server and caches it.',
    lab: '/learn/cdn',
    labName: 'CDN Lab',
    icon: <Sparkles className="w-5 h-5 text-yellow-400" />
  },
  {
    category: 'Messaging & Integration',
    term: 'Message Queue',
    definition: 'An asynchronous messaging system that stores data packets (messages) inside queues, enabling decoupled point-to-point communication between services.',
    details: 'In a message queue (e.g., RabbitMQ), a producer publishes messages directly to a queue, where they buffer safely during heavy traffic spikes. Competing consumers pull messages to process them sequentially. If message handling fails repeatedly, the message is routed to a Dead Letter Queue (DLQ) to prevent service halts.',
    lab: '/learn/message-queues',
    labName: 'Message Queues Lab',
    icon: <Layers className="w-5 h-5 text-emerald-400" />
  },
  {
    category: 'Messaging & Integration',
    term: 'Publish-Subscribe (Pub/Sub)',
    definition: 'An event broadcast communication paradigm where publishers send messages to topics without declaring specific target recipients (subscribers).',
    details: 'Enables "one-to-many" (fan-out) communication. Publishers push messages to a topic, and the message broker (e.g., Apache Kafka, Google Cloud Pub/Sub) automatically delivers a duplicate copy of the event message to ALL consumer groups subscribed to that topic in parallel, ensuring loose service integration.',
    lab: '/learn/pub-sub',
    labName: 'Pub/Sub Lab',
    icon: <Layers className="w-5 h-5 text-emerald-400" />
  },
  {
    category: 'Messaging & Integration',
    term: 'Event-Driven Architecture',
    definition: 'An asynchronous microservice design pattern where services communicate and coordinate state updates exclusively by producing and consuming event streams.',
    details: 'Typically uses an immutable Event Store Log that archives every state change as a sequential event stream. It pairs with Command Query Responsibility Segregation (CQRS), dividing operations into write commands and optimized read query models. System states can be entirely reconstructed (replayed) by reading logs from beginning to end.',
    lab: '/learn/event-driven',
    labName: 'Event-Driven Lab',
    icon: <Layers className="w-5 h-5 text-emerald-400" />
  },
  {
    category: 'Advanced Distributed Systems',
    term: 'Rate Limiting',
    definition: 'A fundamental security restriction that throttles the number of actions or API calls a user/client can trigger in a specific period of time.',
    details: 'Protects backend servers from outages caused by brute force, scrapers, API abuse, and DDoS attacks. One of the most popular implementations is the Token Bucket Algorithm, where a bucket of set capacity continuously refills with tokens at a steady rate. Requests cost a token; if the bucket is empty, requests are dropped (HTTP 429 Too Many Requests).',
    lab: '/learn/rate-limiting',
    labName: 'Rate Limiting Lab',
    icon: <Network className="w-5 h-5 text-rose-400" />
  },
  {
    category: 'Advanced Distributed Systems',
    term: 'Consistent Hashing',
    definition: 'An advanced hashing algorithm that limits data rebalancing in distributed cache clusters when cluster size changes.',
    details: 'Standard hash keys (hash(key) % N) shatter entirely when a cache node fails or a new server is added (N changes), forcing all cache items to map to different servers, triggering total backend cache-miss storms. Consistent Hashing places nodes and cache keys on a virtual 360-degree ring. Keys map to the closest node clockwise, ensuring that when nodes are added or removed, only a small fraction of keys (1/N) are re-cached.',
    lab: '/learn/consistent-hashing',
    labName: 'Consistent Hashing Lab',
    icon: <Network className="w-5 h-5 text-rose-400" />
  },
  {
    category: 'Advanced Distributed Systems',
    term: 'Distributed Locking',
    definition: 'A distributed synchronization technique that guarantees mutual exclusion for shared resources across independent server processes.',
    details: 'Standard computer locks or mutexes are local to a single server. In horizontal microservices, multiple servers must not update the exact same data simultaneously (preventing race conditions). Distributed locks use centralized datastores with consensus mechanisms (like Redis Redlock or ZooKeeper ephemeral nodes) to coordinate globally unique lock ownership.',
    lab: '/learn/distributed-locking',
    labName: 'Distributed Locking Lab',
    icon: <Network className="w-5 h-5 text-rose-400" />
  },
  {
    category: 'Security & Auth',
    term: 'JSON Web Token (JWT)',
    definition: 'A compact, URL-safe container format (RFC 7519) that holds cryptographically signed JSON data for secure authentication.',
    details: 'Consists of three parts separated by dots: Header (crypto algorithm info), Payload (user ID, permissions, expiration date), and Signature (crytographically verifies token integrity). JWTs are cryptographically validated statelessly on any server without hitting an authentication database, accelerating system throughput.',
    lab: '/learn/jwt',
    labName: 'JWT Lab',
    icon: <ShieldCheck className="w-5 h-5 text-teal-400" />
  },
  {
    category: 'Security & Auth',
    term: 'OAuth 2.0',
    definition: 'An industry-standard authorization framework that enables third-party applications to obtain limited access to user accounts without sharing passwords.',
    details: 'Based on issuing access tokens (e.g., JWTs) to clients via cryptographic approval flows. Core concepts include Grant Types (Authorization Code, Client Credentials, Refresh Tokens) and standard protocol roles: Client App, Resource Owner (User), Authorization Server (Identity provider), and Resource Server (protected API).',
    lab: '/learn/oauth',
    labName: 'OAuth 2.0 Lab',
    icon: <ShieldCheck className="w-5 h-5 text-teal-400" />
  },
  {
    category: 'Security & Auth',
    term: 'TLS (Transport Layer Security)',
    definition: 'A cryptographic security protocol (evolving from SSL) that encrypts and authenticates data transmitted over network connections (HTTPS).',
    details: 'Begins with the TLS Handshake: 1. Server sends its Digital Certificate to authenticate its identity. 2. Client uses asymmetric public key cryptography to exchange seed numbers. 3. Both parties generate identical "Symmetric Session Keys" to encrypt all subsequent communication packets (AES-GCM), safeguarding data from packet eavesdropping.',
    lab: '/learn/tls',
    labName: 'TLS Handshake Lab',
    icon: <ShieldCheck className="w-5 h-5 text-teal-400" />
  },
  {
    category: 'Security & Auth',
    term: 'CI/CD Pipeline',
    definition: 'An automated dev workflow representing Continuous Integration and Continuous Deployment that automatically compiles, tests, and deploys applications.',
    details: 'Provides a safety barrier for active development teams. Integration scripts (CI) automatically execute compilers, linters, and unit/integration tests on every single pull request to capture bugs. Continuous Delivery (CD) builds successful code revisions into immutable container artifacts, deploying them to sandbox or production environments smoothly.',
    lab: '/learn/ci-cd',
    labName: 'CI/CD Lab',
    icon: <RefreshCw className="w-5 h-5 text-fuchsia-400" />
  },
  {
    category: 'Advanced Distributed Systems',
    term: 'Single Point of Failure (SPOF)',
    definition: 'Any core component inside an application topology that, if it fails, brings the entire system down.',
    details: 'Eliminating SPOFs is the primary objective of high-availability system designs. Avoid SPOFs by: 1. Deploying multiple server instances behind Load Balancers. 2. Utilizing Leader-Follower Database replication to keep failover databases ready. 3. Isolating data center regions to withstand localized power grid or weather anomalies.',
    lab: '/learn/challenge-spof',
    labName: 'Fix the SPOF Challenge',
    icon: <Network className="w-5 h-5 text-red-500" />
  },
  {
    category: 'AI Engineering',
    term: 'Retrieval-Augmented Generation (RAG)',
    definition: 'An architectural pattern that enriches LLM queries with context retrieved from external vector datastores to reduce hallucinations.',
    details: 'Because LLMs are static and have token length limits, RAG dynamically retrieves only the most relevant document chunks based on semantic similarity search, injecting them into the system prompt. This guides the LLM to write precise, grounded responses verified by actual company files.',
    lab: '/learn/rag-pipeline',
    labName: 'RAG Pipeline Lab',
    icon: <BookOpen className="w-5 h-5 text-cyan-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Semantic Vector Caching',
    definition: 'A caching mechanism that maps natural language queries to high-dimensional embedding coordinates to determine semantic equivalence.',
    details: 'Unlike traditional key-value caches that require exact string matches (e.g., "what is cache" != "explain caches"), semantic caches evaluate the Cosine Distance between query vectors. If two queries share a similarity score above a set threshold, the cache returns the prior LLM response instantly, bypassing expensive upstream inference.',
    lab: '/learn/ai-gateway',
    labName: 'AI Gateway Lab',
    icon: <BookOpen className="w-5 h-5 text-emerald-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Agentic Workflows (ReAct)',
    definition: 'An autonomous execution loop combining Reasoning (Thought) and Acting (Tool Calling) to solve complex, non-linear instructions.',
    details: 'Based on the Synergizing Reasoning and Acting (ReAct) paradigm, agents split a complex request into a loop of discrete tasks. The LLM generates a Thought, elects an Action (e.g., executing a database query or invoking stock calculators), reviews the Tool Observation, and continues this iterative loop until a Final Answer is solved.',
    lab: '/learn/agent-react',
    labName: 'Agentic ReAct Lab',
    icon: <BookOpen className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Hybrid Search (Lexical + Vector)',
    definition: 'An enterprise search methodology that combines lexical keyword BM25 retrieval and vector embeddings similarity retrieval.',
    details: 'Keyword search guarantees exact terminology matches (e.g., version codes like "v1.2.0"), while dense vector search captures conceptual meaning. The retrieved candidates are merged using Reciprocal Rank Fusion (RRF) and ordered by a Cross-Encoder Reranker model, guaranteeing optimal context quality for RAG prompts.',
    lab: '/learn/hybrid-search',
    labName: 'Hybrid Search Lab',
    icon: <BookOpen className="w-5 h-5 text-pink-400" />
  },
  {
    category: 'AI Engineering',
    term: 'LLM Safety Guardrails (Input & Output)',
    definition: 'An alignment and safety architecture consisting of Input and Output middleware validators protecting LLM execution.',
    details: 'Input Guardrails validate prompts to intercept and reject Jailbreak injections, toxic instructions, and Personally Identifiable Information (PII) leaks. Output Guardrails validate responses to prevent hallucinations, check for bias, and guarantee format adherence (such as checking if output is valid JSON schemas) before returning records to clients.',
    lab: '/learn/ai-guardrails',
    labName: 'AI Guardrails Lab',
    icon: <BookOpen className="w-5 h-5 text-blue-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Mixture of Experts (MoE)',
    definition: 'An LLM architecture that partitions parameters into specialized Expert sub-networks, activating only a subset for each query.',
    details: 'Instead of computing a full model forward pass (activating trillions of weights), a Gating Router predicts which specialized sub-networks (Experts like coding, mathematics, or translation) are most suitable for the input tokens. This introduces "sparse activation," delivering massive model performance at a fraction of the hardware compute cost.',
    lab: '/learn/moe-routing',
    labName: 'MoE Routing Lab',
    icon: <BookOpen className="w-5 h-5 text-emerald-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Speculative Decoding',
    definition: 'An inference optimization practice that accelerates LLM token generation speed through draft-and-parallel-verify loops.',
    details: 'Auto-regressive LLM token generation is slow because it is memory-bandwidth bound, processing one token at a time. Speculative Decoding addresses this by having an extremely small, fast Draft Model draft a batch of candidate tokens, and then a large Target Model verifies the whole batch simultaneously in a single, parallelized forward pass, triggering 3x to 4x throughput gains.',
    lab: '/learn/speculative-decoding',
    labName: 'Speculative Decoding Lab',
    icon: <BookOpen className="w-5 h-5 text-yellow-400" />
  },
  {
    category: 'AI Engineering',
    term: 'LoRA (Low-Rank Adaptation)',
    definition: 'A parameter-efficient fine-tuning (PEFT) methodology that freezes base weights and trains lightweight rank decomposition matrices.',
    details: 'Full LLM fine-tuning is slow and computationally heavy. LoRA locks the original weight matrix W0, and injects two trainable low-rank matrices A and B (e.g., Rank r=8). Training only updates these lightweight adapters (reducing parameter updates by 99.9%), saving massive compute and GPU memory while retaining high-fidelity task adaptation.',
    lab: '/learn/lora-peft',
    labName: 'LoRA PEFT Lab',
    icon: <BookOpen className="w-5 h-5 text-pink-400" />
  },
  {
    category: 'AI Engineering',
    term: 'GraphRAG',
    definition: 'A knowledge-graph grounded retrieval architecture that maps unstructured texts to structured entities and relationship indices.',
    details: 'Traditional RAG is blind to holistic connections across document corpuses because it reads disconnected, localized text chunks. GraphRAG extracts entities (Nodes) and relations (Edges), creating structured Knowledge Graph networks. At query time, it traverses graph nodes and compiles community summary clusters, feeding the LLM with structured macro-level global context.',
    lab: '/learn/graph-rag',
    labName: 'GraphRAG Lab',
    icon: <BookOpen className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Chain of Thought (CoT)',
    definition: 'A prompting methodology that guides LLMs to output step-by-step intermediate logical reasoning prior to formulating answers.',
    details: 'By decomposing a complex logical, math, or translation task into sequential, discrete steps ("thinking out loud"), CoT dramatically boosts logical deduction accuracy. When paired with Self-Consistency (CoT-SC), the system triggers multiple reasoning paths in parallel and resolves outcomes using a Majority Vote consensus, automatically filtering out logic anomalies or hallucinated pathways.',
    lab: '/learn/reasoning-paths',
    labName: 'Reasoning Paths Lab',
    icon: <BookOpen className="w-5 h-5 text-cyan-400" />
  },
  {
    category: 'AI Engineering',
    term: 'DPO (Direct Preference Optimization)',
    definition: 'A post-training reinforcement learning methodology that aligns LLM behaviors with human or AI safety and compliance preferences.',
    details: 'Traditional RLHF relies on training an independent reward model and executing unstable PPO policy updates. DPO mathematically bypasses the separate reward model, updating the policy model directly by evaluating the log-likelihood of preferred (chosen) versus unaligned (rejected) response pairs, guaranteeing perfect safety, alignment, and formatting compliance.',
    lab: '/learn/dpo-alignment',
    labName: 'DPO Alignment Lab',
    icon: <BookOpen className="w-5 h-5 text-pink-400" />
  },
  {
    category: 'AI Engineering',
    term: 'HNSW (Hierarchical Navigable Small World)',
    definition: 'An approximate nearest neighbor (ANN) vector graph index designed to optimize high-dimensional similarity searches.',
    details: 'Unlike linear brute-force database scans that check every vector in the index (O(N) complexity), HNSW structures coordinates into a multi-layered skip-graph. Search begins on sparse upper layers for coarse hops, dropping down sequentially into dense lower layers to locate nearest neighbor vectors in logarithmic time (O(log N) complexity), cutting lookups from milliseconds to microseconds.',
    lab: '/learn/vector-indexing',
    labName: 'HNSW Vector Indexing Lab',
    icon: <BookOpen className="w-5 h-5 text-yellow-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Agent Swarm Orchestration',
    definition: 'An agentic design pattern that structures multiple specialized AI agents into a coordinated, cooperative worker pool managed by a central Supervisor Agent.',
    details: 'Unlike linear single-agent workflows that struggle with broad objectives, Swarm Orchestration splits massive tasks into modular sub-tasks (e.g., separate researcher, draft writer, and quality auditor agents). Coordinated by a master Supervisor, agents collaborate, performing structured sequential or parallel handoffs, ensuring high-fidelity outputs verified by multi-agent checks.',
    lab: '/learn/agent-swarm',
    labName: 'Agent Swarm Lab',
    icon: <BookOpen className="w-5 h-5 text-emerald-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Structured Outputs',
    definition: 'An inference constraint practice that forces token generation to strictly match target JSON Schemas or regex boundaries.',
    details: 'Raw LLM generation of JSON is prone to syntactic errors, unclosed brackets, or conversational padding that crashes downstream databases. Structured Outputs compiles schemas into a state machine regex, and token-by-token during inference, overlays negative-infinity logit biases on any tokens violating the schema, guaranteeing 100% valid parsing compliance in production.',
    lab: '/learn/structured-outputs',
    labName: 'Structured Outputs Lab',
    icon: <BookOpen className="w-5 h-5 text-pink-400" />
  },
  {
    category: 'AI Engineering',
    term: 'LLM-as-a-Judge',
    definition: 'An automated evaluation practice (such as G-Eval) that employs a larger, highly aligned foundation model to score candidate generations.',
    details: 'Unlike static evaluation metrics (such as BLEU or ROUGE) that are blind to semantic meaning, LLM-as-a-Judge designs custom scoring rubrics (evaluating criteria like Factual Consistency, Relevance, and Toxicity) and uses an evaluator LLM to systematically score, cross-verify, and output audit logs of production model performance.',
    lab: '/learn/llm-judge',
    labName: 'LLM-as-a-Judge Lab',
    icon: <BookOpen className="w-5 h-5 text-purple-400" />
  },
  {
    category: 'AI Engineering',
    term: 'DSPy',
    definition: 'A programming framework that replaces brittle manual prompt engineering with compiled, declarative prompt optimization pipelines.',
    details: 'Instead of manually editing strings, DSPy treats prompts like code parameters. A Teleprompter Compiler (e.g., BootstrapFewShot) automatically evaluates candidate instructions and compiles optimal few-shot examples against a training dataset and metric, boosting model accuracy and format consistency programmatically.',
    lab: '/learn/dspy-optimizer',
    labName: 'DSPy Optimizer Lab',
    icon: <BookOpen className="w-5 h-5 text-yellow-400" />
  },
  {
    category: 'AI Engineering',
    term: 'Agentic Reflexion',
    definition: 'An autonomous error-repair design pattern where AI systems run draft scripts against execution compilers and iteratively correct errors based on feedback.',
    details: 'Complex code generation or structured extractions often fail on the first attempt due to syntax slips or logical bugs. Self-Correction establishes an automated feedback loop. If a compiler or test suite fails, the agent captures the traceback exceptions and feeds them back to the LLM (Reflexion), triggering automated self-repair loops until all validation tests pass successfully.',
    lab: '/learn/self-correction',
    labName: 'Agentic Self-Correction Lab',
    icon: <BookOpen className="w-5 h-5 text-purple-400" />
  }
];

export default function Glossary() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedTerm, setExpandedTerm] = useState(null);

  // Search and filter logic
  const filteredTerms = useMemo(() => {
    return glossaryTerms.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const cleanQuery = searchQuery.trim().toLowerCase();

      if (!cleanQuery) return matchesCategory;

      const matchesTerm = item.term.toLowerCase().includes(cleanQuery);
      const matchesDefinition = item.definition.toLowerCase().includes(cleanQuery);
      const matchesDetails = item.details.toLowerCase().includes(cleanQuery);
      const matchesCat = item.category.toLowerCase().includes(cleanQuery);

      return matchesCategory && (matchesTerm || matchesDefinition || matchesDetails || matchesCat);
    });
  }, [searchQuery, selectedCategory]);

  const toggleExpand = (termName) => {
    if (expandedTerm === termName) {
      setExpandedTerm(null);
    } else {
      setExpandedTerm(termName);
    }
  };

  return (
    <div className="h-full overflow-y-auto w-full bg-[#050510] relative custom-scrollbar">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />
      
      <div className="max-w-4xl mx-auto px-6 pt-24 pb-20 relative z-10">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold tracking-widest uppercase mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            System Design Glossary
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="text-3xl md:text-5xl font-black text-white tracking-tight mb-4"
          >
            Visual Dictionary of Jargon
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="text-base text-slate-400 leading-relaxed"
          >
            Master the core concepts of scalable architectures. Expand cards to see detailed breakdowns and deep-dive directly into live visual simulations.
          </motion.p>
        </div>

        {/* Filters and Search Bar */}
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-6">
          {/* Neon Search Input */}
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search glossary terms, definitions..."
              className="w-full pl-10 pr-16 py-2.5 bg-black/40 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all shadow-inner"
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

          <div className="text-slate-500 text-xs font-mono">
            {filteredTerms.length} of {glossaryTerms.length} terms shown
          </div>
        </div>

        {/* Category Pill Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 max-w-full no-scrollbar select-none">
          <Filter className="w-4 h-4 text-slate-500 shrink-0 mr-1" />
          <div className="flex gap-2 shrink-0">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide border cursor-pointer transition-all ${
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

        {/* Glossary Terms Cards Accordion */}
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredTerms.length > 0 ? (
              filteredTerms.map((item) => {
                const isExpanded = expandedTerm === item.term;
                return (
                  <motion.div
                    key={item.term}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.2 }}
                    className={`bg-[#0a0f1e]/60 border rounded-xl overflow-hidden transition-all ${
                      isExpanded ? 'border-cyan-500/40 shadow-[0_0_20px_rgba(0,255,255,0.05)]' : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Header Toggle Row */}
                    <div 
                      onClick={() => toggleExpand(item.term)}
                      className="p-5 flex items-center justify-between cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2.5 bg-black/40 rounded-lg border border-slate-800 shrink-0">
                          {item.icon}
                        </div>
                        <div>
                          <span className="text-[9px] text-cyan-500/80 font-mono font-bold uppercase tracking-widest block mb-0.5">
                            {item.category}
                          </span>
                          <h3 className="text-lg font-bold text-white tracking-tight group-hover:text-cyan-400">
                            {item.term}
                          </h3>
                        </div>
                      </div>
                      
                      <div className="text-slate-500 hover:text-white transition-colors p-1">
                        {isExpanded ? <ChevronUp className="w-5 h-5 text-cyan-400" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </div>

                    {/* Expandable Content Area */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: 'auto' }}
                          exit={{ height: 0 }}
                          transition={{ duration: 0.25, ease: 'easeInOut' }}
                          className="overflow-hidden border-t border-slate-800/60 bg-black/20"
                        >
                          <div className="p-6 space-y-4 text-sm leading-relaxed">
                            {/* Definition Box */}
                            <div>
                              <h4 className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1.5 font-mono">Definition</h4>
                              <p className="text-white text-base">
                                {item.definition}
                              </p>
                            </div>

                            {/* Detailed Explanation */}
                            <div>
                              <h4 className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1.5 font-mono">Architectural Breakdown</h4>
                              <p className="text-slate-300">
                                {item.details}
                              </p>
                            </div>

                            {/* Direct Link to Interactive Lab */}
                            <div className="pt-2 flex items-center justify-between flex-wrap gap-4 border-t border-slate-800/40">
                              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                <HelpCircle className="w-4 h-4" />
                                <span>Want to see it in action? Simulate it now!</span>
                              </div>
                              <Link
                                to={item.lab}
                                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-black bg-cyan-400 rounded-lg hover:bg-cyan-300 shadow-[0_0_10px_rgba(0,255,255,0.2)] hover:shadow-[0_0_15px_rgba(0,255,255,0.4)] transition-all shrink-0"
                              >
                                <span>{item.labName}</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-16 text-center bg-[#0a0f1e]/20 border border-dashed border-slate-800 rounded-2xl"
              >
                <p className="text-slate-500 font-mono">No matching glossary terms found for "{searchQuery}"</p>
                <button 
                  onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                  className="mt-4 text-cyan-400 hover:text-cyan-300 font-bold text-sm underline cursor-pointer"
                >
                  Reset all filters
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}

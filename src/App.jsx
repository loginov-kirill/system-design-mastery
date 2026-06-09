import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Whiteboard from './pages/Whiteboard';
const RagLab = lazy(() => import('./labs/RagLab'));
const AiGatewayLab = lazy(() => import('./labs/AiGatewayLab'));
const AgentReactLab = lazy(() => import('./labs/AgentReactLab'));
const HybridSearchLab = lazy(() => import('./labs/HybridSearchLab'));
const AiGuardrailsLab = lazy(() => import('./labs/AiGuardrailsLab'));
const MoeRoutingLab = lazy(() => import('./labs/MoeRoutingLab'));
const SpeculativeDecodingLab = lazy(() => import('./labs/SpeculativeDecodingLab'));
const LoraPeftLab = lazy(() => import('./labs/LoraPeftLab'));
const GraphRagLab = lazy(() => import('./labs/GraphRagLab'));
const ReasoningPathsLab = lazy(() => import('./labs/ReasoningPathsLab'));
const DpoAlignmentLab = lazy(() => import('./labs/DpoAlignmentLab'));
const HnswIndexLab = lazy(() => import('./labs/HnswIndexLab'));
const AgentSwarmLab = lazy(() => import('./labs/AgentSwarmLab'));
const StructuredOutputsLab = lazy(() => import('./labs/StructuredOutputsLab'));
const LlmJudgeLab = lazy(() => import('./labs/LlmJudgeLab'));
const DspyOptimizerLab = lazy(() => import('./labs/DspyOptimizerLab'));
const SelfCorrectionLab = lazy(() => import('./labs/SelfCorrectionLab'));
const LoadBalancerLab = lazy(() => import('./labs/LoadBalancerLab'));
const ReverseProxyLab = lazy(() => import('./labs/ReverseProxyLab'));
const ApiGatewayLab = lazy(() => import('./labs/ApiGatewayLab'));
const CapTheoremLab = lazy(() => import('./labs/CapTheoremLab'));
const DnsLab = lazy(() => import('./labs/DnsLab'));
const ClientServerLab = lazy(() => import('./labs/ClientServerLab'));
const MicroservicesLab = lazy(() => import('./labs/MicroservicesLab'));
const ScalingLab = lazy(() => import('./labs/ScalingLab'));
const SqlVsNoSqlLab = lazy(() => import('./labs/SqlVsNoSqlLab'));
const ChatAppLab = lazy(() => import('./labs/ChatAppLab'));
const ConsistentHashingLab = lazy(() => import('./labs/ConsistentHashingLab'));
const DistributedLockingLab = lazy(() => import('./labs/DistributedLockingLab'));
const RateLimitingLab = lazy(() => import('./labs/RateLimitingLab'));
const UrlShortenerLab = lazy(() => import('./labs/UrlShortenerLab'));
const BTreeLab = lazy(() => import('./labs/BTreeLab'));
const AcidLab = lazy(() => import('./labs/AcidLab'));
const PathfindingLab = lazy(() => import('./labs/PathfindingLab'));
const TreeTraversalLab = lazy(() => import('./labs/TreeTraversalLab'));
const OAuthLab = lazy(() => import('./labs/OAuthLab'));
const TlsLab = lazy(() => import('./labs/TlsLab'));
const CiCdLab = lazy(() => import('./labs/CiCdLab'));
const ChallengeSpofLab = lazy(() => import('./labs/ChallengeSpofLab'));
const ReplicationLab = lazy(() => import('./labs/ReplicationLab'));
const ShardingLab = lazy(() => import('./labs/ShardingLab'));
const MessageQueuesLab = lazy(() => import('./labs/MessageQueuesLab'));
const PubSubLab = lazy(() => import('./labs/PubSubLab'));
const EventDrivenLab = lazy(() => import('./labs/EventDrivenLab'));
const DddBoundedContextsLab = lazy(() => import('./labs/DddBoundedContextsLab'));
const CqrsLab = lazy(() => import('./labs/CqrsLab'));
const EventSourcingLab = lazy(() => import('./labs/EventSourcingLab'));
const HexagonalArchitectureLab = lazy(() => import('./labs/HexagonalArchitectureLab'));
const CleanArchitectureLab = lazy(() => import('./labs/CleanArchitectureLab'));
const ServiceMeshLab = lazy(() => import('./labs/ServiceMeshLab'));
const ServerlessScalingLab = lazy(() => import('./labs/ServerlessScalingLab'));
const MicroFrontendsLab = lazy(() => import('./labs/MicroFrontendsLab'));
const P2pGossipLab = lazy(() => import('./labs/P2pGossipLab'));
const SpaceBasedArchitectureLab = lazy(() => import('./labs/SpaceBasedArchitectureLab'));
const LambdaArchitectureLab = lazy(() => import('./labs/LambdaArchitectureLab'));
const KappaArchitectureLab = lazy(() => import('./labs/KappaArchitectureLab'));
const WalSystemLab = lazy(() => import('./labs/WalSystemLab'));
const LsmTreeLab = lazy(() => import('./labs/LsmTreeLab'));
const SagaOrchestrationLab = lazy(() => import('./labs/SagaOrchestrationLab'));
const SagaChoreographyLab = lazy(() => import('./labs/SagaChoreographyLab'));
const TwoPhaseCommitLab = lazy(() => import('./labs/TwoPhaseCommitLab'));
const ThreePhaseCommitLab = lazy(() => import('./labs/ThreePhaseCommitLab'));
const TransactionalOutboxLab = lazy(() => import('./labs/TransactionalOutboxLab'));
const CdcDebeziumLab = lazy(() => import('./labs/CdcDebeziumLab'));
const ReadReplicaSyncLab = lazy(() => import('./labs/ReadReplicaSyncLab'));
const MaterializedViewLab = lazy(() => import('./labs/MaterializedViewLab'));
const ConnectionPoolingLab = lazy(() => import('./labs/ConnectionPoolingLab'));
const ShardingKeyRoutingLab = lazy(() => import('./labs/ShardingKeyRoutingLab'));
const VectorClocksLab = lazy(() => import('./labs/VectorClocksLab'));
const MultiLeaderConflictLab = lazy(() => import('./labs/MultiLeaderConflictLab'));
const CircuitBreakerLab = lazy(() => import('./labs/CircuitBreakerLab'));
const BulkheadLab = lazy(() => import('./labs/BulkheadLab'));
const RetryPatternLab = lazy(() => import('./labs/RetryPatternLab'));
const IdempotencyLab = lazy(() => import('./labs/IdempotencyLab'));
const FallbackLab = lazy(() => import('./labs/FallbackLab'));
const IdempotentConsumerLab = lazy(() => import('./labs/IdempotentConsumerLab'));
const DlqRedriveLab = lazy(() => import('./labs/DlqRedriveLab'));
const HeartbeatHealthLab = lazy(() => import('./labs/HeartbeatHealthLab'));
const RaftConsensusLab = lazy(() => import('./labs/RaftConsensusLab'));
const LoadSheddingLab = lazy(() => import('./labs/LoadSheddingLab'));
const ActiveActiveFailoverLab = lazy(() => import('./labs/ActiveActiveFailoverLab'));
const ActivePassiveFailoverLab = lazy(() => import('./labs/ActivePassiveFailoverLab'));
const CacheAsideLab = lazy(() => import('./labs/CacheAsideLab'));
const WriteThroughLab = lazy(() => import('./labs/WriteThroughLab'));
const WriteBehindLab = lazy(() => import('./labs/WriteBehindLab'));
const RefreshAheadLab = lazy(() => import('./labs/RefreshAheadLab'));
const CacheStampedeLab = lazy(() => import('./labs/CacheStampedeLab'));
const BloomFilterLab = lazy(() => import('./labs/BloomFilterLab'));
const SerializationLab = lazy(() => import('./labs/SerializationLab'));
const BackpressureLab = lazy(() => import('./labs/BackpressureLab'));
const FanOutInLab = lazy(() => import('./labs/FanOutInLab'));
const EdgeRoutingLab = lazy(() => import('./labs/EdgeRoutingLab'));
const CompetingConsumersLab = lazy(() => import('./labs/CompetingConsumersLab'));
const ClaimCheckLab = lazy(() => import('./labs/ClaimCheckLab'));
const ContentRouterLab = lazy(() => import('./labs/ContentRouterLab'));
const MessageAggregatorLab = lazy(() => import('./labs/MessageAggregatorLab'));
const SseStreamLab = lazy(() => import('./labs/SseStreamLab'));
const WebSocketsLab = lazy(() => import('./labs/WebSocketsLab'));
const LongPollingLab = lazy(() => import('./labs/LongPollingLab'));
const GraphQlFederationLab = lazy(() => import('./labs/GraphQlFederationLab'));
const BffPatternLab = lazy(() => import('./labs/BffPatternLab'));
const RbacVerificationLab = lazy(() => import('./labs/RbacVerificationLab'));
const AbacEngineLab = lazy(() => import('./labs/AbacEngineLab'));
const TokenIntrospectionLab = lazy(() => import('./labs/TokenIntrospectionLab'));
const MtlsHandshakeLab = lazy(() => import('./labs/MtlsHandshakeLab'));
const TokenBucketLab = lazy(() => import('./labs/TokenBucketLab'));
const LeakyBucketLab = lazy(() => import('./labs/LeakyBucketLab'));
const JwtLab = lazy(() => import('./labs/JwtLab'));
const CachingLab = lazy(() => import('./labs/CachingLab'));
const CdnLab = lazy(() => import('./labs/CdnLab'));
const SlidingWindowLogLab = lazy(() => import('./labs/SlidingWindowLogLab'));
const WafFilteringLab = lazy(() => import('./labs/WafFilteringLab'));
const DistributedTracingLab = lazy(() => import('./labs/DistributedTracingLab'));
const LoggingAggregationLab = lazy(() => import('./labs/LoggingAggregationLab'));
const MetricsCollectionLab = lazy(() => import('./labs/MetricsCollectionLab'));
const HealthCheckAggregationLab = lazy(() => import('./labs/HealthCheckAggregationLab'));
const ChaosMonkeyLab = lazy(() => import('./labs/ChaosMonkeyLab'));
const DynamicRouterAgentLab = lazy(() => import('./labs/DynamicRouterAgentLab'));
const EvaluatorOptimizerLab = lazy(() => import('./labs/EvaluatorOptimizerLab'));
const OrchestratorWorkersLab = lazy(() => import('./labs/OrchestratorWorkersLab'));
const MultiAgentDebateLab = lazy(() => import('./labs/MultiAgentDebateLab'));
const SemanticCacheLab = lazy(() => import('./labs/SemanticCacheLab'));
const IvfVectorAccelerationLab = lazy(() => import('./labs/IvfVectorAccelerationLab'));
const KnowledgeGraphRagLab = lazy(() => import('./labs/KnowledgeGraphRagLab'));
const PromptInjectionDefensesLab = lazy(() => import('./labs/PromptInjectionDefensesLab'));
const OutputRepairLab = lazy(() => import('./labs/OutputRepairLab'));
const TreeOfThoughtsLab = lazy(() => import('./labs/TreeOfThoughtsLab'));
const QueryTransformationLab = lazy(() => import('./labs/QueryTransformationLab'));
const PromptEnsemblingLab = lazy(() => import('./labs/PromptEnsemblingLab'));
const BlueGreenDeploymentLab = lazy(() => import('./labs/BlueGreenDeploymentLab'));
const CanaryDeploymentLab = lazy(() => import('./labs/CanaryDeploymentLab'));
const RollingDeploymentLab = lazy(() => import('./labs/RollingDeploymentLab'));
const GitOpsSyncLab = lazy(() => import('./labs/GitOpsSyncLab'));
const ShadowDeploymentLab = lazy(() => import('./labs/ShadowDeploymentLab'));
const FeatureToggleLab = lazy(() => import('./labs/FeatureToggleLab'));
const DbMigrationLab = lazy(() => import('./labs/DbMigrationLab'));
const IacDriftLab = lazy(() => import('./labs/IacDriftLab'));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="flex items-center justify-center w-full h-full min-h-[50vh] text-cyan-500 font-mono">Loading lab...</div>}>
        <Routes>
        {/* Layout wrapper for the whole app */}
        <Route path="/" element={<Layout />}>
          
          {/* Landing Page */}
          <Route index element={<Home />} />
          
          {/* Whiteboard Page */}
          <Route path="whiteboard" element={<Whiteboard />} />
          
          {/* Learning Section */}
          <Route path="learn">
            <Route index element={<Navigate to="/learn/dns" replace />} />
            
            <Route path="dns" element={<DnsLab />} />
            <Route path="client-server" element={<ClientServerLab />} />
            <Route path="microservices" element={<MicroservicesLab />} />
            <Route path="scaling" element={<ScalingLab />} />
            <Route path="load-balancing" element={<LoadBalancerLab />} />
            <Route path="reverse-proxies" element={<ReverseProxyLab />} />
            <Route path="api-gateway" element={<ApiGatewayLab />} />
            <Route path="cap-theorem" element={<CapTheoremLab />} />
            <Route path="replication" element={<ReplicationLab />} />
            <Route path="sharding" element={<ShardingLab />} />
            <Route path="databases" element={<SqlVsNoSqlLab />} />
            <Route path="b-tree" element={<BTreeLab />} />
            <Route path="acid" element={<AcidLab />} />
            <Route path="caching" element={<CachingLab />} />
            <Route path="cdn" element={<CdnLab />} />
            <Route path="rate-limiting" element={<RateLimitingLab />} />
            <Route path="consistent-hashing" element={<ConsistentHashingLab />} />
            <Route path="distributed-locking" element={<DistributedLockingLab />} />
            <Route path="message-queues" element={<MessageQueuesLab />} />
            <Route path="pub-sub" element={<PubSubLab />} />
            <Route path="event-driven" element={<EventDrivenLab />} />
            <Route path="ddd-bounded-contexts" element={<DddBoundedContextsLab />} />
            <Route path="cqrs" element={<CqrsLab />} />
            <Route path="event-sourcing" element={<EventSourcingLab />} />
            <Route path="hexagonal-architecture" element={<HexagonalArchitectureLab />} />
            <Route path="clean-architecture" element={<CleanArchitectureLab />} />
            <Route path="service-mesh" element={<ServiceMeshLab />} />
            <Route path="serverless-scaling" element={<ServerlessScalingLab />} />
            <Route path="micro-frontends" element={<MicroFrontendsLab />} />
            <Route path="p2p-gossip" element={<P2pGossipLab />} />
            <Route path="space-based" element={<SpaceBasedArchitectureLab />} />
            <Route path="lambda-architecture" element={<LambdaArchitectureLab />} />
            <Route path="kappa-architecture" element={<KappaArchitectureLab />} />
            <Route path="wal-system" element={<WalSystemLab />} />
            <Route path="lsm-tree" element={<LsmTreeLab />} />
            <Route path="saga-orchestration" element={<SagaOrchestrationLab />} />
            <Route path="saga-choreography" element={<SagaChoreographyLab />} />
            <Route path="two-phase-commit" element={<TwoPhaseCommitLab />} />
            <Route path="three-phase-commit" element={<ThreePhaseCommitLab />} />
            <Route path="transactional-outbox" element={<TransactionalOutboxLab />} />
            <Route path="cdc-debezium" element={<CdcDebeziumLab />} />
            <Route path="read-replica-sync" element={<ReadReplicaSyncLab />} />
            <Route path="materialized-view" element={<MaterializedViewLab />} />
            <Route path="connection-pooling" element={<ConnectionPoolingLab />} />
            <Route path="sharding-key-routing" element={<ShardingKeyRoutingLab />} />
            <Route path="vector-clocks" element={<VectorClocksLab />} />
            <Route path="multi-leader-conflict" element={<MultiLeaderConflictLab />} />
            <Route path="circuit-breaker" element={<CircuitBreakerLab />} />
            <Route path="bulkhead" element={<BulkheadLab />} />
            <Route path="retry-pattern" element={<RetryPatternLab />} />
            <Route path="idempotency" element={<IdempotencyLab />} />
            <Route path="fallback" element={<FallbackLab />} />
            <Route path="idempotent-consumer" element={<IdempotentConsumerLab />} />
            <Route path="dlq-redrive" element={<DlqRedriveLab />} />
            <Route path="heartbeat-health" element={<HeartbeatHealthLab />} />
            <Route path="raft-consensus" element={<RaftConsensusLab />} />
            <Route path="load-shedding" element={<LoadSheddingLab />} />
            <Route path="active-active-failover" element={<ActiveActiveFailoverLab />} />
            <Route path="active-passive-failover" element={<ActivePassiveFailoverLab />} />
            <Route path="cache-aside" element={<CacheAsideLab />} />
            <Route path="write-through" element={<WriteThroughLab />} />
            <Route path="write-behind" element={<WriteBehindLab />} />
            <Route path="refresh-ahead" element={<RefreshAheadLab />} />
            <Route path="cache-stampede" element={<CacheStampedeLab />} />
            <Route path="bloom-filter" element={<BloomFilterLab />} />
            <Route path="serialization" element={<SerializationLab />} />
            <Route path="backpressure" element={<BackpressureLab />} />
            <Route path="fan-out-in" element={<FanOutInLab />} />
            <Route path="edge-routing" element={<EdgeRoutingLab />} />
            <Route path="competing-consumers" element={<CompetingConsumersLab />} />
            <Route path="claim-check" element={<ClaimCheckLab />} />
            <Route path="content-router" element={<ContentRouterLab />} />
            <Route path="message-aggregator" element={<MessageAggregatorLab />} />
            <Route path="sse-stream" element={<SseStreamLab />} />
            <Route path="websockets" element={<WebSocketsLab />} />
            <Route path="long-polling" element={<LongPollingLab />} />
            <Route path="graphql-federation" element={<GraphQlFederationLab />} />
            <Route path="bff-pattern" element={<BffPatternLab />} />
            <Route path="rbac-verification" element={<RbacVerificationLab />} />
            <Route path="abac-engine" element={<AbacEngineLab />} />
            <Route path="token-introspection" element={<TokenIntrospectionLab />} />
            <Route path="mtls-handshake" element={<MtlsHandshakeLab />} />
            <Route path="token-bucket" element={<TokenBucketLab />} />
            <Route path="leaky-bucket" element={<LeakyBucketLab />} />
            <Route path="sliding-window-log" element={<SlidingWindowLogLab />} />
            <Route path="waf-filtering" element={<WafFilteringLab />} />
            <Route path="distributed-tracing" element={<DistributedTracingLab />} />
            <Route path="logging-pipeline" element={<LoggingAggregationLab />} />
            <Route path="metrics-collection" element={<MetricsCollectionLab />} />
            <Route path="health-check-aggregation" element={<HealthCheckAggregationLab />} />
            <Route path="chaos-monkey" element={<ChaosMonkeyLab />} />
            <Route path="dynamic-router-agent" element={<DynamicRouterAgentLab />} />
            <Route path="evaluator-optimizer" element={<EvaluatorOptimizerLab />} />
            <Route path="orchestrator-workers" element={<OrchestratorWorkersLab />} />
            <Route path="multi-agent-debate" element={<MultiAgentDebateLab />} />
            <Route path="semantic-cache" element={<SemanticCacheLab />} />
            <Route path="ivf-vector" element={<IvfVectorAccelerationLab />} />
            <Route path="graph-rag-triplet" element={<KnowledgeGraphRagLab />} />
            <Route path="prompt-injection-defenses" element={<PromptInjectionDefensesLab />} />
            <Route path="output-repair" element={<OutputRepairLab />} />
            <Route path="tree-of-thoughts" element={<TreeOfThoughtsLab />} />
            <Route path="query-transformation" element={<QueryTransformationLab />} />
            <Route path="prompt-ensembling" element={<PromptEnsemblingLab />} />
            <Route path="case-url-shortener" element={<UrlShortenerLab />} />
            <Route path="case-chat-app" element={<ChatAppLab />} />
            <Route path="pathfinding" element={<PathfindingLab />} />
            <Route path="tree-traversals" element={<TreeTraversalLab />} />
            <Route path="jwt" element={<JwtLab />} />
            <Route path="oauth" element={<OAuthLab />} />
            <Route path="tls" element={<TlsLab />} />
            <Route path="ci-cd" element={<CiCdLab />} />
            <Route path="blue-green-deploy" element={<BlueGreenDeploymentLab />} />
            <Route path="canary-deploy" element={<CanaryDeploymentLab />} />
            <Route path="rolling-deploy" element={<RollingDeploymentLab />} />
            <Route path="gitops-sync" element={<GitOpsSyncLab />} />
            <Route path="shadow-deploy" element={<ShadowDeploymentLab />} />
            <Route path="feature-toggles" element={<FeatureToggleLab />} />
            <Route path="db-migrations" element={<DbMigrationLab />} />
            <Route path="iac-drift" element={<IacDriftLab />} />
            <Route path="challenge-spof" element={<ChallengeSpofLab />} />
            <Route path="rag-pipeline" element={<RagLab />} />
            <Route path="ai-gateway" element={<AiGatewayLab />} />
            <Route path="agent-react" element={<AgentReactLab />} />
            <Route path="hybrid-search" element={<HybridSearchLab />} />
            <Route path="ai-guardrails" element={<AiGuardrailsLab />} />
            <Route path="moe-routing" element={<MoeRoutingLab />} />
            <Route path="speculative-decoding" element={<SpeculativeDecodingLab />} />
            <Route path="lora-peft" element={<LoraPeftLab />} />
            <Route path="graph-rag" element={<GraphRagLab />} />
            <Route path="reasoning-paths" element={<ReasoningPathsLab />} />
            <Route path="dpo-alignment" element={<DpoAlignmentLab />} />
            <Route path="vector-indexing" element={<HnswIndexLab />} />
            <Route path="agent-swarm" element={<AgentSwarmLab />} />
            <Route path="structured-outputs" element={<StructuredOutputsLab />} />
            <Route path="llm-judge" element={<LlmJudgeLab />} />
            <Route path="dspy-optimizer" element={<DspyOptimizerLab />} />
            <Route path="self-correction" element={<SelfCorrectionLab />} />
            
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
        </Suspense>
    </BrowserRouter>
  );
}

export default App;

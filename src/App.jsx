import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Whiteboard from './pages/Whiteboard';
import RagLab from './labs/RagLab';
import AiGatewayLab from './labs/AiGatewayLab';
import AgentReactLab from './labs/AgentReactLab';
import HybridSearchLab from './labs/HybridSearchLab';
import AiGuardrailsLab from './labs/AiGuardrailsLab';
import MoeRoutingLab from './labs/MoeRoutingLab';
import SpeculativeDecodingLab from './labs/SpeculativeDecodingLab';
import LoraPeftLab from './labs/LoraPeftLab';
import GraphRagLab from './labs/GraphRagLab';
import ReasoningPathsLab from './labs/ReasoningPathsLab';
import DpoAlignmentLab from './labs/DpoAlignmentLab';
import HnswIndexLab from './labs/HnswIndexLab';
import AgentSwarmLab from './labs/AgentSwarmLab';
import StructuredOutputsLab from './labs/StructuredOutputsLab';
import LlmJudgeLab from './labs/LlmJudgeLab';
import DspyOptimizerLab from './labs/DspyOptimizerLab';
import SelfCorrectionLab from './labs/SelfCorrectionLab';
import LoadBalancerLab from './labs/LoadBalancerLab';
import ReverseProxyLab from './labs/ReverseProxyLab';
import ApiGatewayLab from './labs/ApiGatewayLab';
import CapTheoremLab from './labs/CapTheoremLab';
import DnsLab from './labs/DnsLab';
import ClientServerLab from './labs/ClientServerLab';
import MicroservicesLab from './labs/MicroservicesLab';
import ScalingLab from './labs/ScalingLab';
import SqlVsNoSqlLab from './labs/SqlVsNoSqlLab';
import ChatAppLab from './labs/ChatAppLab';
import ConsistentHashingLab from './labs/ConsistentHashingLab';
import DistributedLockingLab from './labs/DistributedLockingLab';
import RateLimitingLab from './labs/RateLimitingLab';
import UrlShortenerLab from './labs/UrlShortenerLab';
import BTreeLab from './labs/BTreeLab';
import AcidLab from './labs/AcidLab';
import PathfindingLab from './labs/PathfindingLab';
import TreeTraversalLab from './labs/TreeTraversalLab';
import OAuthLab from './labs/OAuthLab';
import TlsLab from './labs/TlsLab';
import CiCdLab from './labs/CiCdLab';
import ChallengeSpofLab from './labs/ChallengeSpofLab';
import ReplicationLab from './labs/ReplicationLab';
import ShardingLab from './labs/ShardingLab';
import MessageQueuesLab from './labs/MessageQueuesLab';
import PubSubLab from './labs/PubSubLab';
import EventDrivenLab from './labs/EventDrivenLab';
import DddBoundedContextsLab from './labs/DddBoundedContextsLab';
import CqrsLab from './labs/CqrsLab';
import EventSourcingLab from './labs/EventSourcingLab';
import HexagonalArchitectureLab from './labs/HexagonalArchitectureLab';
import CleanArchitectureLab from './labs/CleanArchitectureLab';
import ServiceMeshLab from './labs/ServiceMeshLab';
import ServerlessScalingLab from './labs/ServerlessScalingLab';
import MicroFrontendsLab from './labs/MicroFrontendsLab';
import P2pGossipLab from './labs/P2pGossipLab';
import SpaceBasedArchitectureLab from './labs/SpaceBasedArchitectureLab';
import LambdaArchitectureLab from './labs/LambdaArchitectureLab';
import KappaArchitectureLab from './labs/KappaArchitectureLab';
import WalSystemLab from './labs/WalSystemLab';
import LsmTreeLab from './labs/LsmTreeLab';
import SagaOrchestrationLab from './labs/SagaOrchestrationLab';
import SagaChoreographyLab from './labs/SagaChoreographyLab';
import TwoPhaseCommitLab from './labs/TwoPhaseCommitLab';
import ThreePhaseCommitLab from './labs/ThreePhaseCommitLab';
import TransactionalOutboxLab from './labs/TransactionalOutboxLab';
import CdcDebeziumLab from './labs/CdcDebeziumLab';
import ReadReplicaSyncLab from './labs/ReadReplicaSyncLab';
import MaterializedViewLab from './labs/MaterializedViewLab';
import ConnectionPoolingLab from './labs/ConnectionPoolingLab';
import ShardingKeyRoutingLab from './labs/ShardingKeyRoutingLab';
import VectorClocksLab from './labs/VectorClocksLab';
import MultiLeaderConflictLab from './labs/MultiLeaderConflictLab';
import CircuitBreakerLab from './labs/CircuitBreakerLab';
import BulkheadLab from './labs/BulkheadLab';
import RetryPatternLab from './labs/RetryPatternLab';
import IdempotencyLab from './labs/IdempotencyLab';
import FallbackLab from './labs/FallbackLab';
import IdempotentConsumerLab from './labs/IdempotentConsumerLab';
import DlqRedriveLab from './labs/DlqRedriveLab';
import HeartbeatHealthLab from './labs/HeartbeatHealthLab';
import RaftConsensusLab from './labs/RaftConsensusLab';
import LoadSheddingLab from './labs/LoadSheddingLab';
import ActiveActiveFailoverLab from './labs/ActiveActiveFailoverLab';
import ActivePassiveFailoverLab from './labs/ActivePassiveFailoverLab';
import CacheAsideLab from './labs/CacheAsideLab';
import WriteThroughLab from './labs/WriteThroughLab';
import WriteBehindLab from './labs/WriteBehindLab';
import RefreshAheadLab from './labs/RefreshAheadLab';
import CacheStampedeLab from './labs/CacheStampedeLab';
import BloomFilterLab from './labs/BloomFilterLab';
import SerializationLab from './labs/SerializationLab';
import BackpressureLab from './labs/BackpressureLab';
import FanOutInLab from './labs/FanOutInLab';
import EdgeRoutingLab from './labs/EdgeRoutingLab';
import CompetingConsumersLab from './labs/CompetingConsumersLab';
import ClaimCheckLab from './labs/ClaimCheckLab';
import ContentRouterLab from './labs/ContentRouterLab';
import MessageAggregatorLab from './labs/MessageAggregatorLab';
import SseStreamLab from './labs/SseStreamLab';
import WebSocketsLab from './labs/WebSocketsLab';
import LongPollingLab from './labs/LongPollingLab';
import GraphQlFederationLab from './labs/GraphQlFederationLab';
import BffPatternLab from './labs/BffPatternLab';
import RbacVerificationLab from './labs/RbacVerificationLab';
import AbacEngineLab from './labs/AbacEngineLab';
import TokenIntrospectionLab from './labs/TokenIntrospectionLab';
import MtlsHandshakeLab from './labs/MtlsHandshakeLab';
import TokenBucketLab from './labs/TokenBucketLab';
import LeakyBucketLab from './labs/LeakyBucketLab';
import JwtLab from './labs/JwtLab';
import CachingLab from './labs/CachingLab';
import CdnLab from './labs/CdnLab';
import SlidingWindowLogLab from './labs/SlidingWindowLogLab';
import WafFilteringLab from './labs/WafFilteringLab';
import DistributedTracingLab from './labs/DistributedTracingLab';
import LoggingAggregationLab from './labs/LoggingAggregationLab';
import MetricsCollectionLab from './labs/MetricsCollectionLab';
import HealthCheckAggregationLab from './labs/HealthCheckAggregationLab';
import ChaosMonkeyLab from './labs/ChaosMonkeyLab';
import DynamicRouterAgentLab from './labs/DynamicRouterAgentLab';
import EvaluatorOptimizerLab from './labs/EvaluatorOptimizerLab';
import OrchestratorWorkersLab from './labs/OrchestratorWorkersLab';
import MultiAgentDebateLab from './labs/MultiAgentDebateLab';
import SemanticCacheLab from './labs/SemanticCacheLab';
import IvfVectorAccelerationLab from './labs/IvfVectorAccelerationLab';
import KnowledgeGraphRagLab from './labs/KnowledgeGraphRagLab';
import PromptInjectionDefensesLab from './labs/PromptInjectionDefensesLab';
import OutputRepairLab from './labs/OutputRepairLab';
import TreeOfThoughtsLab from './labs/TreeOfThoughtsLab';
import QueryTransformationLab from './labs/QueryTransformationLab';
import PromptEnsemblingLab from './labs/PromptEnsemblingLab';
import BlueGreenDeploymentLab from './labs/BlueGreenDeploymentLab';
import CanaryDeploymentLab from './labs/CanaryDeploymentLab';
import RollingDeploymentLab from './labs/RollingDeploymentLab';
import GitOpsSyncLab from './labs/GitOpsSyncLab';
import ShadowDeploymentLab from './labs/ShadowDeploymentLab';
import FeatureToggleLab from './labs/FeatureToggleLab';
import DbMigrationLab from './labs/DbMigrationLab';
import IacDriftLab from './labs/IacDriftLab';

function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}

export default App;

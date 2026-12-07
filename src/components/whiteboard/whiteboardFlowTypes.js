import {
  WhiteboardComponentNode,
  WhiteboardBoundaryNode,
  WhiteboardNoteNode,
} from './WhiteboardNodes';
import { WhiteboardPacketEdge } from './WhiteboardEdge';

export const WHITEBOARD_NODE_TYPES = {
  client: WhiteboardComponentNode,
  cdn: WhiteboardComponentNode,
  security: WhiteboardComponentNode,
  loadBalancer: WhiteboardComponentNode,
  apiGateway: WhiteboardComponentNode,
  proxy: WhiteboardComponentNode,
  server: WhiteboardComponentNode,
  service: WhiteboardComponentNode,
  serverless: WhiteboardComponentNode,
  worker: WhiteboardComponentNode,
  aiAgent: WhiteboardComponentNode,
  llm: WhiteboardComponentNode,
  vectorDb: WhiteboardComponentNode,
  leaderDb: WhiteboardComponentNode,
  replicaDb: WhiteboardComponentNode,
  db: WhiteboardComponentNode,
  database: WhiteboardComponentNode,
  cache: WhiteboardComponentNode,
  queue: WhiteboardComponentNode,
  storage: WhiteboardComponentNode,
  externalApi: WhiteboardComponentNode,
  boundary: WhiteboardBoundaryNode,
  note: WhiteboardNoteNode,
};

export const WHITEBOARD_EDGE_TYPES = {
  packetEdge: WhiteboardPacketEdge,
};

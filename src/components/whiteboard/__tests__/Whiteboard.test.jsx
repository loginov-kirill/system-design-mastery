import { describe, it, expect } from 'vitest';
import {
  encodeBoardToHash,
  decodeBoardFromHash,
  tidyGraphLayout,
  alignSelectedNodes,
  wrapSelectionInBoundary,
  generateBoardSvg,
  findCollisionFreePosition,
  findNextChainPosition,
  findBoundaryEnclosedNodeIds,
  fitBoundaryToEnclosedNodes,
  reorientEdgesForNodes,
  getNodeDimensions,
} from '../whiteboardLayoutAndExport';
import { findEntryNodes } from '../useWhiteboardSimulation';
import { cloneTemplate } from '../whiteboardTemplates';
import { getSuggestedCatalogItems, inferSmartEdgeDefaults } from '../whiteboardCatalog';

describe('Whiteboard Architecture Utilities', () => {
  it('round-trips board topology through shareable URL hash (#board=...) and strips transient packets', () => {
    const sample = cloneTemplate('basic');
    sample.edges[0].data.packets = [{ id: 1, progress: 0.4 }];

    const hash = encodeBoardToHash({
      name: 'Orders Platform',
      nodes: sample.nodes,
      edges: sample.edges,
    });
    expect(hash.startsWith('board=')).toBe(true);

    const decoded = decodeBoardFromHash(`#${hash}`);
    expect(decoded).not.toBeNull();
    expect(decoded.name).toBe('Orders Platform');
    expect(decoded.nodes).toHaveLength(3);
    expect(decoded.edges).toHaveLength(2);
    expect(decoded.edges[0].data.packets).toEqual([]);
  });

  it('orders topological tiers left-to-right in tidyGraphLayout', () => {
    const scrambledNodes = [
      { id: 'db', type: 'leaderDb', position: { x: 80, y: 100 }, data: { label: 'Primary DB' } },
      { id: 'srv', type: 'server', position: { x: 500, y: 300 }, data: { label: 'API Server' } },
      { id: 'cli', type: 'client', position: { x: 350, y: 50 }, data: { label: 'Browser' } },
    ];
    const edges = [
      { id: 'e1', source: 'cli', target: 'srv', data: {} },
      { id: 'e2', source: 'srv', target: 'db', data: {} },
    ];

    const { nodes: tidied } = tidyGraphLayout(scrambledNodes, edges);
    const posOf = new Map(tidied.map((n) => [n.id, n.position]));

    expect(posOf.get('cli').x).toBeLessThan(posOf.get('srv').x);
    expect(posOf.get('srv').x).toBeLessThan(posOf.get('db').x);
  });

  it('aligns selected nodes and wraps them in a background VPC boundary', () => {
    const nodes = [
      { id: 's1', type: 'server', selected: true, position: { x: 120, y: 100 }, data: {} },
      { id: 's2', type: 'server', selected: true, position: { x: 260, y: 260 }, data: {} },
    ];

    const aligned = alignSelectedNodes(nodes, 'left');
    expect(aligned[0].position.x).toBe(aligned[1].position.x);

    const { nodes: wrapped, boundaryNode } = wrapSelectionInBoundary(aligned, 'App Tier VPC');
    expect(boundaryNode).not.toBeNull();
    expect(boundaryNode.type).toBe('boundary');
    expect(boundaryNode.zIndex).toBe(-10);
    expect(wrapped[0].id).toBe(boundaryNode.id);
    expect(boundaryNode.position.x).toBeLessThan(aligned[0].position.x);
  });

  it('places chained downstream blocks into clean non-overlapping tier columns', () => {
    const srv = { id: 'srv-1', type: 'server', position: { x: 336, y: 208 }, data: {} };
    const pos1 = findNextChainPosition(srv, [srv], 'leaderDb', {}, true);
    const db1 = { id: 'db-1', type: 'leaderDb', position: pos1, data: {} };

    const pos2 = findNextChainPosition(srv, [srv, db1], 'cache', {}, true);
    expect(pos1.x).toBeGreaterThan(srv.position.x + 150);
    // Second child fans out vertically in the same downstream tier column without overlapping db1
    expect(pos2.x).toBe(pos1.x);
    expect(Math.abs(pos2.y - pos1.y)).toBeGreaterThanOrEqual(120);

    // Collision-free spawn at an already-occupied coordinate steps to a clear grid slot
    const freePos = findCollisionFreePosition([srv, db1], srv.position, 'service', {}, true);
    const dim = getNodeDimensions(srv);
    const overlapsSrv =
      Math.abs(freePos.x - srv.position.x) < dim.width &&
      Math.abs(freePos.y - srv.position.y) < dim.height;
    expect(overlapsSrv).toBe(false);
  });

  it('detects nodes enclosed inside a VPC boundary and fits boundary bounds snugly', () => {
    const tpl = cloneTemplate('highAvailability');
    const vpc = tpl.nodes.find((n) => n.type === 'boundary');
    const enclosedIds = findBoundaryEnclosedNodeIds(vpc, tpl.nodes);

    expect(enclosedIds).toContain('srv-1');
    expect(enclosedIds).toContain('srv-2');
    expect(enclosedIds).toContain('db-1');
    expect(enclosedIds).toContain('db-2');
    expect(enclosedIds).not.toContain('client-1');

    const { nodes: fittedNodes, fittedCount } = fitBoundaryToEnclosedNodes(vpc.id, tpl.nodes);
    expect(fittedCount).toBe(4);
    const fittedVpc = fittedNodes.find((n) => n.id === vpc.id);
    expect(fittedVpc.data.width).toBeGreaterThanOrEqual(240);
  });

  it('re-orients edge ports cleanly when connected nodes swap sides unless handles are pinned', () => {
    const movedNodes = [
      { id: 'a', type: 'client', position: { x: 520, y: 200 }, data: {} },
      { id: 'b', type: 'server', position: { x: 120, y: 200 }, data: {} },
    ];
    const edges = [
      {
        id: 'e-auto',
        source: 'a',
        target: 'b',
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {},
      },
      {
        id: 'e-pinned',
        source: 'a',
        target: 'b',
        sourceHandle: 'bottom',
        targetHandle: 'bottom',
        data: { pinHandles: true },
      },
    ];

    const updated = reorientEdgesForNodes(movedNodes, edges, ['a']);
    expect(updated[0].sourceHandle).toBe('left');
    expect(updated[0].targetHandle).toBe('right');
    expect(updated[1].sourceHandle).toBe('bottom');
    expect(updated[1].targetHandle).toBe('bottom');
  });

  it('infers context-aware next component suggestions and smart protocol edge labels', () => {
    const fromClient = getSuggestedCatalogItems('client').map((i) => i.id);
    expect(fromClient[0]).toBe('loadBalancer');

    const fromAgent = getSuggestedCatalogItems('aiAgent').map((i) => i.id);
    expect(fromAgent).toContain('llm');
    expect(fromAgent).toContain('vectorDb');

    const sqlEdge = inferSmartEdgeDefaults({ type: 'server', data: {} }, 'leaderDb');
    expect(sqlEdge.label).toBe('SQL Query');
    expect(sqlEdge.lineStyle).toBe('solid');

    const walEdge = inferSmartEdgeDefaults({ type: 'leaderDb', data: {} }, 'replicaDb');
    expect(walEdge.label).toBe('WAL Sync');
    expect(walEdge.lineStyle).toBe('dashed');
  });

  it('discovers active entry nodes and skips crashed clients', () => {
    const nodes = [
      { id: 'c1', type: 'client', position: { x: 0, y: 0 }, data: { isCrashed: true } },
      { id: 'c2', type: 'client', position: { x: 0, y: 120 }, data: { isCrashed: false } },
      { id: 's1', type: 'server', position: { x: 240, y: 60 }, data: {} },
    ];
    const edges = [
      { id: 'e1', source: 'c1', target: 's1' },
      { id: 'e2', source: 'c2', target: 's1' },
    ];

    const entries = findEntryNodes(nodes, edges);
    expect(entries.map((n) => n.id)).toEqual(['c2']);
  });

  it('generates clean vector SVG diagrams in both dark and light themes', () => {
    const tpl = cloneTemplate('highAvailability');
    const darkSvg = generateBoardSvg(tpl.nodes, tpl.edges, 'dark', 'HA Cluster');
    const lightSvg = generateBoardSvg(tpl.nodes, tpl.edges, 'light', 'HA Cluster');

    expect(darkSvg).toContain('<svg');
    expect(darkSvg).toContain('#0f1115');
    expect(darkSvg).toContain('Nginx LB');
    expect(lightSvg).toContain('#f7f7f5');
    expect(lightSvg).toContain('HA Cluster');
  });
});

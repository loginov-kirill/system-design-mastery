import { describe, it, expect } from 'vitest';
import {
  encodeBoardToHash,
  decodeBoardFromHash,
  tidyGraphLayout,
  alignSelectedNodes,
  wrapSelectionInBoundary,
  generateBoardSvg,
} from '../whiteboardLayoutAndExport';
import { findEntryNodes } from '../useWhiteboardSimulation';
import { cloneTemplate } from '../whiteboardTemplates';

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

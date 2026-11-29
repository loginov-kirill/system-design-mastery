import React from 'react';
import ChallengeLayout from '../components/ChallengeLayout';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    position: { x: 50, y: 150 },
    data: { label: 'Client', isInteractive: true },
  },
  {
    id: 'target',
    type: 'companyNode',
    position: { x: 600, y: 150 },
    data: {
      label: 'Server 1',
      companyName: 'AWS',
      serviceType: 'EC2 Instance',
      iconName: 'Server',
      color: '#FF9900',
      isInteractive: true,
    },
  },
  {
    id: 'target2',
    type: 'companyNode',
    position: { x: 600, y: 300 },
    data: {
      label: 'Server 2',
      companyName: 'AWS',
      serviceType: 'EC2 Instance',
      iconName: 'Server',
      color: '#FF9900',
      isInteractive: true,
    },
  },
];

export default function ChallengeSpofLab() {
  const handleValidate = (nodes, edges) => {
    const isLbNode = (node) =>
      node?.type === 'loadBalancer' ||
      (node?.type === 'companyNode' && node?.data?.serviceType === 'Load Balancer');

    const isServerNode = (node) =>
      node?.type === 'server' ||
      (node?.type === 'companyNode' && node?.data?.serviceType === 'EC2 Instance');

    const lbNodes = nodes.filter(isLbNode);

    if (lbNodes.length === 0) {
      return {
        success: false,
        message: 'You need an Elastic Load Balancer (ELB) to prevent a single point of failure!',
      };
    }

    const clientConnectedLbIds = new Set();
    const lbToServerMap = new Map();

    edges.forEach((edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.source);
      const targetNode = nodes.find((n) => n.id === edge.target);

      if (sourceNode?.type === 'client' && isLbNode(targetNode)) {
        clientConnectedLbIds.add(targetNode.id);
      }
      if (isLbNode(sourceNode) && isServerNode(targetNode)) {
        if (!lbToServerMap.has(sourceNode.id)) {
          lbToServerMap.set(sourceNode.id, new Set());
        }
        lbToServerMap.get(sourceNode.id).add(targetNode.id);
      }
    });

    if (clientConnectedLbIds.size === 0) {
      return { success: false, message: 'The client must connect to the Load Balancer.' };
    }

    let maxDistinctServers = 0;
    clientConnectedLbIds.forEach((lbId) => {
      const servers = lbToServerMap.get(lbId);
      if (servers && servers.size > maxDistinctServers) {
        maxDistinctServers = servers.size;
      }
    });

    if (maxDistinctServers < 2) {
      return {
        success: false,
        message:
          'The Load Balancer must connect to at least 2 distinct EC2 instances for redundancy.',
      };
    }

    return {
      success: true,
      message:
        'Architecture Validated! You successfully removed the Single Point of Failure using AWS infrastructure.',
      edgesStyle: { stroke: '#10b981', strokeWidth: 2 },
    };
  };

  return (
    <ChallengeLayout
      title="Challenge: Fix the SPOF (AWS)"
      description="Connect the client to multiple EC2 instances using an ELB to eliminate the Single Point of Failure."
      initialNodes={initialNodes}
      initialEdges={[]}
      availableTools={['aws_elb', 'aws_ec2', 'redis']}
      onValidate={handleValidate}
    />
  );
}

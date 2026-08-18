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
      iconName: 'SiAmazonec2',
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
      iconName: 'SiAmazonec2',
      color: '#FF9900',
      isInteractive: true,
    },
  },
];

export default function ChallengeSpofLab() {
  const handleValidate = (nodes, edges) => {
    let hasLoadBalancer = false;
    let lbConnectedToServers = 0;
    let clientConnectedToLb = false;

    // We expect the Load Balancer to either be the generic one or an AWS ELB (which maps to companyNode)
    nodes.forEach((node) => {
      if (
        node.type === 'loadBalancer' ||
        (node.type === 'companyNode' && node.data.serviceType === 'Load Balancer')
      ) {
        hasLoadBalancer = true;
      }
    });

    edges.forEach((edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.source);
      const targetNode = nodes.find((n) => n.id === edge.target);

      const isTargetLb =
        targetNode?.type === 'loadBalancer' ||
        (targetNode?.type === 'companyNode' && targetNode?.data.serviceType === 'Load Balancer');
      const isSourceLb =
        sourceNode?.type === 'loadBalancer' ||
        (sourceNode?.type === 'companyNode' && sourceNode?.data.serviceType === 'Load Balancer');
      const isTargetServer =
        targetNode?.type === 'server' ||
        (targetNode?.type === 'companyNode' && targetNode?.data.serviceType === 'EC2 Instance');

      if (sourceNode?.type === 'client' && isTargetLb) {
        clientConnectedToLb = true;
      }
      if (isSourceLb && isTargetServer) {
        lbConnectedToServers++;
      }
    });

    if (!hasLoadBalancer) {
      return {
        success: false,
        message: 'You need an Elastic Load Balancer (ELB) to prevent a single point of failure!',
      };
    } else if (!clientConnectedToLb) {
      return { success: false, message: 'The client must connect to the Load Balancer.' };
    } else if (lbConnectedToServers < 2) {
      return {
        success: false,
        message: 'The Load Balancer must connect to at least 2 EC2 instances for redundancy.',
      };
    } else {
      return {
        success: true,
        message:
          'Architecture Validated! You successfully removed the Single Point of Failure using AWS infrastructure.',
        edgesStyle: { stroke: '#10b981', strokeWidth: 2 },
      };
    }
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

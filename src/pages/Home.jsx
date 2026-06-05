import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Network, Server, Database, Zap, Shield, GitBranch, Globe, Monitor, Activity, Layers, ArrowRightLeft, Triangle, Lock, MessageSquare, Mail, Radio } from 'lucide-react';

const features = [
  {
    icon: <Globe className="w-6 h-6 text-blue-400" />,
    title: 'DNS & Networking',
    desc: 'Visualize how domains translate to IPs and how browsers connect to servers.',
    link: '/learn/dns',
    color: 'from-blue-500/20 to-indigo-500/5'
  },
  {
    icon: <Monitor className="w-6 h-6 text-slate-400" />,
    title: 'Client-Server Architecture',
    desc: 'Understand the basic request-response cycle between clients and servers.',
    link: '/learn/client-server',
    color: 'from-slate-500/20 to-zinc-500/5'
  },
  {
    icon: <Server className="w-6 h-6 text-cyan-400" />,
    title: 'Load Balancing',
    desc: 'See how horizontal scaling distributes traffic to prevent single points of failure.',
    link: '/learn/load-balancing',
    color: 'from-cyan-500/20 to-blue-500/5'
  },
  {
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    title: 'Scaling',
    desc: 'Compare vertical and horizontal scaling and see their impact on performance.',
    link: '/learn/scaling',
    color: 'from-emerald-500/20 to-green-500/5'
  },
  {
    icon: <Layers className="w-6 h-6 text-purple-400" />,
    title: 'Microservices vs Monolith',
    desc: 'Explore the trade-offs between monolithic architectures and microservices.',
    link: '/learn/microservices',
    color: 'from-purple-500/20 to-fuchsia-500/5'
  },
  {
    icon: <Database className="w-6 h-6 text-pink-400" />,
    title: 'SQL vs NoSQL',
    desc: 'Understand the differences between relational and document databases.',
    link: '/learn/databases',
    color: 'from-pink-500/20 to-rose-500/5'
  },
  {
    icon: <Network className="w-6 h-6 text-rose-400" />,
    title: 'Consistent Hashing',
    desc: 'See how distributed caches minimize data rebalancing when nodes fail.',
    link: '/learn/consistent-hashing',
    color: 'from-rose-500/20 to-pink-500/5'
  },
  {
    icon: <Lock className="w-6 h-6 text-yellow-400" />,
    title: 'Distributed Locking',
    desc: 'Prevent race conditions when multiple clients modify the same data concurrently.',
    link: '/learn/distributed-locking',
    color: 'from-yellow-500/20 to-amber-500/5'
  },
  {
    icon: <ArrowRightLeft className="w-6 h-6 text-rose-400" />,
    title: 'Reverse Proxies',
    desc: 'Learn how reverse proxies handle routing, caching, and load distribution.',
    link: '/learn/reverse-proxies',
    color: 'from-rose-500/20 to-red-500/5'
  },
  {
    icon: <GitBranch className="w-6 h-6 text-orange-400" />,
    title: 'API Gateway',
    desc: 'See how an API Gateway manages authentication, rate limiting, and routing.',
    link: '/learn/api-gateway',
    color: 'from-orange-500/20 to-amber-500/5'
  },
  {
    icon: <Triangle className="w-6 h-6 text-yellow-400" />,
    title: 'CAP Theorem',
    desc: 'Visualize the trade-offs between Consistency, Availability, and Partition Tolerance.',
    link: '/learn/cap-theorem',
    color: 'from-yellow-500/20 to-amber-500/5'
  },
  {
    icon: <Database className="w-6 h-6 text-purple-400" />,
    title: 'Database Replication',
    desc: 'Learn Leader-Follower replication, sync vs async lag, write availability, and failovers.',
    link: '/learn/replication',
    color: 'from-purple-500/20 to-indigo-500/5'
  },
  {
    icon: <Layers className="w-6 h-6 text-blue-400" />,
    title: 'Database Sharding',
    desc: 'Explore Range-based, Hash-based, and Directory-based sharding along with Scatter-Gather queries.',
    link: '/learn/sharding',
    color: 'from-blue-500/20 to-indigo-500/5'
  },
  {
    icon: <Mail className="w-6 h-6 text-emerald-400" />,
    title: 'Message Queues',
    desc: 'Buffer spike traffic, scale with competing consumers, and isolate failures with Dead Letter Queues (DLQ).',
    link: '/learn/message-queues',
    color: 'from-emerald-500/20 to-teal-500/5'
  },
  {
    icon: <Radio className="w-6 h-6 text-emerald-400" />,
    title: 'Pub/Sub Systems',
    desc: 'Learn about fan-out broadcasting where events are distributed simultaneously to all subscribed consumers.',
    link: '/learn/pub-sub',
    color: 'from-emerald-500/20 to-teal-500/5'
  },
  {
    icon: <Layers className="w-6 h-6 text-pink-400" />,
    title: 'Event-Driven Design',
    desc: 'Explore CQRS command-query path segregation, immutable event store logs, and full state replays.',
    link: '/learn/event-driven',
    color: 'from-pink-500/20 to-rose-500/5'
  },
  {
    icon: <Lock className="w-6 h-6 text-teal-400" />,
    title: 'JSON Web Tokens (JWT)',
    desc: 'Deconstruct a JWT token into Header, Payload, and Signature. Simulate stateless verification and signature tampering.',
    link: '/learn/jwt',
    color: 'from-teal-500/20 to-emerald-500/5'
  },
  {
    icon: <MessageSquare className="w-6 h-6 text-emerald-400" />,
    title: 'Chat Application',
    desc: 'Architecture of a real-time chat app using WebSockets and Pub/Sub.',
    link: '/learn/case-chat-app',
    color: 'from-emerald-500/20 to-teal-500/5'
  },
  {
    icon: <Zap className="w-6 h-6 text-yellow-400" />,
    title: 'Caching Strategies',
    desc: 'Learn how Cache-Aside (lazy loading), Write-Through, and asynchronous Write-Back caching work.',
    link: '/learn/caching',
    color: 'from-yellow-500/20 to-orange-500/5'
  },
  {
    icon: <Globe className="w-6 h-6 text-pink-400" />,
    title: 'Content Delivery (CDN)',
    desc: 'See how anycast routing directs global users to Edge PoPs, and watch Cache hits/misses in action.',
    link: '/learn/cdn',
    color: 'from-pink-500/20 to-rose-500/5'
  },
];

export default function Home() {
  return (
    <div className="h-full overflow-y-auto w-full bg-[#050510] relative">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />
      
      <div className="max-w-6xl mx-auto px-6 pt-24 pb-20 relative z-10">
        
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold tracking-widest uppercase mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            Interactive Learning Platform
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-tighter mb-6 leading-tight"
          >
            Master System Design <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Visually.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-slate-400 mb-10 leading-relaxed"
          >
            Stop reading boring text walls. Understand complex backend architectures by playing with live, interactive simulations right in your browser.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link 
              to="/learn/dns"
              className="bg-cyan-500 hover:bg-cyan-400 text-black px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(0,255,255,0.3)] hover:shadow-[0_0_30px_rgba(0,255,255,0.5)] w-full sm:w-auto"
            >
              Start First Lab
            </Link>
            <a 
              href="#curriculum"
              className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-slate-700 px-8 py-4 rounded-lg font-bold text-lg transition-all w-full sm:w-auto"
            >
              View Curriculum
            </a>
          </motion.div>
        </div>

        {/* Labs Grid */}
        <div id="curriculum" className="mt-32">
          <div className="mb-10 text-center md:text-left flex items-end justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-3xl font-black text-white tracking-tight">Interactive Modules</h2>
              <p className="text-slate-500 mt-2">Pick a topic to start simulating.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 + (idx * 0.1) }}
              >
                {feature.link !== '#' ? (
                  <Link 
                    to={feature.link}
                    className={`block h-full bg-gradient-to-br ${feature.color} border border-slate-800 rounded-2xl p-8 hover:border-slate-600 transition-all group`}
                  >
                    <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center border border-white/5 mb-6 group-hover:scale-110 transition-transform">
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                    <p className="text-slate-400 leading-relaxed text-sm">
                      {feature.desc}
                    </p>
                  </Link>
                ) : (
                  <div className={`h-full bg-[#0a0f1e]/50 border border-slate-800/50 rounded-2xl p-8 opacity-60 cursor-not-allowed`}>
                    <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center border border-white/5 mb-6 grayscale">
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-3">
                      {feature.title}
                      <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-medium uppercase tracking-widest">Soon</span>
                    </h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      {feature.desc}
                    </p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

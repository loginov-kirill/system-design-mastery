import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, Star } from 'lucide-react';
import { categories, labsData } from '../data/labsData';
import { useAppContext } from '../context/AppContext';


export default function Home() {
  const { isLabFavorite, toggleFavoriteLab } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Filter and search logic
  const filteredLabs = useMemo(() => {
    return labsData.filter((lab) => {
      const matchesCategory = selectedCategory === 'All' || lab.category === selectedCategory;
      const cleanQuery = searchQuery.trim().toLowerCase();
      
      if (!cleanQuery) return matchesCategory;

      const matchesTitle = lab.title.toLowerCase().includes(cleanQuery);
      const matchesDesc = lab.desc.toLowerCase().includes(cleanQuery);
      const matchesTags = lab.tags.some(tag => tag.toLowerCase().includes(cleanQuery));
      const matchesCat = lab.category.toLowerCase().includes(cleanQuery);

      return matchesCategory && (matchesTitle || matchesDesc || matchesTags || matchesCat);
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="h-full overflow-y-auto w-full bg-[#050510] relative custom-scrollbar">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />
      
      <div className="max-w-6xl mx-auto px-6 pt-24 pb-20 relative z-10">
        
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-16">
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
              className="bg-cyan-500 hover:bg-cyan-400 text-black px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(0,255,255,0.3)] hover:shadow-[0_0_30px_rgba(0,255,255,0.5)] w-full sm:w-auto text-center"
            >
              Start First Lab
            </Link>
            <a 
              href="#curriculum"
              className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-slate-700 px-8 py-4 rounded-lg font-bold text-lg transition-all w-full sm:w-auto text-center"
            >
              Explore curriculum
            </a>
          </motion.div>
        </div>

        {/* Labs Grid */}
        <div id="curriculum" className="mt-20 scroll-mt-24">
          <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-slate-800 pb-6">
            <div>
              <h2 className="text-3xl font-black text-white tracking-tight">Interactive Modules</h2>
              <p className="text-slate-500 mt-2">Pick a topic to start simulating. ({filteredLabs.length} modules found)</p>
            </div>

            {/* Neon Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search labs, technologies..."
                className="w-full pl-10 pr-4 py-2.5 bg-black/40 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all shadow-inner"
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
          </div>

          {/* Categories Pill Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 max-w-full no-scrollbar select-none">
            <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0 hidden md:block mr-2" />
            <div className="flex gap-2 shrink-0">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide border cursor-pointer transition-all ${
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
          
          {/* Labs Cards List with Layout Animations */}
          <motion.div 
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredLabs.length > 0 ? (
                filteredLabs.map((lab) => (
                  <motion.div
                    key={lab.link}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Link 
                      to={lab.link}
                      className={`block h-full bg-gradient-to-br ${lab.color} border border-slate-800 rounded-2xl p-8 hover:border-slate-600 transition-all group relative overflow-hidden`}
                    >
                      {/* Active glow hover effect */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                      
                      <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center border border-white/5 mb-6 group-hover:scale-110 transition-transform">
                        {lab.icon}
                      </div>
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] text-cyan-500/70 uppercase tracking-widest font-bold">
                          {lab.category}
                        </span>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            toggleFavoriteLab(lab.link);
                          }}
                          className={`p-1.5 rounded-md transition-all cursor-pointer ${
                            isLabFavorite(lab.link) 
                              ? 'text-amber-400 bg-amber-400/10 hover:bg-amber-400/20' 
                              : 'text-slate-500 hover:text-amber-400 hover:bg-white/5'
                          }`}
                        >
                          <Star className="w-4 h-4" fill={isLabFavorite(lab.link) ? "currentColor" : "none"} />
                        </button>
                      </div>
                      
                      <h3 className="text-xl font-bold text-white mb-3 group-hover:text-cyan-400 transition-colors">
                        {lab.title}
                      </h3>
                      
                      <p className="text-slate-400 leading-relaxed text-sm">
                        {lab.desc}
                      </p>
                    </Link>
                  </motion.div>
                ))
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="col-span-full py-16 text-center bg-[#0a0f1e]/20 border border-dashed border-slate-800 rounded-2xl"
                >
                  <p className="text-slate-500 font-mono">No matching labs found for "{searchQuery}"</p>
                  <button 
                    onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                    className="mt-4 text-cyan-400 hover:text-cyan-300 font-bold text-sm underline cursor-pointer"
                  >
                    Reset all filters
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

      </div>
    </div>
  );
}

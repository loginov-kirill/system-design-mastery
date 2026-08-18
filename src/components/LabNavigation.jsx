import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { topics } from './topics';
import { useAppContext } from '../context/AppContext';

const getEnabledLabs = () => {
  return topics.reduce((acc, category) => {
    const activeItems = category.items.filter((item) => !item.disabled);
    return [...acc, ...activeItems];
  }, []);
};

export default function LabNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const { markLabCompleted, isLabCompleted } = useAppContext();

  const enabledLabs = getEnabledLabs();
  const currentIndex = enabledLabs.findIndex((lab) => lab.path === location.pathname);

  const currentLabPath = location.pathname;
  const alreadyCompleted = isLabCompleted(currentLabPath);

  const handleComplete = () => {
    markLabCompleted(currentLabPath);
  };

  if (currentIndex === -1) return null;

  const prevLab = currentIndex > 0 ? enabledLabs[currentIndex - 1] : null;
  const nextLab = currentIndex < enabledLabs.length - 1 ? enabledLabs[currentIndex + 1] : null;

  return (
    <div className="absolute bottom-6 md:bottom-4 right-4 md:right-[340px] z-40 flex items-center gap-1.5 bg-[#0a0f1e]/90 border border-cyan-500/20 hover:border-cyan-500/40 p-1.5 rounded-xl shadow-[0_0_20px_rgba(0,255,255,0.12)] backdrop-blur-md transition-all duration-300 select-none">
      {/* Previous Link */}
      {prevLab ? (
        <button
          onClick={() => navigate(prevLab.path)}
          title={`Previous System: ${prevLab.name}`}
          className="p-2 rounded-lg bg-white/5 hover:bg-cyan-500/10 text-slate-400 hover:text-cyan-400 transition-all cursor-pointer group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        </button>
      ) : null}

      {/* Complete Status */}
      {alreadyCompleted ? (
        <div
          title="System Completed"
          className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center"
        >
          <CheckCircle2 className="w-4 h-4" />
        </div>
      ) : (
        <button
          onClick={handleComplete}
          title="Mark System as Complete"
          className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 hover:border-cyan-400/40 text-cyan-400 hover:bg-cyan-500/20 transition-all cursor-pointer flex items-center justify-center hover:shadow-[0_0_12px_rgba(6,182,212,0.15)]"
        >
          <CheckCircle2 className="w-4 h-4 animate-pulse" />
        </button>
      )}

      {/* Next Link */}
      {nextLab ? (
        <button
          onClick={() => navigate(nextLab.path)}
          title={`Next System: ${nextLab.name}`}
          className="p-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 hover:text-cyan-300 transition-all cursor-pointer border border-cyan-500/15 hover:border-cyan-500/30 group"
        >
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      ) : null}
    </div>
  );
}

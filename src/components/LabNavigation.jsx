import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2, Star } from 'lucide-react';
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
  const { markLabCompleted, toggleLabCompleted, isLabCompleted, toggleFavoriteLab, isLabFavorite } =
    useAppContext();

  const enabledLabs = getEnabledLabs();
  const currentIndex = enabledLabs.findIndex((lab) => lab.path === location.pathname);

  const currentLabPath = location.pathname;
  const alreadyCompleted = isLabCompleted(currentLabPath);
  const isFavorite = isLabFavorite ? isLabFavorite(currentLabPath) : false;

  const prevLab = currentIndex > 0 ? enabledLabs[currentIndex - 1] : null;
  const nextLab =
    currentIndex !== -1 && currentIndex < enabledLabs.length - 1
      ? enabledLabs[currentIndex + 1]
      : null;

  // Keyboard shortcuts: [ for previous lab, ] for next lab
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key === '[' && prevLab) {
        navigate(prevLab.path);
      } else if (e.key === ']' && nextLab) {
        navigate(nextLab.path);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prevLab, nextLab, navigate]);

  if (currentIndex === -1) return null;

  const handleComplete = () => {
    if (alreadyCompleted && toggleLabCompleted) {
      toggleLabCompleted(currentLabPath);
    } else {
      markLabCompleted(currentLabPath);
    }
  };

  const isChallenge = location.pathname.includes('challenge');

  return (
    <div
      aria-label="Lab navigation"
      className={`absolute bottom-3 md:bottom-4 z-40 flex items-center gap-1.5 bg-[#0a0f1e]/95 border border-cyan-500/25 hover:border-cyan-500/45 p-1.5 rounded-xl shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all duration-200 select-none ${
        isChallenge ? 'right-3 md:right-4' : 'left-3 md:left-4'
      }`}
    >
      {/* Previous Link */}
      {prevLab ? (
        <button
          type="button"
          onClick={() => navigate(prevLab.path)}
          title={`Previous System: ${prevLab.name}`}
          aria-label={`Previous lab: ${prevLab.name}`}
          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/15 text-slate-300 hover:text-cyan-300 transition-all cursor-pointer flex items-center gap-1 text-xs font-semibold group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span className="hidden lg:inline">Prev</span>
        </button>
      ) : null}

      {/* Favorite Toggle */}
      {toggleFavoriteLab && (
        <button
          type="button"
          onClick={() => toggleFavoriteLab(currentLabPath)}
          title={isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}
          aria-label={isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}
          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
            isFavorite
              ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              : 'bg-white/5 border-transparent text-slate-400 hover:text-amber-300 hover:bg-white/10'
          }`}
        >
          <Star className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      )}

      {/* Complete Toggle */}
      <button
        type="button"
        onClick={handleComplete}
        title={alreadyCompleted ? 'System Completed' : 'Mark System as Complete'}
        aria-label={alreadyCompleted ? 'Mark lab as incomplete' : 'Mark lab as complete'}
        className={`px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold ${
          alreadyCompleted
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25'
            : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-400/40'
        }`}
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">{alreadyCompleted ? 'Completed' : 'Mark Complete'}</span>
      </button>

      {/* Next Link */}
      {nextLab ? (
        <button
          type="button"
          onClick={() => navigate(nextLab.path)}
          title={`Next System: ${nextLab.name}`}
          aria-label={`Next lab: ${nextLab.name}`}
          className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 hover:text-white transition-all cursor-pointer border border-cyan-500/20 hover:border-cyan-400/40 flex items-center gap-1 text-xs font-semibold group max-w-[180px]"
        >
          <span className="hidden xl:inline truncate">{nextLab.name}</span>
          <span className="hidden sm:inline xl:hidden">Next</span>
          <ChevronRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </button>
      ) : null}
    </div>
  );
}

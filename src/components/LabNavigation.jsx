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
    <nav
      aria-label="Lab navigation"
      style={{ boxShadow: 'var(--sb-node-shadow)' }}
      className={`absolute bottom-3 md:bottom-4 z-40 flex items-center gap-1.5 bg-[var(--sb-surface)]/95 border border-[var(--sb-border-strong)] p-1.5 rounded-xl backdrop-blur-md transition-colors select-none ${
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
          className="px-2.5 py-1.5 rounded-md hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer flex items-center gap-1 text-xs font-medium group"
        >
          <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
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
          className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
            isFavorite
              ? 'bg-amber-500/12 border-amber-500/30 text-amber-500'
              : 'border-transparent text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
          }`}
        >
          <Star className="w-3.5 h-3.5" fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      )}

      {/* Complete Toggle */}
      <button
        type="button"
        onClick={handleComplete}
        title={alreadyCompleted ? 'System Completed' : 'Mark System as Complete'}
        aria-label={alreadyCompleted ? 'Mark lab as incomplete' : 'Mark lab as complete'}
        className={`px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium ${
          alreadyCompleted
            ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/18'
            : 'bg-[var(--sb-surface-subtle)] border-[var(--sb-border)] text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
        }`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{alreadyCompleted ? 'Completed' : 'Mark Complete'}</span>
      </button>

      {/* Next Link */}
      {nextLab ? (
        <button
          type="button"
          onClick={() => navigate(nextLab.path)}
          title={`Next System: ${nextLab.name}`}
          aria-label={`Next lab: ${nextLab.name}`}
          className="px-2.5 py-1.5 rounded-md sb-btn-primary cursor-pointer flex items-center gap-1 text-xs group max-w-[180px]"
        >
          <span className="hidden xl:inline truncate">{nextLab.name}</span>
          <span className="hidden sm:inline xl:hidden">Next</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </button>
      ) : null}
    </nav>
  );
}

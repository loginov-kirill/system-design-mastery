import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { topics } from './Sidebar';
import { useAppContext } from '../context/AppContext';

const getEnabledLabs = () => {
  return topics.reduce((acc, category) => {
    const activeItems = category.items.filter(item => !item.disabled);
    return [...acc, ...activeItems];
  }, []);
};

export default function LabNavigation({ isCompleted = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { markLabCompleted, isLabCompleted } = useAppContext();
  
  const enabledLabs = getEnabledLabs();
  const currentIndex = enabledLabs.findIndex(lab => lab.path === location.pathname);
  
  const currentLabPath = location.pathname;
  const alreadyCompleted = isLabCompleted(currentLabPath);

  const handleComplete = () => {
    markLabCompleted(currentLabPath);
  };

  if (currentIndex === -1) return null;

  const prevLab = currentIndex > 0 ? enabledLabs[currentIndex - 1] : null;
  const nextLab = currentIndex < enabledLabs.length - 1 ? enabledLabs[currentIndex + 1] : null;

  return (
    <div className='mt-8 border-t border-slate-800 pt-6'>
      {!alreadyCompleted && isCompleted && (
        <div className='mb-6 flex justify-center'>
          <button
            onClick={handleComplete}
            className='flex items-center gap-2 bg-emerald-500/20 text-emerald-400 font-bold py-3 px-6 rounded-lg border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors animate-pulse'
          >
            <CheckCircle2 className='w-5 h-5' />
            Mark Lab as Complete
          </button>
        </div>
      )}
      
      {alreadyCompleted && (
        <div className='mb-6 flex justify-center'>
          <span className='flex items-center gap-2 text-emerald-500 font-bold py-2 px-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20'>
            <CheckCircle2 className='w-5 h-5' />
            Completed
          </span>
        </div>
      )}

      <div className='flex flex-col sm:flex-row items-center justify-between gap-4'>
        {prevLab ? (
          <button
            onClick={() => navigate(prevLab.path)}
            className='flex items-center gap-2 text-slate-400 hover:text-white transition-colors py-2 px-4 rounded hover:bg-white/5 w-full sm:w-auto justify-center'
          >
            <ChevronLeft className='w-4 h-4' />
            <span className='text-sm truncate max-w-[150px]'>{prevLab.name}</span>
          </button>
        ) : <div className='w-[150px] hidden sm:block'></div>}

        {nextLab ? (
          <button
            onClick={() => navigate(nextLab.path)}
            className='flex items-center gap-2 text-cyan-400 hover:text-cyan-300 font-bold transition-colors py-2 px-4 rounded hover:bg-cyan-900/20 w-full sm:w-auto justify-center border border-cyan-500/20 sm:border-none'
          >
            <span className='text-sm truncate max-w-[150px]'>{nextLab.name}</span>
            <ChevronRight className='w-4 h-4' />
          </button>
        ) : <div className='w-[150px] hidden sm:block'></div>}
      </div>
    </div>
  );
}


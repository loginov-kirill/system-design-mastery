import { useState, useEffect, useRef, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import LabNavigation from './LabNavigation';
import CommandPalette from './CommandPalette';
import { trackLabEvent } from '../lib/analytics';

export default function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const isLearnPage = location.pathname.startsWith('/learn');
  const prevPathRef = useRef(location.pathname);

  // Automatically close mobile sidebar when route changes
  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      setIsSidebarOpen(false);
    }
  }, [location.pathname]);

  const handleLabInteractionCapture = useCallback(
    (e) => {
      if (!isLearnPage) return;
      const btn = e.target?.closest?.('button');
      if (!btn || btn.disabled) return;
      if (btn.classList.contains('react-flow__controls-button')) return;
      const rawLabel =
        btn.getAttribute('aria-label') || btn.textContent?.replace(/\s+/g, ' ').trim() || 'button';
      trackLabEvent(location.pathname, 'simulation_control', {
        control: rawLabel.slice(0, 60),
      });
    },
    [isLearnPage, location.pathname]
  );

  return (
    <div className="h-screen w-screen bg-gradient-to-br from-[#0c1220] via-[#080c18] to-[#05070f] text-slate-200 font-sans flex flex-col overflow-hidden relative">
      {/* Soft & Subtle Ambient Glow Orbs */}
      <div className="absolute top-[-10%] left-[-5%] w-[55%] h-[55%] bg-cyan-500/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[30%] left-[25%] w-[40%] h-[40%] bg-indigo-600/15 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] bg-purple-600/15 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[20%] left-[10%] w-[30%] h-[30%] bg-blue-500/10 rounded-full blur-[130px] pointer-events-none" />

      <div className="flex flex-col h-full w-full relative z-10">
        <Navbar toggleSidebar={() => setIsSidebarOpen((prev) => !prev)} />

        <div className="flex flex-1 overflow-hidden relative w-full min-h-0">
          {/* Show persistent desktop sidebar only on /learn/*; on / and /whiteboard it acts as an on-demand drawer */}
          <Sidebar
            isOpen={isSidebarOpen}
            closeSidebar={() => setIsSidebarOpen(false)}
            desktopVisible={isLearnPage}
          />

          {/* Main Content Area */}
          <main className="flex-1 min-w-0 relative overflow-hidden flex flex-col w-full h-full bg-black/20 backdrop-blur-[2px]">
            <div
              className="flex-1 min-h-0 flex flex-col w-full overflow-hidden"
              onClickCapture={handleLabInteractionCapture}
            >
              <Outlet />
            </div>
            {isLearnPage && <LabNavigation />}
          </main>
        </div>
        <CommandPalette />
      </div>
    </div>
  );
}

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
    <div className="h-screen w-screen bg-[var(--sb-bg)] text-[var(--sb-ink)] font-sans flex flex-col overflow-hidden relative">
      <div className="flex flex-col h-full w-full relative z-10">
        <Navbar toggleSidebar={() => setIsSidebarOpen((prev) => !prev)} />

        <div className="flex flex-1 overflow-hidden relative w-full min-h-0">
          {/* Persistent desktop sidebar on /learn/*; on / and /whiteboard it acts as an on-demand drawer */}
          <Sidebar
            isOpen={isSidebarOpen}
            closeSidebar={() => setIsSidebarOpen(false)}
            desktopVisible={isLearnPage}
          />

          {/* Main Content Area */}
          <main className="flex-1 min-w-0 relative overflow-hidden flex flex-col w-full h-full bg-[var(--sb-bg)]">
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

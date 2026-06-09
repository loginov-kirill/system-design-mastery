import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import LabNavigation from './LabNavigation';
import CommandPalette from './CommandPalette';

export default function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const isLearnPage = location.pathname.startsWith('/learn');

  // Automatically close sidebar when route changes on mobile
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="h-screen w-screen bg-[#050510] text-slate-300 font-sans flex flex-col overflow-hidden">
      <Navbar toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
      
      <div className="flex flex-1 overflow-hidden relative w-full">
        <Sidebar isOpen={isSidebarOpen} closeSidebar={() => setIsSidebarOpen(false)} />
        
        {/* Main Content Area */}
        <main className="flex-1 relative overflow-hidden flex flex-col w-full h-full">
          <Outlet />
          {isLearnPage && <LabNavigation />}
        </main>
      </div>
      <CommandPalette />
    </div>
  );
}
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
    <div className="h-screen w-screen bg-[#050510] text-slate-300 font-sans flex flex-col overflow-hidden relative">
      {/* Premium Gradient Background Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-cyan-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-purple-600/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute top-[40%] left-[30%] w-[30%] h-[30%] bg-blue-600/5 rounded-full blur-[100px] pointer-events-none" />
      
      <div className="flex flex-col h-full w-full relative z-10">
        <Navbar toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
        
        <div className="flex flex-1 overflow-hidden relative w-full">
          <Sidebar isOpen={isSidebarOpen} closeSidebar={() => setIsSidebarOpen(false)} />
          
          {/* Main Content Area */}
          <main className="flex-1 relative overflow-hidden flex flex-col w-full h-full bg-black/20 backdrop-blur-[2px]">
            <Outlet />
            {isLearnPage && <LabNavigation />}
          </main>
        </div>
        <CommandPalette />
      </div>
    </div>
  );
}
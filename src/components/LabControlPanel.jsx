import React from 'react';

export default function LabControlPanel({
  title,
  description,
  children,
  footer,
  isOverlay = false,
}) {
  const baseClasses =
    'w-full bg-[#0a0f1e] flex flex-col z-20 transition-all duration-300 pointer-events-auto flex-1 min-h-0 md:flex-none md:shrink-0';

  // Overlay style (floating over the flow) vs Fixed Sidebar style
  const layoutClasses = isOverlay
    ? 'md:w-96 mt-auto mb-2 md:mb-6 md:ml-auto md:mr-0 border border-cyan-500/20 rounded-xl shadow-[0_0_30px_rgba(0,255,255,0.05)] max-h-[80vh]'
    : 'md:w-80 md:h-full border-t md:border-t-0 md:border-l border-slate-800 order-1 md:order-2';

  return (
    <div className={`${baseClasses} ${layoutClasses}`}>
      {/* Header */}
      {title && (
        <div
          className={`p-5 md:p-6 ${isOverlay ? 'border-b border-cyan-500/10' : 'border-b border-slate-800'} bg-[#0a0f1e] shrink-0 ${isOverlay ? 'rounded-t-xl' : ''}`}
        >
          <h2 className="text-lg md:text-xl font-black text-white tracking-tight mb-2">{title}</h2>
          {description && (
            <p className="text-xs md:text-sm text-slate-400 leading-relaxed">{description}</p>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-5 md:p-6 flex-1 overflow-y-auto space-y-4 md:space-y-6 custom-scrollbar">
        {children}
      </div>

      {/* Footer (Optional) */}
      {footer && (
        <div
          className={`p-5 md:p-6 pt-4 shrink-0 ${isOverlay ? 'border-t border-cyan-500/10 rounded-b-xl' : 'border-t border-slate-800'}`}
        >
          {footer}
        </div>
      )}
    </div>
  );
}

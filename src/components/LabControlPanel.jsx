import React from 'react';

export default function LabControlPanel({
  title,
  description,
  children,
  footer,
  isOverlay = false,
}) {
  const baseClasses =
    'w-full bg-[var(--sb-panel)] text-[var(--sb-ink)] flex flex-col z-20 transition-colors pointer-events-auto flex-1 min-h-0 md:flex-none md:shrink-0';

  const layoutClasses = isOverlay
    ? 'md:w-96 mt-auto mb-2 md:mb-6 md:ml-auto md:mr-0 border border-[var(--sb-border-strong)] rounded-xl shadow-lg max-h-[80vh]'
    : 'md:w-80 md:h-full border-t md:border-t-0 md:border-l border-[var(--sb-border)] order-1 md:order-2';

  return (
    <div className={`${baseClasses} ${layoutClasses}`}>
      {/* Header */}
      {title && (
        <div
          className={`p-5 md:p-6 border-b border-[var(--sb-border)] bg-[var(--sb-panel)] shrink-0 ${
            isOverlay ? 'rounded-t-xl' : ''
          }`}
        >
          <h2 className="text-lg font-semibold text-[var(--sb-ink)] tracking-tight mb-1.5">
            {title}
          </h2>
          {description && (
            <p className="text-xs md:text-sm text-[var(--sb-ink-secondary)] leading-relaxed">
              {description}
            </p>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-5 md:p-6 flex-1 overflow-y-auto space-y-4 md:space-y-5 custom-scrollbar">
        {children}
      </div>

      {/* Footer (Optional) */}
      {footer && (
        <div
          className={`p-5 md:p-6 pt-4 shrink-0 border-t border-[var(--sb-border)] ${
            isOverlay ? 'rounded-b-xl' : ''
          }`}
        >
          {footer}
        </div>
      )}
    </div>
  );
}

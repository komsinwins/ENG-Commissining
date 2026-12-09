import React from 'react';

interface HeaderProps {
  onGoHome: () => void;
  activeProjectName?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onGoHome,
  activeProjectName,
}) => {
  return (
    <header className="bg-white/92 backdrop-blur-md border-b border-blue-100/90 sticky top-0 z-40">
      <div className="h-[3px] w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-500" />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-6">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-heading font-bold flex items-center justify-center tracking-tight shadow-sm shadow-blue-600/25 group-hover:from-blue-700 group-hover:to-indigo-700 transition-all">
            CA
          </span>
          <span className="text-[15px] font-heading font-semibold tracking-tight text-slate-900 group-hover:text-blue-700 transition-colors">
            Commissioning
          </span>
        </button>

        {/* Quiet Contextual Right Title */}
        <div className="text-xs text-slate-500 truncate min-w-0">
          {activeProjectName ? (
            <span className="font-medium text-blue-700 truncate">{activeProjectName}</span>
          ) : (
            <span className="hidden sm:inline">ระบบบริหารโครงการและส่งมอบงานวิศวกรรม</span>
          )}
        </div>
      </div>
    </header>
  );
};

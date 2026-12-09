import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl' | '6xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = '2xl',
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const maxWidthClass = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '4xl': 'max-w-4xl',
    '6xl': 'max-w-6xl',
  }[maxWidth];

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/35 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200 pointer-events-auto"
      onClick={onClose}
      style={{ isolation: 'isolate' }}
    >
      <div
        className={`relative w-full ${maxWidthClass} m-auto bg-white rounded-2xl shadow-[0_24px_60px_-15px_rgba(30,58,138,0.2)] ring-1 ring-blue-900/10 overflow-hidden flex flex-col max-h-[90vh] shrink-0 pointer-events-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-500 shrink-0" />
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 border-b border-blue-100/70 bg-gradient-to-r from-blue-50/45 via-white to-indigo-50/35">
          <div className="min-w-0">
            <h3 className="text-base font-heading font-semibold text-slate-900 tracking-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 -mr-1 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer shrink-0"
            title="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 sm:px-7 py-6 overflow-y-auto flex-1 text-slate-700">{children}</div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

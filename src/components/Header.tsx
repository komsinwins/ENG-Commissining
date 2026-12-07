import React, { useState } from 'react';
import {
  FolderKanban,
  Plus,
  Printer,
  Download,
  Upload,
  RefreshCw,
  Calculator,
  Network,
  ShieldCheck,
  Building2,
  ChevronDown,
  Trash2,
  Link2,
  ExternalLink,
} from 'lucide-react';
import { Project } from '../types';
import { CreateProjectModal } from './CreateProjectModal';

interface HeaderProps {
  projects: Project[];
  activeProject: Project | undefined;
  onSelectProject: (id: string) => void;
  onCreateProject: (project: Partial<Project>) => void;
  onOpenCreateProject?: () => void;
  onOpenClickDoModal?: () => void;
  onDeleteProject: (id: string) => void;
  onOpenBatchIpModal: () => void;
  onOpenStorageCalcModal: () => void;
  onOpenPrintReport: () => void;
  onExportBackup: () => void;
  onImportBackup: (jsonStr: string) => void;
  onResetData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onCreateProject,
  onOpenCreateProject,
  onOpenClickDoModal,
  onDeleteProject,
  onOpenBatchIpModal,
  onOpenStorageCalcModal,
  onOpenPrintReport,
  onExportBackup,
  onImportBackup,
  onResetData,
}) => {
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [isToolsDropdownOpen, setIsToolsDropdownOpen] = useState(false);

  const handleOpenNewProject = () => {
    if (onOpenCreateProject) {
      onOpenCreateProject();
    } else {
      setIsNewProjectOpen(true);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onImportBackup(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="bg-slate-900/95 text-white border-b border-slate-800/80 sticky top-0 z-40 backdrop-blur-xl shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl shadow-md border border-blue-400/20 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-blue-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading font-extrabold tracking-tight text-lg text-slate-100">
                  COMMISSIONING APP
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold geo-badge bg-blue-500/15 text-blue-300 rounded-md border border-blue-400/20">
                  SYSTEM PRO
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                ระบบตั้งค่าและทดสอบระบบ CCTV, Access Control, Fire Alarm & Network
              </p>
            </div>
          </div>

          {/* Project Selector & Actions */}
          <div className="flex items-center gap-2.5">
            {/* Project Selector Dropdown */}
            <div className="relative flex items-center bg-slate-800/80 border border-slate-700/70 rounded-xl p-1 shadow-inner">
              <FolderKanban className="w-4 h-4 ml-2.5 text-blue-400 hidden sm:block" />
              <select
                value={activeProject?.id || ''}
                onChange={(e) => onSelectProject(e.target.value)}
                className="bg-transparent text-sm font-semibold text-slate-100 pl-2 pr-8 py-1.5 focus:outline-hidden cursor-pointer max-w-[180px] sm:max-w-[240px] truncate"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900 text-slate-100">
                    {p.projectName} ({p.projectCode})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleOpenNewProject}
                className="p-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-all flex items-center gap-1 text-xs font-semibold px-2.5 ml-1 border border-blue-400/30 shadow-sm cursor-pointer"
                title="สร้างโครงการใหม่"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden md:inline">เพิ่มโครงการ</span>
              </button>
            </div>

            {/* Click Do Database Button */}
            {onOpenClickDoModal && (
              <button
                type="button"
                onClick={onOpenClickDoModal}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-cyan-950/50 hover:bg-cyan-900/60 border border-cyan-700/50 rounded-xl text-xs font-semibold text-cyan-300 transition-all shadow-xs cursor-pointer active:scale-95"
                title="ฐานข้อมูลลูกค้าและโครงการจากแอป Click Do"
              >
                <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>ฐานข้อมูล Click Do</span>
              </button>
            )}

            {/* Tools Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => setIsToolsDropdownOpen(!isToolsDropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-750 border border-slate-700/80 rounded-xl text-xs font-semibold text-slate-200 transition-colors"
              >
                <Calculator className="w-4 h-4 text-emerald-400" />
                <span className="hidden sm:inline">เครื่องมือวิศวกร</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isToolsDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setIsToolsDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl z-20 py-1.5 text-xs text-slate-200">
                    <div className="px-3 py-1.5 text-[11px] font-bold geo-badge text-slate-400 border-b border-slate-800">
                      ผู้ช่วยคำนวณและตั้งค่า
                    </div>
                    <button
                      onClick={() => {
                        setIsToolsDropdownOpen(false);
                        onOpenBatchIpModal();
                      }}
                      className="w-full text-left px-3 py-2.5 hover:bg-slate-800/80 flex items-center gap-2.5 text-slate-200 transition-colors"
                    >
                      <Network className="w-4 h-4 text-blue-400" />
                      <div>
                        <div className="font-semibold">ระบบสร้างช่วง IP อัตโนมัติ</div>
                        <div className="text-[10px] text-slate-400">Batch Generate IP & MAC Address</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setIsToolsDropdownOpen(false);
                        onOpenStorageCalcModal();
                      }}
                      className="w-full text-left px-3 py-2.5 hover:bg-slate-800/80 flex items-center gap-2.5 text-slate-200 transition-colors"
                    >
                      <Calculator className="w-4 h-4 text-emerald-400" />
                      <div>
                        <div className="font-semibold">เครื่องคิดเลขความจุ HDD CCTV</div>
                        <div className="text-[10px] text-slate-400">CCTV Bandwidth & Retention Days</div>
                      </div>
                    </button>

                    <div className="my-1 border-t border-slate-800" />
                    <div className="px-3 py-1.5 text-[11px] font-bold geo-badge text-slate-400">
                      จัดการข้อมูลระบบ (Database)
                    </div>

                    {onOpenClickDoModal && (
                      <button
                        onClick={() => {
                          setIsToolsDropdownOpen(false);
                          onOpenClickDoModal();
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-800/80 flex items-center gap-2 text-cyan-300 transition-colors"
                      >
                        <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                        <span>ฐานข้อมูลลูกค้าและโครงการ Click Do</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setIsToolsDropdownOpen(false);
                        onExportBackup();
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-800/80 flex items-center gap-2 text-slate-300 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-indigo-400" />
                      <span>สำรองข้อมูล JSON (Backup)</span>
                    </button>

                    <label className="w-full text-left px-3 py-2 hover:bg-slate-800/80 flex items-center gap-2 text-slate-300 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5 text-amber-400" />
                      <span>นำเข้าข้อมูล JSON (Restore)</span>
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>

                    <button
                      onClick={() => {
                        setIsToolsDropdownOpen(false);
                        if (confirm('คุณต้องการรีเซ็ตข้อมูลตัวอย่างทั้งหมดหรือไม่?')) {
                          onResetData();
                        }
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-red-900/30 text-red-300 flex items-center gap-2 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>รีเซ็ตเป็นข้อมูลตัวอย่างเริ่มต้น</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Quick Export JSON Backup Button (Directly visible) */}
            <button
              onClick={onExportBackup}
              className="hidden lg:flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-xs font-semibold text-slate-200 transition-colors shadow-xs"
              title="ดาวน์โหลดไฟล์สำรองข้อมูล JSON (Backup Database)"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>Export JSON</span>
            </button>

            {/* Open in Web Browser Tab Link */}
            <a
              href={typeof window !== 'undefined' ? window.location.href : '/'}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700/80 rounded-xl text-xs font-semibold text-blue-300 transition-colors shadow-xs"
              title="เปิดแอปในหน้าต่างเว็บเบราว์เซอร์ใหม่แบบเต็มจอ"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>เปิดในเบราว์เซอร์</span>
            </a>

            {/* Print Official Report Button */}
            <button
              onClick={onOpenPrintReport}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all border border-emerald-400/30 shadow-md shadow-emerald-950/30 active:scale-95"
              title="พิมพ์เอกสารส่งมอบและคอมมิสชันนิ่ง"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">พิมพ์รายงานส่งมอบ</span>
            </button>
          </div>
        </div>
      </div>

      {/* New Project Modal */}
      <CreateProjectModal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
        onCreateProject={onCreateProject}
      />
    </header>
  );
};

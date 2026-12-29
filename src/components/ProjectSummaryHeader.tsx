import React, { useState } from 'react';
import { Edit2, Printer, Trash2, ArrowLeft } from 'lucide-react';
import { Project } from '../types';

interface ProjectSummaryHeaderProps {
  project: Project;
  onBackToProjects: () => void;
  onEditProject: () => void;
  onDeleteProject: (id: string) => void;
  onOpenPrintReport: () => void;
  onOpenPendingTests?: () => void;
  stats: {
    totalDevices: number;
    passedDevices: number;
    failedDevices: number;
    pendingDevices: number;
    passPercentage: number;
  };
}

const STATUS_LABELS: Record<Project['status'], string> = {
  Draft: 'แบบร่าง',
  'In Progress': 'กำลังดำเนินการ',
  Commissioned: 'ส่งมอบแล้ว',
  Approved: 'อนุมัติแล้ว',
};

const STATUS_COLORS: Record<Project['status'], string> = {
  Draft: 'text-slate-500',
  'In Progress': 'text-amber-700',
  Commissioned: 'text-blue-700',
  Approved: 'text-emerald-700',
};

export const ProjectSummaryHeader: React.FC<ProjectSummaryHeaderProps> = ({
  project,
  onBackToProjects,
  onEditProject,
  onDeleteProject,
  onOpenPrintReport,
  onOpenPendingTests,
  stats,
}) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const systems =
    Array.isArray(project.installedSystems) && project.installedSystems.length > 0
      ? project.installedSystems
      : ['ยังไม่ระบุระบบ'];
  const inspector = project.inspectorName || project.engineerName || 'ยังไม่ระบุ';

  return (
    <div className="bg-white border border-blue-100/90 rounded-2xl overflow-hidden mb-6 shadow-[0_2px_10px_-6px_rgba(37,99,235,0.1)]">
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-500" />
      <div className="p-6 sm:p-7">
        {/* Contextual Breadcrumb & Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-blue-50">
          <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0">
            <button
              type="button"
              onClick={onBackToProjects}
              className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:text-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>โครงการทั้งหมด</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-indigo-600/90 font-medium whitespace-nowrap shrink-0">
              {project.projectCode}
            </span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold whitespace-nowrap shrink-0 ${STATUS_COLORS[project.status]}`}>
              {STATUS_LABELS[project.status]}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEditProject}
              className="px-3.5 py-2 text-xs font-medium text-blue-700 hover:text-blue-800 bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200/80 rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>แก้ไขข้อมูล</span>
            </button>
            <button
              type="button"
              onClick={onOpenPrintReport}
              className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm shadow-blue-600/20"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์รายงานส่งมอบ</span>
            </button>

            {confirmingDelete ? (
              <div className="flex items-center gap-1.5 pl-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete(false);
                    onDeleteProject(project.id);
                  }}
                  className="px-2.5 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  ยืนยันลบ
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                title="ลบโครงการ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Project Title */}
        <div className="pt-5 pb-6">
          <h1 className="text-xl sm:text-2xl font-heading font-semibold text-slate-900 tracking-tight">
            {project.projectName}
          </h1>
          {(project.clientName || project.installationSite) && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
              {project.clientName && <span>{project.clientName}</span>}
              {project.clientName && project.installationSite && <span aria-hidden="true">·</span>}
              {project.installationSite && <span>{project.installationSite}</span>}
            </div>
          )}
        </div>

        {/* 4 Core Project Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 pt-5 border-t border-slate-100">
          <div>
            <div className="text-[11px] font-medium text-indigo-600/80 mb-1">ระบบที่ติดตั้ง</div>
            <div className="text-sm font-medium text-slate-900 leading-snug">
              {systems.join(' · ')}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-blue-600/80 mb-1">ผู้ดำเนินงานโครงการ</div>
            <div className="text-sm font-medium text-slate-900">
              {project.projectManager || 'ยังไม่ระบุ'}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-teal-600/80 mb-1">
              ผู้ตรวจสอบและตั้งค่าระบบ
            </div>
            <div className="text-sm font-medium text-slate-900">{inspector}</div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-2">
              <span>ความคืบหน้าทดสอบระบบ</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums text-xs">
                {stats.passPercentage}%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
              <div
                className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full transition-all duration-300"
                style={{ width: `${stats.passPercentage}%` }}
              />
              <div
                className="bg-amber-400 h-full transition-all duration-300"
                style={{
                  width: `${
                    stats.totalDevices > 0
                      ? (stats.pendingDevices / stats.totalDevices) * 100
                      : 0
                  }%`,
                }}
              />
              <div
                className="bg-rose-500 h-full transition-all duration-300"
                style={{
                  width: `${
                    stats.totalDevices > 0
                      ? (stats.failedDevices / stats.totalDevices) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-2 tabular-nums">
              <span className="text-emerald-700 font-medium">ผ่าน {stats.passedDevices}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              {onOpenPendingTests ? (
                <button
                  type="button"
                  onClick={onOpenPendingTests}
                  className="text-amber-600 hover:text-amber-800 hover:underline font-semibold cursor-pointer transition-colors"
                  title="เปิดรายการอุปกรณ์ที่ยังรอทดสอบ"
                >
                  รอทดสอบ {stats.pendingDevices}
                </button>
              ) : (
                <span className="text-amber-600 font-medium">รอทดสอบ {stats.pendingDevices}</span>
              )}
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-rose-600 font-medium">ไม่ผ่าน {stats.failedDevices}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

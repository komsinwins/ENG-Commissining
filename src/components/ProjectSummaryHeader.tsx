import React from 'react';
import { Edit2, Printer, Trash2, ArrowLeft } from 'lucide-react';
import { Project } from '../types';

interface ProjectSummaryHeaderProps {
  project: Project;
  onBackToProjects: () => void;
  onEditProject: () => void;
  onDeleteProject: (id: string) => void;
  onOpenPrintReport: () => void;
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
  Draft: 'text-slate-600',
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
  stats,
}) => {
  const systems =
    Array.isArray(project.installedSystems) && project.installedSystems.length > 0
      ? project.installedSystems
      : ['ยังไม่ระบุระบบ'];
  const inspector = project.inspectorName || project.engineerName || 'ยังไม่ระบุ';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 mb-6">
      {/* Contextual Breadcrumb & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
          <button
            type="button"
            onClick={onBackToProjects}
            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>โครงการทั้งหมด</span>
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-mono text-slate-700 whitespace-nowrap shrink-0">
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
            className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>แก้ไขข้อมูลโครงการ</span>
          </button>
          <button
            type="button"
            onClick={onOpenPrintReport}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>พิมพ์รายงานส่งมอบ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                confirm(
                  `คุณต้องการลบโครงการ "${project.projectName}" และข้อมูลทั้งหมดในโครงการนี้หรือไม่?`
                )
              ) {
                onDeleteProject(project.id);
              }
            }}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            title="ลบโครงการ"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Project Title */}
      <div className="pt-4 pb-5">
        <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-900 tracking-tight">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
        <div>
          <div className="text-xs text-slate-500 mb-1">ระบบที่ติดตั้ง</div>
          <div className="text-sm font-semibold text-slate-900 leading-snug">
            {systems.join(' · ')}
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 mb-1">ชื่อโปรเจ็คเมเนเจอร์</div>
          <div className="text-sm font-semibold text-slate-900">
            {project.projectManager || 'ยังไม่ระบุ'}
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 mb-1">ชื่อผู้ตรวจสอบและตั้งค่าระบบ</div>
          <div className="text-sm font-semibold text-slate-900">{inspector}</div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>ความคืบหน้าทดสอบระบบ</span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {stats.passPercentage}%
            </span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-600 h-full transition-all duration-300"
              style={{ width: `${stats.passPercentage}%` }}
            />
            <div
              className="bg-amber-500 h-full transition-all duration-300"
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
          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1.5 tabular-nums">
            <span className="text-emerald-700 font-medium">ผ่าน {stats.passedDevices}</span>
            <span aria-hidden="true">·</span>
            <span>รอทดสอบ {stats.pendingDevices}</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-600">ไม่ผ่าน {stats.failedDevices}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

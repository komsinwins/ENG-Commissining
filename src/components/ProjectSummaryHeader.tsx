import React, { useState } from 'react';
import {
  Building,
  MapPin,
  UserCheck,
  Calendar,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Award,
  Plus,
  Link2,
} from 'lucide-react';
import { Project } from '../types';
import { clickDoService } from '../services/clickDoService';
import { Modal } from './Modal';

interface ProjectSummaryHeaderProps {
  project: Project;
  onUpdateProject: (project: Project) => void;
  onDeleteProject: (id: string) => void;
  onOpenCreateProject?: () => void;
  onOpenClickDoModal?: () => void;
  stats: {
    totalDevices: number;
    passedDevices: number;
    failedDevices: number;
    pendingDevices: number;
    passPercentage: number;
  };
}

export const ProjectSummaryHeader: React.FC<ProjectSummaryHeaderProps> = ({
  project,
  onUpdateProject,
  onDeleteProject,
  onOpenCreateProject,
  onOpenClickDoModal,
  stats,
}) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<Project>(project);

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProject(editForm);
    setIsEditModalOpen(false);
  };

  const statusColors = {
    Draft: 'bg-slate-100 text-slate-700 border-slate-300',
    'In Progress': 'bg-amber-50 text-amber-800 border-amber-200',
    Commissioned: 'bg-blue-50 text-blue-800 border-blue-200',
    Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 p-5 sm:p-6 mb-6 relative overflow-hidden bg-geometric-light-lines">
      {/* Geometric background accent shape */}
      <div className="absolute -top-12 -right-12 w-64 h-64 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/3 w-48 h-48 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Project Core Details */}
        <div className="space-y-3 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 text-xs font-mono font-bold geo-badge bg-slate-800 text-blue-300 rounded-lg border border-slate-700/80 shadow-2xs">
              {project.projectCode}
            </span>
            <span
              className={`px-3 py-0.5 text-xs font-bold rounded-full border ${
                statusColors[project.status]
              }`}
            >
              ● {project.status}
            </span>
            {(project.clickDoProjectId || project.clickDoProjectCode) && (
              <button
                type="button"
                onClick={onOpenClickDoModal}
                className="px-2.5 py-1 text-xs font-mono font-semibold bg-teal-950/70 text-teal-200 rounded-lg border border-teal-700/60 hover:bg-teal-900 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="โครงการนี้อ้างอิงฐานข้อมูลมาจากแอป Click Do คลิกเพื่อเปิดดูรายละเอียด"
              >
                <Link2 className="w-3.5 h-3.5 text-teal-400" />
                อ้างอิงจาก Click Do: {project.clickDoProjectCode || project.clickDoProjectId}
              </button>
            )}
            <button
              onClick={() => {
                setEditForm(project);
                setIsEditModalOpen(true);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-300 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              แก้ไขข้อมูลโครงการ
            </button>
            {onOpenCreateProject && (
              <button
                type="button"
                onClick={onOpenCreateProject}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 border border-blue-500 px-3 py-1 rounded-lg shadow-sm transition-all cursor-pointer"
                title="สร้างโครงการคอมมิสชันนิ่งใหม่"
              >
                <Plus className="w-3.5 h-3.5" />
                สร้างโครงการใหม่
              </button>
            )}
            <button
              onClick={() => {
                if (
                  confirm(
                    `คุณต้องการลบโครงการ "${project.projectName}" และข้อมูลตารางทั้งหมดในโครงการนี้หรือไม่?`
                  )
                ) {
                  onDeleteProject(project.id);
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700 hover:bg-red-50/80 border border-red-200/60 px-2.5 py-1 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              ลบโครงการ
            </button>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-heading font-black text-slate-900 tracking-tight">
              {project.projectName}
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 pt-1">
            <div className="flex items-start gap-2.5 bg-slate-50/90 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <Building className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] font-bold geo-badge text-slate-400 block">
                  ชื่อบริษัทลูกค้า
                </span>
                <span className="font-semibold text-slate-800">
                  {project.clientName || 'ไม่ระบุชื่อบริษัท'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 bg-slate-50/90 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <MapPin className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] font-bold geo-badge text-slate-400 block">
                  สถานที่ติดตั้ง
                </span>
                <span className="font-semibold text-slate-800">
                  {project.installationSite || 'ไม่ระบุสถานที่'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 bg-slate-50/90 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <UserCheck className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] font-bold geo-badge text-slate-400 block">
                  วิศวกรผู้ทดสอบ / วันที่
                </span>
                <span className="font-semibold text-slate-800 block">
                  {project.engineerName || 'วิศวกรประจำโครงการ'}
                </span>
                <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {project.commissioningDate || '-'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress & Quick Commissioning Stats */}
        <div className="bg-slate-900/95 text-white p-4 sm:p-5 rounded-2xl border border-slate-800/80 shadow-md min-w-[280px] lg:max-w-xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              ความคืบหน้าคอมมิสชันนิ่ง
            </span>
            <span className="text-lg font-bold text-emerald-400 font-mono">
              {stats.passPercentage}%
            </span>
          </div>

          <div className="my-3">
            <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden flex border border-slate-800 p-0.5">
              <div
                className="bg-emerald-500 h-full rounded-l-full transition-all duration-500"
                style={{ width: `${stats.passPercentage}%` }}
              />
              <div
                className="bg-amber-500 h-full transition-all duration-500"
                style={{
                  width: `${
                    stats.totalDevices > 0
                      ? (stats.pendingDevices / stats.totalDevices) * 100
                      : 0
                  }%`,
                }}
              />
              <div
                className="bg-red-500 h-full rounded-r-full transition-all duration-500"
                style={{
                  width: `${
                    stats.totalDevices > 0
                      ? (stats.failedDevices / stats.totalDevices) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
              <div className="text-slate-400 flex items-center justify-center gap-1 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Passed
              </div>
              <div className="font-bold text-emerald-400 text-sm font-mono mt-0.5">
                {stats.passedDevices}
              </div>
            </div>

            <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
              <div className="text-slate-400 flex items-center justify-center gap-1 text-[10px] font-bold">
                <Clock className="w-3 h-3 text-amber-400" /> Pending
              </div>
              <div className="font-bold text-amber-400 text-sm font-mono mt-0.5">
                {stats.pendingDevices}
              </div>
            </div>

            <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
              <div className="text-slate-400 flex items-center justify-center gap-1 text-[10px] font-bold">
                <AlertTriangle className="w-3 h-3 text-red-400" /> Failed
              </div>
              <div className="font-bold text-red-400 text-sm font-mono mt-0.5">
                {stats.failedDevices}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Project Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="แก้ไขข้อมูลโครงการ"
        subtitle="ปรับปรุงรายละเอียดชื่อโครงการ ลูกค้า และผู้รับผิดชอบ"
        maxWidth="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-slate-800">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อโครงการ</label>
            <input
              type="text"
              required
              value={editForm.projectName}
              onChange={(e) => setEditForm({ ...editForm, projectName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่อบริษัทลูกค้า
              </label>
              <input
                type="text"
                value={editForm.clientName}
                onChange={(e) => setEditForm({ ...editForm, clientName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รหัสโครงการ (Project Code)
              </label>
              <input
                type="text"
                value={editForm.projectCode}
                onChange={(e) => setEditForm({ ...editForm, projectCode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">สถานที่ติดตั้ง</label>
            <input
              type="text"
              value={editForm.installationSite}
              onChange={(e) => setEditForm({ ...editForm, installationSite: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">วิศวกรผู้ทดสอบ</label>
              <input
                type="text"
                value={editForm.engineerName}
                onChange={(e) => setEditForm({ ...editForm, engineerName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                วันที่คอมมิสชันนิ่ง
              </label>
              <input
                type="date"
                value={editForm.commissioningDate}
                onChange={(e) => setEditForm({ ...editForm, commissioningDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">สถานะโครงการ</label>
              <select
                value={editForm.status}
                onChange={(e) =>
                  setEditForm({ ...editForm, status: e.target.value as Project['status'] })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                <option value="Draft">Draft</option>
                <option value="In Progress">In Progress</option>
                <option value="Commissioned">Commissioned</option>
                <option value="Approved">Approved</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-md"
            >
              บันทึกการแก้ไข
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

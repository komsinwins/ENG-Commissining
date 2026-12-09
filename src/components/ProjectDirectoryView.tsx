import React, { useState } from 'react';
import {
  Plus,
  Search,
  ArrowRight,
  Edit2,
  Trash2,
  FolderOpen,
  Check,
  X,
} from 'lucide-react';
import { Project, AVAILABLE_INSTALLED_SYSTEMS } from '../types';
import { StorageService } from '../services/storageService';

interface ProjectDirectoryViewProps {
  projects: Project[];
  onOpenProject: (projectId: string) => void;
  onCreateProject: (project: Partial<Project>) => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
}

const STATUS_LABELS: Record<Project['status'], string> = {
  Draft: 'แบบร่าง',
  'In Progress': 'กำลังดำเนินการ',
  Commissioned: 'ส่งมอบแล้ว',
  Approved: 'อนุมัติแล้ว',
};

const STATUS_TEXT_COLOR: Record<Project['status'], string> = {
  Draft: 'text-slate-600',
  'In Progress': 'text-amber-700',
  Commissioned: 'text-blue-700',
  Approved: 'text-emerald-700',
};

export const ProjectDirectoryView: React.FC<ProjectDirectoryViewProps> = ({
  projects,
  onOpenProject,
  onCreateProject,
  onEditProject,
  onDeleteProject,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | Project['status']>('ALL');
  const [showInlineCreate, setShowInlineCreate] = useState(false);

  // Quick Inline Create State (4 Core Fields)
  const [projectName, setProjectName] = useState('');
  const [installedSystems, setInstalledSystems] = useState<string[]>([
    'CCTV',
    'Network Infrastructure',
  ]);
  const [customSystem, setCustomSystem] = useState('');
  const [projectManager, setProjectManager] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [formError, setFormError] = useState('');

  const filteredProjects = projects.filter((p) => {
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return matchesStatus;
    const systemsStr = (p.installedSystems || []).join(' ').toLowerCase();
    return (
      matchesStatus &&
      (p.projectName.toLowerCase().includes(q) ||
        p.projectCode.toLowerCase().includes(q) ||
        (p.projectManager || '').toLowerCase().includes(q) ||
        (p.inspectorName || p.engineerName || '').toLowerCase().includes(q) ||
        systemsStr.includes(q))
    );
  });

  const toggleSystem = (sys: string) => {
    setInstalledSystems((prev) =>
      prev.includes(sys) ? prev.filter((item) => item !== sys) : [...prev, sys]
    );
  };

  const handleAddCustomSystem = () => {
    const trimmed = customSystem.trim();
    if (!trimmed) return;
    if (!installedSystems.includes(trimmed) && installedSystems.length < 10) {
      setInstalledSystems((prev) => [...prev, trimmed]);
    }
    setCustomSystem('');
  };

  const handleInlineCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) {
      setFormError('กรุณาระบุชื่อโครงการ');
      return;
    }
    if (installedSystems.length === 0) {
      setFormError('กรุณาเลือกระบบที่ติดตั้งอย่างน้อย 1 ระบบ');
      return;
    }
    if (!projectManager.trim()) {
      setFormError('กรุณาระบุชื่อโปรเจ็คเมเนเจอร์');
      return;
    }
    if (!inspectorName.trim()) {
      setFormError('กรุณาระบุชื่อผู้ตรวจสอบและตั้งค่าระบบ');
      return;
    }

    onCreateProject({
      projectName: projectName.trim(),
      installedSystems,
      projectManager: projectManager.trim(),
      inspectorName: inspectorName.trim(),
      engineerName: inspectorName.trim(),
      projectCode: `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      commissioningDate: new Date().toISOString().split('T')[0],
      status: 'In Progress',
    });

    setProjectName('');
    setInstalledSystems(['CCTV', 'Network Infrastructure']);
    setCustomSystem('');
    setProjectManager('');
    setInspectorName('');
    setFormError('');
    setShowInlineCreate(false);
  };

  const getProjectMetrics = (projectId: string) => {
    const equipment = StorageService.getEquipment(projectId);
    const documents = StorageService.getProjectDocuments(projectId);
    const total = equipment.length;
    const passed = equipment.filter((e) => e.status === 'Passed').length;
    const passPercent = total > 0 ? Math.round((passed / total) * 100) : 0;
    return { total, passed, passPercent, docCount: documents.length };
  };

  const totalEquipmentAll = projects.reduce(
    (sum, p) => sum + StorageService.getEquipment(p.id).length,
    0
  );
  const totalDocsAll = projects.reduce(
    (sum, p) => sum + StorageService.getProjectDocuments(p.id).length,
    0
  );

  return (
    <div className="space-y-8">
      {/* Directory Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            ศูนย์รวมโครงการคอมมิสชันนิ่งและส่งมอบระบบวิศวกรรม
          </p>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900 tracking-tight">
            โครงการทั้งหมด
          </h1>
          <p className="text-sm text-slate-600">
            เลือกโครงการที่ต้องการเพื่อเข้าสู่หน้าจัดการอุปกรณ์ ตั้งค่าโครงข่าย ตรวจรับมอบงาน และคลังเอกสารโครงการ
          </p>
        </div>

        {/* Summary Metrics (Clean unboxed tabular figures) */}
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <div className="text-xs text-slate-500">โครงการทั้งหมด</div>
            <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {projects.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div>
            <div className="text-xs text-slate-500">อุปกรณ์ในระบบ</div>
            <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {totalEquipmentAll}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div>
            <div className="text-xs text-slate-500">เอกสารโครงการ</div>
            <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {totalDocsAll}
            </div>
          </div>
        </div>
      </div>

      {/* Controls Bar: Search, Status Filter Segmented Control, Inline Create Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหาชื่อโครงการ, ระบบที่ติดตั้ง, โปรเจ็คเมเนเจอร์ หรือผู้ตรวจสอบ..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-white text-slate-900 border border-slate-200 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-hidden transition-colors"
            />
          </div>

          {/* Interactive Status Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                { key: 'ALL', label: 'ทั้งหมด' },
                { key: 'In Progress', label: 'กำลังดำเนินการ' },
                { key: 'Commissioned', label: 'ส่งมอบแล้ว' },
                { key: 'Draft', label: 'แบบร่าง' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === opt.key
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowInlineCreate(!showInlineCreate)}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showInlineCreate ? 'ซ่อนแบบฟอร์มสร้างโครงการ' : 'เพิ่มโครงการใหม่บนหน้านี้'}
        </button>
      </div>

      {/* Inline Quick Project Creation Form (Directly on Main Project Screen) */}
      {showInlineCreate && (
        <form
          onSubmit={handleInlineCreateSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-heading font-semibold text-slate-900">
                สร้างโครงการคอมมิสชันนิ่งใหม่
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                กรอกข้อมูลหลัก 4 รายการเพื่อเริ่มต้นโครงการและเปิดหน้าตั้งค่าระบบทันที
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInlineCreate(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              title="ปิดฟอร์ม"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="px-3.5 py-2 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. ชื่อโครงการ */}
            <div className="lg:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                1. ชื่อโครงการ <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={projectName}
                onChange={(e) => {
                  setProjectName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="เช่น โครงการอาคารสำนักงานสาทร"
                className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            {/* 3. ชื่อโปรเจ็คเมเนเจอร์ */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                3. ชื่อโปรเจ็คเมเนเจอร์ <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={projectManager}
                onChange={(e) => {
                  setProjectManager(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="เช่น คุณกิตติพงษ์ รุ่งเรือง"
                className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            {/* 4. ชื่อผู้ตรวจสอบและตั้งค่าระบบ */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                4. ชื่อผู้ตรวจสอบและตั้งค่าระบบ <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={inspectorName}
                onChange={(e) => {
                  setInspectorName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="เช่น วิศวกรสมชาย สายฟ้า"
                className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>

          {/* 2. ระบบที่ติดตั้ง */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              2. ระบบที่ติดตั้ง <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {AVAILABLE_INSTALLED_SYSTEMS.map((sys) => {
                const isSelected = installedSystems.includes(sys);
                return (
                  <button
                    key={sys}
                    type="button"
                    onClick={() => toggleSystem(sys)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 border-blue-600 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-blue-700" />}
                    <span>{sys}</span>
                  </button>
                );
              })}

              <div className="flex items-center gap-1.5 ml-auto">
                <input
                  type="text"
                  value={customSystem}
                  onChange={(e) => setCustomSystem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSystem();
                    }
                  }}
                  placeholder="ระบุระบบเพิ่มเติม..."
                  className="px-3 py-1.5 text-xs bg-white text-slate-900 border border-slate-200 rounded-lg focus:border-blue-600 focus:outline-hidden w-44"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSystem}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  เพิ่ม
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowInlineCreate(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              บันทึกและเปิดโครงการ
            </button>
          </div>
        </form>
      )}

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-heading font-semibold text-slate-900">
            {projects.length === 0 ? 'ยังไม่มีโครงการในระบบ' : 'ไม่พบโครงการที่ตรงกับเงื่อนไขการค้นหา'}
          </h3>
          <p className="text-sm text-slate-500 mt-1 mb-6 max-w-md mx-auto">
            เริ่มต้นสร้างโครงการใหม่โดยระบุชื่อโครงการ ระบบที่ติดตั้ง ชื่อโปรเจ็คเมเนเจอร์ และชื่อผู้ตรวจสอบและตั้งค่าระบบ
          </p>
          <button
            type="button"
            onClick={() => setShowInlineCreate(true)}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            สร้างโครงการใหม่
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredProjects.map((project) => {
            const metrics = getProjectMetrics(project.id);
            const systems =
              Array.isArray(project.installedSystems) && project.installedSystems.length > 0
                ? project.installedSystems
                : ['ไม่ระบุระบบ'];
            const inspector = project.inspectorName || project.engineerName || '-';

            return (
              <div
                key={project.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-6 transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  {/* Quiet 1-line metadata kicker + Title */}
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-1.5">
                      <div className="flex items-center gap-2 font-mono">
                        <span>{project.projectCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-sans font-semibold ${STATUS_TEXT_COLOR[project.status]}`}>
                          {STATUS_LABELS[project.status]}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-slate-400">
                        {project.commissioningDate || project.updatedDate}
                      </span>
                    </div>

                    <h2
                      onClick={() => onOpenProject(project.id)}
                      className="text-lg font-heading font-bold text-slate-900 hover:text-blue-700 transition-colors cursor-pointer leading-snug"
                    >
                      {project.projectName}
                    </h2>
                  </div>

                  {/* Structured 4 Core Project Fields */}
                  <dl className="divide-y divide-slate-100 text-sm border-t border-slate-100">
                    <div className="py-2.5 grid grid-cols-3 gap-3">
                      <dt className="text-xs text-slate-500 font-medium">ระบบที่ติดตั้ง</dt>
                      <dd className="col-span-2 text-xs font-medium text-slate-800 leading-relaxed">
                        {systems.join(' · ')}
                      </dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-3 gap-3">
                      <dt className="text-xs text-slate-500 font-medium">โปรเจ็คเมเนเจอร์</dt>
                      <dd className="col-span-2 text-xs font-medium text-slate-900">
                        {project.projectManager || 'ยังไม่ระบุ'}
                      </dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-3 gap-3">
                      <dt className="text-xs text-slate-500 font-medium">
                        ผู้ตรวจสอบและตั้งค่าระบบ
                      </dt>
                      <dd className="col-span-2 text-xs font-medium text-slate-900">
                        {inspector}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Footer Progress & Actions */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span>อุปกรณ์ {metrics.total} รายการ</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-700">
                      ผ่านทดสอบ {metrics.passPercent}%
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>เอกสาร {metrics.docCount} ไฟล์</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditProject(project)}
                      className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="แก้ไขข้อมูลโครงการ"
                    >
                      <Edit2 className="w-4 h-4" />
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
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="ลบโครงการ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id)}
                      className="ml-1 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>เปิดโครงการ</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

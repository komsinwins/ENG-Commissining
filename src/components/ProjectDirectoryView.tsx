import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Search,
  ArrowRight,
  Edit2,
  Trash2,
  FolderOpen,
  Check,
  LayoutGrid,
  Table2,
  List,
  Columns3,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Project, AVAILABLE_INSTALLED_SYSTEMS, ProjectPersonnelCatalog } from '../types';
import { StorageService } from '../services/storageService';
import { PersonnelSelectField } from './PersonnelSelectField';

type ProjectViewMode = 'grid' | 'table' | 'list' | 'board';

const VIEW_MODE_STORAGE_KEY = 'commissioning_project_view_mode';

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
  Draft: 'text-slate-500',
  'In Progress': 'text-amber-600',
  Commissioned: 'text-blue-600',
  Approved: 'text-emerald-600',
};

const STATUS_TOP_BAR: Record<Project['status'], string> = {
  Draft: 'from-slate-300 to-slate-400',
  'In Progress': 'from-amber-400 via-orange-400 to-amber-500',
  Commissioned: 'from-blue-500 via-indigo-500 to-blue-600',
  Approved: 'from-emerald-500 via-teal-500 to-emerald-600',
};

const BOARD_STATUS_ORDER: Project['status'][] = [
  'In Progress',
  'Commissioned',
  'Approved',
  'Draft',
];

const VIEW_MODE_OPTIONS: { key: ProjectViewMode; label: string; icon: React.ElementType }[] = [
  { key: 'grid', label: 'การ์ด', icon: LayoutGrid },
  { key: 'table', label: 'ตาราง', icon: Table2 },
  { key: 'list', label: 'รายการ', icon: List },
  { key: 'board', label: 'บอร์ดสถานะ', icon: Columns3 },
];

export const ProjectDirectoryView: React.FC<ProjectDirectoryViewProps> = ({
  projects,
  onOpenProject,
  onCreateProject,
  onEditProject,
  onDeleteProject,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | Project['status']>('ALL');
  const [viewMode, setViewMode] = useState<ProjectViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY) as ProjectViewMode | null;
      if (saved && ['grid', 'table', 'list', 'board'].includes(saved)) return saved;
    } catch {
      // ignore localStorage errors
    }
    return 'grid';
  });
  const [isCreateFormExpanded, setIsCreateFormExpanded] = useState(true);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const createSectionRef = useRef<HTMLDivElement>(null);

  // Quick Create State at Bottom (4 Core Fields)
  const [projectName, setProjectName] = useState('');
  const [installedSystems, setInstalledSystems] = useState<string[]>([
    'CCTV',
    'Network Infrastructure',
  ]);
  const [customSystem, setCustomSystem] = useState('');
  const [projectManager, setProjectManager] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [formError, setFormError] = useState('');
  const [personnelCatalog, setPersonnelCatalog] = useState<ProjectPersonnelCatalog>(() =>
    StorageService.getPersonnelCatalog()
  );

  useEffect(() => {
    const refreshCatalog = () => setPersonnelCatalog(StorageService.getPersonnelCatalog());
    window.addEventListener('commissioning:personnel-catalog-updated', refreshCatalog);
    return () => {
      window.removeEventListener('commissioning:personnel-catalog-updated', refreshCatalog);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // ignore localStorage errors
    }
  }, [viewMode]);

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
      setFormError('กรุณาเลือกหรือเพิ่มชื่อผู้ดำเนินงานโครงการ');
      return;
    }
    if (!inspectorName.trim()) {
      setFormError('กรุณาเลือกหรือเพิ่มชื่อผู้ตรวจสอบและตั้งค่าระบบ');
      return;
    }

    onCreateProject({
      projectName: projectName.trim(),
      installedSystems,
      projectManager: projectManager.trim(),
      inspectorName: inspectorName.trim(),
      engineerName: inspectorName.trim(),
      projectCode: StorageService.generateNextProjectCode(),
      commissioningDate: new Date().toISOString().split('T')[0],
      status: 'In Progress',
    });

    setProjectName('');
    setInstalledSystems(['CCTV', 'Network Infrastructure']);
    setCustomSystem('');
    setProjectManager('');
    setInspectorName('');
    setFormError('');
  };

  const scrollToCreateBox = () => {
    setIsCreateFormExpanded(true);
    setTimeout(() => {
      createSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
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

  const renderDeleteOrActionButtons = (project: Project, compact = false) => {
    const isConfirmingDelete = pendingDeleteId === project.id;
    if (isConfirmingDelete) {
      return (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onDeleteProject(project.id);
              setPendingDeleteId(null);
            }}
            className="px-2.5 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            ยืนยันลบ
          </button>
          <button
            type="button"
            onClick={() => setPendingDeleteId(null)}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            ยกเลิก
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onEditProject(project)}
          className={`${
            compact ? 'p-1.5' : 'p-2'
          } text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer`}
          title="แก้ไขข้อมูลโครงการ"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setPendingDeleteId(project.id)}
          className={`${
            compact ? 'p-1.5' : 'p-2'
          } text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer`}
          title="ลบโครงการ"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Top Overview & Filter Controls */}
      <div className="space-y-4">
        <div className="bg-gradient-to-br from-white via-blue-50/55 to-teal-50/45 border border-blue-100/90 rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6 shadow-[0_2px_12px_-6px_rgba(37,99,235,0.1)]">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-slate-900 tracking-tight">
              รายการโครงการทั้งหมด
            </h1>
            <p className="text-sm text-slate-600">
              สลับมุมมองได้ทั้งแบบการ์ด ตาราง รายการกระชับ และบอร์ดสถานะ เพื่อค้นหาและเข้าจัดการโครงการได้ทันที
            </p>
          </div>

          {/* Clean Unboxed Color-Coded Summary Figures */}
          <div className="flex flex-wrap items-center gap-7 text-sm">
            <div>
              <div className="text-[11px] font-medium text-blue-700/80">โครงการ</div>
              <div className="text-2xl font-heading font-semibold text-blue-700 font-mono tabular-nums mt-0.5">
                {projects.length}
              </div>
            </div>
            <div className="h-9 w-px bg-blue-200/70" />
            <div>
              <div className="text-[11px] font-medium text-indigo-700/80">อุปกรณ์รวม</div>
              <div className="text-2xl font-heading font-semibold text-indigo-700 font-mono tabular-nums mt-0.5">
                {totalEquipmentAll}
              </div>
            </div>
            <div className="h-9 w-px bg-blue-200/70" />
            <div>
              <div className="text-[11px] font-medium text-teal-700/80">เอกสารรวม</div>
              <div className="text-2xl font-heading font-semibold text-teal-700 font-mono tabular-nums mt-0.5">
                {totalDocsAll}
              </div>
            </div>
          </div>
        </div>

        {/* Search, Status Filter, and Multi-View Display Switcher */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-blue-500/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหาชื่อโครงการ, ระบบ, ผู้ดำเนินงานโครงการ หรือผู้ตรวจสอบ..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white text-slate-900 border border-blue-100 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Interactive Status Filter Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-blue-100/55 rounded-xl overflow-x-auto">
              {(
                [
                  { key: 'ALL', label: 'ทั้งหมด' },
                  { key: 'In Progress', label: 'กำลังดำเนินการ' },
                  { key: 'Commissioned', label: 'ส่งมอบแล้ว' },
                  { key: 'Approved', label: 'อนุมัติแล้ว' },
                  { key: 'Draft', label: 'แบบร่าง' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFilter(opt.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === opt.key
                      ? 'bg-white text-blue-700 shadow-[0_1px_3px_rgba(37,99,235,0.14)]'
                      : 'text-slate-600 hover:text-blue-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4-Mode View Switcher */}
          <div
            className="flex items-center gap-1 p-1 bg-white border border-blue-100 rounded-xl self-start xl:self-auto overflow-x-auto shadow-[0_1px_3px_rgba(37,99,235,0.06)]"
            role="group"
            aria-label="รูปแบบการแสดงรายการโครงการ"
          >
            {VIEW_MODE_OPTIONS.map((mode) => {
              const Icon = mode.icon;
              const isActive = viewMode === mode.key;
              return (
                <button
                  key={mode.key}
                  type="button"
                  onClick={() => setViewMode(mode.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs shadow-blue-600/20'
                      : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECTION 1: ALL PROJECTS LIST (Multiple View Modes) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">โครงการทั้งหมด</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-blue-700 font-medium">
              แสดง {filteredProjects.length} จาก {projects.length} โครงการ
            </span>
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="bg-white border border-blue-100/90 rounded-2xl p-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
              <FolderOpen className="w-5 h-5" />
            </div>
            <h3 className="text-base font-heading font-semibold text-slate-900">
              {projects.length === 0 ? 'ยังไม่มีโครงการในระบบ' : 'ไม่พบโครงการที่ตรงกับเงื่อนไขการค้นหา'}
            </h3>
            <p className="text-sm text-slate-500 mt-1.5 mb-6 max-w-md mx-auto">
              สามารถสร้างโครงการใหม่ได้จากช่องสร้างโครงการใหม่ด้านล่าง
            </p>
            <button
              type="button"
              onClick={scrollToCreateBox}
              className="px-5 py-2.5 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm shadow-blue-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ไปยังช่องสร้างโครงการใหม่</span>
            </button>
          </div>
        ) : (
          <>
            {/* VIEW MODE 1: CARDS / GRID */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                      className="group bg-white border border-blue-100/90 hover:border-blue-300/90 rounded-2xl overflow-hidden transition-all duration-200 hover:shadow-[0_14px_32px_-14px_rgba(37,99,235,0.18)] flex flex-col justify-between"
                    >
                      <div className={`h-1 w-full bg-gradient-to-r ${STATUS_TOP_BAR[project.status]}`} />
                      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                        <div className="space-y-5">
                          <div>
                            <div className="flex items-center justify-between gap-3 text-xs text-slate-400 mb-2">
                              <div className="flex items-center gap-2 font-mono">
                                <span className="text-indigo-600/90 font-medium">
                                  {project.projectCode}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className={`font-sans font-semibold ${STATUS_TEXT_COLOR[project.status]}`}>
                                  {STATUS_LABELS[project.status]}
                                </span>
                              </div>
                              <span className="font-mono tabular-nums text-[11px]">
                                {project.commissioningDate || project.updatedDate}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onOpenProject(project.id)}
                              className="text-left text-lg font-heading font-semibold text-slate-900 group-hover:text-blue-700 transition-colors cursor-pointer leading-snug"
                            >
                              {project.projectName}
                            </button>
                          </div>

                          <div className="space-y-3 pt-4 border-t border-slate-100">
                            <div>
                              <div className="text-[11px] font-medium text-indigo-500/80 mb-0.5">
                                ระบบที่ติดตั้ง
                              </div>
                              <div className="text-xs font-medium text-slate-800 leading-relaxed">
                                {systems.join('  ·  ')}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 pt-1">
                              <div>
                                <div className="text-[11px] font-medium text-slate-400 mb-0.5">
                                  ผู้ดำเนินงานโครงการ
                                </div>
                                <div className="text-xs font-medium text-slate-900 truncate">
                                  {project.projectManager || 'ยังไม่ระบุ'}
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] font-medium text-slate-400 mb-0.5">
                                  ผู้ตรวจสอบและตั้งค่าระบบ
                                </div>
                                <div className="text-xs font-medium text-slate-900 truncate">
                                  {inspector}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4 pt-4 border-t border-slate-100">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                              <div className="flex items-center gap-2">
                                <span>อุปกรณ์ {metrics.total} รายการ</span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span>เอกสาร {metrics.docCount} ไฟล์</span>
                              </div>
                              <span className="font-mono font-semibold text-teal-700">
                                {metrics.passPercent}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-blue-50 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-500 rounded-full transition-all duration-300"
                                style={{ width: `${metrics.passPercent}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            {renderDeleteOrActionButtons(project)}

                            <button
                              type="button"
                              onClick={() => onOpenProject(project.id)}
                              className="px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50/90 hover:bg-gradient-to-r hover:from-blue-600 hover:to-indigo-600 hover:text-white rounded-xl transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>เปิดโครงการ</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* VIEW MODE 2: TABLE */}
            {viewMode === 'table' && (
              <div className="bg-white border border-blue-100/90 rounded-2xl overflow-hidden shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-teal-50/50 text-slate-700 font-semibold text-[11px] border-b border-blue-100">
                        <th className="py-3.5 px-4 min-w-[110px]">รหัสโครงการ</th>
                        <th className="py-3.5 px-4 min-w-[220px]">ชื่อโครงการ</th>
                        <th className="py-3.5 px-4 min-w-[180px]">ระบบที่ติดตั้ง</th>
                        <th className="py-3.5 px-4 min-w-[150px]">ผู้ดำเนินงานโครงการ</th>
                        <th className="py-3.5 px-4 min-w-[155px]">ผู้ตรวจสอบและตั้งค่าระบบ</th>
                        <th className="py-3.5 px-4 min-w-[100px]">สถานะ</th>
                        <th className="py-3.5 px-4 min-w-[130px]">ความคืบหน้า</th>
                        <th className="py-3.5 px-4 text-right min-w-[170px]">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50/80 text-slate-700">
                      {filteredProjects.map((project) => {
                        const metrics = getProjectMetrics(project.id);
                        const systems =
                          Array.isArray(project.installedSystems) &&
                          project.installedSystems.length > 0
                            ? project.installedSystems
                            : ['ไม่ระบุระบบ'];
                        const inspector = project.inspectorName || project.engineerName || '-';

                        return (
                          <tr
                            key={project.id}
                            className="hover:bg-blue-50/35 transition-colors align-middle"
                          >
                            <td className="py-3.5 px-4 font-mono text-indigo-600/90 font-medium whitespace-nowrap">
                              {project.projectCode}
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                onClick={() => onOpenProject(project.id)}
                                className="text-left font-semibold text-slate-900 hover:text-blue-700 transition-colors cursor-pointer"
                              >
                                {project.projectName}
                              </button>
                              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                                อุปกรณ์ {metrics.total} · เอกสาร {metrics.docCount}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 leading-relaxed">
                              {systems.join(' · ')}
                            </td>
                            <td className="py-3.5 px-4 font-medium text-slate-800">
                              {project.projectManager || 'ยังไม่ระบุ'}
                            </td>
                            <td className="py-3.5 px-4 text-slate-700">{inspector}</td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className={`font-semibold ${STATUS_TEXT_COLOR[project.status]}`}>
                                {STATUS_LABELS[project.status]}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-blue-50 rounded-full overflow-hidden min-w-[56px]">
                                  <div
                                    className="h-full bg-gradient-to-r from-blue-600 to-teal-500 rounded-full"
                                    style={{ width: `${metrics.passPercent}%` }}
                                  />
                                </div>
                                <span className="font-mono font-semibold text-teal-700 tabular-nums text-[11px]">
                                  {metrics.passPercent}%
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-end gap-1.5">
                                {renderDeleteOrActionButtons(project, true)}
                                <button
                                  type="button"
                                  onClick={() => onOpenProject(project.id)}
                                  className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-lg transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                >
                                  <span>เปิด</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW MODE 3: COMPACT LIST */}
            {viewMode === 'list' && (
              <div className="bg-white border border-blue-100/90 rounded-2xl divide-y divide-blue-50/90 overflow-hidden shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)]">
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
                      className="p-4 sm:px-6 hover:bg-blue-50/35 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-indigo-600/90 font-medium">
                            {project.projectCode}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className={`font-semibold ${STATUS_TEXT_COLOR[project.status]}`}>
                            {STATUS_LABELS[project.status]}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-slate-400 font-mono tabular-nums text-[11px]">
                            {project.commissioningDate || project.updatedDate}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="text-left text-base font-heading font-semibold text-slate-900 hover:text-blue-700 transition-colors cursor-pointer block truncate max-w-full"
                        >
                          {project.projectName}
                        </button>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="text-slate-700 font-medium">
                            ระบบ: {systems.join(', ')}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span>ผู้ดำเนินงานโครงการ: {project.projectManager || 'ยังไม่ระบุ'}</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span>ผู้ตรวจสอบ: {inspector}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 shrink-0">
                        <div className="w-36 space-y-1">
                          <div className="flex items-center justify-between text-[11px] tabular-nums">
                            <span className="text-slate-400">
                              {metrics.total} อุปกรณ์ · {metrics.docCount} ไฟล์
                            </span>
                            <span className="font-mono font-semibold text-teal-700">
                              {metrics.passPercent}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-blue-50 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-600 to-teal-500 rounded-full"
                              style={{ width: `${metrics.passPercent}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {renderDeleteOrActionButtons(project, true)}
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-gradient-to-r hover:from-blue-600 hover:to-indigo-600 hover:text-white rounded-xl transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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

            {/* VIEW MODE 4: STATUS BOARD */}
            {viewMode === 'board' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
                {BOARD_STATUS_ORDER.map((statusKey) => {
                  const columnProjects = filteredProjects.filter((p) => p.status === statusKey);
                  return (
                    <div
                      key={statusKey}
                      className="bg-white/80 border border-blue-100/90 rounded-2xl overflow-hidden flex flex-col"
                    >
                      <div className={`h-1 w-full bg-gradient-to-r ${STATUS_TOP_BAR[statusKey]}`} />
                      <div className="px-4 py-3.5 border-b border-blue-50 flex items-center justify-between">
                        <span className={`text-xs font-semibold ${STATUS_TEXT_COLOR[statusKey]}`}>
                          {STATUS_LABELS[statusKey]}
                        </span>
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          {columnProjects.length}
                        </span>
                      </div>

                      <div className="p-3 space-y-3">
                        {columnProjects.length === 0 ? (
                          <div className="py-8 text-center text-xs text-slate-400">
                            ไม่มีโครงการในสถานะนี้
                          </div>
                        ) : (
                          columnProjects.map((project) => {
                            const metrics = getProjectMetrics(project.id);
                            const systems =
                              Array.isArray(project.installedSystems) &&
                              project.installedSystems.length > 0
                                ? project.installedSystems
                                : ['ไม่ระบุระบบ'];
                            return (
                              <div
                                key={project.id}
                                className="bg-white border border-slate-200/80 hover:border-blue-300 rounded-xl p-4 space-y-3 transition-all hover:shadow-[0_8px_20px_-12px_rgba(37,99,235,0.2)]"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mb-1">
                                    <span className="text-indigo-600/90">{project.projectCode}</span>
                                    <span className="tabular-nums text-teal-700 font-semibold">
                                      {metrics.passPercent}%
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onOpenProject(project.id)}
                                    className="text-left text-sm font-heading font-semibold text-slate-900 hover:text-blue-700 transition-colors cursor-pointer leading-snug"
                                  >
                                    {project.projectName}
                                  </button>
                                </div>

                                <div className="text-[11px] text-slate-500 space-y-1">
                                  <div className="truncate text-slate-700">
                                    {systems.join(' · ')}
                                  </div>
                                  <div className="truncate">
                                    ผู้ดำเนินงาน: {project.projectManager || 'ยังไม่ระบุ'}
                                  </div>
                                  <div className="truncate">
                                    ผู้ตรวจ: {project.inspectorName || project.engineerName || '-'}
                                  </div>
                                </div>

                                <div className="w-full h-1 bg-blue-50 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-blue-600 to-teal-500 rounded-full"
                                    style={{ width: `${metrics.passPercent}%` }}
                                  />
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                  {renderDeleteOrActionButtons(project, true)}
                                  <button
                                    type="button"
                                    onClick={() => onOpenProject(project.id)}
                                    className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <span>เปิด</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* SECTION 2: CREATE NEW PROJECT BOX (Moved to the Bottom) */}
      <section ref={createSectionRef} className="pt-2">
        <div className="bg-white border border-blue-200/80 rounded-2xl overflow-hidden shadow-[0_4px_20px_-10px_rgba(37,99,235,0.14)]">
          <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-500" />
          <div className="px-6 sm:px-7 py-5 flex items-center justify-between gap-4 bg-gradient-to-r from-blue-50/50 via-white to-teal-50/40 border-b border-blue-100/70">
            <div>
              <h2 className="text-base font-heading font-semibold text-slate-900">
                สร้างโครงการใหม่
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                กรอกข้อมูลหลัก 4 รายการด้านล่างเพื่อสร้างและเปิดโครงการใหม่ทันที
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateFormExpanded(!isCreateFormExpanded)}
              className="px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isCreateFormExpanded ? (
                <>
                  <span>ย่อช่องสร้างโครงการ</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>เปิดช่องสร้างโครงการ</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {isCreateFormExpanded && (
            <form onSubmit={handleInlineCreateSubmit} className="p-6 sm:p-7 space-y-5">
              {formError && (
                <div className="px-4 py-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                {/* 1. ชื่อโครงการ */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    1. ชื่อโครงการ <span className="text-rose-500">*</span>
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
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden transition-all"
                  />
                </div>

                {/* 3. ชื่อผู้ดำเนินงานโครงการ (เลือก / เพิ่ม / ลบได้) */}
                <PersonnelSelectField
                  label="3. ชื่อผู้ดำเนินงานโครงการ"
                  required
                  value={projectManager}
                  onChange={(val) => {
                    setProjectManager(val);
                    if (formError) setFormError('');
                  }}
                  options={personnelCatalog.projectManagers}
                  onAddOption={(name) =>
                    setPersonnelCatalog(StorageService.addProjectManagerOption(name))
                  }
                  onRemoveOption={(name) =>
                    setPersonnelCatalog(StorageService.removeProjectManagerOption(name))
                  }
                  selectPlaceholder="-- เลือกชื่อผู้ดำเนินงานโครงการ --"
                  addPlaceholder="พิมพ์ชื่อผู้ดำเนินงานโครงการใหม่..."
                  emptyText="ยังไม่มีรายชื่อผู้ดำเนินงานโครงการ"
                  accent="blue"
                />

                {/* 4. ชื่อผู้ตรวจสอบและตั้งค่าระบบ (เลือก / เพิ่ม / ลบได้) */}
                <PersonnelSelectField
                  label="4. ชื่อผู้ตรวจสอบและตั้งค่าระบบ"
                  required
                  value={inspectorName}
                  onChange={(val) => {
                    setInspectorName(val);
                    if (formError) setFormError('');
                  }}
                  options={personnelCatalog.inspectors}
                  onAddOption={(name) =>
                    setPersonnelCatalog(StorageService.addInspectorOption(name))
                  }
                  onRemoveOption={(name) =>
                    setPersonnelCatalog(StorageService.removeInspectorOption(name))
                  }
                  selectPlaceholder="-- เลือกชื่อผู้ตรวจสอบและตั้งค่าระบบ --"
                  addPlaceholder="พิมพ์ชื่อผู้ตรวจสอบใหม่..."
                  emptyText="ยังไม่มีรายชื่อผู้ตรวจสอบและตั้งค่าระบบ"
                  accent="teal"
                />
              </div>

              {/* 2. ระบบที่ติดตั้ง */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  2. ระบบที่ติดตั้ง <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {AVAILABLE_INSTALLED_SYSTEMS.map((sys) => {
                    const isSelected = installedSystems.includes(sys);
                    return (
                      <button
                        key={sys}
                        type="button"
                        onClick={() => toggleSystem(sys)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 border-blue-600 text-white shadow-xs shadow-blue-600/20'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50/40'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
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
                      className="px-3 py-1.5 text-xs bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden w-44"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSystem}
                      className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl cursor-pointer transition-colors"
                    >
                      เพิ่ม
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  รหัสโครงการอัตโนมัติ:{' '}
                  <span className="font-mono font-semibold text-indigo-700">
                    {StorageService.generateNextProjectCode()}
                  </span>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm shadow-blue-600/20"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>บันทึกและเปิดโครงการใหม่</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};

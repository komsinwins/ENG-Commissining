import React, { useState, useEffect } from 'react';
import {
  Building2,
  FolderKanban,
  Users,
  Search,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  Globe,
  Plus,
  AlertCircle,
  Hash,
  Briefcase,
  FileText,
} from 'lucide-react';
import { ClickDoCustomer, ClickDoProject, Project } from '../types';
import { clickDoService } from '../services/clickDoService';
import { Modal } from './Modal';

interface ClickDoDatabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingProjects: Project[];
  onImportClickDoProject: (cdProject: ClickDoProject) => void;
  onSelectCustomerForNewProject?: (customer: ClickDoCustomer) => void;
  onSelectExistingProject?: (projectId: string) => void;
}

export const ClickDoDatabaseModal: React.FC<ClickDoDatabaseModalProps> = ({
  isOpen,
  onClose,
  existingProjects,
  onImportClickDoProject,
  onSelectCustomerForNewProject,
  onSelectExistingProject,
}) => {
  const [activeTab, setActiveTab] = useState<'projects' | 'customers' | 'sync'>('projects');
  const [customers, setCustomers] = useState<ClickDoCustomer[]>([]);
  const [projects, setProjects] = useState<ClickDoProject[]>([]);
  const [searchProjectQuery, setSearchProjectQuery] = useState('');
  const [searchCustomerQuery, setSearchCustomerQuery] = useState('');
  const [selectedScope, setSelectedScope] = useState<string>('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const loadData = () => {
    setCustomers(clickDoService.getCustomers());
    setProjects(clickDoService.getProjects());
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const result = await clickDoService.syncWithClickDoApi();
      loadData();
      setSyncMessage({
        text: `${result.message} (พบลูกค้า ${result.customersCount} รายการ, โครงการ ${result.projectsCount} โครงการ)`,
        type: 'success',
      });
    } catch (err) {
      setSyncMessage({
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการซิงค์ข้อมูล',
        type: 'error',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Filter projects
  const filteredProjects = projects.filter((p) => {
    const query = searchProjectQuery.toLowerCase();
    const matchQuery =
      p.projectName.toLowerCase().includes(query) ||
      p.projectCode.toLowerCase().includes(query) ||
      p.customerName.toLowerCase().includes(query) ||
      p.projectManager.toLowerCase().includes(query) ||
      p.siteLocation.toLowerCase().includes(query);

    const matchScope =
      selectedScope === 'all' ||
      p.scopes.some((s) => s.toLowerCase().includes(selectedScope.toLowerCase()));

    return matchQuery && matchScope;
  });

  // Filter customers
  const filteredCustomers = customers.filter((c) => {
    const query = searchCustomerQuery.toLowerCase();
    return (
      c.customerName.toLowerCase().includes(query) ||
      c.customerCode.toLowerCase().includes(query) ||
      c.contactPerson.toLowerCase().includes(query) ||
      c.taxId.includes(query) ||
      c.address.toLowerCase().includes(query)
    );
  });

  // Check how many are imported
  const importedCount = projects.filter((cd) =>
    existingProjects.some((p) => p.clickDoProjectId === cd.id || p.projectCode === cd.projectCode)
  ).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="ฐานข้อมูลลูกค้าและโครงการจากแอป Click Do"
      subtitle="อ้างอิงและเชื่อมโยงข้อมูลลูกค้า, สัญญา, ไซต์งาน และโครงการคอมมิสชันนิ่งจากแอป Click Do โดยตรง"
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* Top Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200/80 rounded-xl">
            <div className="flex items-center gap-2 text-blue-700 mb-1">
              <FolderKanban className="w-4 h-4" />
              <span className="text-xs font-semibold">โครงการใน Click Do</span>
            </div>
            <div className="text-2xl font-bold text-slate-800">{projects.length}</div>
            <div className="text-[11px] text-blue-600 font-medium">พร้อมอ้างอิงและนำเข้า</div>
          </div>

          <div className="p-3 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-xl">
            <div className="flex items-center gap-2 text-emerald-700 mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-xs font-semibold">นำเข้าคอมมิสชันนิ่งแล้ว</span>
            </div>
            <div className="text-2xl font-bold text-slate-800">{importedCount}</div>
            <div className="text-[11px] text-emerald-600 font-medium">
              จากทั้งหมด {projects.length} โครงการ
            </div>
          </div>

          <div className="p-3 bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-200/80 rounded-xl">
            <div className="flex items-center gap-2 text-purple-700 mb-1">
              <Building2 className="w-4 h-4" />
              <span className="text-xs font-semibold">ลูกค้าในฐานข้อมูล</span>
            </div>
            <div className="text-2xl font-bold text-slate-800">{customers.length}</div>
            <div className="text-[11px] text-purple-600 font-medium">หน่วยงาน / บริษัท</div>
          </div>

          <div className="p-3 bg-slate-850 border border-slate-700/80 rounded-xl text-white">
            <div className="flex items-center gap-2 text-teal-300 mb-1">
              <RefreshCw className="w-4 h-4" />
              <span className="text-xs font-semibold">การซิงค์ Click Do</span>
            </div>
            <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              ฐานข้อมูลพร้อมใช้งาน
            </div>
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className="mt-2 w-full py-1 bg-teal-600 hover:bg-teal-500 active:scale-95 text-white text-[11px] font-semibold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'กำลังซิงค์...' : 'ซิงค์ข้อมูลล่าสุด'}
            </button>
          </div>
        </div>

        {/* Sync message alert */}
        {syncMessage && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
              syncMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {syncMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              )}
              <span>{syncMessage.text}</span>
            </div>
            <button
              onClick={() => setSyncMessage(null)}
              className="text-slate-400 hover:text-slate-600 font-bold px-1"
            >
              ✕
            </button>
          </div>
        )}

        {/* Tab navigation */}
        <div className="flex border-b border-slate-200 gap-1">
          <button
            onClick={() => setActiveTab('projects')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'projects'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FolderKanban className="w-4 h-4" />
            โครงการใน Click Do ({projects.length})
          </button>
          <button
            onClick={() => setActiveTab('customers')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'customers'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            ฐานข้อมูลลูกค้า ({customers.length})
          </button>
          <button
            onClick={() => setActiveTab('sync')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'sync'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Globe className="w-4 h-4" />
            ตั้งค่าและการเชื่อมต่อ API Click Do
          </button>
        </div>

        {/* TAB 1: PROJECTS */}
        {activeTab === 'projects' && (
          <div className="space-y-3">
            {/* Search and filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อโครงการ, รหัส, ลูกค้า, หรือ PM..."
                  value={searchProjectQuery}
                  onChange={(e) => setSearchProjectQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-800 placeholder-slate-400 shadow-xs"
                />
              </div>

              {/* Scope filter */}
              <select
                value={selectedScope}
                onChange={(e) => setSelectedScope(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-700 shadow-xs cursor-pointer"
              >
                <option value="all">ทุกขอบเขตระบบงาน</option>
                <option value="cctv">ระบบ CCTV</option>
                <option value="access">ระบบ Access Control</option>
                <option value="fire">ระบบ Fire Alarm</option>
                <option value="switch">ระบบ Network / Switch</option>
              </select>
            </div>

            {/* Project List */}
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredProjects.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500 text-xs">
                  ไม่พบโครงการ Click Do ที่ตรงกับการค้นหา
                </div>
              ) : (
                filteredProjects.map((cdProj) => {
                  const importedProject = existingProjects.find(
                    (p) =>
                      p.clickDoProjectId === cdProj.id ||
                      p.projectCode === cdProj.projectCode ||
                      p.clickDoProjectCode === cdProj.projectCode
                  );
                  const isImported = Boolean(importedProject);

                  return (
                    <div
                      key={cdProj.id}
                      className={`p-4 rounded-xl border transition-all ${
                        isImported
                          ? 'bg-slate-50/80 border-emerald-300/80 shadow-xs'
                          : 'bg-white hover:bg-blue-50/30 border-slate-200 hover:border-blue-300 shadow-xs'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-[200px]">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-blue-100 text-blue-700 border border-blue-200 font-mono">
                              {cdProj.projectCode}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              สัญญา: {cdProj.contractNumber}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                                cdProj.status === 'Commissioned'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : cdProj.status === 'Ready for Commissioning'
                                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                                  : 'bg-sky-100 text-sky-800 border-sky-300'
                              }`}
                            >
                              {cdProj.status}
                            </span>
                            {isImported && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500 text-white flex items-center gap-1 shadow-xs">
                                <CheckCircle2 className="w-3 h-3" />
                                อยู่ในระบบคอมมิสชันนิ่งแล้ว
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm font-bold text-slate-900 leading-snug">
                            {cdProj.projectName}
                          </h3>

                          <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-medium mt-1">
                            <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>{cdProj.customerName}</span>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2">
                          {isImported ? (
                            <button
                              onClick={() => {
                                if (importedProject && onSelectExistingProject) {
                                  onSelectExistingProject(importedProject.id);
                                  onClose();
                                }
                              }}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              เปิดดูโครงการนี้
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                onImportClickDoProject(cdProj);
                                onClose();
                              }}
                              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5 active:scale-95 border border-blue-400 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              🚀 นำเข้าสู่ระบบคอมมิสชันนิ่ง
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-100/70 p-2.5 rounded-lg border border-slate-200/60 mt-2.5">
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                          <span className="truncate" title={cdProj.siteLocation}>
                            {cdProj.siteLocation}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <Briefcase className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                          <span className="truncate">PM: {cdProj.projectManager}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                          <span>เป้าหมายตรวจรับ: {cdProj.targetCommissioningDate}</span>
                        </div>
                      </div>

                      {/* Scopes & Budget */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-200/60">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                            <Layers className="w-3 h-3 text-slate-400" />
                            ระบบงาน:
                          </span>
                          {cdProj.scopes.map((scope, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 text-[10px] font-medium bg-white text-slate-700 rounded-md border border-slate-200"
                            >
                              {scope}
                            </span>
                          ))}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-700">
                          งบประมาณ: <span className="text-emerald-700 font-bold">{cdProj.budget}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CUSTOMERS */}
        {activeTab === 'customers' && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="ค้นหาชื่อลูกค้า, รหัส CUST, ผู้ติดต่อ, เลขผู้เสียภาษี..."
                value={searchCustomerQuery}
                onChange={(e) => setSearchCustomerQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-800 placeholder-slate-400 shadow-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
              {filteredCustomers.length === 0 ? (
                <div className="col-span-2 p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500 text-xs">
                  ไม่พบข้อมูลลูกค้าที่ตรงกับการค้นหา
                </div>
              ) : (
                filteredCustomers.map((cust) => (
                  <div
                    key={cust.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-purple-100 text-purple-700 border border-purple-200 font-mono">
                          {cust.customerCode}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-slate-100 text-slate-600">
                          {cust.industry}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 leading-snug mb-2">
                        {cust.customerName}
                      </h4>

                      <div className="space-y-1.5 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-150">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                          <span className="font-medium text-slate-800">{cust.contactPerson}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                          <span>{cust.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                          <span className="truncate">{cust.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Hash className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>เลขผู้เสียภาษี: {cust.taxId}</span>
                        </div>
                        <div className="flex items-start gap-1.5 pt-1 border-t border-slate-200/60">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0 mt-0.5" />
                          <span className="line-clamp-2 text-slate-500">{cust.address}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 font-medium">
                        โครงการใน Click Do: <strong className="text-blue-600">{cust.activeProjectsCount}</strong>
                      </span>
                      {onSelectCustomerForNewProject && (
                        <button
                          onClick={() => {
                            onSelectCustomerForNewProject(cust);
                            onClose();
                          }}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold rounded-lg border border-blue-200 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                        >
                          <Plus className="w-3 h-3" />
                          สร้างโครงการใหม่ให้ลูกค้านี้
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SYNC & SETTINGS */}
        {activeTab === 'sync' && (
          <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  ระบบเชื่อมต่อฐานข้อมูลภายนอก Click Do (Click Do API Integration)
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  ระบบนี้ดึงข้อมูลลูกค้าและโครงการจาก API ของแอป Click Do เพื่อใช้เป็นฐานข้อมูลกลาง
                  ช่วยให้วิศวกรไม่ต้องกรอกข้อมูลซ้ำซ้อน และรักษาความถูกต้องของรหัสโครงการ สัญญา และขอบเขตงานระบบ
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="font-semibold text-slate-800">API Endpoint สำหรับ Click Do:</div>
              <code className="block p-2 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px] overflow-x-auto">
                GET /api/clickdo/projects &amp; GET /api/clickdo/customers
              </code>
              <p className="text-[11px] text-slate-500">
                หากเซิร์ฟเวอร์ออฟไลน์ ระบบจะใช้งาน Local Database Cache จากแอป Click Do โดยอัตโนมัติ
                ทำให้ทำงานต่อได้อย่างต่อเนื่องโดยไม่สะดุด
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  clickDoService.resetToDefaults();
                  loadData();
                  setSyncMessage({
                    text: 'รีเซ็ตฐานข้อมูล Click Do กลับเป็นค่าตั้งต้นเรียบร้อยแล้ว',
                    type: 'info',
                  });
                }}
                className="text-xs text-slate-500 hover:text-red-600 underline cursor-pointer"
              >
                คืนค่าฐานข้อมูล Click Do เป็นค่าเริ่มต้น
              </button>

              <button
                onClick={handleSync}
                disabled={isSyncing}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'กำลังเชื่อมต่อ...' : 'ทดสอบการเชื่อมต่อ & ซิงค์ข้อมูล'}
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>ฐานข้อมูลรับรองโดย Click Do Engineering Platform</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-xl transition-all cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </Modal>
  );
};

import React, { useState, useEffect } from 'react';
import {
  PieChart as PieIcon,
  BarChart3,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldCheck,
  Video,
  KeyRound,
  Flame,
  Network,
  Cpu,
  ArrowRight,
  TrendingUp,
  FolderKanban,
  Plus,
  RefreshCw,
  Server,
  Database,
  Globe,
  Settings,
  Check,
  FolderPlus,
  Sparkles,
  Building2,
  MapPin,
  UserCheck,
  Calendar,
  RotateCcw,
  Link2,
  Users,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Project,
  Equipment,
  VlanIpRange,
  IpSetting,
  CctvConfig,
  RecorderConfig,
  AccessControlConfig,
  FireAlarmConfig,
  TabType,
  ClickDoProject,
  ClickDoCustomer,
} from '../types';
import { apiService, getApiBaseUrl, setApiBaseUrl } from '../services/apiService';
import { clickDoService } from '../services/clickDoService';
import { CreateProjectModal } from './CreateProjectModal';

interface DashboardViewProps {
  projects?: Project[];
  activeProject?: Project;
  onSelectProject?: (id: string) => void;
  onCreateProject?: (project: Partial<Project>) => Promise<void> | void;
  onRefreshProjects?: () => void;
  onOpenClickDoModal?: () => void;
  onImportClickDoProject?: (cdProject: ClickDoProject) => void;
  apiSource?: 'api' | 'cache';
  apiMessage?: string;
  equipmentList: Equipment[];
  vlanList: VlanIpRange[];
  ipSettingList: IpSetting[];
  cctvList: CctvConfig[];
  recorderList: RecorderConfig[];
  accessControlList: AccessControlConfig[];
  fireAlarmList?: FireAlarmConfig[];
  documentCount?: number;
  onNavigateTab: (tab: TabType) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  projects = [],
  activeProject,
  onSelectProject,
  onCreateProject,
  onRefreshProjects,
  onOpenClickDoModal,
  onImportClickDoProject,
  apiSource = 'cache',
  apiMessage,
  equipmentList,
  vlanList,
  ipSettingList,
  cctvList,
  recorderList,
  accessControlList,
  fireAlarmList = [],
  documentCount = 0,
  onNavigateTab,
}) => {
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [isInlineCreateOpen, setIsInlineCreateOpen] = useState(false);
  const [isApiSettingsOpen, setIsApiSettingsOpen] = useState(false);
  const [customIpUrl, setCustomIpUrl] = useState(getApiBaseUrl());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [clickDoProjects, setClickDoProjects] = useState<ClickDoProject[]>([]);
  const [clickDoCustomers, setClickDoCustomers] = useState<ClickDoCustomer[]>([]);

  useEffect(() => {
    setClickDoProjects(clickDoService.getProjects());
    setClickDoCustomers(clickDoService.getCustomers());
  }, []);

  const [newForm, setNewForm] = useState({
    projectName: '',
    clientName: '',
    installationSite: '',
    projectCode: `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    engineerName: '',
    commissioningDate: new Date().toISOString().split('T')[0],
    clickDoProjectId: '',
    clickDoCustomerId: '',
    clickDoProjectCode: '',
  });

  const handleSelectInlineClickDoProject = (cdId: string) => {
    if (!cdId) {
      setNewForm((prev) => ({
        ...prev,
        clickDoProjectId: '',
        clickDoCustomerId: '',
        clickDoProjectCode: '',
      }));
      return;
    }
    const cd = clickDoService.getProjectById(cdId);
    if (cd) {
      setNewForm({
        projectName: cd.projectName,
        clientName: cd.customerName,
        installationSite: cd.siteLocation,
        projectCode: cd.projectCode,
        engineerName: cd.projectManager,
        commissioningDate: cd.targetCommissioningDate || new Date().toISOString().split('T')[0],
        clickDoProjectId: cd.id,
        clickDoCustomerId: cd.customerId,
        clickDoProjectCode: cd.projectCode,
      });
    }
  };

  const handleSelectInlineClickDoCustomer = (custId: string) => {
    if (!custId) return;
    const cust = clickDoService.getCustomerById(custId);
    if (cust) {
      setNewForm((prev) => ({
        ...prev,
        clientName: cust.customerName,
        installationSite: cust.address || prev.installationSite,
        clickDoCustomerId: cust.id,
      }));
    }
  };

  const handleApplyPreset = (type: 'office' | 'factory' | 'mall') => {
    const year = new Date().getFullYear();
    if (type === 'office') {
      setNewForm({
        projectName: 'โครงการ อาคารสำนักงานสุขุมวิท ไพร์ม ทาวเวอร์',
        clientName: 'บริษัท สุขุมวิท แอสเซท ดีเวลลอปเมนท์ จำกัด',
        projectCode: `PRJ-${year}-SKV`,
        installationSite: 'เลขที่ 88/1 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร',
        engineerName: 'นายวิศวกร สายตรวจงาน (กว.12345)',
        commissioningDate: new Date().toISOString().split('T')[0],
        clickDoProjectId: 'CD-PRJ-003',
        clickDoCustomerId: 'CD-CUST-003',
        clickDoProjectCode: 'CD-PRJ-2026-SKV',
      });
    } else if (type === 'factory') {
      setNewForm({
        projectName: 'โครงการ ระบบรักษาความปลอดภัย โรงงานอุตสาหกรรมชลบุรี',
        clientName: 'บริษัท อีสเทิร์น พรีซิชั่น เมนูแฟคเจอริ่ง จำกัด',
        projectCode: `PRJ-${year}-CBR`,
        installationSite: 'นิคมอุตสาหกรรมอมตะซิตี้ ต.ดอนหัวฬ่อ อ.เมือง จ.ชลบุรี',
        engineerName: 'นายสมเกียรติ มั่นคง (Network Lead)',
        commissioningDate: new Date().toISOString().split('T')[0],
        clickDoProjectId: 'CD-PRJ-004',
        clickDoCustomerId: 'CD-CUST-004',
        clickDoProjectCode: 'CD-PRJ-2026-CBR',
      });
    } else if (type === 'mall') {
      setNewForm({
        projectName: 'โครงการ ระบบ CCTV และ Access Control ศูนย์การค้าเซ็นทรัลสแควร์',
        clientName: 'บริษัท รีเทล ดีเวลลอปเมนท์ โฮลดิ้ง จำกัด',
        projectCode: `PRJ-${year}-MALL`,
        installationSite: 'ถนนพหลโยธิน แขวงลาดยาว เขตจตุจักร กรุงเทพฯ',
        engineerName: 'นายธีระพล เอกสิทธิ์ (Senior Security Eng.)',
        commissioningDate: new Date().toISOString().split('T')[0],
        clickDoProjectId: 'CD-PRJ-005',
        clickDoCustomerId: 'CD-CUST-005',
        clickDoProjectCode: 'CD-PRJ-2026-MALL',
      });
    }
  };

  const handleResetInlineForm = () => {
    setNewForm({
      projectName: '',
      clientName: '',
      installationSite: '',
      projectCode: `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      engineerName: '',
      commissioningDate: new Date().toISOString().split('T')[0],
      clickDoProjectId: '',
      clickDoCustomerId: '',
      clickDoProjectCode: '',
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.projectName.trim()) return;
    setIsSubmitting(true);
    try {
      if (onCreateProject) {
        await onCreateProject({
          ...newForm,
          status: 'Draft',
        });
      }
      handleResetInlineForm();
      setIsNewProjectOpen(false);
      setIsInlineCreateOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveApiUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setApiBaseUrl(customIpUrl);
    setIsApiSettingsOpen(false);
    if (onRefreshProjects) {
      onRefreshProjects();
    }
  };

  // System Breakdown
  const systemCounts = {
    CCTV: equipmentList.filter((e) => e.systemType === 'CCTV').length,
    'Access Control': equipmentList.filter((e) => e.systemType === 'Access Control').length,
    'Fire Alarm': equipmentList.filter((e) => e.systemType === 'Fire Alarm').length,
    Network: equipmentList.filter((e) => e.systemType === 'Network').length,
    Other: equipmentList.filter((e) => e.systemType === 'Other' || e.systemType === 'Management').length,
  };

  const systemPieData = [
    { name: 'CCTV System', value: systemCounts.CCTV, color: '#2563eb' },
    { name: 'Access Control', value: systemCounts['Access Control'], color: '#d97706' },
    { name: 'Fire Alarm', value: systemCounts['Fire Alarm'], color: '#dc2626' },
    { name: 'Network Infra', value: systemCounts.Network, color: '#4f46e5' },
    { name: 'Other/Mgmt', value: systemCounts.Other, color: '#64748b' },
  ].filter((d) => d.value > 0);

  // Status Breakdown
  const passedCount = equipmentList.filter((e) => e.status === 'Passed').length;
  const inProgressCount = equipmentList.filter((e) => e.status === 'In Progress').length;
  const pendingCount = equipmentList.filter((e) => e.status === 'Pending').length;
  const failedCount = equipmentList.filter((e) => e.status === 'Failed').length;
  const totalEquipment = equipmentList.length;

  const passPercentage =
    totalEquipment > 0 ? Math.round((passedCount / totalEquipment) * 100) : 0;

  const statusPieData = [
    { name: 'Passed (ผ่าน)', value: passedCount, color: '#10b981' },
    { name: 'In Progress', value: inProgressCount, color: '#f59e0b' },
    { name: 'Pending', value: pendingCount, color: '#94a3b8' },
    { name: 'Failed (ไม่ผ่าน)', value: failedCount, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  // CCTV Readiness
  const cctvPassed = cctvList.filter((c) => c.commissionStatus === 'Passed').length;
  const cctvTotal = cctvList.length;

  // Access Control Readiness
  const accPassed = accessControlList.filter((a) => a.commissionStatus === 'Passed').length;
  const accTotal = accessControlList.length;
  const fireInterlockCount = accessControlList.filter((a) => a.fireAlarmInterlock).length;

  // Fire Alarm Readiness
  const faPassed = fireAlarmList.filter((f) => f.commissionStatus === 'Passed').length;
  const faTotal = fireAlarmList.length;

  // Network IP Usage
  const onlineIpCount = ipSettingList.filter((i) => i.status === 'Online').length;
  const totalIpCount = ipSettingList.length;

  return (
    <div className="space-y-6">
      {/* REST API & Projects Management Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800/80 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-indigo-500/20 to-blue-500/30 text-indigo-400 rounded-xl border border-indigo-500/30 shadow-inner">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-heading font-bold text-white tracking-tight">
                  ระบบจัดเก็บข้อมูลโปรเจกต์ (REST API Sync)
                </h2>
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                  apiSource === 'api' 
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}>
                  {apiSource === 'api' ? '● REST API Connected' : '○ Local Cache Fallback'}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-mono mt-0.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                API URL: <span className="text-indigo-300 font-semibold">{getApiBaseUrl()}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenClickDoModal && (
              <button
                onClick={onOpenClickDoModal}
                className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 active:scale-95 border border-teal-400/30 cursor-pointer"
                title="เปิดดูและจัดการฐานข้อมูลลูกค้าและโครงการจากแอป Click Do"
              >
                <Link2 className="w-4 h-4 text-teal-200" />
                ฐานข้อมูล Click Do ({clickDoProjects.length})
              </button>
            )}
            <button
              onClick={() => setIsApiSettingsOpen(!isApiSettingsOpen)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium rounded-xl border border-slate-700/80 transition-all flex items-center gap-1.5 active:scale-95 shadow-xs cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-slate-400" />
              ตั้งค่า API URL
            </button>
            <button
              onClick={onRefreshProjects}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium rounded-xl border border-slate-700/80 transition-all flex items-center gap-1.5 active:scale-95 shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              ดึงข้อมูล (GET /projects)
            </button>
            <button
              onClick={() => setIsInlineCreateOpen(!isInlineCreateOpen)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 active:scale-95 border border-blue-400/30 cursor-pointer"
              title="แสดงแบบฟอร์มลงทะเบียนโครงการบนหน้าจอนี้"
            >
              <FolderPlus className="w-4 h-4" />
              {isInlineCreateOpen ? 'ซ่อนแบบฟอร์มสร้างบนหน้าจอ' : 'แบบฟอร์มสร้างบนหน้าจอหลัก'}
            </button>
            <button
              onClick={() => setIsNewProjectOpen(true)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 active:scale-95 border border-emerald-400/30 cursor-pointer"
              title="เปิดหน้าต่างสร้างโครงการกึ่งกลางหน้าจอ"
            >
              <Plus className="w-4 h-4" />
              เปิดหน้าต่างสร้างโครงการ (Modal)
            </button>
          </div>
        </div>

        {/* Inline Create Project Form directly on Main Screen */}
        {isInlineCreateOpen && (
          <div className="mb-5 p-5 bg-slate-900/95 rounded-2xl border-2 border-indigo-500/60 shadow-2xl animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-indigo-400" />
                  สร้างโครงการคอมมิสชันนิ่งใหม่ (แบบฟอร์มบนหน้าจอหลัก)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  กรอกข้อมูลโครงการ หรือเลือกอ้างอิงจากฐานข้อมูลลูกค้าและโครงการจากแอป Click Do ได้ทันที
                </p>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1 mr-1">
                  <Sparkles className="w-3 h-3 text-amber-400" /> ตัวอย่าง:
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('office')}
                  className="px-2 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-blue-300 font-medium rounded-lg border border-slate-700 transition-colors cursor-pointer"
                >
                  🏢 สำนักงาน
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('factory')}
                  className="px-2 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 font-medium rounded-lg border border-slate-700 transition-colors cursor-pointer"
                >
                  🏭 โรงงาน
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('mall')}
                  className="px-2 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-purple-300 font-medium rounded-lg border border-slate-700 transition-colors cursor-pointer"
                >
                  🏬 ศูนย์การค้า
                </button>
                <button
                  type="button"
                  onClick={handleResetInlineForm}
                  className="px-2 py-1 text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-400 font-medium rounded-lg border border-slate-700 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 inline mr-0.5" /> ล้าง
                </button>
              </div>
            </div>

            {/* CLICK DO REFERENCE SELECTOR IN INLINE FORM */}
            <div className="mb-4 p-3 bg-slate-800/80 rounded-xl border border-teal-500/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-teal-400" />
                  อ้างอิงฐานข้อมูลจากแอป Click Do:
                </span>
                {onOpenClickDoModal && (
                  <button
                    type="button"
                    onClick={onOpenClickDoModal}
                    className="text-[11px] text-teal-300 hover:text-white underline cursor-pointer"
                  >
                    ดูฐานข้อมูล Click Do ทั้งหมด ({clickDoProjects.length} โครงการ)
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-300 font-medium mb-1 flex items-center gap-1">
                    <FolderKanban className="w-3.5 h-3.5 text-blue-400" />
                    เลือกโครงการจากแอป Click Do (กรอกข้อมูลอัตโนมัติ):
                  </label>
                  <select
                    value={newForm.clickDoProjectId || ''}
                    onChange={(e) => handleSelectInlineClickDoProject(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-900 text-white border border-blue-500/50 rounded-lg focus:ring-2 focus:ring-cyan-400 cursor-pointer"
                  >
                    <option value="">-- เลือกโครงการจาก Click Do --</option>
                    {clickDoProjects.map((cd) => (
                      <option key={cd.id} value={cd.id}>
                        [{cd.projectCode}] {cd.projectName} ({cd.customerName})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 font-medium mb-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-purple-400" />
                    หรือเลือกเฉพาะลูกค้าจาก Click Do:
                  </label>
                  <select
                    value={newForm.clickDoCustomerId || ''}
                    onChange={(e) => handleSelectInlineClickDoCustomer(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-900 text-white border border-purple-500/50 rounded-lg focus:ring-2 focus:ring-purple-400 cursor-pointer"
                  >
                    <option value="">-- เลือกลูกค้าจาก Click Do --</option>
                    {clickDoCustomers.map((cust) => (
                      <option key={cust.id} value={cust.id}>
                        [{cust.customerCode}] {cust.customerName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {newForm.clickDoProjectId && (
                <div className="mt-2 text-[11px] text-emerald-300 flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  เชื่อมโยงกับ Click Do: {newForm.clickDoProjectCode || newForm.clickDoProjectId}
                </div>
              )}
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    ชื่อโครงการ <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newForm.projectName}
                    onChange={(e) => setNewForm({ ...newForm, projectName: e.target.value })}
                    placeholder="เช่น โครงการระบบความปลอดภัย อาคาร A"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium placeholder-slate-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-200">
                      รหัสโครงการ (Project Code)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setNewForm({
                          ...newForm,
                          projectCode: `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
                        })
                      }
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 underline font-mono cursor-pointer"
                    >
                      สุ่มรหัสใหม่
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newForm.projectCode}
                    onChange={(e) => setNewForm({ ...newForm, projectCode: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    ชื่อลูกค้า / ผู้ว่าจ้าง
                  </label>
                  <input
                    type="text"
                    value={newForm.clientName}
                    onChange={(e) => setNewForm({ ...newForm, clientName: e.target.value })}
                    placeholder="เช่น บริษัท บิ๊กคอร์ปอเรชั่น จำกัด"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium placeholder-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    สถานที่ติดตั้ง
                  </label>
                  <input
                    type="text"
                    value={newForm.installationSite}
                    onChange={(e) => setNewForm({ ...newForm, installationSite: e.target.value })}
                    placeholder="เช่น อาคาร A นิคมอุตสาหกรรมบางปู"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium placeholder-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    วิศวกรผู้รับผิดชอบ
                  </label>
                  <input
                    type="text"
                    value={newForm.engineerName}
                    onChange={(e) => setNewForm({ ...newForm, engineerName: e.target.value })}
                    placeholder="เช่น นายสมชาย สายตรวจงาน"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium placeholder-slate-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-300 font-medium">วันที่คอมมิสชันนิ่ง:</label>
                  <input
                    type="date"
                    value={newForm.commissioningDate}
                    onChange={(e) => setNewForm({ ...newForm, commissioningDate: e.target.value })}
                    className="px-3 py-1.5 text-xs bg-white text-slate-900 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsInlineCreateOpen(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    ปิดฟอร์ม
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-950/40 flex items-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <FolderPlus className="w-4 h-4" />
                    {isSubmitting ? 'กำลังบันทึก...' : 'บันทึกสร้างโครงการบนหน้าจอนี้'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Change API URL inline form */}
        {isApiSettingsOpen && (
          <form onSubmit={handleSaveApiUrl} className="mb-4 p-3 bg-slate-900/95 rounded-xl border border-indigo-500/40 flex flex-wrap items-center gap-3 shadow-inner">
            <label className="text-xs text-slate-300 font-medium whitespace-nowrap">
              กำหนด API Base URL:
            </label>
            <input
              type="text"
              value={customIpUrl}
              onChange={(e) => setCustomIpUrl(e.target.value)}
              placeholder="http://winsecurity.myDS.me:3000/api"
              className="flex-1 min-w-[240px] px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-sm"
            >
              บันทึกและเชื่อมต่อ
            </button>
            <button
              type="button"
              onClick={() => {
                const defaultUrl = 'http://winsecurity.myDS.me:3000/api';
                setCustomIpUrl(defaultUrl);
                setApiBaseUrl(defaultUrl);
                if (onRefreshProjects) onRefreshProjects();
                setIsApiSettingsOpen(false);
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg border border-slate-700"
            >
              ใช้ค่าเริ่มต้น (winsecurity.myDS.me)
            </button>
          </form>
        )}

        {/* Projects Cards List loaded from GET /projects */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <span>โครงการในระบบ ({projects.length} โครงการ)</span>
            <span className="text-[11px] text-slate-400 font-normal">
              คลิกการ์ดโครงการเพื่อสลับดูข้อมูลและผลทดสอบ
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {projects.map((p) => {
              const isActive = activeProject?.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProject && onSelectProject(p.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer relative ${
                    isActive
                      ? 'bg-gradient-to-br from-slate-800/95 to-indigo-950/70 border-indigo-400 shadow-lg ring-1 ring-indigo-400/50'
                      : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1.5 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[10px] font-bold text-indigo-300 bg-indigo-950/90 px-2 py-0.5 rounded-md border border-indigo-800">
                        {p.projectCode || p.id}
                      </span>
                      {(p.clickDoProjectId || p.clickDoProjectCode) && (
                        <span className="font-mono text-[9px] font-bold text-cyan-300 bg-cyan-950/90 px-1.5 py-0.5 rounded border border-cyan-800/80 flex items-center gap-1">
                          <Link2 className="w-2.5 h-2.5" />
                          Click Do: {p.clickDoProjectCode || p.clickDoProjectId}
                        </span>
                      )}
                    </div>
                    {isActive ? (
                      <span className="px-2 py-0.5 text-[10px] font-extrabold bg-emerald-500 text-slate-950 rounded-full flex items-center gap-1 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" /> Active
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono">
                        {p.status || 'Draft'}
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-sm text-white truncate mb-1">
                    {p.projectName}
                  </h3>

                  <div className="space-y-0.5 text-xs text-slate-300">
                    <p className="truncate">
                      <span className="text-slate-400">ลูกค้า:</span> {p.clientName || '-'}
                    </p>
                    <p className="truncate">
                      <span className="text-slate-400">สถานที่:</span> {p.installationSite || '-'}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      วิศวกร: {p.engineerName || '-'} | วันที่: {p.commissioningDate || p.createdDate}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CLICK DO APP DATABASE HUB SECTION */}
        <div className="mt-5 pt-4 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-teal-500/15 text-teal-300 rounded-lg border border-teal-500/20">
                <Link2 className="w-4 h-4 text-teal-300" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  ฐานข้อมูลลูกค้าและโครงการจากแอป Click Do (Click Do App Database Hub)
                  <span className="px-1.5 py-0.2 text-[10px] bg-teal-950/80 text-teal-200 border border-teal-700/50 rounded font-normal">
                    {clickDoProjects.length} โครงการ / {clickDoCustomers.length} ลูกค้า
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  อ้างอิงข้อมูลสัญญางานและโครงการจากแอป Click Do เพื่อสร้างหรือเปิดงานคอมมิสชันนิ่งทันที
                </p>
              </div>
            </div>

            {onOpenClickDoModal && (
              <button
                type="button"
                onClick={onOpenClickDoModal}
                className="px-3 py-1 bg-teal-950/60 hover:bg-teal-900/60 text-teal-200 text-xs font-medium rounded-lg border border-teal-700/50 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <FolderKanban className="w-3.5 h-3.5 text-teal-400" />
                เปิดจัดการฐานข้อมูล Click Do เต็มรูปแบบ
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {clickDoProjects.slice(0, 3).map((cd) => {
              const imported = projects.find(
                (p) => p.clickDoProjectId === cd.id || p.projectCode === cd.projectCode
              );

              return (
                <div
                  key={cd.id}
                  className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 hover:border-cyan-700/50 transition-all text-xs"
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-mono text-[10px] text-cyan-300 bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-900">
                      {cd.projectCode}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {cd.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-white text-xs truncate mb-1" title={cd.projectName}>
                    {cd.projectName}
                  </h4>
                  <div className="text-[11px] text-slate-300 truncate mb-1">
                    🏢 {cd.customerName}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mb-2">
                    📍 {cd.siteLocation}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <span className="text-[10px] text-emerald-400 font-medium">
                      งบ: {cd.budget}
                    </span>
                    {imported ? (
                      <button
                        type="button"
                        onClick={() => onSelectProject && onSelectProject(imported.id)}
                        className="px-2.5 py-1 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 text-[11px] font-semibold rounded-lg border border-emerald-500/40 transition-all cursor-pointer"
                      >
                        ✓ เปิดโครงการ
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (onImportClickDoProject) {
                            onImportClickDoProject(cd);
                          }
                        }}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                      >
                        <Plus className="w-3 h-3" />
                        นำเข้าโครงการ
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal for Creating New Project via POST /projects */}
      <CreateProjectModal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
        onCreateProject={(p) => {
          if (onCreateProject) {
            onCreateProject(p);
          }
        }}
      />

      {/* Overview KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Total Devices */}
        <div
          onClick={() => onNavigateTab('equipment')}
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 font-mono">
              อุปกรณ์รวมในโครงการ
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 border border-indigo-100 transition-transform">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="text-2xl font-heading font-black text-slate-900 font-mono tabular-nums">
              {totalEquipment} <span className="text-xs font-normal text-slate-500 font-sans">รายการ</span>
            </div>
            <span className="text-[11px] text-indigo-600 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              ดูตาราง <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 2: CCTV Status */}
        <div
          onClick={() => onNavigateTab('cctv')}
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-violet-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 font-mono">
              กล้อง CCTV ผ่านทดสอบ
            </span>
            <div className="p-2 bg-violet-50 text-violet-600 rounded-xl group-hover:scale-110 border border-violet-100 transition-transform">
              <Video className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="text-2xl font-heading font-black text-slate-900 font-mono tabular-nums">
              {cctvPassed} / {cctvTotal}{' '}
              <span className="text-xs font-normal text-slate-500 font-sans">กล้อง</span>
            </div>
            <span className="text-xs text-emerald-600 font-bold bg-emerald-50 border border-emerald-200/60 px-1.5 py-0.5 rounded-md font-mono tabular-nums">
              {cctvTotal > 0 ? Math.round((cctvPassed / cctvTotal) * 100) : 0}%
            </span>
          </div>
        </div>

        {/* Card 3: Access Control Status */}
        <div
          onClick={() => onNavigateTab('access_control')}
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-amber-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 font-mono">
              Access Control ประตู
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl group-hover:scale-110 border border-amber-100 transition-transform">
              <KeyRound className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="text-2xl font-heading font-black text-slate-900 font-mono tabular-nums">
              {accPassed} / {accTotal}{' '}
              <span className="text-xs font-normal text-slate-500 font-sans">ประตู</span>
            </div>
            <span className="text-xs text-amber-800 font-bold flex items-center gap-1 bg-amber-50 border border-amber-200/60 px-1.5 py-0.5 rounded-md font-mono tabular-nums">
              <Flame className="w-3 h-3 text-red-500" /> Interlock: {fireInterlockCount}
            </span>
          </div>
        </div>

        {/* Card 4: Fire Alarm Status */}
        <div
          onClick={() => onNavigateTab('fire_alarm')}
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-rose-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 font-mono">
              Fire Alarm ผ่านทดสอบ
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl group-hover:scale-110 border border-rose-100 transition-transform">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="text-2xl font-heading font-black text-slate-900 font-mono tabular-nums">
              {faPassed} / {faTotal}{' '}
              <span className="text-xs font-normal text-slate-500 font-sans">จุด</span>
            </div>
            <span className="text-xs text-rose-600 font-bold bg-rose-50 border border-rose-200/60 px-1.5 py-0.5 rounded-md font-mono tabular-nums">
              {faTotal > 0 ? Math.round((faPassed / faTotal) * 100) : 0}%
            </span>
          </div>
        </div>

        {/* Card 5: IP Allocation Status */}
        <div
          onClick={() => onNavigateTab('ip')}
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-cyan-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 font-mono">
              IP Online / Network
            </span>
            <div className="p-2 bg-cyan-50 text-cyan-600 rounded-xl group-hover:scale-110 border border-cyan-100 transition-transform">
              <Network className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="text-2xl font-heading font-black text-slate-900 font-mono tabular-nums">
              {onlineIpCount} / {totalIpCount}{' '}
              <span className="text-xs font-normal text-slate-500 font-sans">Hosts</span>
            </div>
            <span className="text-xs text-cyan-700 font-bold bg-cyan-50 border border-cyan-200/60 px-1.5 py-0.5 rounded-md font-mono tabular-nums">
              VLAN: {vlanList.length}
            </span>
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* System Distribution Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                สัดส่วนอุปกรณ์แยกตามระบบวิศวกรรม
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                CCTV, Access Control, Fire Alarm, Network Infrastructure
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('equipment')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              จัดการอุปกรณ์รวม →
            </button>
          </div>

          <div className="h-64 w-full">
            {systemPieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                ยังไม่มีข้อมูลอุปกรณ์ในระบบ
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={systemPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} (${((percent || 0) * 100).toFixed(0)}%)`
                    }
                  >
                    {systemPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} อุปกรณ์`, 'จำนวน']} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Commissioning Test Readiness Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-emerald-600" />
                สถานะผลการทดสอบคอมมิสชันนิ่ง (Readiness)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ผ่าน (Passed), กำลังทดสอบ (In Progress), ไม่ผ่าน (Failed)
              </p>
            </div>
            <span className="px-2.5 py-1 text-xs font-mono font-bold bg-emerald-100 text-emerald-800 rounded-lg tabular-nums">
              {passPercentage}% Complete
            </span>
          </div>

          <div className="h-64 w-full">
            {statusPieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                ยังไม่มีข้อมูลสถานะ
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} รายการ`, 'จำนวน']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* System Modules Categorized Grid (10 Modules logically positioned) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              ผังระบบและโมดูลคอมมิสชันนิ่ง (System Commissioning Modules)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              จัดกลุ่มตำแหน่งเมนูอย่างเป็นระเบียบแยกตามระบบงานวิศวกรรม คลิกเพื่อเข้าสู่โมดูลที่ต้องการ
            </p>
          </div>
        </div>

        {/* 4 Categorized Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Group 1: ภาพรวม & ทะเบียน */}
          <div className="bg-white rounded-2xl p-4 border border-indigo-100 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-indigo-50">
              <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">ภาพรวม & ทะเบียน</h4>
                <span className="text-[10px] text-slate-500 font-mono">Overview & Inventory</span>
              </div>
            </div>

            <div className="space-y-2">
              <div
                onClick={() => onNavigateTab('equipment')}
                className="p-3 rounded-xl border border-indigo-100 bg-indigo-50/30 hover:bg-indigo-50/80 hover:border-indigo-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-indigo-900">1. ทะเบียนอุปกรณ์</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-full tabular-nums">
                    {equipmentList.length} ตัว
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  ข้อมูลยี่ห้อ, รุ่น, ซีเรียลนัมเบอร์, รูปถ่าย และผลทดสอบ
                </p>
              </div>

              <div
                onClick={() => onNavigateTab('documents')}
                className="p-3 rounded-xl border border-teal-100 bg-teal-50/30 hover:bg-teal-50/80 hover:border-teal-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-teal-900">9. คลังเอกสารโครงการ</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full tabular-nums">
                    {documentCount} ไฟล์
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  ที่เก็บไฟล์เอกสารโครงการแยกเป็น PDF, Word (.docx) และ Excel (.xlsx)
                </p>
              </div>
            </div>
          </div>

          {/* Group 2: โครงข่ายเครือข่าย & IP */}
          <div className="bg-white rounded-2xl p-4 border border-cyan-100 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-cyan-50">
              <div className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
                <Network className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">โครงข่าย & IP Subnet</h4>
                <span className="text-[10px] text-slate-500 font-mono">Network Infrastructure</span>
              </div>
            </div>

            <div className="space-y-2">
              <div
                onClick={() => onNavigateTab('vlan')}
                className="p-3 rounded-xl border border-cyan-100 bg-cyan-50/20 hover:bg-cyan-50/70 hover:border-cyan-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-cyan-900">2. ช่วง IP & VLAN</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-cyan-100 text-cyan-800 rounded-full tabular-nums">
                    {vlanList.length} VLANs
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  กำหนดช่วง Subnet, Gateway, Subnet Mask แต่ละระบบ
                </p>
              </div>

              <div
                onClick={() => onNavigateTab('ip')}
                className="p-3 rounded-xl border border-teal-100 bg-teal-50/20 hover:bg-teal-50/70 hover:border-teal-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-teal-900">3. ตาราง IP Address</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full tabular-nums">
                    {ipSettingList.length} Hosts
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  MAC Address, IP Address, Gateway, สถานะ Online/Offline
                </p>
              </div>

              <div
                onClick={() => onNavigateTab('network_switch')}
                className="p-3 rounded-xl border border-sky-100 bg-sky-50/20 hover:bg-sky-50/70 hover:border-sky-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-sky-900">8. สวิตช์ Network Switch</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-sky-100 text-sky-800 rounded-full tabular-nums">
                    Switch Ports
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  ตรวจสอบ Port Mapping, PoE, VLAN และรูปตู้ Rack
                </p>
              </div>
            </div>
          </div>

          {/* Group 3: กล้องวงจรปิด CCTV */}
          <div className="bg-white rounded-2xl p-4 border border-violet-100 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-violet-50">
              <div className="p-1.5 bg-violet-50 text-violet-600 rounded-lg">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">ระบบกล้อง CCTV</h4>
                <span className="text-[10px] text-slate-500 font-mono">Video Surveillance</span>
              </div>
            </div>

            <div className="space-y-2">
              <div
                onClick={() => onNavigateTab('cctv')}
                className="p-3 rounded-xl border border-violet-100 bg-violet-50/20 hover:bg-violet-50/70 hover:border-violet-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-violet-900">4. กล้อง CCTV</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-violet-100 text-violet-800 rounded-full tabular-nums">
                    {cctvList.length} กล้อง
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  ความละเอียด Resolution, FPS, Stream URL, ช่อง NVR
                </p>
              </div>

              <div
                onClick={() => onNavigateTab('cctv_handover')}
                className="p-3 rounded-xl border border-emerald-100 bg-emerald-50/30 hover:bg-emerald-50/80 hover:border-emerald-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-emerald-900">4.1 ตรวจรับมอบ CCTV</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full tabular-nums">
                    รูป 16:9
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  บันทึกภาพมุมกล้อง 16:9 และภาพจุดติดตั้งเพื่อส่งมอบ
                </p>
              </div>

              <div
                onClick={() => onNavigateTab('recorder')}
                className="p-3 rounded-xl border border-purple-100 bg-purple-50/20 hover:bg-purple-50/70 hover:border-purple-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-purple-900">5. เครื่องบันทึก NVR/DVR</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full tabular-nums">
                    {recorderList.length} เครื่อง
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  ความจุ HDD, RAID 5/6, วันบันทึกย้อนหลัง (Retention)
                </p>
              </div>
            </div>
          </div>

          {/* Group 4: ความปลอดภัย & แจ้งเหตุเพลิงไหม้ */}
          <div className="bg-white rounded-2xl p-4 border border-amber-100 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-amber-50">
              <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">ระบบความปลอดภัย</h4>
                <span className="text-[10px] text-slate-500 font-mono">Access Control & Fire</span>
              </div>
            </div>

            <div className="space-y-2">
              <div
                onClick={() => onNavigateTab('access_control')}
                className="p-3 rounded-xl border border-amber-100 bg-amber-50/20 hover:bg-amber-50/70 hover:border-amber-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-amber-900">6. Access Control</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full tabular-nums">
                    {accessControlList.length} ประตู
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  เครื่องควบคุม, กลอนไฟฟ้า, Fire Alarm Interlock
                </p>
              </div>

              <div
                onClick={() => onNavigateTab('access_control_handover')}
                className="p-3 rounded-xl border border-orange-100 bg-orange-50/20 hover:bg-orange-50/70 hover:border-orange-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-orange-900">6.1 ตรวจรับมอบ Access</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-orange-100 text-orange-800 rounded-full tabular-nums">
                    ส่งมอบงาน
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  เช็คลิสต์และภาพถ่ายรับมอบงาน Access Control
                </p>
              </div>

              <div
                onClick={() => onNavigateTab('fire_alarm')}
                className="p-3 rounded-xl border border-rose-100 bg-rose-50/20 hover:bg-rose-50/70 hover:border-rose-300 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-rose-900">7. Fire Alarm แจ้งเหตุเพลิง</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-100 text-rose-800 rounded-full tabular-nums">
                    {fireAlarmList.length} จุด
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  ตู้ FCP, Smoke/Heat Detector, สัญญาณไซเรน และผลทดสอบ
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

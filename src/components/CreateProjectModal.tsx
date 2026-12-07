import React, { useState, useEffect } from 'react';
import {
  FolderPlus,
  Building2,
  Calendar,
  UserCheck,
  MapPin,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Layers,
  Link2,
  FolderKanban,
  Users,
  ExternalLink,
} from 'lucide-react';
import { Project, ClickDoProject, ClickDoCustomer } from '../types';
import { clickDoService } from '../services/clickDoService';
import { Modal } from './Modal';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: (project: Partial<Project>) => void;
  initialClickDoCustomer?: ClickDoCustomer | null;
  initialClickDoProject?: ClickDoProject | null;
  onOpenClickDoDatabase?: () => void;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onCreateProject,
  initialClickDoCustomer,
  initialClickDoProject,
  onOpenClickDoDatabase,
}) => {
  const generateProjectCode = () =>
    `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

  const [formData, setFormData] = useState({
    projectName: '',
    clientName: '',
    projectCode: generateProjectCode(),
    installationSite: '',
    engineerName: '',
    commissioningDate: new Date().toISOString().split('T')[0],
    status: 'Draft' as const,
    clickDoProjectId: '',
    clickDoCustomerId: '',
    clickDoProjectCode: '',
  });

  const [errorMessage, setErrorMessage] = useState('');
  const [clickDoProjects, setClickDoProjects] = useState<ClickDoProject[]>([]);
  const [clickDoCustomers, setClickDoCustomers] = useState<ClickDoCustomer[]>([]);
  const [selectedClickDoProjectVal, setSelectedClickDoProjectVal] = useState<string>('');
  const [selectedClickDoCustomerVal, setSelectedClickDoCustomerVal] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setClickDoProjects(clickDoService.getProjects());
      setClickDoCustomers(clickDoService.getCustomers());
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialClickDoProject && isOpen) {
      handleSelectClickDoProject(initialClickDoProject.id);
    } else if (initialClickDoCustomer && isOpen) {
      handleSelectClickDoCustomer(initialClickDoCustomer.id);
    }
  }, [initialClickDoProject, initialClickDoCustomer, isOpen]);

  const handleSelectClickDoProject = (cdId: string) => {
    setSelectedClickDoProjectVal(cdId);
    if (!cdId) return;

    const cdProj = clickDoService.getProjectById(cdId);
    if (cdProj) {
      setFormData((prev) => ({
        ...prev,
        projectName: cdProj.projectName,
        clientName: cdProj.customerName,
        projectCode: cdProj.projectCode,
        installationSite: cdProj.siteLocation,
        engineerName: cdProj.projectManager,
        commissioningDate: cdProj.targetCommissioningDate || prev.commissioningDate,
        status: 'In Progress',
        clickDoProjectId: cdProj.id,
        clickDoCustomerId: cdProj.customerId,
        clickDoProjectCode: cdProj.projectCode,
      }));
      setSelectedClickDoCustomerVal(cdProj.customerId);
      setErrorMessage('');
    }
  };

  const handleSelectClickDoCustomer = (custId: string) => {
    setSelectedClickDoCustomerVal(custId);
    if (!custId) return;

    const cust = clickDoService.getCustomerById(custId);
    if (cust) {
      setFormData((prev) => ({
        ...prev,
        clientName: cust.customerName,
        installationSite: cust.address || prev.installationSite,
        clickDoCustomerId: cust.id,
      }));
      setErrorMessage('');
    }
  };

  const handleApplyPreset = (type: 'office' | 'factory' | 'mall') => {
    const year = new Date().getFullYear();
    if (type === 'office') {
      setFormData({
        projectName: 'โครงการ อาคารสำนักงานสุขุมวิท ไพร์ม ทาวเวอร์',
        clientName: 'บริษัท สุขุมวิท แอสเซท ดีเวลลอปเมนท์ จำกัด',
        projectCode: `PRJ-${year}-SKV`,
        installationSite: 'เลขที่ 88/1 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร',
        engineerName: 'นายวิศวกร สายตรวจงาน (กว.12345)',
        commissioningDate: new Date().toISOString().split('T')[0],
        status: 'In Progress',
        clickDoProjectId: 'CD-PRJ-003',
        clickDoCustomerId: 'CD-CUST-003',
        clickDoProjectCode: 'CD-PRJ-2026-SKV',
      });
      setSelectedClickDoProjectVal('CD-PRJ-003');
    } else if (type === 'factory') {
      setFormData({
        projectName: 'โครงการ ระบบรักษาความปลอดภัย โรงงานอุตสาหกรรมชลบุรี',
        clientName: 'บริษัท อีสเทิร์น พรีซิชั่น เมนูแฟคเจอริ่ง จำกัด',
        projectCode: `PRJ-${year}-CBR`,
        installationSite: 'นิคมอุตสาหกรรมอมตะซิตี้ ต.ดอนหัวฬ่อ อ.เมือง จ.ชลบุรี',
        engineerName: 'นายสมเกียรติ มั่นคง (Network Lead)',
        commissioningDate: new Date().toISOString().split('T')[0],
        status: 'In Progress',
        clickDoProjectId: 'CD-PRJ-004',
        clickDoCustomerId: 'CD-CUST-004',
        clickDoProjectCode: 'CD-PRJ-2026-CBR',
      });
      setSelectedClickDoProjectVal('CD-PRJ-004');
    } else if (type === 'mall') {
      setFormData({
        projectName: 'โครงการ ระบบ CCTV และ Access Control ศูนย์การค้าเซ็นทรัลสแควร์',
        clientName: 'บริษัท รีเทล ดีเวลลอปเมนท์ โฮลดิ้ง จำกัด',
        projectCode: `PRJ-${year}-MALL`,
        installationSite: 'ถนนพหลโยธิน แขวงลาดยาว เขตจตุจักร กรุงเทพฯ',
        engineerName: 'นายธีระพล เอกสิทธิ์ (Senior Security Eng.)',
        commissioningDate: new Date().toISOString().split('T')[0],
        status: 'Draft',
        clickDoProjectId: 'CD-PRJ-005',
        clickDoCustomerId: 'CD-CUST-005',
        clickDoProjectCode: 'CD-PRJ-2026-MALL',
      });
      setSelectedClickDoProjectVal('CD-PRJ-005');
    }
    setErrorMessage('');
  };

  const handleReset = () => {
    setFormData({
      projectName: '',
      clientName: '',
      projectCode: generateProjectCode(),
      installationSite: '',
      engineerName: '',
      commissioningDate: new Date().toISOString().split('T')[0],
      status: 'Draft',
      clickDoProjectId: '',
      clickDoCustomerId: '',
      clickDoProjectCode: '',
    });
    setSelectedClickDoProjectVal('');
    setSelectedClickDoCustomerVal('');
    setErrorMessage('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.projectName.trim()) {
      setErrorMessage('กรุณาระบุชื่อโครงการ');
      return;
    }

    onCreateProject({
      ...formData,
      projectName: formData.projectName.trim(),
      clientName: formData.clientName.trim(),
      installationSite: formData.installationSite.trim(),
      engineerName: formData.engineerName.trim(),
      clickDoSyncDate: formData.clickDoProjectId ? new Date().toISOString().split('T')[0] : undefined,
    });

    handleReset();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="สร้างโครงการคอมมิสชันนิ่งใหม่"
      subtitle="กรอกรายละเอียดโครงการ หรือเลือกอ้างอิงจากฐานข้อมูลลูกค้าและโครงการจากแอป Click Do"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* CLICK DO DATABASE REFERENCE SECTION */}
        <div className="bg-teal-50/70 p-3.5 rounded-2xl border border-teal-200/90 text-slate-800 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-teal-800 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-teal-600" />
              อ้างอิงฐานข้อมูลจากแอป Click Do (Click Do Integration):
            </span>
            {onOpenClickDoDatabase && (
              <button
                type="button"
                onClick={onOpenClickDoDatabase}
                className="text-[11px] text-teal-700 hover:text-teal-900 flex items-center gap-1 underline cursor-pointer"
              >
                <FolderKanban className="w-3.5 h-3.5" />
                เปิดดูฐานข้อมูล Click Do ทั้งหมด
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Pick Click Do Project */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <FolderKanban className="w-3.5 h-3.5 text-blue-600" />
                1. เลือกโครงการจาก Click Do (กรอกอัตโนมัติครบทุกช่อง)
              </label>
              <select
                value={selectedClickDoProjectVal}
                onChange={(e) => handleSelectClickDoProject(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white text-slate-900 border border-teal-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden cursor-pointer shadow-2xs"
              >
                <option value="">-- เลือกโครงการจาก Click Do --</option>
                {clickDoProjects.map((cd) => (
                  <option key={cd.id} value={cd.id}>
                    [{cd.projectCode}] {cd.projectName} ({cd.customerName})
                  </option>
                ))}
              </select>
            </div>

            {/* Pick Click Do Customer */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                2. หรือเลือกเฉพาะลูกค้าจาก Click Do
              </label>
              <select
                value={selectedClickDoCustomerVal}
                onChange={(e) => handleSelectClickDoCustomer(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white text-slate-900 border border-teal-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden cursor-pointer shadow-2xs"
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

          {formData.clickDoProjectId && (
            <div className="mt-2.5 pt-2 border-t border-teal-200/80 flex items-center justify-between text-[11px]">
              <span className="text-teal-800 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                เชื่อมโยงกับ Click Do: {formData.clickDoProjectCode || formData.clickDoProjectId}
              </span>
              <button
                type="button"
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    clickDoProjectId: '',
                    clickDoCustomerId: '',
                    clickDoProjectCode: '',
                  }));
                  setSelectedClickDoProjectVal('');
                  setSelectedClickDoCustomerVal('');
                }}
                className="text-slate-500 hover:text-slate-700 underline cursor-pointer"
              >
                ยกเลิกการเชื่อมโยง
              </button>
            </div>
          )}
        </div>

        {/* Quick Sample Presets */}
        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              กรอกข้อมูลด่วนด้วยตัวอย่าง (Preset):
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> ล้างข้อมูล
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleApplyPreset('office')}
              className="px-2.5 py-1 text-xs bg-white hover:bg-blue-50 text-blue-700 font-medium rounded-lg border border-blue-200 shadow-2xs transition-colors cursor-pointer"
            >
              🏢 อาคารสำนักงาน
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('factory')}
              className="px-2.5 py-1 text-xs bg-white hover:bg-emerald-50 text-emerald-700 font-medium rounded-lg border border-emerald-200 shadow-2xs transition-colors cursor-pointer"
            >
              🏭 โรงงานอุตสาหกรรม
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('mall')}
              className="px-2.5 py-1 text-xs bg-white hover:bg-purple-50 text-purple-700 font-medium rounded-lg border border-purple-200 shadow-2xs transition-colors cursor-pointer"
            >
              🏬 ศูนย์การค้า
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
            {errorMessage}
          </div>
        )}

        {/* Project Name */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1.5">
            ชื่อโครงการคอมมิสชันนิ่ง <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              required
              autoFocus
              value={formData.projectName}
              onChange={(e) => {
                setFormData({ ...formData, projectName: e.target.value });
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="เช่น โครงการระบบรักษาความปลอดภัย อาคาร A"
              className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-hidden transition-all shadow-xs"
            />
          </div>
        </div>

        {/* Client Name & Project Code */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              ชื่อบริษัทลูกค้า / เจ้าของโครงการ
            </label>
            <input
              type="text"
              value={formData.clientName}
              onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
              placeholder="เช่น บริษัท สยาม คอร์ปอเรชั่น จำกัด"
              className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                รหัสโครงการ (Project Code)
              </label>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, projectCode: generateProjectCode() })}
                className="text-[10px] text-blue-600 hover:text-blue-800 font-mono underline cursor-pointer"
              >
                สุ่มใหม่
              </button>
            </div>
            <input
              type="text"
              value={formData.projectCode}
              onChange={(e) => setFormData({ ...formData, projectCode: e.target.value })}
              className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-hidden transition-all shadow-xs"
            />
          </div>
        </div>

        {/* Installation Site */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            สถานที่ติดตั้ง
          </label>
          <input
            type="text"
            value={formData.installationSite}
            onChange={(e) => setFormData({ ...formData, installationSite: e.target.value })}
            placeholder="เช่น เลขที่ 123 ถนนสุขุมวิท เขตคลองเตย กรุงเทพมหานคร"
            className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-hidden transition-all shadow-xs"
          />
        </div>

        {/* Engineer Name & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-slate-500" />
              ชื่อวิศวกรผู้ทดสอบ / ผู้จัดทำ
            </label>
            <input
              type="text"
              value={formData.engineerName}
              onChange={(e) => setFormData({ ...formData, engineerName: e.target.value })}
              placeholder="เช่น นายสมชาย ชัยชนะ (Commissioning Eng.)"
              className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              วันที่คอมมิสชันนิ่ง
            </label>
            <input
              type="date"
              value={formData.commissioningDate}
              onChange={(e) => setFormData({ ...formData, commissioningDate: e.target.value })}
              className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-hidden transition-all shadow-xs"
            />
          </div>
        </div>

        {/* Initial Status */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1.5">
            สถานะโครงการเริ่มต้น
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['Draft', 'In Progress', 'Ready'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFormData({ ...formData, status: st })}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  formData.status === st
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-500/30'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st === 'Draft' && 'แบบร่าง (Draft)'}
                {st === 'In Progress' && 'กำลังดำเนินการ (In Progress)'}
                {st === 'Ready' && 'พร้อมส่งมอบ (Ready)'}
              </button>
            ))}
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all active:scale-95 cursor-pointer border border-blue-400/40"
          >
            <FolderPlus className="w-4 h-4" />
            บันทึกสร้างโครงการคอมมิสชันนิ่ง
          </button>
        </div>
      </form>
    </Modal>
  );
};

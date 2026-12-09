import React, { useState, useEffect } from 'react';
import { FolderPlus, Plus, Check, X } from 'lucide-react';
import { Project, AVAILABLE_INSTALLED_SYSTEMS, ProjectPersonnelCatalog } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { PersonnelSelectField } from './PersonnelSelectField';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveProject: (project: Partial<Project>, isEdit: boolean) => void;
  editingProject?: Project | null;
}

const generateProjectCode = () => StorageService.generateNextProjectCode();

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onSaveProject,
  editingProject,
}) => {
  const [projectName, setProjectName] = useState('');
  const [installedSystems, setInstalledSystems] = useState<string[]>([
    'CCTV',
    'Network Infrastructure',
  ]);
  const [customSystemInput, setCustomSystemInput] = useState('');
  const [projectManager, setProjectManager] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [projectCode, setProjectCode] = useState(generateProjectCode());
  const [clientName, setClientName] = useState('');
  const [installationSite, setInstallationSite] = useState('');
  const [commissioningDate, setCommissioningDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<Project['status']>('In Progress');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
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
    if (!isOpen) return;
    setPersonnelCatalog(StorageService.getPersonnelCatalog());
    if (editingProject) {
      setProjectName(editingProject.projectName || '');
      setInstalledSystems(
        Array.isArray(editingProject.installedSystems) && editingProject.installedSystems.length > 0
          ? editingProject.installedSystems
          : ['CCTV']
      );
      setProjectManager(editingProject.projectManager || '');
      setInspectorName(editingProject.inspectorName || editingProject.engineerName || '');
      setProjectCode(editingProject.projectCode || generateProjectCode());
      setClientName(editingProject.clientName || '');
      setInstallationSite(editingProject.installationSite || '');
      setCommissioningDate(
        editingProject.commissioningDate || new Date().toISOString().split('T')[0]
      );
      setStatus(editingProject.status || 'In Progress');
      setNotes(editingProject.notes || '');
      setErrorMessage('');
    } else {
      setProjectName('');
      setInstalledSystems(['CCTV', 'Network Infrastructure']);
      setCustomSystemInput('');
      setProjectManager('');
      setInspectorName('');
      setProjectCode(generateProjectCode());
      setClientName('');
      setInstallationSite('');
      setCommissioningDate(new Date().toISOString().split('T')[0]);
      setStatus('In Progress');
      setNotes('');
      setErrorMessage('');
    }
  }, [isOpen, editingProject]);

  const toggleSystem = (sys: string) => {
    setInstalledSystems((prev) =>
      prev.includes(sys) ? prev.filter((item) => item !== sys) : [...prev, sys]
    );
  };

  const handleAddCustomSystem = () => {
    const trimmed = customSystemInput.trim();
    if (!trimmed) return;
    if (!installedSystems.includes(trimmed) && installedSystems.length < 10) {
      setInstalledSystems((prev) => [...prev, trimmed]);
    }
    setCustomSystemInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) {
      setErrorMessage('กรุณาระบุชื่อโครงการ');
      return;
    }
    if (installedSystems.length === 0) {
      setErrorMessage('กรุณาเลือกระบบที่ติดตั้งอย่างน้อย 1 ระบบ');
      return;
    }
    if (!projectManager.trim()) {
      setErrorMessage('กรุณาเลือกหรือเพิ่มชื่อผู้ดำเนินงานโครงการ');
      return;
    }
    if (!inspectorName.trim()) {
      setErrorMessage('กรุณาเลือกหรือเพิ่มชื่อผู้ตรวจสอบและตั้งค่าระบบ');
      return;
    }

    const payload: Partial<Project> = {
      ...(editingProject ? { id: editingProject.id, createdDate: editingProject.createdDate } : {}),
      projectName: projectName.trim(),
      installedSystems,
      projectManager: projectManager.trim(),
      inspectorName: inspectorName.trim(),
      engineerName: inspectorName.trim(),
      projectCode: projectCode.trim() || generateProjectCode(),
      clientName: clientName.trim(),
      installationSite: installationSite.trim(),
      commissioningDate,
      status,
      notes: notes.trim(),
    };

    onSaveProject(payload, Boolean(editingProject));
    onClose();
  };

  const customAddedSystems = installedSystems.filter(
    (s) => !(AVAILABLE_INSTALLED_SYSTEMS as readonly string[]).includes(s)
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingProject ? 'แก้ไขข้อมูลโครงการ' : 'สร้างโครงการใหม่'}
      subtitle="กรอกข้อมูลหลักของโครงการ ได้แก่ ชื่อโครงการ ระบบที่ติดตั้ง ชื่อผู้ดำเนินงานโครงการ และชื่อผู้ตรวจสอบและตั้งค่าระบบ"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-slate-900">
        {errorMessage && (
          <div className="px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium">
            {errorMessage}
          </div>
        )}

        {/* 1. ชื่อโครงการ */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            1. ชื่อโครงการ <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            value={projectName}
            onChange={(e) => {
              setProjectName(e.target.value);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="เช่น โครงการติดตั้งระบบรักษาความปลอดภัย อาคารสำนักงาน A"
            className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 focus:outline-hidden transition-all"
          />
        </div>

        {/* 2. ระบบที่ติดตั้ง */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">
            2. ระบบที่ติดตั้ง <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {AVAILABLE_INSTALLED_SYSTEMS.map((sys) => {
              const isSelected = installedSystems.includes(sys);
              return (
                <button
                  key={sys}
                  type="button"
                  onClick={() => toggleSystem(sys)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs shadow-blue-600/20'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50/40'
                  }`}
                >
                  <span className="truncate">{sys}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Custom Systems */}
          {customAddedSystems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {customAddedSystems.map((sys) => (
                <span
                  key={sys}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 border border-slate-200/80 rounded-lg text-xs text-slate-800"
                >
                  {sys}
                  <button
                    type="button"
                    onClick={() => toggleSystem(sys)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    title="ลบระบบนี้"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 mt-2.5">
            <input
              type="text"
              value={customSystemInput}
              onChange={(e) => setCustomSystemInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomSystem();
                }
              }}
              placeholder="เพิ่มระบบอื่นเพิ่มเติม (เช่น Barrier Gate, Intercom, Wi-Fi)"
              className="flex-1 px-3.5 py-2 text-xs bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-hidden transition-colors"
            />
            <button
              type="button"
              onClick={handleAddCustomSystem}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มระบบ
            </button>
          </div>
        </div>

        {/* 3. ชื่อผู้ดำเนินงานโครงการ & 4. ชื่อผู้ตรวจสอบและตั้งค่าระบบ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <PersonnelSelectField
            label="3. ชื่อผู้ดำเนินงานโครงการ"
            required
            value={projectManager}
            onChange={(val) => {
              setProjectManager(val);
              if (errorMessage) setErrorMessage('');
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

          <PersonnelSelectField
            label="4. ชื่อผู้ตรวจสอบและตั้งค่าระบบ"
            required
            value={inspectorName}
            onChange={(val) => {
              setInspectorName(val);
              if (errorMessage) setErrorMessage('');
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

        {/* Supporting Project Metadata */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="text-xs font-medium text-slate-400">
            ข้อมูลประกอบเพิ่มเติม (ไม่บังคับ)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600">รหัสโครงการ</label>
                <button
                  type="button"
                  onClick={() => setProjectCode(generateProjectCode())}
                  className="text-[11px] text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                >
                  รันเลขลำดับถัดไป
                </button>
              </div>
              <input
                type="text"
                value={projectCode}
                onChange={(e) => setProjectCode(e.target.value)}
                placeholder="WSS-2026-001"
                className="w-full px-3 py-2 text-xs font-mono bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                วันที่ตรวจสอบ / ส่งมอบ
              </label>
              <input
                type="date"
                value={commissioningDate}
                onChange={(e) => setCommissioningDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">สถานะโครงการ</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Project['status'])}
                className="w-full px-3 py-2 text-xs bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-hidden cursor-pointer"
              >
                <option value="Draft">แบบร่าง (Draft)</option>
                <option value="In Progress">กำลังดำเนินการ (In Progress)</option>
                <option value="Commissioned">ส่งมอบแล้ว (Commissioned)</option>
                <option value="Approved">อนุมัติปิดโครงการ (Approved)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                ชื่อบริษัทลูกค้า / หน่วยงาน
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="ระบุชื่อบริษัทหรือหน่วยงาน (ถ้ามี)"
                className="w-full px-3 py-2 text-xs bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">สถานที่ติดตั้ง</label>
              <input
                type="text"
                value={installationSite}
                onChange={(e) => setInstallationSite(e.target.value)}
                placeholder="ระบุสถานที่หรืออาคาร (ถ้ามี)"
                className="w-full px-3 py-2 text-xs bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm shadow-blue-600/20"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            {editingProject ? 'บันทึกการแก้ไขโครงการ' : 'สร้างและเปิดโครงการ'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

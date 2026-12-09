/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BarChart3,
  Cpu,
  Network,
  Globe,
  Camera,
  Server,
  KeyRound,
  Flame,
  ShieldCheck,
  FolderOpen,
  Calculator,
  Printer,
  ArrowLeft,
  Menu,
  X,
} from 'lucide-react';

import {
  Project,
  Equipment,
  VlanIpRange,
  IpSetting,
  CctvConfig,
  CctvHandoverItem,
  RecorderConfig,
  AccessControlConfig,
  AccessControlHandoverItem,
  FireAlarmConfig,
  NetworkSwitchItem,
  ProjectDocument,
  TabType,
} from './types';
import { StorageService } from './services/storageService';
import { Header } from './components/Header';
import { ProjectDirectoryView } from './components/ProjectDirectoryView';
import { ProjectSummaryHeader } from './components/ProjectSummaryHeader';
import { DashboardView } from './components/DashboardView';
import { EquipmentTable } from './components/EquipmentTable';
import { VlanIpRangeTable } from './components/VlanIpRangeTable';
import { IpSettingTable } from './components/IpSettingTable';
import { CctvConfigTable } from './components/CctvConfigTable';
import { CctvHandoverTable } from './components/CctvHandoverTable';
import { RecorderConfigTable } from './components/RecorderConfigTable';
import { AccessControlConfigTable } from './components/AccessControlConfigTable';
import { AccessControlHandoverTable } from './components/AccessControlHandoverTable';
import { FireAlarmConfigTable } from './components/FireAlarmConfigTable';
import { NetworkSwitchTable } from './components/NetworkSwitchTable';
import { ProjectDocumentVault } from './components/ProjectDocumentVault';
import { BatchIpGeneratorModal } from './components/Tools/BatchIpGeneratorModal';
import { CctvStorageCalculatorModal } from './components/Tools/CctvStorageCalculatorModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { PrintReportView } from './components/PrintReportView';
import { EquipmentA4ReportView } from './components/EquipmentA4ReportView';

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  // Start on the Project Directory first ("เริ่มจากโครงการ")
  const [viewMode, setViewMode] = useState<'projects' | 'workspace'>('projects');
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Project-scoped Data States
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [vlanList, setVlanList] = useState<VlanIpRange[]>([]);
  const [ipSettingList, setIpSettingList] = useState<IpSetting[]>([]);
  const [cctvList, setCctvList] = useState<CctvConfig[]>([]);
  const [cctvHandoverList, setCctvHandoverList] = useState<CctvHandoverItem[]>([]);
  const [recorderList, setRecorderList] = useState<RecorderConfig[]>([]);
  const [accessControlList, setAccessControlList] = useState<AccessControlConfig[]>([]);
  const [accessControlHandoverList, setAccessControlHandoverList] = useState<
    AccessControlHandoverItem[]
  >([]);
  const [fireAlarmList, setFireAlarmList] = useState<FireAlarmConfig[]>([]);
  const [networkSwitchList, setNetworkSwitchList] = useState<NetworkSwitchItem[]>([]);
  const [documentList, setDocumentList] = useState<ProjectDocument[]>([]);

  // Modals & Full-Screen Print Views
  const [isBatchIpOpen, setIsBatchIpOpen] = useState(false);
  const [isStorageCalcOpen, setIsStorageCalcOpen] = useState(false);
  const [isPrintReportView, setIsPrintReportView] = useState(false);
  const [equipmentA4Report, setEquipmentA4Report] = useState<{
    items: Equipment[];
    showAssetNumber: boolean;
  } | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  useEffect(() => {
    StorageService.initStorage();
    loadAllData();
  }, []);

  const loadProjectScopedData = (projectId: string) => {
    if (!projectId) return;
    setEquipmentList(StorageService.getEquipment(projectId));
    setVlanList(StorageService.getVlans(projectId));
    setIpSettingList(StorageService.getIpSettings(projectId));
    setCctvList(StorageService.getCctvs(projectId));
    setCctvHandoverList(StorageService.getCctvHandovers(projectId));
    setRecorderList(StorageService.getRecorders(projectId));
    setAccessControlList(StorageService.getAccessControls(projectId));
    setAccessControlHandoverList(StorageService.getAccessControlHandovers(projectId));
    setFireAlarmList(StorageService.getFireAlarms(projectId));
    setNetworkSwitchList(StorageService.getNetworkSwitches(projectId));
    setDocumentList(StorageService.getProjectDocuments(projectId));
  };

  const loadAllData = () => {
    const allProjects = StorageService.getProjects();
    setProjects(allProjects);

    const curActiveId = StorageService.getActiveProjectId();
    const validActiveId = allProjects.some((p) => p.id === curActiveId)
      ? curActiveId
      : allProjects[0]?.id || '';

    setActiveProjectId(validActiveId);
    if (validActiveId) {
      StorageService.setActiveProjectId(validActiveId);
      loadProjectScopedData(validActiveId);
    }
  };

  const activeProject = projects.find((p) => p.id === activeProjectId);

  const handleOpenProject = (id: string) => {
    StorageService.setActiveProjectId(id);
    setActiveProjectId(id);
    loadProjectScopedData(id);
    setActiveTab('dashboard');
    setViewMode('workspace');
    setIsMobileSidebarOpen(false);
  };

  const handleSaveProject = (projectData: Partial<Project>, isEdit: boolean) => {
    const today = new Date().toISOString().split('T')[0];
    const inspector = projectData.inspectorName || projectData.engineerName || '';

    if (isEdit && projectData.id) {
      const existing = projects.find((p) => p.id === projectData.id);
      const updated: Project = {
        ...(existing || ({} as Project)),
        ...projectData,
        id: projectData.id,
        projectName: projectData.projectName || existing?.projectName || 'โครงการใหม่',
        installedSystems:
          Array.isArray(projectData.installedSystems) && projectData.installedSystems.length > 0
            ? projectData.installedSystems
            : existing?.installedSystems || ['CCTV'],
        projectManager: projectData.projectManager ?? existing?.projectManager ?? '',
        inspectorName: inspector,
        engineerName: inspector,
        clientName: projectData.clientName ?? existing?.clientName ?? '',
        installationSite: projectData.installationSite ?? existing?.installationSite ?? '',
        projectCode: projectData.projectCode || existing?.projectCode || `PRJ-${Date.now()}`,
        commissioningDate: projectData.commissioningDate || existing?.commissioningDate || today,
        status: projectData.status || existing?.status || 'In Progress',
        createdDate: existing?.createdDate || today,
        updatedDate: today,
      };
      StorageService.saveProject(updated);
      loadAllData();
      return;
    }

    const newProj: Project = {
      id: `proj-${Date.now()}`,
      projectName: projectData.projectName || 'โครงการใหม่',
      installedSystems:
        Array.isArray(projectData.installedSystems) && projectData.installedSystems.length > 0
          ? projectData.installedSystems
          : ['CCTV'],
      projectManager: projectData.projectManager || '',
      inspectorName: inspector,
      engineerName: inspector,
      clientName: projectData.clientName || '',
      installationSite: projectData.installationSite || '',
      projectCode:
        projectData.projectCode ||
        `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      commissioningDate: projectData.commissioningDate || today,
      status: projectData.status || 'In Progress',
      notes: projectData.notes || '',
      createdDate: today,
      updatedDate: today,
    };

    StorageService.saveProject(newProj);
    const updatedList = StorageService.getProjects();
    setProjects(updatedList);
    handleOpenProject(newProj.id);
  };

  const handleDeleteProject = (id: string) => {
    StorageService.deleteProject(id);
    const remaining = StorageService.getProjects();
    setProjects(remaining);
    if (activeProjectId === id) {
      const nextId = remaining[0]?.id || '';
      setActiveProjectId(nextId);
      if (nextId) {
        loadProjectScopedData(nextId);
      }
      setViewMode('projects');
    }
  };

  // Commissioning Stats for Active Project
  const totalDevs = equipmentList.length;
  const passedDevs = equipmentList.filter((e) => e.status === 'Passed').length;
  const failedDevs = equipmentList.filter((e) => e.status === 'Failed').length;
  const pendingDevs = equipmentList.filter(
    (e) => e.status === 'Pending' || e.status === 'In Progress'
  ).length;
  const passPercentage = totalDevs > 0 ? Math.round((passedDevs / totalDevs) * 100) : 0;

  const stats = {
    totalDevices: totalDevs,
    passedDevices: passedDevs,
    failedDevices: failedDevs,
    pendingDevices: pendingDevs,
    passPercentage,
  };

  const sidebarSections: {
    title: string;
    items: { id: TabType; label: string; count?: number; icon: React.ElementType }[];
  }[] = [
    {
      title: 'ภาพรวมและเอกสาร',
      items: [
        { id: 'dashboard', label: 'ภาพรวมโครงการ', icon: BarChart3 },
        { id: 'equipment', label: '1. อุปกรณ์สินค้าโครงการ', count: equipmentList.length, icon: Cpu },
        {
          id: 'documents',
          label: '9. คลังเอกสาร (PDF/Word/Excel)',
          count: documentList.length,
          icon: FolderOpen,
        },
      ],
    },
    {
      title: 'ระบบโครงข่าย & IP',
      items: [
        { id: 'vlan', label: '2. ช่วง IP & VLAN', count: vlanList.length, icon: Network },
        { id: 'ip', label: '3. ตาราง IP Address', count: ipSettingList.length, icon: Globe },
        {
          id: 'network_switch',
          label: '8. Network Switch',
          count: networkSwitchList.length,
          icon: Network,
        },
      ],
    },
    {
      title: 'ระบบกล้อง CCTV',
      items: [
        { id: 'cctv', label: '4. กล้อง CCTV', count: cctvList.length, icon: Camera },
        {
          id: 'cctv_handover',
          label: '4.1 ส่งมอบ CCTV (16:9)',
          count: cctvHandoverList.length,
          icon: ShieldCheck,
        },
        { id: 'recorder', label: '5. เครื่องบันทึก NVR/DVR', count: recorderList.length, icon: Server },
      ],
    },
    {
      title: 'ความปลอดภัย & อัคคีภัย',
      items: [
        {
          id: 'access_control',
          label: '6. Access Control',
          count: accessControlList.length,
          icon: KeyRound,
        },
        {
          id: 'access_control_handover',
          label: '6.1 ส่งมอบ Access Control',
          count: accessControlHandoverList.length,
          icon: ShieldCheck,
        },
        { id: 'fire_alarm', label: '7. Fire Alarm', count: fireAlarmList.length, icon: Flame },
      ],
    },
  ];

  if (equipmentA4Report && activeProject) {
    return (
      <EquipmentA4ReportView
        project={activeProject}
        equipmentList={equipmentA4Report.items}
        initialShowAssetNumber={equipmentA4Report.showAssetNumber}
        onBack={() => setEquipmentA4Report(null)}
      />
    );
  }

  if (isPrintReportView && activeProject) {
    return (
      <PrintReportView
        project={activeProject}
        equipmentList={equipmentList}
        vlanList={vlanList}
        ipSettingList={ipSettingList}
        cctvList={cctvList}
        recorderList={recorderList}
        accessControlList={accessControlList}
        accessControlHandoverList={accessControlHandoverList}
        fireAlarmList={fireAlarmList}
        networkSwitchList={networkSwitchList}
        onBack={() => setIsPrintReportView(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-700 selection:text-white">
      {/* Top Bar (Strict 3-Zone Contract) */}
      <Header
        onGoHome={() => {
          setViewMode('projects');
          setIsMobileSidebarOpen(false);
        }}
        onOpenCreateProject={() => {
          setEditingProject(null);
          setIsProjectModalOpen(true);
        }}
      />

      {/* Main Content Area */}
      {viewMode === 'projects' || !activeProject ? (
        /* STAGE 1: PROJECT DIRECTORY (Start Screen) */
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ProjectDirectoryView
            projects={projects}
            onOpenProject={handleOpenProject}
            onCreateProject={(proj) => handleSaveProject(proj, false)}
            onEditProject={(proj) => {
              setEditingProject(proj);
              setIsProjectModalOpen(true);
            }}
            onDeleteProject={handleDeleteProject}
          />
        </main>
      ) : (
        /* STAGE 2: PROJECT WORKSPACE (Sidebar + Contextual Content) */
        <div className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row gap-6">
          {/* Mobile Workspace Menu Toggle */}
          <div className="lg:hidden flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5">
            <button
              type="button"
              onClick={() => setViewMode('projects')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>หน้ารวมโครงการ</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isMobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>เมนูระบบงาน</span>
            </button>
          </div>

          {/* Left Sidebar Navigation (260px on Desktop) */}
          <aside
            className={`${
              isMobileSidebarOpen ? 'block' : 'hidden'
            } lg:block w-full lg:w-[260px] shrink-0`}
          >
            <div className="bg-white border border-slate-200 rounded-xl p-4 lg:sticky lg:top-22 space-y-5">
              {/* Back to Projects & Switcher */}
              <div className="space-y-2.5 pb-4 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setViewMode('projects')}
                  className="w-full text-left text-xs font-medium text-slate-600 hover:text-blue-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>กลับหน้ารวมโครงการทั้งหมด</span>
                </button>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    สลับโครงการที่กำลังทำงาน
                  </label>
                  <select
                    value={activeProject.id}
                    onChange={(e) => handleOpenProject(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:border-blue-600 focus:outline-hidden cursor-pointer truncate"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Grouped Navigation Links */}
              <nav className="space-y-4">
                {sidebarSections.map((section) => (
                  <div key={section.title} className="space-y-1">
                    <div className="px-2 text-[11px] font-semibold text-slate-400">
                      {section.title}
                    </div>
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(item.id);
                            setIsMobileSidebarOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-blue-700 text-white'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Icon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isActive ? 'text-white' : 'text-slate-400'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.count !== undefined && (
                            <span
                              className={`text-[11px] font-mono tabular-nums shrink-0 ${
                                isActive ? 'text-blue-100' : 'text-slate-400'
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>

              {/* Engineering Utilities */}
              <div className="pt-4 border-t border-slate-100 space-y-1">
                <div className="px-2 text-[11px] font-semibold text-slate-400 mb-1">
                  เครื่องมือวิศวกร
                </div>
                <button
                  type="button"
                  onClick={() => setIsBatchIpOpen(true)}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Network className="w-3.5 h-3.5 text-slate-400" />
                  <span>สร้างช่วง IP อัตโนมัติ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsStorageCalcOpen(true)}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-slate-400" />
                  <span>คำนวณความจุ HDD CCTV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintReportView(true)}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-400" />
                  <span>พิมพ์รายงานส่งมอบ</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Main Workspace Viewport */}
          <main className="flex-1 min-w-0">
            <ProjectSummaryHeader
              project={activeProject}
              onBackToProjects={() => setViewMode('projects')}
              onEditProject={() => {
                setEditingProject(activeProject);
                setIsProjectModalOpen(true);
              }}
              onDeleteProject={handleDeleteProject}
              onOpenPrintReport={() => setIsPrintReportView(true)}
              stats={stats}
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
              >
                {activeTab === 'dashboard' && (
                  <DashboardView
                    activeProject={activeProject}
                    equipmentList={equipmentList}
                    vlanList={vlanList}
                    ipSettingList={ipSettingList}
                    cctvList={cctvList}
                    recorderList={recorderList}
                    accessControlList={accessControlList}
                    fireAlarmList={fireAlarmList}
                    documentCount={documentList.length}
                    onNavigateTab={setActiveTab}
                  />
                )}

                {activeTab === 'equipment' && (
                  <EquipmentTable
                    projectId={activeProjectId}
                    equipmentList={equipmentList}
                    onRefresh={loadAllData}
                    onOpenA4Report={(items, showAsset) =>
                      setEquipmentA4Report({ items, showAssetNumber: showAsset })
                    }
                  />
                )}

                {activeTab === 'documents' && (
                  <ProjectDocumentVault
                    projectId={activeProjectId}
                    project={activeProject}
                    documentList={documentList}
                    onRefresh={loadAllData}
                    onOpenPrintReport={() => setIsPrintReportView(true)}
                  />
                )}

                {activeTab === 'vlan' && (
                  <VlanIpRangeTable
                    projectId={activeProjectId}
                    vlanList={vlanList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'ip' && (
                  <IpSettingTable
                    projectId={activeProjectId}
                    ipSettingList={ipSettingList}
                    onRefresh={loadAllData}
                    onOpenBatchGenerator={() => setIsBatchIpOpen(true)}
                  />
                )}

                {activeTab === 'cctv' && (
                  <CctvConfigTable
                    projectId={activeProjectId}
                    cctvList={cctvList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'cctv_handover' && (
                  <CctvHandoverTable
                    projectId={activeProjectId}
                    handoverList={cctvHandoverList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'recorder' && (
                  <RecorderConfigTable
                    projectId={activeProjectId}
                    recorderList={recorderList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'access_control' && (
                  <AccessControlConfigTable
                    projectId={activeProjectId}
                    accessControlList={accessControlList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'access_control_handover' && (
                  <AccessControlHandoverTable
                    projectId={activeProjectId}
                    handoverList={accessControlHandoverList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'fire_alarm' && (
                  <FireAlarmConfigTable
                    projectId={activeProjectId}
                    fireAlarmList={fireAlarmList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'network_switch' && (
                  <NetworkSwitchTable
                    projectId={activeProjectId}
                    switchList={networkSwitchList}
                    onRefresh={loadAllData}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      )}

      {/* Modals */}
      <CreateProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => {
          setIsProjectModalOpen(false);
          setEditingProject(null);
        }}
        onSaveProject={handleSaveProject}
        editingProject={editingProject}
      />

      <BatchIpGeneratorModal
        isOpen={isBatchIpOpen}
        onClose={() => setIsBatchIpOpen(false)}
        projectId={activeProjectId}
        onRefresh={loadAllData}
      />

      <CctvStorageCalculatorModal
        isOpen={isStorageCalcOpen}
        onClose={() => setIsStorageCalcOpen(false)}
      />

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 mt-auto text-xs text-slate-500">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium text-slate-700">COMMISSIONING APP</span>
          <span>ระบบบริหารโครงการ ตั้งค่า และตรวจสอบส่งมอบงานวิศวกรรม</span>
        </div>
      </footer>
    </div>
  );
}

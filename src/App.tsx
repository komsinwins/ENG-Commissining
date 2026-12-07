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
  Printer,
  ShieldCheck,
  Plus,
  Link2,
} from 'lucide-react';

import { NavigationTabs } from './components/NavigationTabs';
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
  ClickDoCustomer,
  ClickDoProject,
} from './types';
import { StorageService } from './services/storageService';
import { apiService } from './services/apiService';
import { clickDoService } from './services/clickDoService';
import { Header } from './components/Header';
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
import { ClickDoDatabaseModal } from './components/ClickDoDatabaseModal';
import { PrintReportView } from './components/PrintReportView';
import { FirebaseConnectionBanner } from './components/FirebaseConnectionBanner';

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [apiSource, setApiSource] = useState<'api' | 'cache'>('cache');
  const [apiMessage, setApiMessage] = useState<string>('');

  // Data States
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [vlanList, setVlanList] = useState<VlanIpRange[]>([]);
  const [ipSettingList, setIpSettingList] = useState<IpSetting[]>([]);
  const [cctvList, setCctvList] = useState<CctvConfig[]>([]);
  const [cctvHandoverList, setCctvHandoverList] = useState<CctvHandoverItem[]>([]);
  const [recorderList, setRecorderList] = useState<RecorderConfig[]>([]);
  const [accessControlList, setAccessControlList] = useState<AccessControlConfig[]>([]);
  const [accessControlHandoverList, setAccessControlHandoverList] = useState<AccessControlHandoverItem[]>([]);
  const [fireAlarmList, setFireAlarmList] = useState<FireAlarmConfig[]>([]);
  const [networkSwitchList, setNetworkSwitchList] = useState<NetworkSwitchItem[]>([]);
  const [documentList, setDocumentList] = useState<ProjectDocument[]>([]);

  // Modals
  const [isBatchIpOpen, setIsBatchIpOpen] = useState(false);
  const [isStorageCalcOpen, setIsStorageCalcOpen] = useState(false);
  const [isPrintReportView, setIsPrintReportView] = useState(false);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isClickDoModalOpen, setIsClickDoModalOpen] = useState(false);
  const [initialClickDoCustomerForProject, setInitialClickDoCustomerForProject] = useState<ClickDoCustomer | null>(null);
  const [initialClickDoProjectForModal, setInitialClickDoProjectForModal] = useState<ClickDoProject | null>(null);

  // Initialize Data
  useEffect(() => {
    StorageService.initStorage();
    loadAllData();
  }, []);

  const loadAllData = async () => {
    // 1. Fetch GET /projects via apiService
    const apiRes = await apiService.getProjects();
    const allProjects = apiRes.data.length > 0 ? apiRes.data : StorageService.getProjects();
    setProjects(allProjects);
    setApiSource(apiRes.source);
    if (apiRes.message) {
      setApiMessage(apiRes.message);
    }

    const curActiveId = StorageService.getActiveProjectId();
    const validActiveId = allProjects.some((p) => p.id === curActiveId)
      ? curActiveId
      : allProjects[0]?.id || 'proj-001';

    setActiveProjectId(validActiveId);
    StorageService.setActiveProjectId(validActiveId);

    if (validActiveId) {
      setEquipmentList(StorageService.getEquipment(validActiveId));
      setVlanList(StorageService.getVlans(validActiveId));
      setIpSettingList(StorageService.getIpSettings(validActiveId));
      setCctvList(StorageService.getCctvs(validActiveId));
      setCctvHandoverList(StorageService.getCctvHandovers(validActiveId));
      setRecorderList(StorageService.getRecorders(validActiveId));
      setAccessControlList(StorageService.getAccessControls(validActiveId));
      setAccessControlHandoverList(StorageService.getAccessControlHandovers(validActiveId));
      setFireAlarmList(StorageService.getFireAlarms(validActiveId));
      setNetworkSwitchList(StorageService.getNetworkSwitches(validActiveId));
      setDocumentList(StorageService.getProjectDocuments(validActiveId));
    }
  };

  const activeProject = projects.find((p) => p.id === activeProjectId);

  const handleSelectProject = (id: string) => {
    StorageService.setActiveProjectId(id);
    setActiveProjectId(id);
    setEquipmentList(StorageService.getEquipment(id));
    setVlanList(StorageService.getVlans(id));
    setIpSettingList(StorageService.getIpSettings(id));
    setCctvList(StorageService.getCctvs(id));
    setCctvHandoverList(StorageService.getCctvHandovers(id));
    setRecorderList(StorageService.getRecorders(id));
    setAccessControlList(StorageService.getAccessControls(id));
    setAccessControlHandoverList(StorageService.getAccessControlHandovers(id));
    setFireAlarmList(StorageService.getFireAlarms(id));
    setNetworkSwitchList(StorageService.getNetworkSwitches(id));
    setDocumentList(StorageService.getProjectDocuments(id));
  };

  const handleCreateProject = async (projectData: Partial<Project>) => {
    // 2. Call POST /projects via apiService
    const res = await apiService.createProject(projectData);
    const newProj = res.data;
    
    // Refresh project list
    const projRes = await apiService.getProjects();
    setProjects(projRes.data);
    setApiSource(projRes.source);

    handleSelectProject(newProj.id);
  };

  const handleImportClickDoProject = async (cdProject: ClickDoProject) => {
    const projData = clickDoService.mapToCommissioningProject(cdProject);
    await handleCreateProject(projData);
  };

  const handleSelectCustomerForNewProject = (customer: ClickDoCustomer) => {
    setInitialClickDoCustomerForProject(customer);
    setInitialClickDoProjectForModal(null);
    setIsCreateProjectOpen(true);
  };

  const handleUpdateProject = async (updated: Project) => {
    await apiService.updateProject(updated);
    const projRes = await apiService.getProjects();
    setProjects(projRes.data);
  };

  const handleDeleteProject = async (id: string) => {
    await apiService.deleteProject(id);
    await loadAllData();
  };

  const handleExportBackup = () => {
    const jsonStr = StorageService.exportBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `commissioning_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportBackup = (jsonStr: string) => {
    if (StorageService.importBackupJSON(jsonStr)) {
      alert('นำเข้าข้อมูลสำเร็จ!');
      loadAllData();
    } else {
      alert('รูปแบบไฟล์ JSON ไม่ถูกต้อง');
    }
  };

  const handleResetData = () => {
    StorageService.resetToDefault();
    loadAllData();
  };

  // Commissioning Stats
  const totalDevs = equipmentList.length;
  const passedDevs = equipmentList.filter((e) => e.status === 'Passed').length;
  const failedDevs = equipmentList.filter((e) => e.status === 'Failed').length;
  const pendingDevs = equipmentList.filter((e) => e.status === 'Pending' || e.status === 'In Progress').length;
  const passPercentage = totalDevs > 0 ? Math.round((passedDevs / totalDevs) * 100) : 0;

  const stats = {
    totalDevices: totalDevs,
    passedDevices: passedDevs,
    failedDevices: failedDevs,
    pendingDevices: pendingDevs,
    passPercentage,
  };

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
    <div className="min-h-screen bg-slate-50/70 text-slate-700 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* App Navigation Header */}
      <Header
        projects={projects}
        activeProject={activeProject}
        onSelectProject={handleSelectProject}
        onCreateProject={handleCreateProject}
        onOpenCreateProject={() => setIsCreateProjectOpen(true)}
        onOpenClickDoModal={() => setIsClickDoModalOpen(true)}
        onDeleteProject={handleDeleteProject}
        onOpenBatchIpModal={() => setIsBatchIpOpen(true)}
        onOpenStorageCalcModal={() => setIsStorageCalcOpen(true)}
        onOpenPrintReport={() => setIsPrintReportView(true)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetData={handleResetData}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Firebase Firestore Connection & Sync Banner (COMMISSIONING APP: commissioning-app-90de1) */}
        <FirebaseConnectionBanner onDataSynced={loadAllData} />

        {activeProject ? (
          <>
            {/* Project Details Banner Header */}
            <ProjectSummaryHeader
              project={activeProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onOpenCreateProject={() => setIsCreateProjectOpen(true)}
              onOpenClickDoModal={() => setIsClickDoModalOpen(true)}
              stats={stats}
            />

            {/* Main Tabs Navigation Bar */}
            <NavigationTabs
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              counts={{
                equipment: equipmentList.length,
                vlan: vlanList.length,
                ip: ipSettingList.length,
                cctv: cctvList.length,
                cctvHandover: cctvHandoverList.length,
                recorder: recorderList.length,
                accessControl: accessControlList.length,
                accessControlHandover: accessControlHandoverList.length,
                fireAlarm: fireAlarmList.length,
                networkSwitch: networkSwitchList.length,
                documents: documentList.length,
              }}
            />

            {/* Active Tab Content with Fade Transitions */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
              >
                {activeTab === 'dashboard' && (
                  <DashboardView
                    projects={projects}
                    activeProject={activeProject}
                    onSelectProject={handleSelectProject}
                    onCreateProject={handleCreateProject}
                    onRefreshProjects={loadAllData}
                    onOpenClickDoModal={() => setIsClickDoModalOpen(true)}
                    onImportClickDoProject={handleImportClickDoProject}
                    apiSource={apiSource}
                    apiMessage={apiMessage}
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
          </>
        ) : (
          <div className="bg-white p-10 rounded-2xl shadow-sm border border-slate-200 text-center max-w-lg mx-auto my-12">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100 shadow-inner">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-heading font-black text-slate-800">ยังไม่ได้เลือกโครงการคอมมิสชันนิ่ง</h2>
            <p className="text-xs text-slate-500 mt-1 mb-6 leading-relaxed">
              กรุณาเลือกโครงการจากเมนูด้านบน หรือกดปุ่มด้านล่างเพื่อสร้างโครงการคอมมิสชันนิ่งใหม่ทันที
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsCreateProjectOpen(true)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                สร้างโครงการคอมมิสชันนิ่งใหม่
              </button>
              <button
                type="button"
                onClick={() => setIsClickDoModalOpen(true)}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-cyan-900/30 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-cyan-200" />
                อ้างอิงและนำเข้าจากแอป Click Do
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Engineering Tool Modals */}
      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => {
          setIsCreateProjectOpen(false);
          setInitialClickDoCustomerForProject(null);
          setInitialClickDoProjectForModal(null);
        }}
        onCreateProject={handleCreateProject}
        initialClickDoCustomer={initialClickDoCustomerForProject}
        initialClickDoProject={initialClickDoProjectForModal}
        onOpenClickDoDatabase={() => setIsClickDoModalOpen(true)}
      />

      <ClickDoDatabaseModal
        isOpen={isClickDoModalOpen}
        onClose={() => setIsClickDoModalOpen(false)}
        existingProjects={projects}
        onImportClickDoProject={handleImportClickDoProject}
        onSelectCustomerForNewProject={handleSelectCustomerForNewProject}
        onSelectExistingProject={handleSelectProject}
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

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800/80 py-5 mt-auto text-xs text-slate-400 text-center bg-geometric-lines">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-heading font-bold text-slate-200 geo-badge">COMMISSIONING SYSTEM PRO</span>
            <span className="text-slate-400">— แอปพลิเคชันตั้งค่าและคอมมิสชันนิ่งวิศวกรรม</span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            CCTV • Access Control • Fire Alarm • Network Infrastructure
          </div>
        </div>
      </footer>
    </div>
  );
}

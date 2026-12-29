/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BarChart3,
  Cpu,
  Network,
  Globe,
  Wifi,
  Camera,
  Server,
  KeyRound,
  Flame,
  ShieldCheck,
  Volume2,
  Mic,
  FolderOpen,
  Calculator,
  Printer,
  ArrowLeft,
  Menu,
  X,
  Plus,
  LayoutGrid,
  Save,
  CheckCircle2,
  AlertCircle,
  Download,
  Upload,
  HardDrive,
  Loader2,
  ClipboardCheck,
  Image as ImageIcon,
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
  FireAlarmHandoverItem,
  NetworkSwitchItem,
  NetworkHandoverItem,
  AccessPointConfig,
  AccessPointHandoverItem,
  PublicAddressConfig,
  PublicAddressHandoverItem,
  ConferenceConfig,
  ConferenceHandoverItem,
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
import { FireAlarmHandoverTable } from './components/FireAlarmHandoverTable';
import { NetworkSwitchTable } from './components/NetworkSwitchTable';
import { NetworkHandoverTable } from './components/NetworkHandoverTable';
import { AccessPointConfigTable } from './components/AccessPointConfigTable';
import { AccessPointHandoverTable } from './components/AccessPointHandoverTable';
import { PublicAddressConfigTable } from './components/PublicAddressConfigTable';
import { PublicAddressHandoverTable } from './components/PublicAddressHandoverTable';
import { ConferenceConfigTable } from './components/ConferenceConfigTable';
import { ConferenceHandoverTable } from './components/ConferenceHandoverTable';
import { ProjectDocumentVault } from './components/ProjectDocumentVault';
import { BatchIpGeneratorModal } from './components/Tools/BatchIpGeneratorModal';
import { CctvStorageCalculatorModal } from './components/Tools/CctvStorageCalculatorModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { PrintReportView } from './components/PrintReportView';
import { EquipmentA4ReportView } from './components/EquipmentA4ReportView';
import { PendingTestQueueView } from './components/PendingTestQueueView';
import { Modal } from './components/Modal';
import { FirebaseConnectionBanner } from './components/FirebaseConnectionBanner';
import {
  auth,
  pushAllToFirestore,
  syncEquipmentCatalogToFirestore,
  syncPersonnelCatalogToFirestore,
} from './firebase';

export default function App() {
  const [isStorageReady, setIsStorageReady] = useState(false);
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
  const [fireAlarmHandoverList, setFireAlarmHandoverList] = useState<FireAlarmHandoverItem[]>([]);
  const [networkSwitchList, setNetworkSwitchList] = useState<NetworkSwitchItem[]>([]);
  const [networkHandoverList, setNetworkHandoverList] = useState<NetworkHandoverItem[]>([]);
  const [accessPointList, setAccessPointList] = useState<AccessPointConfig[]>([]);
  const [accessPointHandoverList, setAccessPointHandoverList] = useState<AccessPointHandoverItem[]>(
    []
  );
  const [publicAddressList, setPublicAddressList] = useState<PublicAddressConfig[]>([]);
  const [publicAddressHandoverList, setPublicAddressHandoverList] = useState<
    PublicAddressHandoverItem[]
  >([]);
  const [conferenceList, setConferenceList] = useState<ConferenceConfig[]>([]);
  const [conferenceHandoverList, setConferenceHandoverList] = useState<ConferenceHandoverItem[]>(
    []
  );
  const [documentList, setDocumentList] = useState<ProjectDocument[]>([]);

  // Modals & Full-Screen Print Views
  const [isBatchIpOpen, setIsBatchIpOpen] = useState(false);
  const [isStorageCalcOpen, setIsStorageCalcOpen] = useState(false);
  const [isPrintReportView, setIsPrintReportView] = useState(false);
  const [equipmentA4Report, setEquipmentA4Report] = useState<{
    items: Equipment[];
    showAssetNumber: boolean;
    showPhotos: boolean;
    initialLocationFilter?: string;
    initialGroupByLocation?: boolean;
  } | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Explicit Save & Durable Storage State
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() =>
    StorageService.getLastSavedAt()
  );
  const [savedImagesCount, setSavedImagesCount] = useState<number>(0);
  const [saveToast, setSaveToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isDataManagerOpen, setIsDataManagerOpen] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setSaveToast({ type, message });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSaveToast(null);
    }, 4500);
  }, []);

  const loadProjectScopedData = useCallback((projectId: string) => {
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
    setFireAlarmHandoverList(StorageService.getFireAlarmHandovers(projectId));
    setNetworkSwitchList(StorageService.getNetworkSwitches(projectId));
    setNetworkHandoverList(StorageService.getNetworkHandovers(projectId));
    setAccessPointList(StorageService.getAccessPoints(projectId));
    setAccessPointHandoverList(StorageService.getAccessPointHandovers(projectId));
    setPublicAddressList(StorageService.getPublicAddresses(projectId));
    setPublicAddressHandoverList(StorageService.getPublicAddressHandovers(projectId));
    setConferenceList(StorageService.getConferences(projectId));
    setConferenceHandoverList(StorageService.getConferenceHandovers(projectId));
    setDocumentList(StorageService.getProjectDocuments(projectId));
  }, []);

  const loadAllData = useCallback(() => {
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
    setSavedImagesCount(StorageService.countStoredImages());
    setLastSavedAt(StorageService.getLastSavedAt());
  }, [loadProjectScopedData]);

  // Hydrate high-capacity IndexedDB before rendering so saved photos & new entries are never lost on refresh
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await StorageService.initStorageAsync();
      if (cancelled) return;
      loadAllData();
      setHasUnsavedChanges(StorageService.hasUnsavedChanges());
      setIsStorageReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAllData]);

  // Sync unsaved/saved indicators whenever any screen modifies data or uploads images
  useEffect(() => {
    const handleChanged = () => {
      setHasUnsavedChanges(StorageService.hasUnsavedChanges());
      setSavedImagesCount(StorageService.countStoredImages());
    };
    const handleSaved = () => {
      setHasUnsavedChanges(StorageService.hasUnsavedChanges());
      setLastSavedAt(StorageService.getLastSavedAt());
      setSavedImagesCount(StorageService.countStoredImages());
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && StorageService.hasUnsavedChanges()) {
        void StorageService.flushAllToDurableStorage();
      }
    };

    window.addEventListener('commissioning:storage-changed', handleChanged);
    window.addEventListener('commissioning:storage-saved', handleSaved);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('commissioning:storage-changed', handleChanged);
      window.removeEventListener('commissioning:storage-saved', handleSaved);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Explicit Save Command: durably commits all data & images to IndexedDB (+ Firebase Cloud if signed in)
  const handleSaveAllData = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const result = await StorageService.flushAllToDurableStorage();
      setLastSavedAt(result.savedAt);
      setHasUnsavedChanges(false);
      setSavedImagesCount(result.imagesCount);

      let cloudSuffix = '';
      if (auth.currentUser) {
        try {
          await pushAllToFirestore(
            StorageService.getProjects(),
            StorageService.getEquipment(),
            StorageService.getProjectDocuments()
          );
          await syncEquipmentCatalogToFirestore(StorageService.getEquipmentCatalog());
          await syncPersonnelCatalogToFirestore(StorageService.getPersonnelCatalog());
          cloudSuffix = ' และซิงค์ขึ้น Cloud แล้ว';
        } catch (cloudErr) {
          console.warn('Cloud sync warning during save:', cloudErr);
          cloudSuffix = ' (บันทึกในเครื่องแล้ว — ซิงค์ Cloud ไม่สำเร็จ)';
        }
      }

      const summaryText = `บันทึกข้อมูลเรียบร้อยแล้ว (${result.projectsCount} โครงการ · ${result.equipmentCount} อุปกรณ์ · ${result.imagesCount} รูปภาพ)${cloudSuffix}`;
      if (result.success) {
        showToast('success', summaryText);
      } else {
        showToast(
          'error',
          'ไม่สามารถยืนยันการบันทึกลงพื้นที่จัดเก็บของเบราว์เซอร์ได้ กรุณาส่งออกไฟล์สำรองข้อมูล (.json)'
        );
      }
    } catch (err) {
      console.error('Save all failed:', err);
      showToast('error', 'เกิดข้อผิดพลาดระหว่างการบันทึกข้อมูล กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, showToast]);

  // Bind Ctrl+S / Cmd+S shortcut to save all data immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSaveAllData();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSaveAllData]);

  const handleExportBackupFile = async () => {
    setBackupMessage(null);
    await StorageService.flushAllToDurableStorage();
    const json = StorageService.exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().split('T')[0];
    link.href = url;
    link.setAttribute('download', `commissioning-backup-${dateStamp}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupMessage({
      type: 'success',
      text: 'ดาวน์โหลดไฟล์สำรองข้อมูลทั้งหมด (รวมรูปภาพทุกโครงการ) เรียบร้อยแล้ว',
    });
  };

  const handleImportBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupMessage(null);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = typeof event.target?.result === 'string' ? event.target.result : '';
      const ok = StorageService.importBackupJSON(text);
      if (ok) {
        const res = await StorageService.flushAllToDurableStorage();
        loadAllData();
        setBackupMessage({
          type: 'success',
          text: `นำเข้าและบันทึกข้อมูลสำเร็จ (${res.projectsCount} โครงการ · ${res.equipmentCount} อุปกรณ์ · ${res.imagesCount} รูปภาพ)`,
        });
        showToast('success', 'นำเข้าข้อมูลสำรองและบันทึกเรียบร้อยแล้ว');
      } else {
        setBackupMessage({
          type: 'error',
          text: 'ไฟล์สำรองข้อมูลไม่ถูกต้องหรือไม่สามารถอ่านได้ กรุณาตรวจสอบไฟล์ .json',
        });
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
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
        projectCode:
          projectData.projectCode ||
          existing?.projectCode ||
          StorageService.generateNextProjectCode(),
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
        projectData.projectCode || StorageService.generateNextProjectCode(),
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

  const isWaiting = (s?: string) => s === 'Pending' || s === 'In Progress';
  const totalPendingTestCount =
    equipmentList.filter((e) => isWaiting(e.status)).length +
    cctvList.filter((i) => isWaiting(i.commissionStatus)).length +
    recorderList.filter((i) => isWaiting(i.commissionStatus)).length +
    accessControlList.filter((i) => isWaiting(i.commissionStatus)).length +
    fireAlarmList.filter((i) => isWaiting(i.commissionStatus)).length +
    networkSwitchList.filter((i) => isWaiting(i.handoverStatus)).length +
    accessPointList.filter((i) => isWaiting(i.commissionStatus)).length +
    publicAddressList.filter((i) => isWaiting(i.commissionStatus)).length +
    conferenceList.filter((i) => isWaiting(i.commissionStatus)).length +
    cctvHandoverList.filter((i) => isWaiting(i.handoverStatus)).length +
    accessControlHandoverList.filter((i) => isWaiting(i.handoverStatus)).length +
    fireAlarmHandoverList.filter((i) => isWaiting(i.handoverStatus)).length +
    networkHandoverList.filter((i) => isWaiting(i.handoverStatus)).length +
    accessPointHandoverList.filter((i) => isWaiting(i.handoverStatus)).length +
    publicAddressHandoverList.filter((i) => isWaiting(i.handoverStatus)).length +
    conferenceHandoverList.filter((i) => isWaiting(i.handoverStatus)).length;

  const sidebarSections: {
    title: string;
    headingColor: string;
    iconColor: string;
    items: { id: TabType; label: string; count?: number; icon: React.ElementType }[];
  }[] = [
    {
      title: 'ภาพรวมและเอกสาร',
      headingColor: 'text-blue-600/90',
      iconColor: 'text-blue-500',
      items: [
        { id: 'dashboard', label: 'ภาพรวมโครงการ', icon: BarChart3 },
        {
          id: 'pending_tests',
          label: 'อุปกรณ์รอทดสอบ',
          count: totalPendingTestCount,
          icon: ClipboardCheck,
        },
        { id: 'equipment', label: 'อุปกรณ์สินค้าโครงการ', count: equipmentList.length, icon: Cpu },
        {
          id: 'documents',
          label: 'คลังเอกสารโครงการ',
          count: documentList.length,
          icon: FolderOpen,
        },
      ],
    },
    {
      title: 'ระบบโครงข่าย & IP',
      headingColor: 'text-indigo-600/90',
      iconColor: 'text-indigo-500',
      items: [
        { id: 'vlan', label: 'ช่วง IP & VLAN', count: vlanList.length, icon: Network },
        { id: 'ip', label: 'ตาราง IP Address', count: ipSettingList.length, icon: Globe },
        {
          id: 'network_switch',
          label: 'สวิตช์เครือข่าย Switch',
          count: networkSwitchList.length,
          icon: Network,
        },
        {
          id: 'access_point',
          label: 'อุปกรณ์ Access Point (Wi-Fi)',
          count: accessPointList.length,
          icon: Wifi,
        },
      ],
    },
    {
      title: 'ระบบกล้อง CCTV',
      headingColor: 'text-teal-600/90',
      iconColor: 'text-teal-500',
      items: [
        { id: 'cctv', label: 'ตั้งค่ากล้อง CCTV', count: cctvList.length, icon: Camera },
        { id: 'recorder', label: 'เครื่องบันทึก NVR / DVR', count: recorderList.length, icon: Server },
      ],
    },
    {
      title: 'ความปลอดภัย & อัคคีภัย',
      headingColor: 'text-amber-600/90',
      iconColor: 'text-amber-500',
      items: [
        {
          id: 'access_control',
          label: 'ระบบ Access Control',
          count: accessControlList.length,
          icon: KeyRound,
        },
        { id: 'fire_alarm', label: 'ระบบแจ้งเหตุเพลิงไหม้', count: fireAlarmList.length, icon: Flame },
      ],
    },
    {
      title: 'ระบบเสียงตามสาย & ชุดประชุม',
      headingColor: 'text-violet-600/90',
      iconColor: 'text-violet-500',
      items: [
        {
          id: 'public_address',
          label: 'ระบบ Public Address (PA)',
          count: publicAddressList.length,
          icon: Volume2,
        },
        {
          id: 'conference',
          label: 'ระบบชุดประชุม (Conference)',
          count: conferenceList.length,
          icon: Mic,
        },
      ],
    },
    {
      title: 'การส่งมอบงานแต่ละระบบ',
      headingColor: 'text-emerald-600/90',
      iconColor: 'text-emerald-500',
      items: [
        {
          id: 'network_handover',
          label: 'ส่งมอบโครงข่าย & Switch',
          count: networkHandoverList.length,
          icon: ShieldCheck,
        },
        {
          id: 'access_point_handover',
          label: 'ส่งมอบ Access Point (Wi-Fi)',
          count: accessPointHandoverList.length,
          icon: ShieldCheck,
        },
        {
          id: 'cctv_handover',
          label: 'ส่งมอบกล้อง CCTV (16:9)',
          count: cctvHandoverList.length,
          icon: ShieldCheck,
        },
        {
          id: 'access_control_handover',
          label: 'ส่งมอบ Access Control',
          count: accessControlHandoverList.length,
          icon: ShieldCheck,
        },
        {
          id: 'fire_alarm_handover',
          label: 'ส่งมอบแจ้งเหตุเพลิงไหม้',
          count: fireAlarmHandoverList.length,
          icon: ShieldCheck,
        },
        {
          id: 'public_address_handover',
          label: 'ส่งมอบ Public Address (PA)',
          count: publicAddressHandoverList.length,
          icon: ShieldCheck,
        },
        {
          id: 'conference_handover',
          label: 'ส่งมอบชุดประชุม Conference',
          count: conferenceHandoverList.length,
          icon: ShieldCheck,
        },
      ],
    },
  ];

  if (equipmentA4Report && activeProject) {
    return (
      <EquipmentA4ReportView
        project={activeProject}
        equipmentList={equipmentA4Report.items}
        initialShowAssetNumber={equipmentA4Report.showAssetNumber}
        initialShowPhotos={equipmentA4Report.showPhotos}
        initialLocationFilter={equipmentA4Report.initialLocationFilter}
        initialGroupByLocation={equipmentA4Report.initialGroupByLocation}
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

  if (!isStorageReady) {
    return (
      <div className="min-h-screen bg-[#f4f7fc] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          <span className="text-xs font-medium">กำลังโหลดข้อมูลโครงการและรูปภาพที่บันทึกไว้...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fc] bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.08),_transparent_52%)] text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white pb-16">
      {/* Top Bar */}
      <Header
        onGoHome={() => {
          setViewMode('projects');
          setIsMobileSidebarOpen(false);
        }}
        activeProjectName={viewMode === 'workspace' ? activeProject?.projectName : undefined}
        onSaveAll={() => void handleSaveAllData()}
        isSaving={isSaving}
        hasUnsavedChanges={hasUnsavedChanges}
        lastSavedAt={lastSavedAt}
        savedImagesCount={savedImagesCount}
        onOpenDataManager={() => {
          setBackupMessage(null);
          setIsDataManagerOpen(true);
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
        <div className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col lg:flex-row gap-7">
          {/* Mobile Workspace Menu Toggle */}
          <div className="lg:hidden flex items-center justify-between bg-white border border-blue-100 rounded-2xl px-4 py-3">
            <button
              type="button"
              onClick={() => setViewMode('projects')}
              className="text-xs font-medium text-blue-600 hover:text-blue-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>หน้ารวมโครงการ</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className="px-3.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isMobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>เมนูระบบงาน</span>
            </button>
          </div>

          {/* Left Sidebar Navigation (264px on Desktop) */}
          <aside
            className={`${
              isMobileSidebarOpen ? 'block' : 'hidden'
            } lg:block w-full lg:w-[264px] shrink-0`}
          >
            <div className="bg-white border border-blue-100/90 rounded-2xl p-4 lg:sticky lg:top-22 space-y-5 shadow-[0_2px_10px_-6px_rgba(37,99,235,0.1)]">
              {/* Back to Projects & Switcher */}
              <div className="space-y-3 pb-4 border-b border-blue-50">
                <button
                  type="button"
                  onClick={() => setViewMode('projects')}
                  className="w-full text-left text-xs font-medium text-blue-600 hover:text-blue-800 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>กลับหน้ารวมโครงการ</span>
                </button>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                    โครงการที่กำลังทำงาน
                  </label>
                  <select
                    value={activeProject.id}
                    onChange={(e) => handleOpenProject(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-blue-50/45 border border-blue-100 rounded-xl focus:border-blue-500 focus:outline-hidden cursor-pointer truncate"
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
                  <div key={section.title} className="space-y-0.5">
                    <div className={`px-3 pb-1 text-[11px] font-semibold ${section.headingColor}`}>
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
                          className={`w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20'
                              : 'text-slate-600 hover:bg-blue-50/60 hover:text-slate-900'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isActive ? 'text-white' : section.iconColor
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
              <div className="pt-4 border-t border-blue-50 space-y-0.5">
                <div className="px-3 pb-1 text-[11px] font-semibold text-violet-600/90">
                  เครื่องมือช่วยงาน
                </div>
                <button
                  type="button"
                  onClick={() => setIsBatchIpOpen(true)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-violet-50/60 hover:text-slate-900 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Network className="w-3.5 h-3.5 text-violet-500" />
                  <span>สร้างช่วง IP อัตโนมัติ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsStorageCalcOpen(true)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-violet-50/60 hover:text-slate-900 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-teal-500" />
                  <span>คำนวณความจุ HDD CCTV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintReportView(true)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-violet-50/60 hover:text-slate-900 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-500" />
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
              onOpenPendingTests={() => setActiveTab('pending_tests')}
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
                    networkSwitchCount={networkSwitchList.length}
                    accessPointList={accessPointList}
                    publicAddressList={publicAddressList}
                    conferenceList={conferenceList}
                    cctvHandoverList={cctvHandoverList}
                    accessControlHandoverList={accessControlHandoverList}
                    fireAlarmHandoverList={fireAlarmHandoverList}
                    networkHandoverList={networkHandoverList}
                    accessPointHandoverList={accessPointHandoverList}
                    publicAddressHandoverList={publicAddressHandoverList}
                    conferenceHandoverList={conferenceHandoverList}
                    documentCount={documentList.length}
                    onNavigateTab={setActiveTab}
                  />
                )}

                {activeTab === 'pending_tests' && (
                  <PendingTestQueueView
                    equipmentList={equipmentList}
                    cctvList={cctvList}
                    recorderList={recorderList}
                    accessControlList={accessControlList}
                    fireAlarmList={fireAlarmList}
                    networkSwitchList={networkSwitchList}
                    accessPointList={accessPointList}
                    publicAddressList={publicAddressList}
                    conferenceList={conferenceList}
                    cctvHandoverList={cctvHandoverList}
                    accessControlHandoverList={accessControlHandoverList}
                    fireAlarmHandoverList={fireAlarmHandoverList}
                    networkHandoverList={networkHandoverList}
                    accessPointHandoverList={accessPointHandoverList}
                    publicAddressHandoverList={publicAddressHandoverList}
                    conferenceHandoverList={conferenceHandoverList}
                    onRefresh={loadAllData}
                    onNavigateTab={setActiveTab}
                  />
                )}

                {activeTab === 'equipment' && (
                  <EquipmentTable
                    projectId={activeProjectId}
                    equipmentList={equipmentList}
                    onRefresh={loadAllData}
                    onOpenA4Report={(items, showAsset, showPhotos, options) =>
                      setEquipmentA4Report({
                        items,
                        showAssetNumber: showAsset,
                        showPhotos,
                        initialLocationFilter: options?.initialLocationFilter,
                        initialGroupByLocation: options?.initialGroupByLocation,
                      })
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
                    equipmentList={equipmentList}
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

                {activeTab === 'fire_alarm_handover' && (
                  <FireAlarmHandoverTable
                    projectId={activeProjectId}
                    handoverList={fireAlarmHandoverList}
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

                {activeTab === 'network_handover' && (
                  <NetworkHandoverTable
                    projectId={activeProjectId}
                    handoverList={networkHandoverList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'access_point' && (
                  <AccessPointConfigTable
                    projectId={activeProjectId}
                    apList={accessPointList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'access_point_handover' && (
                  <AccessPointHandoverTable
                    projectId={activeProjectId}
                    handoverList={accessPointHandoverList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'public_address' && (
                  <PublicAddressConfigTable
                    projectId={activeProjectId}
                    paList={publicAddressList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'public_address_handover' && (
                  <PublicAddressHandoverTable
                    projectId={activeProjectId}
                    handoverList={publicAddressHandoverList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'conference' && (
                  <ConferenceConfigTable
                    projectId={activeProjectId}
                    conferenceList={conferenceList}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === 'conference_handover' && (
                  <ConferenceHandoverTable
                    projectId={activeProjectId}
                    handoverList={conferenceHandoverList}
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

      {/* Data Persistence, Backup & Firebase Cloud Sync Modal */}
      <Modal
        isOpen={isDataManagerOpen}
        onClose={() => setIsDataManagerOpen(false)}
        title="จัดการการบันทึก สำรองข้อมูล และซิงค์ Cloud"
        subtitle="ข้อมูลและรูปภาพทั้งหมดถูกจัดเก็บในฐานข้อมูล IndexedDB ความจุสูงภายในเครื่อง และสามารถสำรองไฟล์หรือซิงค์ขึ้น Firebase Cloud ได้"
        maxWidth="2xl"
      >
        <div className="space-y-5">
          {/* Local Durable Storage Summary */}
          <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <HardDrive className="w-4 h-4 text-blue-600" />
                <span>ฐานข้อมูลความจุสูงในเครื่อง (IndexedDB)</span>
              </div>
              <button
                type="button"
                onClick={() => void handleSaveAllData()}
                disabled={isSaving}
                className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลทั้งหมดทันที'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="bg-white border border-blue-100/80 rounded-lg px-3 py-2.5">
                <div className="text-[11px] text-slate-500">โครงการทั้งหมด</div>
                <div className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                  {projects.length}
                </div>
              </div>
              <div className="bg-white border border-blue-100/80 rounded-lg px-3 py-2.5">
                <div className="text-[11px] text-slate-500">อุปกรณ์ทุกโครงการ</div>
                <div className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                  {StorageService.getEquipment().length}
                </div>
              </div>
              <div className="bg-white border border-blue-100/80 rounded-lg px-3 py-2.5">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 text-blue-500" />
                  <span>รูปภาพที่จัดเก็บ</span>
                </div>
                <div className="text-base font-semibold text-blue-700 font-mono tabular-nums mt-0.5">
                  {savedImagesCount}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1">
              <span>
                {lastSavedAt
                  ? `บันทึกล่าสุด: ${new Date(lastSavedAt).toLocaleString('th-TH')}`
                  : 'ยังไม่ได้กดบันทึกด้วยตนเองในรอบนี้'}
              </span>
              <span className={hasUnsavedChanges ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
                {hasUnsavedChanges ? 'มีข้อมูลใหม่รอการบันทึก' : 'บันทึกครบถ้วนแล้ว'}
              </span>
            </div>
          </div>

          {/* Local JSON Backup & Restore */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div>
              <h4 className="text-xs font-semibold text-slate-900">สำรองและกู้คืนไฟล์ข้อมูล (.json)</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                ส่งออกข้อมูลทุกโครงการ ตารางอุปกรณ์ ซีเรียลนัมเบอร์ และรูปภาพทั้งหมดเก็บไว้เป็นไฟล์สำรอง หรือนำเข้ากลับเครื่องอื่นได้ทันที
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleExportBackupFile()}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>ส่งออกไฟล์สำรอง (.json)</span>
              </button>
              <button
                type="button"
                onClick={() => backupFileInputRef.current?.click()}
                className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>นำเข้าไฟล์สำรอง (.json)</span>
              </button>
              <input
                ref={backupFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportBackupFile}
                className="hidden"
              />
            </div>

            {backupMessage && (
              <div
                className={`text-xs px-3 py-2 rounded-lg flex items-center gap-2 ${
                  backupMessage.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                    : 'bg-rose-50 text-rose-700 border border-rose-200/80'
                }`}
              >
                {backupMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{backupMessage.text}</span>
              </div>
            )}
          </div>

          {/* Firebase Cloud Sync */}
          <div>
            <FirebaseConnectionBanner onDataSynced={loadAllData} />
          </div>
        </div>
      </Modal>

      {/* Save Confirmation Toast */}
      <AnimatePresence>
        {saveToast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-18 right-4 sm:right-6 z-50 max-w-md"
          >
            <div
              className={`flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium ${
                saveToast.type === 'success'
                  ? 'bg-slate-900 text-white border-slate-800'
                  : 'bg-rose-600 text-white border-rose-700'
              }`}
            >
              {saveToast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-100 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{saveToast.message}</span>
              <button
                type="button"
                onClick={() => setSaveToast(null)}
                className="text-white/70 hover:text-white ml-1 shrink-0 cursor-pointer"
                aria-label="ปิดการแจ้งเตือน"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quiet Footer */}
      <footer className="bg-white/70 border-t border-blue-100/70 py-5 mt-auto text-xs text-slate-400">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-heading font-semibold text-slate-600">Commissioning</span>
          <span>ระบบบริหารโครงการ ตั้งค่า และตรวจสอบส่งมอบงานวิศวกรรม</span>
        </div>
      </footer>

      {/* Bottom Dock Bar: โครงการทั้งหมด, บันทึกข้อมูล & สร้างโครงการใหม่ */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-blue-100/90 shadow-[0_-4px_20px_-8px_rgba(37,99,235,0.12)]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setViewMode('projects');
              setIsMobileSidebarOpen(false);
            }}
            className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-medium transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'projects'
                ? 'bg-blue-50 text-blue-700 border border-blue-200/80'
                : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>โครงการทั้งหมด</span>
            <span className="font-mono text-[11px] tabular-nums opacity-80">({projects.length})</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleSaveAllData()}
              disabled={isSaving}
              className={`px-3.5 py-2 text-xs font-medium rounded-xl transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                hasUnsavedChanges
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/90'
              }`}
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setIsProjectModalOpen(true);
              }}
              className="px-3.5 sm:px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm shadow-blue-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>สร้างโครงการใหม่</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

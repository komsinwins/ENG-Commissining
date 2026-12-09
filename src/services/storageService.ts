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
  SerialNumberItem,
  EquipmentCatalogOptions,
  DEFAULT_EQUIPMENT_TYPES,
  DEFAULT_EQUIPMENT_BRANDS,
} from '../types';
import {
  SAMPLE_PROJECTS,
  SAMPLE_EQUIPMENT,
  SAMPLE_VLAN_IP_RANGES,
  SAMPLE_IP_SETTINGS,
  SAMPLE_CCTV_CONFIGS,
  SAMPLE_CCTV_HANDOVER,
  SAMPLE_RECORDER_CONFIGS,
  SAMPLE_ACCESS_CONTROL_CONFIGS,
  SAMPLE_ACCESS_CONTROL_HANDOVER,
  SAMPLE_FIRE_ALARM_CONFIGS,
  SAMPLE_SERIAL_NUMBERS,
  SAMPLE_NETWORK_SWITCHES,
  SAMPLE_PROJECT_DOCUMENTS,
} from '../data/initialData';
import {
  auth,
  syncProjectToFirestore,
  deleteProjectFromFirestore,
  syncEquipmentToFirestore,
  deleteEquipmentFromFirestore,
  syncEquipmentCatalogToFirestore,
  syncDocumentToFirestore,
  deleteDocumentFromFirestore,
} from '../firebase';

const KEYS = {
  ACTIVE_PROJECT_ID: 'commissioning_active_project_id',
  PROJECTS: 'commissioning_projects',
  EQUIPMENT: 'commissioning_equipment',
  VLAN: 'commissioning_vlan',
  IP_SETTINGS: 'commissioning_ip_settings',
  CCTV: 'commissioning_cctv',
  CCTV_HANDOVER: 'commissioning_cctv_handover',
  RECORDER: 'commissioning_recorder',
  ACCESS_CONTROL: 'commissioning_access_control',
  ACCESS_CONTROL_HANDOVER: 'commissioning_access_control_handover',
  FIRE_ALARM: 'commissioning_fire_alarm',
  NETWORK_SWITCH: 'commissioning_network_switches',
  SERIAL_NUMBERS: 'commissioning_serial_numbers',
  PROJECT_DOCUMENTS: 'commissioning_project_documents',
  EQUIPMENT_CATALOG: 'commissioning_equipment_catalog',
};

function getItem<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch (err) {
    console.error(`Error reading ${key} from localStorage:`, err);
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing ${key} to localStorage:`, err);
  }
}

export const StorageService = {
  // Initialize storage if empty
  initStorage() {
    if (!localStorage.getItem(KEYS.PROJECTS)) {
      setItem(KEYS.PROJECTS, SAMPLE_PROJECTS);
      setItem(KEYS.EQUIPMENT, SAMPLE_EQUIPMENT);
      setItem(KEYS.VLAN, SAMPLE_VLAN_IP_RANGES);
      setItem(KEYS.IP_SETTINGS, SAMPLE_IP_SETTINGS);
      setItem(KEYS.CCTV, SAMPLE_CCTV_CONFIGS);
      setItem(KEYS.CCTV_HANDOVER, SAMPLE_CCTV_HANDOVER);
      setItem(KEYS.RECORDER, SAMPLE_RECORDER_CONFIGS);
      setItem(KEYS.ACCESS_CONTROL, SAMPLE_ACCESS_CONTROL_CONFIGS);
      setItem(KEYS.ACCESS_CONTROL_HANDOVER, SAMPLE_ACCESS_CONTROL_HANDOVER);
      setItem(KEYS.FIRE_ALARM, SAMPLE_FIRE_ALARM_CONFIGS);
      setItem(KEYS.SERIAL_NUMBERS, SAMPLE_SERIAL_NUMBERS);
      setItem(KEYS.PROJECT_DOCUMENTS, SAMPLE_PROJECT_DOCUMENTS);
      setItem(KEYS.ACTIVE_PROJECT_ID, SAMPLE_PROJECTS[0].id);
    } else {
      if (!localStorage.getItem(KEYS.SERIAL_NUMBERS)) {
        setItem(KEYS.SERIAL_NUMBERS, SAMPLE_SERIAL_NUMBERS);
      }
      if (!localStorage.getItem(KEYS.CCTV_HANDOVER)) {
        setItem(KEYS.CCTV_HANDOVER, SAMPLE_CCTV_HANDOVER);
      }
      if (!localStorage.getItem(KEYS.ACCESS_CONTROL_HANDOVER)) {
        setItem(KEYS.ACCESS_CONTROL_HANDOVER, SAMPLE_ACCESS_CONTROL_HANDOVER);
      }
      if (!localStorage.getItem(KEYS.PROJECT_DOCUMENTS)) {
        setItem(KEYS.PROJECT_DOCUMENTS, SAMPLE_PROJECT_DOCUMENTS);
      }
    }
  },

  resetToDefault() {
    setItem(KEYS.PROJECTS, SAMPLE_PROJECTS);
    setItem(KEYS.EQUIPMENT, SAMPLE_EQUIPMENT);
    setItem(KEYS.VLAN, SAMPLE_VLAN_IP_RANGES);
    setItem(KEYS.IP_SETTINGS, SAMPLE_IP_SETTINGS);
    setItem(KEYS.CCTV, SAMPLE_CCTV_CONFIGS);
    setItem(KEYS.CCTV_HANDOVER, SAMPLE_CCTV_HANDOVER);
    setItem(KEYS.RECORDER, SAMPLE_RECORDER_CONFIGS);
    setItem(KEYS.ACCESS_CONTROL, SAMPLE_ACCESS_CONTROL_CONFIGS);
    setItem(KEYS.ACCESS_CONTROL_HANDOVER, SAMPLE_ACCESS_CONTROL_HANDOVER);
    setItem(KEYS.FIRE_ALARM, SAMPLE_FIRE_ALARM_CONFIGS);
    setItem(KEYS.SERIAL_NUMBERS, SAMPLE_SERIAL_NUMBERS);
    setItem(KEYS.PROJECT_DOCUMENTS, SAMPLE_PROJECT_DOCUMENTS);
    setItem(KEYS.ACTIVE_PROJECT_ID, SAMPLE_PROJECTS[0].id);
  },

  // Projects
  getProjects(): Project[] {
    const raw = getItem<Project[]>(KEYS.PROJECTS, SAMPLE_PROJECTS);
    return raw.map((p) => {
      const sampleMatch = SAMPLE_PROJECTS.find((s) => s.id === p.id);
      const inspector = p.inspectorName || p.engineerName || sampleMatch?.inspectorName || '';
      return {
        ...p,
        installedSystems:
          Array.isArray(p.installedSystems) && p.installedSystems.length > 0
            ? p.installedSystems
            : sampleMatch?.installedSystems || ['CCTV', 'Network Infrastructure'],
        projectManager: p.projectManager || sampleMatch?.projectManager || '',
        inspectorName: inspector,
        engineerName: inspector,
      };
    });
  },

  getActiveProjectId(): string {
    const projects = this.getProjects();
    const savedId = localStorage.getItem(KEYS.ACTIVE_PROJECT_ID);
    if (savedId && projects.some((p) => p.id === savedId)) {
      return savedId;
    }
    return projects[0]?.id || 'proj-001';
  },

  setActiveProjectId(id: string) {
    localStorage.setItem(KEYS.ACTIVE_PROJECT_ID, id);
  },

  saveProject(project: Project): Project {
    const projects = this.getProjects();
    const index = projects.findIndex((p) => p.id === project.id);
    const savedProject: Project =
      index >= 0
        ? { ...project, updatedDate: new Date().toISOString().split('T')[0] }
        : {
            ...project,
            createdDate: project.createdDate || new Date().toISOString().split('T')[0],
            updatedDate: new Date().toISOString().split('T')[0],
          };
    if (index >= 0) {
      projects[index] = savedProject;
    } else {
      projects.unshift(savedProject);
    }
    setItem(KEYS.PROJECTS, projects);
    if (auth.currentUser) {
      syncProjectToFirestore(savedProject).catch((err) =>
        console.error('Background Firestore project sync error:', err)
      );
    }
    return savedProject;
  },

  deleteProject(id: string) {
    const projects = this.getProjects().filter((p) => p.id !== id);
    setItem(KEYS.PROJECTS, projects);

    // Filter out items belonging to deleted project
    setItem(
      KEYS.EQUIPMENT,
      this.getEquipment().filter((e) => e.projectId !== id)
    );
    setItem(
      KEYS.VLAN,
      this.getVlans().filter((v) => v.projectId !== id)
    );
    setItem(
      KEYS.IP_SETTINGS,
      this.getIpSettings().filter((i) => i.projectId !== id)
    );
    setItem(
      KEYS.CCTV,
      this.getCctvs().filter((c) => c.projectId !== id)
    );
    setItem(
      KEYS.CCTV_HANDOVER,
      this.getCctvHandovers().filter((h) => h.projectId !== id)
    );
    setItem(
      KEYS.RECORDER,
      this.getRecorders().filter((r) => r.projectId !== id)
    );
    setItem(
      KEYS.ACCESS_CONTROL,
      this.getAccessControls().filter((a) => a.projectId !== id)
    );
    setItem(
      KEYS.ACCESS_CONTROL_HANDOVER,
      this.getAccessControlHandovers().filter((ah) => ah.projectId !== id)
    );
    setItem(
      KEYS.FIRE_ALARM,
      this.getFireAlarms().filter((f) => f.projectId !== id)
    );
    setItem(
      KEYS.PROJECT_DOCUMENTS,
      this.getProjectDocuments().filter((d) => d.projectId !== id)
    );

    if (auth.currentUser) {
      deleteProjectFromFirestore(id).catch((err) =>
        console.error('Background Firestore project delete error:', err)
      );
    }

    if (this.getActiveProjectId() === id) {
      this.setActiveProjectId(projects[0]?.id || '');
    }
  },

  // 1. Equipment
  getEquipment(projectId?: string): Equipment[] {
    const raw = getItem<Equipment[]>(KEYS.EQUIPMENT, SAMPLE_EQUIPMENT);
    // Ensure all items have before and after images if matched or missing
    let updated = false;
    const all = raw.map((item) => {
      const sampleMatch = SAMPLE_EQUIPMENT.find((s) => s.id === item.id);
      let newItem = { ...item };
      if (!newItem.beforeImage && sampleMatch?.beforeImage) {
        newItem.beforeImage = sampleMatch.beforeImage;
        updated = true;
      }
      if (!newItem.afterImage && sampleMatch?.afterImage) {
        newItem.afterImage = sampleMatch.afterImage;
        updated = true;
      }
      if (newItem.details === undefined && sampleMatch?.details) {
        newItem.details = sampleMatch.details;
        updated = true;
      }
      return newItem;
    });
    if (updated) {
      setItem(KEYS.EQUIPMENT, all);
    }
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },

  // 1.1 Equipment Selectable Options Catalog (ประเภทอุปกรณ์ & ยี่ห้ออุปกรณ์ - เพิ่ม/ลบได้)
  getEquipmentCatalog(): EquipmentCatalogOptions {
    const stored = getItem<EquipmentCatalogOptions | null>(KEYS.EQUIPMENT_CATALOG, null);
    if (!stored || !Array.isArray(stored.deviceTypes) || !Array.isArray(stored.brands)) {
      const defaults: EquipmentCatalogOptions = {
        deviceTypes: [...DEFAULT_EQUIPMENT_TYPES],
        brands: [...DEFAULT_EQUIPMENT_BRANDS],
      };
      setItem(KEYS.EQUIPMENT_CATALOG, defaults);
      return defaults;
    }
    return {
      deviceTypes: stored.deviceTypes,
      brands: stored.brands,
    };
  },

  saveEquipmentCatalog(catalog: EquipmentCatalogOptions): EquipmentCatalogOptions {
    const cleaned: EquipmentCatalogOptions = {
      deviceTypes: Array.from(
        new Set(catalog.deviceTypes.map((s) => s.trim()).filter(Boolean))
      ),
      brands: Array.from(
        new Set(catalog.brands.map((s) => s.trim()).filter(Boolean))
      ),
    };
    setItem(KEYS.EQUIPMENT_CATALOG, cleaned);
    if (auth.currentUser) {
      syncEquipmentCatalogToFirestore(cleaned).catch((err) =>
        console.error('Background Firestore catalog sync error:', err)
      );
    }
    return cleaned;
  },

  addEquipmentTypeOption(typeName: string): EquipmentCatalogOptions {
    const trimmed = typeName.trim();
    const current = this.getEquipmentCatalog();
    if (!trimmed) return current;
    if (current.deviceTypes.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      return current;
    }
    return this.saveEquipmentCatalog({
      ...current,
      deviceTypes: [...current.deviceTypes, trimmed],
    });
  },

  removeEquipmentTypeOption(typeName: string): EquipmentCatalogOptions {
    const current = this.getEquipmentCatalog();
    return this.saveEquipmentCatalog({
      ...current,
      deviceTypes: current.deviceTypes.filter((t) => t !== typeName),
    });
  },

  addEquipmentBrandOption(brandName: string): EquipmentCatalogOptions {
    const trimmed = brandName.trim();
    const current = this.getEquipmentCatalog();
    if (!trimmed) return current;
    if (current.brands.some((b) => b.toLowerCase() === trimmed.toLowerCase())) {
      return current;
    }
    return this.saveEquipmentCatalog({
      ...current,
      brands: [...current.brands, trimmed],
    });
  },

  removeEquipmentBrandOption(brandName: string): EquipmentCatalogOptions {
    const current = this.getEquipmentCatalog();
    return this.saveEquipmentCatalog({
      ...current,
      brands: current.brands.filter((b) => b !== brandName),
    });
  },
  saveEquipment(item: Equipment) {
    const all = this.getEquipment();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.EQUIPMENT, all);
    if (auth.currentUser) {
      syncEquipmentToFirestore(item).catch((err) =>
        console.error('Background Firestore equipment sync error:', err)
      );
    }
  },
  deleteEquipment(id: string) {
    const target = this.getEquipment().find((i) => i.id === id);
    const all = this.getEquipment().filter((i) => i.id !== id);
    setItem(KEYS.EQUIPMENT, all);
    if (auth.currentUser && target) {
      deleteEquipmentFromFirestore(target.projectId, id).catch((err) =>
        console.error('Background Firestore equipment delete error:', err)
      );
    }
  },

  // 2. VLAN & IP Range
  getVlans(projectId?: string): VlanIpRange[] {
    const all = getItem<VlanIpRange[]>(KEYS.VLAN, SAMPLE_VLAN_IP_RANGES);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveVlan(item: VlanIpRange) {
    const all = this.getVlans();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.VLAN, all);
  },
  deleteVlan(id: string) {
    const all = this.getVlans().filter((i) => i.id !== id);
    setItem(KEYS.VLAN, all);
  },

  // 3. IP Settings
  getIpSettings(projectId?: string): IpSetting[] {
    const all = getItem<IpSetting[]>(KEYS.IP_SETTINGS, SAMPLE_IP_SETTINGS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveIpSetting(item: IpSetting) {
    const all = this.getIpSettings();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.IP_SETTINGS, all);
  },
  deleteIpSetting(id: string) {
    const all = this.getIpSettings().filter((i) => i.id !== id);
    setItem(KEYS.IP_SETTINGS, all);
  },

  // 4. CCTV Configs
  getCctvs(projectId?: string): CctvConfig[] {
    const all = getItem<CctvConfig[]>(KEYS.CCTV, SAMPLE_CCTV_CONFIGS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveCctv(item: CctvConfig) {
    const all = this.getCctvs();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.CCTV, all);
  },
  deleteCctv(id: string) {
    const all = this.getCctvs().filter((i) => i.id !== id);
    setItem(KEYS.CCTV, all);
  },

  // 4.1 CCTV Handover Documentation
  getCctvHandovers(projectId?: string): CctvHandoverItem[] {
    const all = getItem<CctvHandoverItem[]>(KEYS.CCTV_HANDOVER, SAMPLE_CCTV_HANDOVER);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveCctvHandover(item: CctvHandoverItem) {
    const all = this.getCctvHandovers();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.CCTV_HANDOVER, all);
  },
  deleteCctvHandover(id: string) {
    const all = this.getCctvHandovers().filter((i) => i.id !== id);
    setItem(KEYS.CCTV_HANDOVER, all);
  },
  syncFromCctvConfigs(projectId: string): number {
    const cctvs = this.getCctvs(projectId);
    const existing = this.getCctvHandovers(projectId);
    const allHandovers = this.getCctvHandovers();
    let addedCount = 0;

    cctvs.forEach((cam) => {
      const alreadyHas = existing.some((h) => h.cameraId.toLowerCase() === cam.cameraId.toLowerCase());
      if (!alreadyHas) {
        const newItem: CctvHandoverItem = {
          id: `cctv-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          projectId,
          cameraId: cam.cameraId,
          cameraName: `กล้อง ${cam.location}`,
          location: cam.location,
          modelBrand: `${cam.cameraType} (${cam.resolution})`,
          ipAddress: cam.ipAddress,
          details: `ดึงข้อมูลจากตารางกล้อง CCTV | Resolution: ${cam.resolution} | FPS: ${cam.fps} | Encoding: ${cam.encoding}`,
          handoverStatus: cam.commissionStatus || 'Passed',
          inspectedBy: '',
          inspectionDate: new Date().toISOString().split('T')[0],
        };
        allHandovers.push(newItem);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setItem(KEYS.CCTV_HANDOVER, allHandovers);
    }
    return addedCount;
  },

  // 5. Recorder Configs
  getRecorders(projectId?: string): RecorderConfig[] {
    const all = getItem<RecorderConfig[]>(KEYS.RECORDER, SAMPLE_RECORDER_CONFIGS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveRecorder(item: RecorderConfig) {
    const all = this.getRecorders();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.RECORDER, all);
  },
  deleteRecorder(id: string) {
    const all = this.getRecorders().filter((i) => i.id !== id);
    setItem(KEYS.RECORDER, all);
  },

  // 6. Access Control Configs
  getAccessControls(projectId?: string): AccessControlConfig[] {
    const all = getItem<AccessControlConfig[]>(KEYS.ACCESS_CONTROL, SAMPLE_ACCESS_CONTROL_CONFIGS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveAccessControl(item: AccessControlConfig) {
    const all = this.getAccessControls();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.ACCESS_CONTROL, all);
  },
  deleteAccessControl(id: string) {
    const all = this.getAccessControls().filter((i) => i.id !== id);
    setItem(KEYS.ACCESS_CONTROL, all);
  },

  // 6.1 Access Control Handover
  getAccessControlHandovers(projectId?: string): AccessControlHandoverItem[] {
    const raw = getItem<AccessControlHandoverItem[]>(KEYS.ACCESS_CONTROL_HANDOVER, SAMPLE_ACCESS_CONTROL_HANDOVER);
    return projectId ? raw.filter((item) => item.projectId === projectId) : raw;
  },
  saveAccessControlHandover(item: AccessControlHandoverItem) {
    const all = this.getAccessControlHandovers();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.ACCESS_CONTROL_HANDOVER, all);
  },
  deleteAccessControlHandover(id: string) {
    const all = this.getAccessControlHandovers().filter((i) => i.id !== id);
    setItem(KEYS.ACCESS_CONTROL_HANDOVER, all);
  },
  syncFromAccessControlConfigs(projectId: string): number {
    const configs = this.getAccessControls(projectId);
    const existing = this.getAccessControlHandovers(projectId);
    const allHandovers = this.getAccessControlHandovers();
    let addedCount = 0;

    configs.forEach((door) => {
      const alreadyHas = existing.some(
        (h) => h.doorNumber.toLowerCase() === door.doorNumber.toLowerCase() ||
               h.doorName.toLowerCase() === door.doorName.toLowerCase()
      );
      if (!alreadyHas) {
        const newItem: AccessControlHandoverItem = {
          id: `acc-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          projectId,
          doorNumber: door.doorNumber || `DOOR-${existing.length + addedCount + 1}`,
          doorName: door.doorName,
          location: door.controllerLocation || 'ตำแหน่งทางเข้าประตู',
          controllerInfo: `${door.controllerName} (${door.controllerIp})`,
          readerType: door.readerType,
          lockType: door.lockType,
          details: `ดึงข้อมูลตั้งค่าประตู ${door.doorName} | ปุ่มกด: ${door.exitButtonType} | Fire Interlock: ${door.fireAlarmInterlock ? 'เชื่อมต่อแล้ว' : 'ไม่ได้เชื่อมต่อ'}`,
          handoverStatus: door.commissionStatus || 'Passed',
          inspectedBy: '',
          inspectionDate: new Date().toISOString().split('T')[0],
        };
        allHandovers.push(newItem);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setItem(KEYS.ACCESS_CONTROL_HANDOVER, allHandovers);
    }
    return addedCount;
  },

  // 7. Fire Alarm Configs
  getFireAlarms(projectId?: string): FireAlarmConfig[] {
    const all = getItem<FireAlarmConfig[]>(KEYS.FIRE_ALARM, SAMPLE_FIRE_ALARM_CONFIGS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveFireAlarm(item: FireAlarmConfig) {
    const all = this.getFireAlarms();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.FIRE_ALARM, all);
  },
  deleteFireAlarm(id: string) {
    const all = this.getFireAlarms().filter((i) => i.id !== id);
    setItem(KEYS.FIRE_ALARM, all);
  },

  // 8. Network Switch Configs & Handover
  getNetworkSwitches(projectId?: string): NetworkSwitchItem[] {
    const all = getItem<NetworkSwitchItem[]>(KEYS.NETWORK_SWITCH, SAMPLE_NETWORK_SWITCHES);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveNetworkSwitch(item: NetworkSwitchItem) {
    const all = this.getNetworkSwitches();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.NETWORK_SWITCH, all);
  },
  deleteNetworkSwitch(id: string) {
    const all = this.getNetworkSwitches().filter((i) => i.id !== id);
    setItem(KEYS.NETWORK_SWITCH, all);
  },

  // 9. Project Documents Repository (PDF, Word, Excel)
  getProjectDocuments(projectId?: string): ProjectDocument[] {
    const all = getItem<ProjectDocument[]>(KEYS.PROJECT_DOCUMENTS, SAMPLE_PROJECT_DOCUMENTS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveProjectDocument(item: ProjectDocument) {
    const all = this.getProjectDocuments();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.unshift(item);
    }
    setItem(KEYS.PROJECT_DOCUMENTS, all);
    if (auth.currentUser) {
      syncDocumentToFirestore(item).catch((err) =>
        console.error('Background Firestore document sync error:', err)
      );
    }
  },
  deleteProjectDocument(id: string) {
    const target = this.getProjectDocuments().find((i) => i.id === id);
    const all = this.getProjectDocuments().filter((i) => i.id !== id);
    setItem(KEYS.PROJECT_DOCUMENTS, all);
    if (auth.currentUser && target) {
      deleteDocumentFromFirestore(target.projectId, id).catch((err) =>
        console.error('Background Firestore document delete error:', err)
      );
    }
  },

  // Serial Number Pool Management
  getSerialNumbers(projectId?: string): SerialNumberItem[] {
    const all = getItem<SerialNumberItem[]>(KEYS.SERIAL_NUMBERS, SAMPLE_SERIAL_NUMBERS);
    if (projectId) {
      return all.filter((i) => i.projectId === projectId);
    }
    return all;
  },

  saveSerialNumber(item: SerialNumberItem): void {
    const all = this.getSerialNumbers();
    const idx = all.findIndex((i) => i.id === item.id);
    if (idx >= 0) {
      all[idx] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.SERIAL_NUMBERS, all);
  },

  addSerialNumber(item: Omit<SerialNumberItem, 'id'>): SerialNumberItem {
    const newItem: SerialNumberItem = {
      ...item,
      id: 'sn-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      createdDate: new Date().toISOString().split('T')[0],
    };
    const all = this.getSerialNumbers();
    all.push(newItem);
    setItem(KEYS.SERIAL_NUMBERS, all);
    return newItem;
  },

  bulkAddSerialNumbers(
    projectId: string,
    rawSerials: string[],
    brand: string = '',
    model: string = '',
    systemType?: import('../types').SystemType
  ): SerialNumberItem[] {
    const all = this.getSerialNumbers();
    const added: SerialNumberItem[] = [];

    rawSerials.forEach((snStr) => {
      const trimmed = snStr.trim();
      if (!trimmed) return;
      // Check duplicate
      const existing = all.find((i) => i.projectId === projectId && i.serialNumber.toLowerCase() === trimmed.toLowerCase());
      if (!existing) {
        const newItem: SerialNumberItem = {
          id: 'sn-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
          projectId,
          serialNumber: trimmed,
          brand,
          model,
          systemType,
          status: 'Available',
          createdDate: new Date().toISOString().split('T')[0],
        };
        all.push(newItem);
        added.push(newItem);
      }
    });

    setItem(KEYS.SERIAL_NUMBERS, all);
    return added;
  },

  deleteSerialNumber(id: string): void {
    const all = this.getSerialNumbers().filter((i) => i.id !== id);
    setItem(KEYS.SERIAL_NUMBERS, all);
  },

  // Automatically update serial status when assigned to an equipment
  assignSerialToEquipment(projectId: string, serialNumber: string, equipmentId: string, deviceName: string): void {
    if (!serialNumber) return;
    const all = this.getSerialNumbers();
    const target = all.find(
      (i) => i.projectId === projectId && i.serialNumber.trim().toLowerCase() === serialNumber.trim().toLowerCase()
    );

    if (target) {
      target.status = 'Assigned';
      target.assignedToEquipmentId = equipmentId;
      target.assignedToDeviceName = deviceName;
      setItem(KEYS.SERIAL_NUMBERS, all);
    } else {
      // Create new serial record as Assigned
      const newSn: SerialNumberItem = {
        id: 'sn-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        projectId,
        serialNumber: serialNumber.trim(),
        status: 'Assigned',
        assignedToEquipmentId: equipmentId,
        assignedToDeviceName: deviceName,
        createdDate: new Date().toISOString().split('T')[0],
      };
      all.push(newSn);
      setItem(KEYS.SERIAL_NUMBERS, all);
    }
  },

  unassignSerialFromEquipment(projectId: string, serialNumber: string): void {
    if (!serialNumber) return;
    const all = this.getSerialNumbers();
    const target = all.find(
      (i) => i.projectId === projectId && i.serialNumber.trim().toLowerCase() === serialNumber.trim().toLowerCase()
    );
    if (target) {
      target.status = 'Available';
      delete target.assignedToEquipmentId;
      delete target.assignedToDeviceName;
      setItem(KEYS.SERIAL_NUMBERS, all);
    }
  },

  // Export full JSON database
  exportBackupJSON(): string {
    const backup = {
      projects: this.getProjects(),
      equipment: this.getEquipment(),
      vlans: this.getVlans(),
      ipSettings: this.getIpSettings(),
      cctvs: this.getCctvs(),
      cctvHandovers: this.getCctvHandovers(),
      recorders: this.getRecorders(),
      accessControls: this.getAccessControls(),
      fireAlarms: this.getFireAlarms(),
      networkSwitches: this.getNetworkSwitches(),
      projectDocuments: this.getProjectDocuments(),
      equipmentCatalog: this.getEquipmentCatalog(),
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(backup, null, 2);
  },

  // Import JSON database
  importBackupJSON(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      if (data.projects) setItem(KEYS.PROJECTS, data.projects);
      if (data.equipment) setItem(KEYS.EQUIPMENT, data.equipment);
      if (data.vlans) setItem(KEYS.VLAN, data.vlans);
      if (data.ipSettings) setItem(KEYS.IP_SETTINGS, data.ipSettings);
      if (data.cctvs) setItem(KEYS.CCTV, data.cctvs);
      if (data.cctvHandovers) setItem(KEYS.CCTV_HANDOVER, data.cctvHandovers);
      if (data.recorders) setItem(KEYS.RECORDER, data.recorders);
      if (data.accessControls) setItem(KEYS.ACCESS_CONTROL, data.accessControls);
      if (data.fireAlarms) setItem(KEYS.FIRE_ALARM, data.fireAlarms);
      if (data.networkSwitches) setItem(KEYS.NETWORK_SWITCH, data.networkSwitches);
      if (data.projectDocuments) setItem(KEYS.PROJECT_DOCUMENTS, data.projectDocuments);
      if (data.equipmentCatalog) setItem(KEYS.EQUIPMENT_CATALOG, data.equipmentCatalog);
      return true;
    } catch (err) {
      console.error('Import failed:', err);
      return false;
    }
  },

  // Convert array to CSV file download
  exportTableToCSV(filename: string, headers: string[], rows: (string | number | boolean)[][]) {
    const csvContent =
      '\uFEFF' + // UTF-8 BOM for Excel Thai language support
      [headers.map((h) => `"${h}"`).join(','), ...rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
};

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
  NetworkSwitchPort,
  SwitchPortType,
  SwitchPoeType,
  SwitchPortVlanMode,
  SwitchPortStatus,
  SWITCH_PORT_TYPES,
  SWITCH_POE_TYPES,
  SWITCH_VLAN_MODES,
  SWITCH_PORT_STATUSES,
  NetworkHandoverItem,
  AccessPointConfig,
  AccessPointHandoverItem,
  PublicAddressConfig,
  PublicAddressHandoverItem,
  ConferenceConfig,
  ConferenceHandoverItem,
  ProjectDocument,
  SerialNumberItem,
  EquipmentCatalogOptions,
  DEFAULT_EQUIPMENT_TYPES,
  DEFAULT_EQUIPMENT_BRANDS,
  ProjectPersonnelCatalog,
  DEFAULT_PROJECT_MANAGERS,
  DEFAULT_INSPECTORS,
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
  SAMPLE_FIRE_ALARM_HANDOVER,
  SAMPLE_SERIAL_NUMBERS,
  SAMPLE_NETWORK_SWITCHES,
  SAMPLE_NETWORK_HANDOVER,
  SAMPLE_ACCESS_POINTS,
  SAMPLE_ACCESS_POINT_HANDOVER,
  SAMPLE_PUBLIC_ADDRESS_CONFIGS,
  SAMPLE_PUBLIC_ADDRESS_HANDOVER,
  SAMPLE_CONFERENCE_CONFIGS,
  SAMPLE_CONFERENCE_HANDOVER,
  SAMPLE_PROJECT_DOCUMENTS,
} from '../data/initialData';
import {
  auth,
  syncProjectToFirestore,
  deleteProjectFromFirestore,
  syncEquipmentToFirestore,
  deleteEquipmentFromFirestore,
  syncEquipmentCatalogToFirestore,
  syncPersonnelCatalogToFirestore,
  syncDocumentToFirestore,
  deleteDocumentFromFirestore,
} from '../firebase';
import {
  idbGetAllEntries,
  idbPutEntry,
  idbPutMany,
  estimateDurableStorageUsage,
} from './durableStorage';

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
  FIRE_ALARM_HANDOVER: 'commissioning_fire_alarm_handover',
  NETWORK_SWITCH: 'commissioning_network_switches',
  NETWORK_HANDOVER: 'commissioning_network_handover',
  ACCESS_POINT: 'commissioning_access_points',
  ACCESS_POINT_HANDOVER: 'commissioning_access_point_handover',
  PUBLIC_ADDRESS: 'commissioning_public_address',
  PUBLIC_ADDRESS_HANDOVER: 'commissioning_public_address_handover',
  CONFERENCE: 'commissioning_conference',
  CONFERENCE_HANDOVER: 'commissioning_conference_handover',
  SERIAL_NUMBERS: 'commissioning_serial_numbers',
  PROJECT_DOCUMENTS: 'commissioning_project_documents',
  EQUIPMENT_CATALOG: 'commissioning_equipment_catalog',
  PERSONNEL_CATALOG: 'commissioning_personnel_catalog',
};

const LAST_SAVED_AT_KEY = 'commissioning_last_saved_at';
const MAX_LOCALSTORAGE_MIRROR_CHARS = 350_000;

// Authoritative synchronous in-memory cache hydrated from IndexedDB on startup.
// All writes update memoryCache immediately + persist durably to IndexedDB (hundreds of MB capacity).
const memoryCache = new Map<string, unknown>();
const pendingIdbWrites = new Set<Promise<boolean>>();
let isHydratedFromIdb = false;
let hasUnflushedChanges = false;
let lastSavedAtIso: string | null = (() => {
  try {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(LAST_SAVED_AT_KEY)
      : null;
  } catch {
    return null;
  }
})();

function emitStorageEvent(eventName: 'commissioning:storage-changed' | 'commissioning:storage-saved') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(eventName));
  }
}

function readFromLocalStorageRaw<T>(key: string): { found: boolean; value?: T } {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { found: false };
    return { found: true, value: JSON.parse(raw) as T };
  } catch {
    return { found: false };
  }
}

function hasStoredKey(key: string): boolean {
  if (memoryCache.has(key)) return true;
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

function getItem<T>(key: string, fallback: T): T {
  if (memoryCache.has(key)) {
    const cached = memoryCache.get(key);
    if (cached !== undefined && cached !== null) {
      return cached as T;
    }
  }
  const fromLocal = readFromLocalStorageRaw<T>(key);
  if (fromLocal.found && fromLocal.value !== undefined) {
    memoryCache.set(key, fromLocal.value);
    return fromLocal.value;
  }
  return fallback;
}

function setItem<T>(key: string, value: T, options?: { silent?: boolean }): void {
  // 1. Update authoritative in-memory cache synchronously so UI/onRefresh NEVER loses images or new edits
  memoryCache.set(key, value);

  // 2. Persist full payload (including all high-res images) durably to IndexedDB
  const writePromise = idbPutEntry(key, value).finally(() => {
    pendingIdbWrites.delete(writePromise);
  });
  pendingIdbWrites.add(writePromise);

  // 3. Best-effort mirror to localStorage only when small enough to never choke quota
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length <= MAX_LOCALSTORAGE_MIRROR_CHARS) {
      localStorage.setItem(key, serialized);
    } else {
      // Remove stale oversized copy from localStorage so small metadata keys always fit;
      // IndexedDB is the durable source of truth for media-heavy collections.
      localStorage.removeItem(key);
    }
  } catch {
    // QuotaExceededError on localStorage is safely absorbed because IndexedDB holds the complete dataset
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore cleanup error
    }
  }

  if (!options?.silent) {
    hasUnflushedChanges = true;
    emitStorageEvent('commissioning:storage-changed');
  }
}

function countDataUrlsInValue(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'string') {
    return value.startsWith('data:image/') ? 1 : 0;
  }
  if (Array.isArray(value)) {
    let total = 0;
    for (const item of value) {
      total += countDataUrlsInValue(item);
    }
    return total;
  }
  if (typeof value === 'object') {
    let total = 0;
    for (const val of Object.values(value as Record<string, unknown>)) {
      total += countDataUrlsInValue(val);
    }
    return total;
  }
  return 0;
}

export interface DurableSaveResult {
  success: boolean;
  savedAt: string;
  projectsCount: number;
  equipmentCount: number;
  imagesCount: number;
  usedBytes?: number;
  quotaBytes?: number;
}

export function normalizeSwitchPort(
  port: Partial<NetworkSwitchPort>,
  index: number,
  switchIdPrefix = 'p'
): NetworkSwitchPort {
  const portNumber = port.portNumber?.trim() || `Port ${index + 1}`;
  const rawSpeed = (port.speedStatus || '').toUpperCase();
  const rawPortName = portNumber.toUpperCase();

  let portType: SwitchPortType = 'RJ45';
  if (port.portType && SWITCH_PORT_TYPES.includes(port.portType)) {
    portType = port.portType;
  } else if (rawSpeed.includes('SFP+') || rawPortName.includes('SFP+')) {
    portType = 'SFP+';
  } else if (rawSpeed.includes('COMBO') || rawPortName.includes('COMBO')) {
    portType = 'SFP COMBO';
  } else if (rawSpeed.includes('SFP') || rawPortName.includes('SFP')) {
    portType = 'SFP';
  }

  let poeType: SwitchPoeType = 'Non POE';
  const rawPoe = (port.poeStatus || '').toUpperCase();
  if (port.poeType && SWITCH_POE_TYPES.includes(port.poeType)) {
    poeType = port.poeType;
  } else if (rawPoe.includes('AT') || rawPoe.includes('POE+') || rawPoe.includes('30W') || rawPoe.includes('25.5')) {
    poeType = 'POE .AT';
  } else if (rawPoe.includes('AF') || (rawPoe.includes('POE') && !rawPoe.includes('NON') && !rawPoe.includes('OFF'))) {
    poeType = 'POE .AF';
  }

  const rawVlan = port.vlanId || '';
  let vlanMode: SwitchPortVlanMode = 'ACCESS';
  if (port.vlanMode && SWITCH_VLAN_MODES.includes(port.vlanMode)) {
    vlanMode = port.vlanMode;
  } else if (/trunk/i.test(rawVlan)) {
    vlanMode = 'TRUNK';
  }

  let vid = port.vid?.trim() || '';
  if (!vid) {
    const matchedNums = rawVlan.match(/\d+(?:\s*,\s*\d+)*/);
    if (matchedNums) {
      vid = matchedNums[0].replace(/\s+/g, '');
    } else if (vlanMode === 'TRUNK') {
      vid = '1,10,20,30';
    } else {
      vid = '1';
    }
  }

  const connectedDevice = port.connectedDevice ?? '';
  let portStatus: SwitchPortStatus = 'OFF';
  if (port.portStatus && SWITCH_PORT_STATUSES.includes(port.portStatus)) {
    portStatus = port.portStatus;
  } else if (/down|off/i.test(port.speedStatus || '')) {
    portStatus = 'OFF';
  } else if (connectedDevice.trim().length > 0) {
    portStatus = 'ON';
  }

  return {
    ...port,
    id: port.id || `${switchIdPrefix}-p-${index + 1}`,
    portNumber,
    portType,
    poeType,
    connectedDevice,
    vid,
    vlanMode,
    portStatus,
  };
}

export function resizeSwitchPorts(
  existingPorts: NetworkSwitchPort[] | undefined,
  targetCount: number,
  switchIdPrefix = 'p'
): NetworkSwitchPort[] {
  const safeCount = Math.max(1, Math.min(96, Math.round(targetCount) || 24));
  const current = Array.isArray(existingPorts) ? existingPorts : [];
  const result: NetworkSwitchPort[] = [];

  for (let i = 0; i < safeCount; i++) {
    if (current[i]) {
      result.push(normalizeSwitchPort(current[i], i, switchIdPrefix));
    } else {
      let defaultPortType: SwitchPortType = 'RJ45';
      if ((safeCount === 28 || safeCount === 52) && i >= safeCount - 4) {
        defaultPortType = 'SFP+';
      } else if ((safeCount === 10 || safeCount === 26) && i >= safeCount - 2) {
        defaultPortType = 'SFP';
      }
      result.push({
        id: `${switchIdPrefix}-p-${i + 1}`,
        portNumber: `Port ${i + 1}`,
        portType: defaultPortType,
        poeType: 'Non POE',
        connectedDevice: '',
        vid: '1',
        vlanMode: 'ACCESS',
        portStatus: 'OFF',
      });
    }
  }

  return result;
}

export const StorageService = {
  // Hydrate memory cache from high-capacity IndexedDB before rendering app data
  async initStorageAsync(): Promise<void> {
    if (!isHydratedFromIdb) {
      const idbEntries = await idbGetAllEntries();
      const allKeys = Object.values(KEYS);

      for (const [k, v] of Object.entries(idbEntries)) {
        if (v !== undefined && v !== null) {
          memoryCache.set(k, v);
        }
      }

      // Migrate any legacy localStorage entries not yet in IndexedDB
      const toMigrate: Array<[string, unknown]> = [];
      for (const key of allKeys) {
        if (!memoryCache.has(key)) {
          if (key === KEYS.ACTIVE_PROJECT_ID) {
            try {
              const rawId = localStorage.getItem(key);
              if (rawId) {
                const cleaned = rawId.replace(/^"+|"+$/g, '');
                memoryCache.set(key, cleaned);
                toMigrate.push([key, cleaned]);
              }
            } catch {
              // ignore
            }
          } else {
            const fromLocal = readFromLocalStorageRaw(key);
            if (fromLocal.found && fromLocal.value !== undefined) {
              memoryCache.set(key, fromLocal.value);
              toMigrate.push([key, fromLocal.value]);
            }
          }
        }
      }

      if (toMigrate.length > 0) {
        await idbPutMany(toMigrate);
      }

      isHydratedFromIdb = true;
    }

    this.initStorage();
    if (pendingIdbWrites.size > 0) {
      await Promise.allSettled(Array.from(pendingIdbWrites));
    }
  },

  hasUnsavedChanges(): boolean {
    return hasUnflushedChanges || pendingIdbWrites.size > 0;
  },

  getLastSavedAt(): string | null {
    return lastSavedAtIso;
  },

  countStoredImages(): number {
    let total = 0;
    const mediaKeys = [
      KEYS.EQUIPMENT,
      KEYS.CCTV_HANDOVER,
      KEYS.RECORDER,
      KEYS.ACCESS_CONTROL_HANDOVER,
      KEYS.FIRE_ALARM_HANDOVER,
      KEYS.NETWORK_SWITCH,
      KEYS.NETWORK_HANDOVER,
      KEYS.ACCESS_POINT_HANDOVER,
      KEYS.PUBLIC_ADDRESS_HANDOVER,
      KEYS.CONFERENCE_HANDOVER,
    ];
    for (const key of mediaKeys) {
      const val = memoryCache.get(key);
      if (val) {
        total += countDataUrlsInValue(val);
      }
    }
    return total;
  },

  // Explicit Save command: verify and persist ALL collections & images into IndexedDB
  async flushAllToDurableStorage(): Promise<DurableSaveResult> {
    if (pendingIdbWrites.size > 0) {
      await Promise.allSettled(Array.from(pendingIdbWrites));
    }

    const entries: Array<[string, unknown]> = [
      [KEYS.PROJECTS, this.getProjects()],
      [KEYS.EQUIPMENT, this.getEquipment()],
      [KEYS.VLAN, this.getVlans()],
      [KEYS.IP_SETTINGS, this.getIpSettings()],
      [KEYS.CCTV, this.getCctvs()],
      [KEYS.CCTV_HANDOVER, this.getCctvHandovers()],
      [KEYS.RECORDER, this.getRecorders()],
      [KEYS.ACCESS_CONTROL, this.getAccessControls()],
      [KEYS.ACCESS_CONTROL_HANDOVER, this.getAccessControlHandovers()],
      [KEYS.FIRE_ALARM, this.getFireAlarms()],
      [KEYS.FIRE_ALARM_HANDOVER, this.getFireAlarmHandovers()],
      [KEYS.NETWORK_SWITCH, this.getNetworkSwitches()],
      [KEYS.NETWORK_HANDOVER, this.getNetworkHandovers()],
      [KEYS.ACCESS_POINT, this.getAccessPoints()],
      [KEYS.ACCESS_POINT_HANDOVER, this.getAccessPointHandovers()],
      [KEYS.PUBLIC_ADDRESS, this.getPublicAddresses()],
      [KEYS.PUBLIC_ADDRESS_HANDOVER, this.getPublicAddressHandovers()],
      [KEYS.CONFERENCE, this.getConferences()],
      [KEYS.CONFERENCE_HANDOVER, this.getConferenceHandovers()],
      [KEYS.SERIAL_NUMBERS, this.getSerialNumbers()],
      [KEYS.PROJECT_DOCUMENTS, this.getProjectDocuments()],
      [KEYS.EQUIPMENT_CATALOG, this.getEquipmentCatalog()],
      [KEYS.PERSONNEL_CATALOG, this.getPersonnelCatalog()],
      [KEYS.ACTIVE_PROJECT_ID, this.getActiveProjectId()],
    ];

    for (const [k, v] of entries) {
      memoryCache.set(k, v);
    }

    const ok = await idbPutMany(entries);
    const savedAt = new Date().toISOString();
    if (ok) {
      hasUnflushedChanges = false;
      lastSavedAtIso = savedAt;
      try {
        localStorage.setItem(LAST_SAVED_AT_KEY, savedAt);
      } catch {
        // ignore localStorage mirror error
      }
      emitStorageEvent('commissioning:storage-saved');
    }

    const usage = await estimateDurableStorageUsage();
    return {
      success: ok,
      savedAt,
      projectsCount: this.getProjects().length,
      equipmentCount: this.getEquipment().length,
      imagesCount: this.countStoredImages(),
      usedBytes: usage?.usedBytes,
      quotaBytes: usage?.quotaBytes,
    };
  },

  // Initialize storage if empty
  initStorage() {
    if (!hasStoredKey(KEYS.PROJECTS)) {
      setItem(KEYS.PROJECTS, SAMPLE_PROJECTS, { silent: true });
      setItem(KEYS.EQUIPMENT, SAMPLE_EQUIPMENT, { silent: true });
      setItem(KEYS.VLAN, SAMPLE_VLAN_IP_RANGES, { silent: true });
      setItem(KEYS.IP_SETTINGS, SAMPLE_IP_SETTINGS, { silent: true });
      setItem(KEYS.CCTV, SAMPLE_CCTV_CONFIGS, { silent: true });
      setItem(KEYS.CCTV_HANDOVER, SAMPLE_CCTV_HANDOVER, { silent: true });
      setItem(KEYS.RECORDER, SAMPLE_RECORDER_CONFIGS, { silent: true });
      setItem(KEYS.ACCESS_CONTROL, SAMPLE_ACCESS_CONTROL_CONFIGS, { silent: true });
      setItem(KEYS.ACCESS_CONTROL_HANDOVER, SAMPLE_ACCESS_CONTROL_HANDOVER, { silent: true });
      setItem(KEYS.FIRE_ALARM, SAMPLE_FIRE_ALARM_CONFIGS, { silent: true });
      setItem(KEYS.FIRE_ALARM_HANDOVER, SAMPLE_FIRE_ALARM_HANDOVER, { silent: true });
      setItem(KEYS.NETWORK_SWITCH, SAMPLE_NETWORK_SWITCHES, { silent: true });
      setItem(KEYS.NETWORK_HANDOVER, SAMPLE_NETWORK_HANDOVER, { silent: true });
      setItem(KEYS.ACCESS_POINT, SAMPLE_ACCESS_POINTS, { silent: true });
      setItem(KEYS.ACCESS_POINT_HANDOVER, SAMPLE_ACCESS_POINT_HANDOVER, { silent: true });
      setItem(KEYS.PUBLIC_ADDRESS, SAMPLE_PUBLIC_ADDRESS_CONFIGS, { silent: true });
      setItem(KEYS.PUBLIC_ADDRESS_HANDOVER, SAMPLE_PUBLIC_ADDRESS_HANDOVER, { silent: true });
      setItem(KEYS.CONFERENCE, SAMPLE_CONFERENCE_CONFIGS, { silent: true });
      setItem(KEYS.CONFERENCE_HANDOVER, SAMPLE_CONFERENCE_HANDOVER, { silent: true });
      setItem(KEYS.SERIAL_NUMBERS, SAMPLE_SERIAL_NUMBERS, { silent: true });
      setItem(KEYS.PROJECT_DOCUMENTS, SAMPLE_PROJECT_DOCUMENTS, { silent: true });
      this.setActiveProjectId(SAMPLE_PROJECTS[0].id);
    } else {
      if (!hasStoredKey(KEYS.SERIAL_NUMBERS)) {
        setItem(KEYS.SERIAL_NUMBERS, SAMPLE_SERIAL_NUMBERS, { silent: true });
      }
      if (!hasStoredKey(KEYS.CCTV_HANDOVER)) {
        setItem(KEYS.CCTV_HANDOVER, SAMPLE_CCTV_HANDOVER, { silent: true });
      }
      if (!hasStoredKey(KEYS.ACCESS_CONTROL_HANDOVER)) {
        setItem(KEYS.ACCESS_CONTROL_HANDOVER, SAMPLE_ACCESS_CONTROL_HANDOVER, { silent: true });
      }
      if (!hasStoredKey(KEYS.FIRE_ALARM_HANDOVER)) {
        setItem(KEYS.FIRE_ALARM_HANDOVER, SAMPLE_FIRE_ALARM_HANDOVER, { silent: true });
      }
      if (!hasStoredKey(KEYS.NETWORK_HANDOVER)) {
        setItem(KEYS.NETWORK_HANDOVER, SAMPLE_NETWORK_HANDOVER, { silent: true });
      }
      if (!hasStoredKey(KEYS.ACCESS_POINT)) {
        setItem(KEYS.ACCESS_POINT, SAMPLE_ACCESS_POINTS, { silent: true });
      }
      if (!hasStoredKey(KEYS.ACCESS_POINT_HANDOVER)) {
        setItem(KEYS.ACCESS_POINT_HANDOVER, SAMPLE_ACCESS_POINT_HANDOVER, { silent: true });
      }
      if (!hasStoredKey(KEYS.PUBLIC_ADDRESS)) {
        setItem(KEYS.PUBLIC_ADDRESS, SAMPLE_PUBLIC_ADDRESS_CONFIGS, { silent: true });
      }
      if (!hasStoredKey(KEYS.PUBLIC_ADDRESS_HANDOVER)) {
        setItem(KEYS.PUBLIC_ADDRESS_HANDOVER, SAMPLE_PUBLIC_ADDRESS_HANDOVER, { silent: true });
      }
      if (!hasStoredKey(KEYS.CONFERENCE)) {
        setItem(KEYS.CONFERENCE, SAMPLE_CONFERENCE_CONFIGS, { silent: true });
      }
      if (!hasStoredKey(KEYS.CONFERENCE_HANDOVER)) {
        setItem(KEYS.CONFERENCE_HANDOVER, SAMPLE_CONFERENCE_HANDOVER, { silent: true });
      }
      if (!hasStoredKey(KEYS.PROJECT_DOCUMENTS)) {
        setItem(KEYS.PROJECT_DOCUMENTS, SAMPLE_PROJECT_DOCUMENTS, { silent: true });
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
    setItem(KEYS.FIRE_ALARM_HANDOVER, SAMPLE_FIRE_ALARM_HANDOVER);
    setItem(KEYS.NETWORK_SWITCH, SAMPLE_NETWORK_SWITCHES);
    setItem(KEYS.NETWORK_HANDOVER, SAMPLE_NETWORK_HANDOVER);
    setItem(KEYS.ACCESS_POINT, SAMPLE_ACCESS_POINTS);
    setItem(KEYS.ACCESS_POINT_HANDOVER, SAMPLE_ACCESS_POINT_HANDOVER);
    setItem(KEYS.PUBLIC_ADDRESS, SAMPLE_PUBLIC_ADDRESS_CONFIGS);
    setItem(KEYS.PUBLIC_ADDRESS_HANDOVER, SAMPLE_PUBLIC_ADDRESS_HANDOVER);
    setItem(KEYS.CONFERENCE, SAMPLE_CONFERENCE_CONFIGS);
    setItem(KEYS.CONFERENCE_HANDOVER, SAMPLE_CONFERENCE_HANDOVER);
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
      let projectCode = p.projectCode;
      if (projectCode === 'PRJ-2026-HTA') projectCode = 'WSS-2026-001';
      if (projectCode === 'PRJ-2026-LOG') projectCode = 'WSS-2026-002';
      return {
        ...p,
        projectCode: projectCode || sampleMatch?.projectCode || '',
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

  generateNextProjectCode(year?: number): string {
    const targetYear = year || new Date().getFullYear();
    const prefix = `WSS-${targetYear}-`;
    const projects = this.getProjects();
    let maxSeq = 0;

    projects.forEach((p) => {
      const code = (p.projectCode || '').trim().toUpperCase();
      if (code.startsWith(prefix)) {
        const suffix = code.slice(prefix.length);
        const match = suffix.match(/^(\d+)/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (!Number.isNaN(num) && num > maxSeq) {
            maxSeq = num;
          }
        }
      }
    });

    const nextSeq = String(maxSeq + 1).padStart(3, '0');
    return `${prefix}${nextSeq}`;
  },

  getActiveProjectId(): string {
    const projects = this.getProjects();
    const cached = memoryCache.get(KEYS.ACTIVE_PROJECT_ID);
    let savedId = typeof cached === 'string' ? cached : '';
    if (!savedId) {
      try {
        savedId = (localStorage.getItem(KEYS.ACTIVE_PROJECT_ID) || '').replace(/^"+|"+$/g, '');
      } catch {
        savedId = '';
      }
    }
    if (savedId && projects.some((p) => p.id === savedId)) {
      return savedId;
    }
    return projects[0]?.id || 'proj-001';
  },

  setActiveProjectId(id: string) {
    memoryCache.set(KEYS.ACTIVE_PROJECT_ID, id);
    idbPutEntry(KEYS.ACTIVE_PROJECT_ID, id).catch(() => {});
    try {
      localStorage.setItem(KEYS.ACTIVE_PROJECT_ID, id);
    } catch {
      // ignore localStorage errors
    }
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
      KEYS.FIRE_ALARM_HANDOVER,
      this.getFireAlarmHandovers().filter((fh) => fh.projectId !== id)
    );
    setItem(
      KEYS.NETWORK_SWITCH,
      this.getNetworkSwitches().filter((sw) => sw.projectId !== id)
    );
    setItem(
      KEYS.NETWORK_HANDOVER,
      this.getNetworkHandovers().filter((nh) => nh.projectId !== id)
    );
    setItem(
      KEYS.ACCESS_POINT,
      this.getAccessPoints().filter((ap) => ap.projectId !== id)
    );
    setItem(
      KEYS.ACCESS_POINT_HANDOVER,
      this.getAccessPointHandovers().filter((aph) => aph.projectId !== id)
    );
    setItem(
      KEYS.PUBLIC_ADDRESS,
      this.getPublicAddresses().filter((pa) => pa.projectId !== id)
    );
    setItem(
      KEYS.PUBLIC_ADDRESS_HANDOVER,
      this.getPublicAddressHandovers().filter((pah) => pah.projectId !== id)
    );
    setItem(
      KEYS.CONFERENCE,
      this.getConferences().filter((cf) => cf.projectId !== id)
    );
    setItem(
      KEYS.CONFERENCE_HANDOVER,
      this.getConferenceHandovers().filter((cfh) => cfh.projectId !== id)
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
      if (newItem.beforeImage === undefined && sampleMatch?.beforeImage) {
        newItem.beforeImage = sampleMatch.beforeImage;
        updated = true;
      }
      if (newItem.afterImage === undefined && sampleMatch?.afterImage) {
        newItem.afterImage = sampleMatch.afterImage;
        updated = true;
      }
      if (newItem.details === undefined && sampleMatch?.details) {
        newItem.details = sampleMatch.details;
        updated = true;
      }
      if (newItem.installationArea === undefined && sampleMatch?.installationArea) {
        newItem.installationArea = sampleMatch.installationArea;
        updated = true;
      }
      return newItem;
    });
    if (updated) {
      setItem(KEYS.EQUIPMENT, all, { silent: true });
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

  // 1.2 Project Personnel Catalog (ชื่อผู้ดำเนินงานโครงการ & ชื่อผู้ตรวจสอบและตั้งค่าระบบ - เลือก/เพิ่ม/ลบได้)
  getPersonnelCatalog(): ProjectPersonnelCatalog {
    const stored = getItem<ProjectPersonnelCatalog | null>(KEYS.PERSONNEL_CATALOG, null);
    if (!stored || !Array.isArray(stored.projectManagers) || !Array.isArray(stored.inspectors)) {
      const existingProjects = this.getProjects();
      const projectManagers = Array.from(
        new Set(
          [
            ...DEFAULT_PROJECT_MANAGERS,
            ...existingProjects.map((p) => (p.projectManager || '').trim()),
          ].filter(Boolean)
        )
      );
      const inspectors = Array.from(
        new Set(
          [
            ...DEFAULT_INSPECTORS,
            ...existingProjects.map((p) => (p.inspectorName || p.engineerName || '').trim()),
          ].filter(Boolean)
        )
      );
      const defaults: ProjectPersonnelCatalog = { projectManagers, inspectors };
      setItem(KEYS.PERSONNEL_CATALOG, defaults);
      return defaults;
    }
    const normalizedManagers = stored.projectManagers.map((name) =>
      name.replace('(Project Manager)', '(ผู้ดำเนินงานโครงการ)')
    );
    const changed = normalizedManagers.some((n, i) => n !== stored.projectManagers[i]);
    if (changed) {
      const updated = {
        projectManagers: Array.from(new Set(normalizedManagers)),
        inspectors: stored.inspectors,
      };
      setItem(KEYS.PERSONNEL_CATALOG, updated);
      return updated;
    }
    return {
      projectManagers: stored.projectManagers,
      inspectors: stored.inspectors,
    };
  },

  savePersonnelCatalog(catalog: ProjectPersonnelCatalog): ProjectPersonnelCatalog {
    const cleaned: ProjectPersonnelCatalog = {
      projectManagers: Array.from(
        new Set(catalog.projectManagers.map((s) => s.trim()).filter(Boolean))
      ),
      inspectors: Array.from(
        new Set(catalog.inspectors.map((s) => s.trim()).filter(Boolean))
      ),
    };
    setItem(KEYS.PERSONNEL_CATALOG, cleaned);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('commissioning:personnel-catalog-updated'));
    }
    if (auth.currentUser) {
      syncPersonnelCatalogToFirestore(cleaned).catch((err) =>
        console.error('Background Firestore personnel catalog sync error:', err)
      );
    }
    return cleaned;
  },

  addProjectManagerOption(name: string): ProjectPersonnelCatalog {
    const trimmed = name.trim();
    const current = this.getPersonnelCatalog();
    if (!trimmed) return current;
    if (current.projectManagers.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      return current;
    }
    return this.savePersonnelCatalog({
      ...current,
      projectManagers: [...current.projectManagers, trimmed],
    });
  },

  removeProjectManagerOption(name: string): ProjectPersonnelCatalog {
    const current = this.getPersonnelCatalog();
    return this.savePersonnelCatalog({
      ...current,
      projectManagers: current.projectManagers.filter((m) => m !== name),
    });
  },

  addInspectorOption(name: string): ProjectPersonnelCatalog {
    const trimmed = name.trim();
    const current = this.getPersonnelCatalog();
    if (!trimmed) return current;
    if (current.inspectors.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      return current;
    }
    return this.savePersonnelCatalog({
      ...current,
      inspectors: [...current.inspectors, trimmed],
    });
  },

  removeInspectorOption(name: string): ProjectPersonnelCatalog {
    const current = this.getPersonnelCatalog();
    return this.savePersonnelCatalog({
      ...current,
      inspectors: current.inspectors.filter((i) => i !== name),
    });
  },
  saveEquipment(item: Equipment) {
    const all = this.getEquipment();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      const projectCount = all.filter((i) => i.projectId === item.projectId).length;
      all.push({ ...item, sortOrder: item.sortOrder ?? projectCount });
    }
    setItem(KEYS.EQUIPMENT, all);
    if (auth.currentUser) {
      syncEquipmentToFirestore(item).catch((err) =>
        console.error('Background Firestore equipment sync error:', err)
      );
    }
  },
  // Merge equipment pulled from Firebase without wiping locally saved photos
  mergeEquipmentFromCloud(cloudItem: Equipment) {
    const all = this.getEquipment();
    const index = all.findIndex((i) => i.id === cloudItem.id);
    if (index >= 0) {
      const existing = all[index];
      all[index] = {
        ...existing,
        ...cloudItem,
        beforeImage: cloudItem.beforeImage || existing.beforeImage || '',
        afterImage: cloudItem.afterImage || existing.afterImage || '',
      };
    } else {
      const projectCount = all.filter((i) => i.projectId === cloudItem.projectId).length;
      all.push({ ...cloudItem, sortOrder: cloudItem.sortOrder ?? projectCount });
    }
    setItem(KEYS.EQUIPMENT, all);
  },
  insertEquipmentAt(projectId: string, item: Equipment, targetIndex: number) {
    const all = this.getEquipment();
    const otherItems = all.filter((i) => i.projectId !== projectId);
    const projectItems = all.filter(
      (i) => i.projectId === projectId && i.id !== item.id
    );
    const safeIndex = Math.max(0, Math.min(targetIndex, projectItems.length));
    projectItems.splice(safeIndex, 0, item);
    const reindexed = projectItems.map((eq, idx) => ({
      ...eq,
      sortOrder: idx,
    }));
    setItem(KEYS.EQUIPMENT, [...otherItems, ...reindexed]);
    if (auth.currentUser) {
      syncEquipmentToFirestore(reindexed[safeIndex]).catch((err) =>
        console.error('Background Firestore equipment sync error:', err)
      );
    }
  },
  insertEquipmentBatchAt(projectId: string, items: Equipment[], targetIndex: number) {
    if (!items.length) return;
    const all = this.getEquipment();
    const newIdSet = new Set(items.map((i) => i.id));
    const otherItems = all.filter((i) => i.projectId !== projectId);
    const projectItems = all.filter(
      (i) => i.projectId === projectId && !newIdSet.has(i.id)
    );
    const safeIndex = Math.max(0, Math.min(targetIndex, projectItems.length));
    projectItems.splice(safeIndex, 0, ...items);
    const reindexed = projectItems.map((eq, idx) => ({
      ...eq,
      sortOrder: idx,
    }));
    setItem(KEYS.EQUIPMENT, [...otherItems, ...reindexed]);
    if (auth.currentUser) {
      const insertedSlice = reindexed.slice(safeIndex, safeIndex + items.length);
      insertedSlice.forEach((eq) => {
        syncEquipmentToFirestore(eq).catch((err) =>
          console.error('Background Firestore batch equipment sync error:', err)
        );
      });
    }
  },
  reorderEquipment(projectId: string, itemId: string, targetIndex: number) {
    const all = this.getEquipment();
    const otherItems = all.filter((i) => i.projectId !== projectId);
    const projectItems = all.filter((i) => i.projectId === projectId);
    const fromIndex = projectItems.findIndex((i) => i.id === itemId);
    if (fromIndex < 0) return;
    const safeTarget = Math.max(0, Math.min(targetIndex, projectItems.length - 1));
    if (fromIndex === safeTarget) return;
    const [moved] = projectItems.splice(fromIndex, 1);
    projectItems.splice(safeTarget, 0, moved);
    const reindexed = projectItems.map((eq, idx) => ({
      ...eq,
      sortOrder: idx,
    }));
    setItem(KEYS.EQUIPMENT, [...otherItems, ...reindexed]);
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
  deleteCctvs(ids: string[]) {
    const idSet = new Set(ids);
    const all = this.getCctvs().filter((i) => !idSet.has(i.id));
    setItem(KEYS.CCTV, all);
  },
  reorderCctvs(projectId: string, orderedIds: string[]) {
    const all = this.getCctvs();
    const projectItems = all.filter((i) => i.projectId === projectId);
    const itemMap = new Map<string, CctvConfig>(projectItems.map((i) => [i.id, i]));
    const reorderedProjectItems: CctvConfig[] = [];

    orderedIds.forEach((id) => {
      const found = itemMap.get(id);
      if (found) {
        reorderedProjectItems.push(found);
        itemMap.delete(id);
      }
    });
    // Append any remaining items from this project defensively
    itemMap.forEach((item) => reorderedProjectItems.push(item));

    let ptr = 0;
    const nextAll = all.map((item) =>
      item.projectId === projectId ? reorderedProjectItems[ptr++] : item
    );
    setItem(KEYS.CCTV, nextAll);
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
          modelBrand:
            [cam.brand, cam.model].filter(Boolean).join(' ') ||
            `${cam.cameraType} (${cam.resolution})`,
          ipAddress: cam.ipAddress,
          installationImage: cam.installationImage || '',
          viewAngleImage: cam.viewAngleImage || '',
          details: [
            `ดึงข้อมูลจากตารางกล้อง CCTV`,
            cam.brand ? `ยี่ห้อ: ${cam.brand}` : '',
            cam.model ? `รุ่น: ${cam.model}` : '',
            cam.serialNumber ? `S/N: ${cam.serialNumber}` : '',
            `Resolution: ${cam.resolution}`,
            cam.subnetMask ? `Subnet: ${cam.subnetMask}` : '',
            cam.gateway ? `Gateway: ${cam.gateway}` : '',
            cam.macAddress ? `MAC: ${cam.macAddress}` : '',
            cam.firmware ? `Firmware: ${cam.firmware}` : '',
          ]
            .filter(Boolean)
            .join(' | '),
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

  // 7.1 Fire Alarm Handover
  getFireAlarmHandovers(projectId?: string): FireAlarmHandoverItem[] {
    const all = getItem<FireAlarmHandoverItem[]>(
      KEYS.FIRE_ALARM_HANDOVER,
      SAMPLE_FIRE_ALARM_HANDOVER
    );
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveFireAlarmHandover(item: FireAlarmHandoverItem) {
    const all = this.getFireAlarmHandovers();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.FIRE_ALARM_HANDOVER, all);
  },
  deleteFireAlarmHandover(id: string) {
    const all = this.getFireAlarmHandovers().filter((i) => i.id !== id);
    setItem(KEYS.FIRE_ALARM_HANDOVER, all);
  },
  syncFromFireAlarmConfigs(projectId: string): number {
    const configs = this.getFireAlarms(projectId);
    const existing = this.getFireAlarmHandovers(projectId);
    const allHandovers = this.getFireAlarmHandovers();
    let addedCount = 0;

    configs.forEach((fa, idx) => {
      const code = `FA-${fa.zone.replace(/\s+/g, '')}-${fa.loopAddress.replace(/[^0-9A-Za-z]/g, '').slice(-4) || idx + 1}`;
      const alreadyHas = existing.some(
        (h) =>
          (h.loopAddress.toLowerCase() === fa.loopAddress.toLowerCase() &&
            h.zone.toLowerCase() === fa.zone.toLowerCase()) ||
          h.deviceCode.toLowerCase() === code.toLowerCase()
      );
      if (!alreadyHas) {
        const newItem: FireAlarmHandoverItem = {
          id: `fa-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          projectId,
          deviceCode: code,
          panelName: fa.panelName,
          zone: fa.zone,
          loopAddress: fa.loopAddress,
          deviceType: fa.deviceType,
          location: fa.location,
          testResult: fa.testResult,
          details: fa.interlockFunction
            ? `ผลทดสอบ: ${fa.testResult} | Interlock: ${fa.interlockFunction}`
            : `ผลทดสอบ: ${fa.testResult}`,
          handoverStatus: fa.commissionStatus || 'Passed',
          inspectedBy: fa.testedBy || '',
          inspectionDate: fa.testedDate || new Date().toISOString().split('T')[0],
          notes: fa.notes || '',
        };
        allHandovers.push(newItem);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setItem(KEYS.FIRE_ALARM_HANDOVER, allHandovers);
    }
    return addedCount;
  },

  // 8. Network Switch Configs
  getNetworkSwitches(projectId?: string): NetworkSwitchItem[] {
    const raw = getItem<NetworkSwitchItem[]>(KEYS.NETWORK_SWITCH, SAMPLE_NETWORK_SWITCHES);
    const normalized = raw.map((sw) => {
      const targetPorts = Math.max(1, Math.min(96, Number(sw.totalPorts) || sw.ports?.length || 24));
      return {
        ...sw,
        totalPorts: targetPorts,
        ports: resizeSwitchPorts(sw.ports, targetPorts, sw.id),
      };
    });
    return projectId ? normalized.filter((item) => item.projectId === projectId) : normalized;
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

  // 8.1 Network & Switch Handover
  getNetworkHandovers(projectId?: string): NetworkHandoverItem[] {
    const all = getItem<NetworkHandoverItem[]>(KEYS.NETWORK_HANDOVER, SAMPLE_NETWORK_HANDOVER);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveNetworkHandover(item: NetworkHandoverItem) {
    const all = this.getNetworkHandovers();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.NETWORK_HANDOVER, all);
  },
  deleteNetworkHandover(id: string) {
    const all = this.getNetworkHandovers().filter((i) => i.id !== id);
    setItem(KEYS.NETWORK_HANDOVER, all);
  },
  syncFromNetworkSwitches(projectId: string): number {
    const switches = this.getNetworkSwitches(projectId);
    const existing = this.getNetworkHandovers(projectId);
    const allHandovers = this.getNetworkHandovers();
    let addedCount = 0;

    switches.forEach((sw) => {
      const alreadyHas = existing.some(
        (h) => h.nodeCode.toLowerCase() === sw.switchName.toLowerCase()
      );
      if (!alreadyHas) {
        const newItem: NetworkHandoverItem = {
          id: `net-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          projectId,
          nodeCode: sw.switchName,
          deviceName: sw.description || sw.switchName,
          brandModel: `${sw.brand} ${sw.model}`.trim(),
          ipAddress: sw.ipAddress,
          vlanSummary: sw.totalPorts ? `${sw.totalPorts} Ports` : '',
          location: sw.location,
          installationImage: sw.installationImage,
          cablingImage: sw.rackImage,
          details: `ดึงข้อมูลจากตาราง Network Switch | S/N: ${sw.serialNumber || '-'}`,
          handoverStatus: sw.handoverStatus || 'Passed',
          inspectedBy: sw.inspectedBy || '',
          inspectionDate: sw.inspectionDate || new Date().toISOString().split('T')[0],
          notes: sw.notes || '',
        };
        allHandovers.push(newItem);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setItem(KEYS.NETWORK_HANDOVER, allHandovers);
    }
    return addedCount;
  },

  // 8.2 Wireless Access Point (AP) Configs & Handover
  getAccessPoints(projectId?: string): AccessPointConfig[] {
    const raw = getItem<AccessPointConfig[]>(KEYS.ACCESS_POINT, SAMPLE_ACCESS_POINTS);
    let migrated = false;
    const all = raw.map((item) => {
      const sampleMatch = SAMPLE_ACCESS_POINTS.find((s) => s.id === item.id || s.apName === item.apName);
      let next = { ...item };
      if (!next.apName && next.apCode) {
        next.apName = next.apCode;
        migrated = true;
      }
      if (!Array.isArray(next.ssids) || next.ssids.length === 0) {
        if (sampleMatch?.ssids && sampleMatch.ssids.length > 0) {
          next.ssids = sampleMatch.ssids.map((s) => ({ ...s }));
        } else if (next.ssidList && next.ssidList.trim()) {
          next.ssids = next.ssidList
            .split(',')
            .map((name) => name.trim())
            .filter(Boolean)
            .map((ssidName, idx) => ({
              id: `ssid-mig-${item.id}-${idx}`,
              ssidName,
              password: '',
            }));
        } else {
          next.ssids = [];
        }
        migrated = true;
      }
      if (next.showSignalInReport === undefined) {
        next.showSignalInReport = true;
        migrated = true;
      }
      return next;
    });
    if (migrated) {
      setItem(KEYS.ACCESS_POINT, all);
    }
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveAccessPoint(item: AccessPointConfig) {
    const all = this.getAccessPoints();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.ACCESS_POINT, all);
  },
  deleteAccessPoint(id: string) {
    const all = this.getAccessPoints().filter((i) => i.id !== id);
    setItem(KEYS.ACCESS_POINT, all);
  },
  getAccessPointHandovers(projectId?: string): AccessPointHandoverItem[] {
    const raw = getItem<AccessPointHandoverItem[]>(
      KEYS.ACCESS_POINT_HANDOVER,
      SAMPLE_ACCESS_POINT_HANDOVER
    );
    let migrated = false;
    const all = raw.map((item) => {
      const sampleMatch = SAMPLE_ACCESS_POINT_HANDOVER.find(
        (s) => s.id === item.id || s.apName === item.apName
      );
      let next = { ...item };
      if (!next.apName && next.apCode) {
        next.apName = next.apCode;
        migrated = true;
      }
      if (!Array.isArray(next.ssids) || next.ssids.length === 0) {
        if (sampleMatch?.ssids && sampleMatch.ssids.length > 0) {
          next.ssids = sampleMatch.ssids.map((s) => ({ ...s }));
        } else if (next.ssidList && next.ssidList.trim()) {
          next.ssids = next.ssidList
            .split(',')
            .map((name) => name.trim())
            .filter(Boolean)
            .map((ssidName, idx) => ({
              id: `ssid-ho-mig-${item.id}-${idx}`,
              ssidName,
              password: '',
            }));
        } else {
          next.ssids = [];
        }
        migrated = true;
      }
      if (next.showSignalInReport === undefined) {
        next.showSignalInReport = true;
        migrated = true;
      }
      return next;
    });
    if (migrated) {
      setItem(KEYS.ACCESS_POINT_HANDOVER, all);
    }
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveAccessPointHandover(item: AccessPointHandoverItem) {
    const all = this.getAccessPointHandovers();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.ACCESS_POINT_HANDOVER, all);
  },
  deleteAccessPointHandover(id: string) {
    const all = this.getAccessPointHandovers().filter((i) => i.id !== id);
    setItem(KEYS.ACCESS_POINT_HANDOVER, all);
  },
  syncFromAccessPoints(projectId: string): number {
    const configs = this.getAccessPoints(projectId);
    const existing = this.getAccessPointHandovers(projectId);
    const allHandovers = this.getAccessPointHandovers();
    let addedCount = 0;

    configs.forEach((ap) => {
      const hostKey = (ap.apName || ap.apCode || '').trim().toLowerCase();
      const alreadyHas = existing.some(
        (h) => (h.apName || h.apCode || '').trim().toLowerCase() === hostKey
      );
      if (!alreadyHas) {
        const clonedSsids = (ap.ssids || []).map((s, idx) => ({
          ...s,
          id: `ssid-ho-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 5)}`,
        }));
        const newItem: AccessPointHandoverItem = {
          id: `ap-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          projectId,
          apName: ap.apName || ap.apCode || 'AP-UNNAMED',
          brandModel: ap.brandModel,
          macAddress: ap.macAddress,
          ipAddress: ap.ipAddress,
          ssidList: clonedSsids.length > 0 ? clonedSsids.map((s) => s.ssidName).join(', ') : ap.ssidList,
          ssids: clonedSsids,
          signalTestResult: ap.signalTestResult,
          showSignalInReport: ap.showSignalInReport !== false,
          location: ap.location,
          details: `ย่านความถี่: ${ap.frequencyBand} | Switch: ${ap.connectedSwitchPort || '-'} | POE: ${ap.poeType || '-'}`,
          handoverStatus: ap.commissionStatus || 'Passed',
          inspectedBy: ap.testedBy || '',
          inspectionDate: ap.testedDate || new Date().toISOString().split('T')[0],
          notes: ap.notes || '',
        };
        allHandovers.push(newItem);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setItem(KEYS.ACCESS_POINT_HANDOVER, allHandovers);
    }
    return addedCount;
  },

  // 10. Public Address (PA) Configs & Handover
  getPublicAddresses(projectId?: string): PublicAddressConfig[] {
    const all = getItem<PublicAddressConfig[]>(KEYS.PUBLIC_ADDRESS, SAMPLE_PUBLIC_ADDRESS_CONFIGS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  savePublicAddress(item: PublicAddressConfig) {
    const all = this.getPublicAddresses();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.PUBLIC_ADDRESS, all);
  },
  deletePublicAddress(id: string) {
    const all = this.getPublicAddresses().filter((i) => i.id !== id);
    setItem(KEYS.PUBLIC_ADDRESS, all);
  },
  getPublicAddressHandovers(projectId?: string): PublicAddressHandoverItem[] {
    const all = getItem<PublicAddressHandoverItem[]>(
      KEYS.PUBLIC_ADDRESS_HANDOVER,
      SAMPLE_PUBLIC_ADDRESS_HANDOVER
    );
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  savePublicAddressHandover(item: PublicAddressHandoverItem) {
    const all = this.getPublicAddressHandovers();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.PUBLIC_ADDRESS_HANDOVER, all);
  },
  deletePublicAddressHandover(id: string) {
    const all = this.getPublicAddressHandovers().filter((i) => i.id !== id);
    setItem(KEYS.PUBLIC_ADDRESS_HANDOVER, all);
  },
  syncFromPublicAddress(projectId: string): number {
    const configs = this.getPublicAddresses(projectId);
    const existing = this.getPublicAddressHandovers(projectId);
    const allHandovers = this.getPublicAddressHandovers();
    let addedCount = 0;

    configs.forEach((pa) => {
      const alreadyHas = existing.some(
        (h) => h.zoneCode.toLowerCase() === pa.zoneCode.toLowerCase()
      );
      if (!alreadyHas) {
        const newItem: PublicAddressHandoverItem = {
          id: `pa-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          projectId,
          zoneCode: pa.zoneCode,
          zoneName: pa.zoneName,
          deviceType: pa.deviceType,
          brandModel: pa.brandModel,
          speakerCount: pa.speakerCount,
          splLevel: pa.splLevel,
          fireAlarmInterlock: pa.fireAlarmInterlock,
          location: pa.location,
          details: `ระบบสาย: ${pa.lineVoltage} | กำลังขับ: ${pa.wattageTap || '-'} | Line Check: ${pa.impedanceLoad || '-'}`,
          handoverStatus: pa.commissionStatus || 'Passed',
          inspectedBy: pa.testedBy || '',
          inspectionDate: pa.testedDate || new Date().toISOString().split('T')[0],
          notes: pa.notes || '',
        };
        allHandovers.push(newItem);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setItem(KEYS.PUBLIC_ADDRESS_HANDOVER, allHandovers);
    }
    return addedCount;
  },

  // 11. Conference System Configs & Handover
  getConferences(projectId?: string): ConferenceConfig[] {
    const all = getItem<ConferenceConfig[]>(KEYS.CONFERENCE, SAMPLE_CONFERENCE_CONFIGS);
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveConference(item: ConferenceConfig) {
    const all = this.getConferences();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.CONFERENCE, all);
  },
  deleteConference(id: string) {
    const all = this.getConferences().filter((i) => i.id !== id);
    setItem(KEYS.CONFERENCE, all);
  },
  getConferenceHandovers(projectId?: string): ConferenceHandoverItem[] {
    const all = getItem<ConferenceHandoverItem[]>(
      KEYS.CONFERENCE_HANDOVER,
      SAMPLE_CONFERENCE_HANDOVER
    );
    return projectId ? all.filter((item) => item.projectId === projectId) : all;
  },
  saveConferenceHandover(item: ConferenceHandoverItem) {
    const all = this.getConferenceHandovers();
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      all[index] = item;
    } else {
      all.push(item);
    }
    setItem(KEYS.CONFERENCE_HANDOVER, all);
  },
  deleteConferenceHandover(id: string) {
    const all = this.getConferenceHandovers().filter((i) => i.id !== id);
    setItem(KEYS.CONFERENCE_HANDOVER, all);
  },
  syncFromConference(projectId: string): number {
    const configs = this.getConferences(projectId);
    const existing = this.getConferenceHandovers(projectId);
    const allHandovers = this.getConferenceHandovers();
    let addedCount = 0;

    configs.forEach((cf) => {
      const alreadyHas = existing.some(
        (h) => h.unitCode.toLowerCase() === cf.unitCode.toLowerCase()
      );
      if (!alreadyHas) {
        const newItem: ConferenceHandoverItem = {
          id: `conf-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          projectId,
          unitCode: cf.unitCode,
          roomName: cf.roomName,
          deviceType: cf.deviceType,
          brandModel: cf.brandModel,
          seatNumber: cf.seatNumber,
          connectionType: cf.connectionType,
          audioTestResult: cf.audioTestResult,
          details: `โหมดไมค์: ${cf.micMode || '-'} | IP/Channel: ${cf.ipOrChannel || '-'} | กล้อง Tracking: ${cf.cameraTracking || '-'}`,
          handoverStatus: cf.commissionStatus || 'Passed',
          inspectedBy: cf.testedBy || '',
          inspectionDate: cf.testedDate || new Date().toISOString().split('T')[0],
          notes: cf.notes || '',
        };
        allHandovers.push(newItem);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setItem(KEYS.CONFERENCE_HANDOVER, allHandovers);
    }
    return addedCount;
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

  deleteSerialNumbers(ids: string[]): void {
    if (!ids.length) return;
    const idSet = new Set(ids);
    const all = this.getSerialNumbers().filter((i) => !idSet.has(i.id));
    setItem(KEYS.SERIAL_NUMBERS, all);
  },

  deleteAllSerialNumbers(projectId: string): void {
    const all = this.getSerialNumbers().filter((i) => i.projectId !== projectId);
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
      accessControlHandovers: this.getAccessControlHandovers(),
      fireAlarms: this.getFireAlarms(),
      fireAlarmHandovers: this.getFireAlarmHandovers(),
      networkSwitches: this.getNetworkSwitches(),
      networkHandovers: this.getNetworkHandovers(),
      accessPoints: this.getAccessPoints(),
      accessPointHandovers: this.getAccessPointHandovers(),
      publicAddresses: this.getPublicAddresses(),
      publicAddressHandovers: this.getPublicAddressHandovers(),
      conferences: this.getConferences(),
      conferenceHandovers: this.getConferenceHandovers(),
      serialNumbers: this.getSerialNumbers(),
      projectDocuments: this.getProjectDocuments(),
      equipmentCatalog: this.getEquipmentCatalog(),
      personnelCatalog: this.getPersonnelCatalog(),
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
      if (data.accessControlHandovers) setItem(KEYS.ACCESS_CONTROL_HANDOVER, data.accessControlHandovers);
      if (data.fireAlarms) setItem(KEYS.FIRE_ALARM, data.fireAlarms);
      if (data.fireAlarmHandovers) setItem(KEYS.FIRE_ALARM_HANDOVER, data.fireAlarmHandovers);
      if (data.networkSwitches) setItem(KEYS.NETWORK_SWITCH, data.networkSwitches);
      if (data.networkHandovers) setItem(KEYS.NETWORK_HANDOVER, data.networkHandovers);
      if (data.accessPoints) setItem(KEYS.ACCESS_POINT, data.accessPoints);
      if (data.accessPointHandovers) setItem(KEYS.ACCESS_POINT_HANDOVER, data.accessPointHandovers);
      if (data.publicAddresses) setItem(KEYS.PUBLIC_ADDRESS, data.publicAddresses);
      if (data.publicAddressHandovers) setItem(KEYS.PUBLIC_ADDRESS_HANDOVER, data.publicAddressHandovers);
      if (data.conferences) setItem(KEYS.CONFERENCE, data.conferences);
      if (data.conferenceHandovers) setItem(KEYS.CONFERENCE_HANDOVER, data.conferenceHandovers);
      if (data.serialNumbers) setItem(KEYS.SERIAL_NUMBERS, data.serialNumbers);
      if (data.projectDocuments) setItem(KEYS.PROJECT_DOCUMENTS, data.projectDocuments);
      if (data.equipmentCatalog) setItem(KEYS.EQUIPMENT_CATALOG, data.equipmentCatalog);
      if (data.personnelCatalog) setItem(KEYS.PERSONNEL_CATALOG, data.personnelCatalog);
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

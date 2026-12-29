import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  ArrowRight,
  Cpu,
  Camera,
  Server,
  KeyRound,
  Flame,
  Network,
  Wifi,
  Volume2,
  Mic,
  ShieldCheck,
  Loader2,
  CheckSquare,
  Square,
} from 'lucide-react';
import {
  CommissionStatus,
  Equipment,
  CctvConfig,
  RecorderConfig,
  AccessControlConfig,
  FireAlarmConfig,
  NetworkSwitchItem,
  AccessPointConfig,
  PublicAddressConfig,
  ConferenceConfig,
  CctvHandoverItem,
  AccessControlHandoverItem,
  FireAlarmHandoverItem,
  NetworkHandoverItem,
  AccessPointHandoverItem,
  PublicAddressHandoverItem,
  ConferenceHandoverItem,
  TabType,
} from '../types';
import { StorageService } from '../services/storageService';

type ModuleGroup = 'equipment' | 'config' | 'handover';

type SourceKey =
  | 'equipment'
  | 'cctv'
  | 'recorder'
  | 'access_control'
  | 'fire_alarm'
  | 'network_switch'
  | 'access_point'
  | 'public_address'
  | 'conference'
  | 'cctv_handover'
  | 'access_control_handover'
  | 'fire_alarm_handover'
  | 'network_handover'
  | 'access_point_handover'
  | 'public_address_handover'
  | 'conference_handover';

interface UnifiedTestItem {
  uid: string;
  id: string;
  source: SourceKey;
  group: ModuleGroup;
  sourceLabel: string;
  tab: TabType;
  title: string;
  subtitle: string;
  identifier: string;
  location: string;
  status: CommissionStatus;
  notes: string;
  applyStatus: (nextStatus: CommissionStatus) => void;
}

type StatusFilter = 'waiting' | 'Pending' | 'In Progress' | 'Failed' | 'Passed' | 'all';

interface PendingTestQueueViewProps {
  equipmentList: Equipment[];
  cctvList: CctvConfig[];
  recorderList: RecorderConfig[];
  accessControlList: AccessControlConfig[];
  fireAlarmList: FireAlarmConfig[];
  networkSwitchList: NetworkSwitchItem[];
  accessPointList: AccessPointConfig[];
  publicAddressList: PublicAddressConfig[];
  conferenceList: ConferenceConfig[];
  cctvHandoverList: CctvHandoverItem[];
  accessControlHandoverList: AccessControlHandoverItem[];
  fireAlarmHandoverList: FireAlarmHandoverItem[];
  networkHandoverList: NetworkHandoverItem[];
  accessPointHandoverList: AccessPointHandoverItem[];
  publicAddressHandoverList: PublicAddressHandoverItem[];
  conferenceHandoverList: ConferenceHandoverItem[];
  onRefresh: () => void;
  onNavigateTab: (tab: TabType) => void;
}

const SOURCE_META: Record<
  SourceKey,
  { label: string; badgeClass: string; icon: React.ElementType; group: ModuleGroup }
> = {
  equipment: {
    label: 'ทะเบียนอุปกรณ์',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Cpu,
    group: 'equipment',
  },
  cctv: {
    label: 'กล้อง CCTV',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    icon: Camera,
    group: 'config',
  },
  recorder: {
    label: 'เครื่องบันทึก NVR/DVR',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    icon: Server,
    group: 'config',
  },
  access_control: {
    label: 'Access Control',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: KeyRound,
    group: 'config',
  },
  fire_alarm: {
    label: 'Fire Alarm',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: Flame,
    group: 'config',
  },
  network_switch: {
    label: 'Network Switch',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Network,
    group: 'config',
  },
  access_point: {
    label: 'Access Point (Wi-Fi)',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Wifi,
    group: 'config',
  },
  public_address: {
    label: 'Public Address (PA)',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    icon: Volume2,
    group: 'config',
  },
  conference: {
    label: 'ชุดประชุม Conference',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    icon: Mic,
    group: 'config',
  },
  cctv_handover: {
    label: 'ส่งมอบ CCTV',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    group: 'handover',
  },
  access_control_handover: {
    label: 'ส่งมอบ Access Control',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    group: 'handover',
  },
  fire_alarm_handover: {
    label: 'ส่งมอบ Fire Alarm',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    group: 'handover',
  },
  network_handover: {
    label: 'ส่งมอบโครงข่าย & Switch',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    group: 'handover',
  },
  access_point_handover: {
    label: 'ส่งมอบ Access Point',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    group: 'handover',
  },
  public_address_handover: {
    label: 'ส่งมอบ PA',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    group: 'handover',
  },
  conference_handover: {
    label: 'ส่งมอบ Conference',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    group: 'handover',
  },
};

const STATUS_SELECT_CLASS: Record<CommissionStatus, string> = {
  Pending: 'bg-slate-50 text-slate-700 border-slate-300',
  'In Progress': 'bg-amber-50 text-amber-800 border-amber-300',
  Passed: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  Failed: 'bg-rose-50 text-rose-800 border-rose-300',
};

const STATUS_LABELS: Record<CommissionStatus, string> = {
  Pending: 'รอทดสอบ (Pending)',
  'In Progress': 'กำลังทดสอบ (In Progress)',
  Passed: 'ผ่านทดสอบ (Passed)',
  Failed: 'ไม่ผ่าน (Failed)',
};

const isWaitingStatus = (status: CommissionStatus) =>
  status === 'Pending' || status === 'In Progress';

export const PendingTestQueueView: React.FC<PendingTestQueueViewProps> = ({
  equipmentList,
  cctvList,
  recorderList,
  accessControlList,
  fireAlarmList,
  networkSwitchList,
  accessPointList,
  publicAddressList,
  conferenceList,
  cctvHandoverList,
  accessControlHandoverList,
  fireAlarmHandoverList,
  networkHandoverList,
  accessPointHandoverList,
  publicAddressHandoverList,
  conferenceHandoverList,
  onRefresh,
  onNavigateTab,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('waiting');
  const [groupFilter, setGroupFilter] = useState<'all' | ModuleGroup>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | SourceKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUids, setSelectedUids] = useState<string[]>([]);

  const allItems = useMemo<UnifiedTestItem[]>(() => {
    const items: UnifiedTestItem[] = [];

    equipmentList.forEach((item) => {
      items.push({
        uid: `equipment:${item.id}`,
        id: item.id,
        source: 'equipment',
        group: 'equipment',
        sourceLabel: SOURCE_META.equipment.label,
        tab: 'equipment',
        title: item.deviceType || 'อุปกรณ์ไม่ระบุประเภท',
        subtitle: [item.brand, item.model].filter(Boolean).join(' ') || item.systemType,
        identifier: item.serialNumber || item.assetNumber || '-',
        location: [item.installationArea, item.location].filter(Boolean).join(' · ') || '-',
        status: item.status || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveEquipment({ ...item, status: nextStatus });
        },
      });
    });

    cctvList.forEach((item) => {
      items.push({
        uid: `cctv:${item.id}`,
        id: item.id,
        source: 'cctv',
        group: 'config',
        sourceLabel: SOURCE_META.cctv.label,
        tab: 'cctv',
        title: item.cameraId || 'กล้อง CCTV',
        subtitle: [item.brand, item.model, item.nvrName ? `NVR: ${item.nvrName} CH${item.nvrChannel}` : '']
          .filter(Boolean)
          .join(' · '),
        identifier: item.ipAddress || item.serialNumber || '-',
        location: item.location || '-',
        status: item.commissionStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveCctv({ ...item, commissionStatus: nextStatus });
        },
      });
    });

    recorderList.forEach((item) => {
      items.push({
        uid: `recorder:${item.id}`,
        id: item.id,
        source: 'recorder',
        group: 'config',
        sourceLabel: SOURCE_META.recorder.label,
        tab: 'recorder',
        title: item.recorderName || 'เครื่องบันทึก NVR/DVR',
        subtitle: [item.brand, item.model, `${item.usedChannels}/${item.totalChannels} CH`]
          .filter(Boolean)
          .join(' · '),
        identifier: item.ipAddress || '-',
        location: item.location || '-',
        status: item.commissionStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveRecorder({ ...item, commissionStatus: nextStatus });
        },
      });
    });

    accessControlList.forEach((item) => {
      items.push({
        uid: `access_control:${item.id}`,
        id: item.id,
        source: 'access_control',
        group: 'config',
        sourceLabel: SOURCE_META.access_control.label,
        tab: 'access_control',
        title: item.doorName || item.controllerName || 'ประตู Access Control',
        subtitle: [item.controllerName, item.readerType].filter(Boolean).join(' · '),
        identifier: item.controllerIp || item.doorNumber || '-',
        location: item.controllerLocation || '-',
        status: item.commissionStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveAccessControl({ ...item, commissionStatus: nextStatus });
        },
      });
    });

    fireAlarmList.forEach((item) => {
      items.push({
        uid: `fire_alarm:${item.id}`,
        id: item.id,
        source: 'fire_alarm',
        group: 'config',
        sourceLabel: SOURCE_META.fire_alarm.label,
        tab: 'fire_alarm',
        title: `${item.deviceType}${item.zone ? ` (${item.zone})` : ''}`,
        subtitle: [item.panelName, item.loopAddress].filter(Boolean).join(' · '),
        identifier: item.loopAddress || item.zone || '-',
        location: item.location || item.panelLocation || '-',
        status: item.commissionStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveFireAlarm({ ...item, commissionStatus: nextStatus });
        },
      });
    });

    networkSwitchList.forEach((item) => {
      items.push({
        uid: `network_switch:${item.id}`,
        id: item.id,
        source: 'network_switch',
        group: 'config',
        sourceLabel: SOURCE_META.network_switch.label,
        tab: 'network_switch',
        title: item.switchName || 'Network Switch',
        subtitle: [item.brand, item.model].filter(Boolean).join(' '),
        identifier: item.ipAddress || item.serialNumber || '-',
        location: item.location || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveNetworkSwitch({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    accessPointList.forEach((item) => {
      items.push({
        uid: `access_point:${item.id}`,
        id: item.id,
        source: 'access_point',
        group: 'config',
        sourceLabel: SOURCE_META.access_point.label,
        tab: 'access_point',
        title: item.apName || 'Access Point',
        subtitle: item.brandModel || item.ssidList || '',
        identifier: item.ipAddress || item.serialNumber || '-',
        location: item.location || '-',
        status: item.commissionStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveAccessPoint({ ...item, commissionStatus: nextStatus });
        },
      });
    });

    publicAddressList.forEach((item) => {
      items.push({
        uid: `public_address:${item.id}`,
        id: item.id,
        source: 'public_address',
        group: 'config',
        sourceLabel: SOURCE_META.public_address.label,
        tab: 'public_address',
        title: `${item.zoneCode} ${item.zoneName}`.trim() || 'โซน PA',
        subtitle: [item.deviceType, item.brandModel].filter(Boolean).join(' · '),
        identifier: item.ipAddress || item.amplifierChannel || '-',
        location: item.location || '-',
        status: item.commissionStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.savePublicAddress({ ...item, commissionStatus: nextStatus });
        },
      });
    });

    conferenceList.forEach((item) => {
      items.push({
        uid: `conference:${item.id}`,
        id: item.id,
        source: 'conference',
        group: 'config',
        sourceLabel: SOURCE_META.conference.label,
        tab: 'conference',
        title: item.unitCode || 'ชุดประชุม',
        subtitle: [item.deviceType, item.brandModel].filter(Boolean).join(' · '),
        identifier: item.ipOrChannel || '-',
        location: [item.roomName, item.seatNumber].filter(Boolean).join(' · ') || '-',
        status: item.commissionStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveConference({ ...item, commissionStatus: nextStatus });
        },
      });
    });

    cctvHandoverList.forEach((item) => {
      items.push({
        uid: `cctv_handover:${item.id}`,
        id: item.id,
        source: 'cctv_handover',
        group: 'handover',
        sourceLabel: SOURCE_META.cctv_handover.label,
        tab: 'cctv_handover',
        title: `${item.cameraId} ${item.cameraName}`.trim(),
        subtitle: item.modelBrand || '',
        identifier: item.ipAddress || item.cameraId || '-',
        location: item.location || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveCctvHandover({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    accessControlHandoverList.forEach((item) => {
      items.push({
        uid: `access_control_handover:${item.id}`,
        id: item.id,
        source: 'access_control_handover',
        group: 'handover',
        sourceLabel: SOURCE_META.access_control_handover.label,
        tab: 'access_control_handover',
        title: `${item.doorNumber} ${item.doorName}`.trim(),
        subtitle: [item.readerType, item.lockType].filter(Boolean).join(' · '),
        identifier: item.controllerInfo || item.doorNumber || '-',
        location: item.location || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveAccessControlHandover({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    fireAlarmHandoverList.forEach((item) => {
      items.push({
        uid: `fire_alarm_handover:${item.id}`,
        id: item.id,
        source: 'fire_alarm_handover',
        group: 'handover',
        sourceLabel: SOURCE_META.fire_alarm_handover.label,
        tab: 'fire_alarm_handover',
        title: `${item.deviceCode} ${item.deviceType}`.trim(),
        subtitle: [item.panelName, item.zone].filter(Boolean).join(' · '),
        identifier: item.loopAddress || item.deviceCode || '-',
        location: item.location || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveFireAlarmHandover({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    networkHandoverList.forEach((item) => {
      items.push({
        uid: `network_handover:${item.id}`,
        id: item.id,
        source: 'network_handover',
        group: 'handover',
        sourceLabel: SOURCE_META.network_handover.label,
        tab: 'network_handover',
        title: `${item.nodeCode} ${item.deviceName}`.trim(),
        subtitle: item.brandModel || '',
        identifier: item.ipAddress || item.nodeCode || '-',
        location: item.location || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveNetworkHandover({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    accessPointHandoverList.forEach((item) => {
      items.push({
        uid: `access_point_handover:${item.id}`,
        id: item.id,
        source: 'access_point_handover',
        group: 'handover',
        sourceLabel: SOURCE_META.access_point_handover.label,
        tab: 'access_point_handover',
        title: item.apName || 'Access Point',
        subtitle: item.brandModel || '',
        identifier: item.ipAddress || item.macAddress || '-',
        location: item.location || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveAccessPointHandover({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    publicAddressHandoverList.forEach((item) => {
      items.push({
        uid: `public_address_handover:${item.id}`,
        id: item.id,
        source: 'public_address_handover',
        group: 'handover',
        sourceLabel: SOURCE_META.public_address_handover.label,
        tab: 'public_address_handover',
        title: `${item.zoneCode} ${item.zoneName}`.trim(),
        subtitle: [item.deviceType, item.brandModel].filter(Boolean).join(' · '),
        identifier: item.zoneCode || '-',
        location: item.location || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.savePublicAddressHandover({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    conferenceHandoverList.forEach((item) => {
      items.push({
        uid: `conference_handover:${item.id}`,
        id: item.id,
        source: 'conference_handover',
        group: 'handover',
        sourceLabel: SOURCE_META.conference_handover.label,
        tab: 'conference_handover',
        title: `${item.unitCode} ${item.deviceType}`.trim(),
        subtitle: item.brandModel || '',
        identifier: item.unitCode || '-',
        location: [item.roomName, item.seatNumber].filter(Boolean).join(' · ') || '-',
        status: item.handoverStatus || 'Pending',
        notes: item.notes || '',
        applyStatus: (nextStatus) => {
          StorageService.saveConferenceHandover({ ...item, handoverStatus: nextStatus });
        },
      });
    });

    return items;
  }, [
    equipmentList,
    cctvList,
    recorderList,
    accessControlList,
    fireAlarmList,
    networkSwitchList,
    accessPointList,
    publicAddressList,
    conferenceList,
    cctvHandoverList,
    accessControlHandoverList,
    fireAlarmHandoverList,
    networkHandoverList,
    accessPointHandoverList,
    publicAddressHandoverList,
    conferenceHandoverList,
  ]);

  const counts = useMemo(() => {
    const waiting = allItems.filter((i) => isWaitingStatus(i.status)).length;
    const pending = allItems.filter((i) => i.status === 'Pending').length;
    const inProgress = allItems.filter((i) => i.status === 'In Progress').length;
    const failed = allItems.filter((i) => i.status === 'Failed').length;
    const passed = allItems.filter((i) => i.status === 'Passed').length;
    return { waiting, pending, inProgress, failed, passed, total: allItems.length };
  }, [allItems]);

  const sourceCounts = useMemo(() => {
    const map: Partial<Record<SourceKey, number>> = {};
    allItems.forEach((item) => {
      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'waiting'
          ? isWaitingStatus(item.status)
          : item.status === statusFilter;
      if (matchesStatus) {
        map[item.source] = (map[item.source] || 0) + 1;
      }
    });
    return map;
  }, [allItems, statusFilter]);

  const availableSources = useMemo(() => {
    return (Object.keys(SOURCE_META) as SourceKey[]).filter((key) => {
      const meta = SOURCE_META[key];
      if (groupFilter !== 'all' && meta.group !== groupFilter) return false;
      return allItems.some((i) => i.source === key);
    });
  }, [allItems, groupFilter]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allItems.filter((item) => {
      if (statusFilter === 'waiting' && !isWaitingStatus(item.status)) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'waiting' &&
        item.status !== statusFilter
      ) {
        return false;
      }
      if (groupFilter !== 'all' && item.group !== groupFilter) return false;
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (q) {
        const hay = `${item.sourceLabel} ${item.title} ${item.subtitle} ${item.identifier} ${item.location} ${item.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, statusFilter, groupFilter, sourceFilter, searchTerm]);

  const visibleSelectedUids = useMemo(() => {
    const visibleSet = new Set(filteredItems.map((i) => i.uid));
    return selectedUids.filter((uid) => visibleSet.has(uid));
  }, [filteredItems, selectedUids]);

  const allVisibleSelected =
    filteredItems.length > 0 && visibleSelectedUids.length === filteredItems.length;

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredItems.map((i) => i.uid));
      setSelectedUids((prev) => prev.filter((uid) => !visibleSet.has(uid)));
    } else {
      const merged = new Set([...selectedUids, ...filteredItems.map((i) => i.uid)]);
      setSelectedUids(Array.from(merged));
    }
  };

  const toggleSelectOne = (uid: string) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSingleStatusChange = (item: UnifiedTestItem, nextStatus: CommissionStatus) => {
    item.applyStatus(nextStatus);
    setSelectedUids((prev) => prev.filter((uid) => uid !== item.uid));
    onRefresh();
  };

  const handleBatchStatusChange = (nextStatus: CommissionStatus) => {
    if (visibleSelectedUids.length === 0) return;
    const selectedSet = new Set(visibleSelectedUids);
    filteredItems.forEach((item) => {
      if (selectedSet.has(item.uid)) {
        item.applyStatus(nextStatus);
      }
    });
    setSelectedUids([]);
    onRefresh();
  };

  const statusTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'waiting', label: 'รอทดสอบทั้งหมด', count: counts.waiting },
    { id: 'Pending', label: 'รอดำเนินการ', count: counts.pending },
    { id: 'In Progress', label: 'กำลังทดสอบ', count: counts.inProgress },
    { id: 'Failed', label: 'ไม่ผ่าน', count: counts.failed },
    { id: 'Passed', label: 'ผ่านแล้ว', count: counts.passed },
    { id: 'all', label: 'ทั้งหมด', count: counts.total },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_-6px_rgba(245,158,11,0.12)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-heading font-semibold text-slate-900">
                ติดตามสถานะทดสอบ & อุปกรณ์ที่ยังรอทดสอบ
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                รวมรายการที่ต้องตรวจสอบจากทุกหมวดหมู่ในโครงการ สามารถอัปเดตสถานะทดสอบได้ทันทีหรือเปิดไปยังตารางต้นทาง
              </p>
            </div>
          </div>

          <div className="text-right tabular-nums shrink-0">
            <div className="text-[11px] font-medium text-slate-400">คงค้างรอทดสอบ</div>
            <div className="text-2xl font-heading font-semibold text-amber-600 font-mono">
              {counts.waiting}
              <span className="text-sm font-normal text-slate-400 ml-1">/ {counts.total}</span>
            </div>
          </div>
        </div>

        {/* 4 Summary Cards (clickable to filter) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <button
            type="button"
            onClick={() => setStatusFilter('waiting')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              statusFilter === 'waiting'
                ? 'bg-amber-50/90 border-amber-400 shadow-xs'
                : 'bg-slate-50/70 border-slate-200/80 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-amber-700">
              <span>รอทดสอบ (Pending / กำลังทำ)</span>
              <Clock className="w-3.5 h-3.5" />
            </div>
            <div className="text-xl font-mono font-semibold text-amber-700 mt-1 tabular-nums">
              {counts.waiting}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('In Progress')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              statusFilter === 'In Progress'
                ? 'bg-blue-50/90 border-blue-400 shadow-xs'
                : 'bg-slate-50/70 border-slate-200/80 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-blue-700">
              <span>กำลังทดสอบ</span>
              <Loader2 className="w-3.5 h-3.5" />
            </div>
            <div className="text-xl font-mono font-semibold text-blue-700 mt-1 tabular-nums">
              {counts.inProgress}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('Failed')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              statusFilter === 'Failed'
                ? 'bg-rose-50/90 border-rose-400 shadow-xs'
                : 'bg-slate-50/70 border-slate-200/80 hover:border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-rose-700">
              <span>ไม่ผ่านทดสอบ</span>
              <XCircle className="w-3.5 h-3.5" />
            </div>
            <div className="text-xl font-mono font-semibold text-rose-700 mt-1 tabular-nums">
              {counts.failed}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('Passed')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              statusFilter === 'Passed'
                ? 'bg-emerald-50/90 border-emerald-400 shadow-xs'
                : 'bg-slate-50/70 border-slate-200/80 hover:border-emerald-300'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-emerald-700">
              <span>ผ่านทดสอบแล้ว</span>
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
            <div className="text-xl font-mono font-semibold text-emerald-700 mt-1 tabular-nums">
              {counts.passed}
            </div>
          </button>
        </div>
      </div>

      {/* Filters & Table Card */}
      <div className="bg-white border border-blue-100/90 rounded-2xl shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)] overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
          {/* Status filter tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Group + Source dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหาชื่ออุปกรณ์, ยี่ห้อ/รุ่น, IP, S/N หรือตำแหน่งติดตั้ง..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 focus:bg-white focus:outline-hidden"
              />
            </div>

            <select
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value as 'all' | ModuleGroup);
                setSourceFilter('all');
              }}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">ทุกกลุ่มรายการ</option>
              <option value="equipment">ทะเบียนอุปกรณ์โครงการ</option>
              <option value="config">ตารางตั้งค่าระบบ (CCTV / NVR / Network ฯลฯ)</option>
              <option value="handover">ตารางส่งมอบงาน (Handover)</option>
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'all' | SourceKey)}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">ทุกหมวดหมู่ระบบ</option>
              {availableSources.map((key) => (
                <option key={key} value={key}>
                  {SOURCE_META[key].label} ({sourceCounts[key] || 0})
                </option>
              ))}
            </select>
          </div>

          {/* Batch update toolbar when rows selected */}
          {visibleSelectedUids.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs">
              <span className="font-semibold text-blue-900 tabular-nums">
                เลือกอยู่ {visibleSelectedUids.length} รายการ — เปลี่ยนสถานะพร้อมกัน:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleBatchStatusChange('Passed')}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium cursor-pointer"
                >
                  ผ่านทดสอบ (Passed)
                </button>
                <button
                  type="button"
                  onClick={() => handleBatchStatusChange('In Progress')}
                  className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-medium cursor-pointer"
                >
                  กำลังทดสอบ
                </button>
                <button
                  type="button"
                  onClick={() => handleBatchStatusChange('Pending')}
                  className="px-2.5 py-1 bg-slate-600 hover:bg-slate-700 text-white rounded-lg font-medium cursor-pointer"
                >
                  รอทดสอบ
                </button>
                <button
                  type="button"
                  onClick={() => handleBatchStatusChange('Failed')}
                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-medium cursor-pointer"
                >
                  ไม่ผ่าน
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-3 text-center w-10">
                  <button
                    type="button"
                    onClick={toggleSelectAllVisible}
                    className="text-slate-500 hover:text-blue-600 cursor-pointer inline-flex items-center justify-center"
                    title="เลือกทั้งหมดในหน้านี้"
                  >
                    {allVisibleSelected ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-2 text-center w-10">#</th>
                <th className="py-3 px-3 whitespace-nowrap">หมวดหมู่ระบบ</th>
                <th className="py-3 px-3">อุปกรณ์ / รายการ</th>
                <th className="py-3 px-3 whitespace-nowrap">IP / S/N / รหัส</th>
                <th className="py-3 px-3">ตำแหน่งติดตั้ง</th>
                <th className="py-3 px-3 whitespace-nowrap">สถานะทดสอบ</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">เปิดตาราง</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                      <div className="text-sm font-medium text-slate-600">
                        {statusFilter === 'waiting'
                          ? 'ไม่มีอุปกรณ์ที่รอทดสอบตามเงื่อนไขที่เลือก'
                          : 'ไม่พบรายการที่ตรงกับตัวกรอง'}
                      </div>
                      <div className="text-xs text-slate-400">
                        ลองเปลี่ยนตัวกรองสถานะ หมวดหมู่ระบบ หรือคำค้นหา
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const meta = SOURCE_META[item.source];
                  const Icon = meta.icon;
                  const isSelected = visibleSelectedUids.includes(item.uid);
                  return (
                    <tr
                      key={item.uid}
                      className={`hover:bg-blue-50/35 transition-colors align-middle ${
                        isSelected ? 'bg-blue-50/50' : 'bg-white'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(item.uid)}
                          className="text-slate-400 hover:text-blue-600 cursor-pointer inline-flex items-center justify-center"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[11px] font-medium ${meta.badgeClass}`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{item.sourceLabel}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 min-w-[190px]">
                        <div className="font-semibold text-slate-900">{item.title}</div>
                        {item.subtitle && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.subtitle}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap tabular-nums">
                        {item.identifier}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 min-w-[140px]">
                        {item.location}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            handleSingleStatusChange(item, e.target.value as CommissionStatus)
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold focus:outline-hidden cursor-pointer ${STATUS_SELECT_CLASS[item.status]}`}
                        >
                          <option value="Pending">{STATUS_LABELS.Pending}</option>
                          <option value="In Progress">{STATUS_LABELS['In Progress']}</option>
                          <option value="Passed">{STATUS_LABELS.Passed}</option>
                          <option value="Failed">{STATUS_LABELS.Failed}</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onNavigateTab(item.tab)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 transition-colors cursor-pointer"
                        >
                          <span>เปิดดู</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

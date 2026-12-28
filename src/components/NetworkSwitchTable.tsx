import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  NetworkSwitchItem,
  NetworkSwitchPort,
  CommissionStatus,
  SerialNumberItem,
  SwitchPortType,
  SwitchPoeType,
  SwitchPortVlanMode,
  SwitchPortStatus,
  SWITCH_PORT_TYPES,
  SWITCH_POE_TYPES,
  SWITCH_VLAN_MODES,
  SWITCH_PORT_STATUSES,
  SWITCH_PORT_COUNT_PRESETS,
} from '../types';
import { StorageService, resizeSwitchPorts } from '../services/storageService';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Download,
  Printer,
  Network,
  Server,
  Upload,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Cable,
  Zap,
  Layers,
  Power,
  SlidersHorizontal,
  Check,
  ArrowDownToLine,
  Eye,
} from 'lucide-react';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface NetworkSwitchTableProps {
  projectId: string;
  switchList: NetworkSwitchItem[];
  onRefresh: () => void;
}

type PortFilterMode = 'ALL' | 'ON' | 'OFF' | 'CONNECTED' | 'POE' | 'TRUNK';

export const NetworkSwitchTable: React.FC<NetworkSwitchTableProps> = ({
  projectId,
  switchList: switches = [],
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CommissionStatus>('ALL');
  const [selectedSwitchId, setSelectedSwitchId] = useState<string>(() => switches[0]?.id || '');

  // Modals & confirmations
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NetworkSwitchItem | null>(null);
  const [isPdfExportOpen, setIsPdfExportOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewImagesSwitch, setPreviewImagesSwitch] = useState<NetworkSwitchItem | null>(null);

  // Inline port table state
  const [portSearch, setPortSearch] = useState('');
  const [portFilter, setPortFilter] = useState<PortFilterMode>('ALL');
  const [customPortCountInput, setCustomPortCountInput] = useState<string>('24');
  const [pendingShrinkCount, setPendingShrinkCount] = useState<number | null>(null);
  const [showBulkFill, setShowBulkFill] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Bulk fill state
  const [bulkFrom, setBulkFrom] = useState<number>(1);
  const [bulkTo, setBulkTo] = useState<number>(8);
  const [bulkPortType, setBulkPortType] = useState<SwitchPortType | 'KEEP'>('KEEP');
  const [bulkPoeType, setBulkPoeType] = useState<SwitchPoeType | 'KEEP'>('KEEP');
  const [bulkDevicePrefix, setBulkDevicePrefix] = useState<string>('');
  const [bulkVid, setBulkVid] = useState<string>('');
  const [bulkVlanMode, setBulkVlanMode] = useState<SwitchPortVlanMode | 'KEEP'>('KEEP');
  const [bulkPortStatus, setBulkPortStatus] = useState<SwitchPortStatus | 'KEEP'>('KEEP');

  const portSectionRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showSavedFeedback = (message: string) => {
    setSaveToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSaveToast(null);
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Ensure selectedSwitchId stays valid when switches change
  const activeSwitch = useMemo(() => {
    if (switches.length === 0) return null;
    return switches.find((s) => s.id === selectedSwitchId) || switches[0];
  }, [switches, selectedSwitchId]);

  useEffect(() => {
    if (activeSwitch) {
      if (activeSwitch.id !== selectedSwitchId) {
        setSelectedSwitchId(activeSwitch.id);
      }
      const count = activeSwitch.totalPorts || activeSwitch.ports?.length || 24;
      setCustomPortCountInput(String(count));
      setBulkFrom(1);
      setBulkTo(Math.min(8, count));
      setPendingShrinkCount(null);
    }
  }, [activeSwitch?.id, activeSwitch?.totalPorts]);

  const filteredSwitches = useMemo(() => {
    return switches.filter((sw) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        sw.switchName.toLowerCase().includes(q) ||
        sw.brand.toLowerCase().includes(q) ||
        sw.model.toLowerCase().includes(q) ||
        sw.serialNumber.toLowerCase().includes(q) ||
        sw.ipAddress.toLowerCase().includes(q) ||
        sw.location.toLowerCase().includes(q) ||
        (sw.description || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || sw.handoverStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [switches, searchTerm, statusFilter]);

  // Aggregate KPI metrics across all project switches
  const projectStats = useMemo(() => {
    let totalPorts = 0;
    let onPorts = 0;
    let connectedPorts = 0;
    let poePorts = 0;
    switches.forEach((sw) => {
      const ports = sw.ports || [];
      totalPorts += sw.totalPorts || ports.length;
      ports.forEach((p) => {
        if (p.portStatus === 'ON') onPorts++;
        if ((p.connectedDevice || '').trim()) connectedPorts++;
        if (p.poeType === 'POE .AF' || p.poeType === 'POE .AT') poePorts++;
      });
    });
    return {
      totalSwitches: switches.length,
      totalPorts,
      onPorts,
      connectedPorts,
      poePorts,
      passedSwitches: switches.filter((s) => s.handoverStatus === 'Passed').length,
      pendingSwitches: switches.filter((s) => s.handoverStatus === 'Pending').length,
      failedSwitches: switches.filter((s) => s.handoverStatus === 'Failed').length,
    };
  }, [switches]);

  // Active switch port stats and filtered list
  const activePorts: NetworkSwitchPort[] = useMemo(() => {
    if (!activeSwitch) return [];
    const target = activeSwitch.totalPorts || activeSwitch.ports?.length || 24;
    return resizeSwitchPorts(activeSwitch.ports, target, activeSwitch.id);
  }, [activeSwitch]);

  const activePortStats = useMemo(() => {
    return {
      total: activePorts.length,
      on: activePorts.filter((p) => p.portStatus === 'ON').length,
      off: activePorts.filter((p) => p.portStatus !== 'ON').length,
      connected: activePorts.filter((p) => (p.connectedDevice || '').trim().length > 0).length,
      poe: activePorts.filter((p) => p.poeType === 'POE .AF' || p.poeType === 'POE .AT').length,
      trunk: activePorts.filter((p) => p.vlanMode === 'TRUNK').length,
    };
  }, [activePorts]);

  const filteredActivePorts = useMemo(() => {
    const q = portSearch.trim().toLowerCase();
    return activePorts
      .map((port, index) => ({ port, index }))
      .filter(({ port }) => {
        if (portFilter === 'ON' && port.portStatus !== 'ON') return false;
        if (portFilter === 'OFF' && port.portStatus === 'ON') return false;
        if (portFilter === 'CONNECTED' && !(port.connectedDevice || '').trim()) return false;
        if (portFilter === 'POE' && port.poeType !== 'POE .AF' && port.poeType !== 'POE .AT') return false;
        if (portFilter === 'TRUNK' && port.vlanMode !== 'TRUNK') return false;

        if (!q) return true;
        return (
          port.portNumber.toLowerCase().includes(q) ||
          (port.portType || '').toLowerCase().includes(q) ||
          (port.poeType || '').toLowerCase().includes(q) ||
          (port.connectedDevice || '').toLowerCase().includes(q) ||
          (port.vid || '').toLowerCase().includes(q) ||
          (port.vlanMode || '').toLowerCase().includes(q) ||
          (port.portStatus || '').toLowerCase().includes(q)
        );
      });
  }, [activePorts, portFilter, portSearch]);

  // Persist helper for active switch
  const persistSwitchUpdate = (updated: NetworkSwitchItem, toastMsg?: string) => {
    StorageService.saveNetworkSwitch(updated);
    onRefresh();
    if (toastMsg) {
      showSavedFeedback(toastMsg);
    }
  };

  // Update a single port field directly inline
  const handlePortFieldChange = <K extends keyof NetworkSwitchPort>(
    portIndex: number,
    field: K,
    value: NetworkSwitchPort[K]
  ) => {
    if (!activeSwitch) return;
    const nextPorts = activePorts.map((p, idx) => {
      if (idx !== portIndex) return p;
      const updatedPort: NetworkSwitchPort = { ...p, [field]: value };
      // Smart convenience: if user enters a connected device on a brand-new OFF port, keep manual choice untouched unless they change it; keep clean & predictable
      return updatedPort;
    });
    persistSwitchUpdate(
      {
        ...activeSwitch,
        totalPorts: nextPorts.length,
        ports: nextPorts,
      },
      `บันทึก ${nextPorts[portIndex].portNumber} แล้ว`
    );
  };

  // Resize switch port count (from selector or custom input)
  const applyPortCountChange = (targetSwitch: NetworkSwitchItem, newCountRaw: number, forceShrink = false) => {
    const newCount = Math.max(1, Math.min(96, Math.round(newCountRaw) || 24));
    const currentCount = targetSwitch.totalPorts || targetSwitch.ports?.length || 24;
    if (newCount === currentCount) return;

    const currentPorts = resizeSwitchPorts(targetSwitch.ports, currentCount, targetSwitch.id);
    if (!forceShrink && newCount < currentCount) {
      const removedWithData = currentPorts
        .slice(newCount)
        .filter((p) => (p.connectedDevice || '').trim().length > 0 || p.portStatus === 'ON');
      if (removedWithData.length > 0 && targetSwitch.id === activeSwitch?.id) {
        setPendingShrinkCount(newCount);
        return;
      }
    }

    const resized = resizeSwitchPorts(currentPorts, newCount, targetSwitch.id);
    setPendingShrinkCount(null);
    setCustomPortCountInput(String(newCount));
    persistSwitchUpdate(
      {
        ...targetSwitch,
        totalPorts: newCount,
        ports: resized,
      },
      `ปรับจำนวนช่องสัญญาณเป็น ${newCount} ช่องแล้ว`
    );
  };

  // Apply bulk fill across a port range
  const handleApplyBulkFill = () => {
    if (!activeSwitch) return;
    const startIdx = Math.max(0, Math.min(activePorts.length - 1, bulkFrom - 1));
    const endIdx = Math.max(startIdx, Math.min(activePorts.length - 1, bulkTo - 1));

    let counter = 1;
    const nextPorts = activePorts.map((p, idx) => {
      if (idx < startIdx || idx > endIdx) return p;
      const updated: NetworkSwitchPort = { ...p };
      if (bulkPortType !== 'KEEP') updated.portType = bulkPortType;
      if (bulkPoeType !== 'KEEP') updated.poeType = bulkPoeType;
      if (bulkDevicePrefix.trim()) {
        updated.connectedDevice = `${bulkDevicePrefix.trim()}${String(counter).padStart(2, '0')}`;
      }
      if (bulkVid.trim()) updated.vid = bulkVid.trim();
      if (bulkVlanMode !== 'KEEP') updated.vlanMode = bulkVlanMode;
      if (bulkPortStatus !== 'KEEP') updated.portStatus = bulkPortStatus;
      counter++;
      return updated;
    });

    persistSwitchUpdate(
      {
        ...activeSwitch,
        totalPorts: nextPorts.length,
        ports: nextPorts,
      },
      `ตั้งค่าช่องสัญญาณ Port ${startIdx + 1}–${endIdx + 1} พร้อมกันแล้ว`
    );
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: NetworkSwitchItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleDeleteSwitch = (id: string) => {
    StorageService.deleteNetworkSwitch(id);
    setConfirmDeleteId(null);
    if (selectedSwitchId === id) {
      const remaining = switches.filter((s) => s.id !== id);
      setSelectedSwitchId(remaining[0]?.id || '');
    }
    onRefresh();
  };

  const handleSelectSwitchAndScroll = (id: string) => {
    setSelectedSwitchId(id);
    setPendingShrinkCount(null);
    window.setTimeout(() => {
      portSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // CSV Exports
  const handleExportSwitchesCSV = () => {
    const headers = [
      'ชื่อ Switch',
      'ยี่ห้อ',
      'รุ่น',
      'Serial Number',
      'IP Address',
      'ตำแหน่งติดตั้ง / ตู้ Rack',
      'จำนวนช่องสัญญาณ',
      'เปิดใช้งาน (ON)',
      'อุปกรณ์ที่เชื่อมต่อ',
      'สถานะตรวจรับ',
      'ผู้ตรวจรับ',
      'วันที่ตรวจรับ',
      'หมายเหตุ',
    ];
    const rows = filteredSwitches.map((sw) => {
      const ports = sw.ports || [];
      return [
        sw.switchName,
        sw.brand,
        sw.model,
        sw.serialNumber,
        sw.ipAddress,
        sw.location,
        sw.totalPorts || ports.length,
        ports.filter((p) => p.portStatus === 'ON').length,
        ports.filter((p) => (p.connectedDevice || '').trim()).length,
        sw.handoverStatus,
        sw.inspectedBy || '',
        sw.inspectionDate || '',
        sw.notes || '',
      ];
    });
    StorageService.exportTableToCSV('Network_Switches_Summary', headers, rows);
  };

  const handleExportSingleSwitchPortsCSV = (sw: NetworkSwitchItem) => {
    const headers = [
      'ชื่อ Switch',
      'IP Address',
      '1. หมายเลขช่องสัญญาณ',
      '2. ประเภทช่องสัญญาณ',
      '3. ประเภท POE',
      '4. อุปกรณ์ที่เชื่อมต่อ',
      '5. หมายเลข VID',
      '6. สถานะ Port VLAN',
      '7. สถานะช่องสัญญาณ',
    ];
    const ports = resizeSwitchPorts(sw.ports, sw.totalPorts || sw.ports?.length || 24, sw.id);
    const rows = ports.map((p) => [
      sw.switchName,
      sw.ipAddress,
      p.portNumber,
      p.portType || 'RJ45',
      p.poeType || 'Non POE',
      p.connectedDevice || '',
      p.vid || '',
      p.vlanMode || 'ACCESS',
      p.portStatus || 'OFF',
    ]);
    StorageService.exportTableToCSV(`Switch_Ports_${sw.switchName.replace(/\s+/g, '_')}`, headers, rows);
  };

  const handleExportAllPortsCSV = () => {
    const headers = [
      'ชื่อ Switch',
      'IP Address',
      'จำนวนช่องทั้งหมด',
      '1. หมายเลขช่องสัญญาณ',
      '2. ประเภทช่องสัญญาณ',
      '3. ประเภท POE',
      '4. อุปกรณ์ที่เชื่อมต่อ',
      '5. หมายเลข VID',
      '6. สถานะ Port VLAN',
      '7. สถานะช่องสัญญาณ',
    ];
    const rows: (string | number | boolean)[][] = [];
    filteredSwitches.forEach((sw) => {
      const count = sw.totalPorts || sw.ports?.length || 24;
      const ports = resizeSwitchPorts(sw.ports, count, sw.id);
      ports.forEach((p) => {
        rows.push([
          sw.switchName,
          sw.ipAddress,
          count,
          p.portNumber,
          p.portType || 'RJ45',
          p.poeType || 'Non POE',
          p.connectedDevice || '',
          p.vid || '',
          p.vlanMode || 'ACCESS',
          p.portStatus || 'OFF',
        ]);
      });
    });
    StorageService.exportTableToCSV('Network_Switch_All_Ports', headers, rows);
  };

  // PDF Columns for Switch Summary Table
  const pdfColumns: ColumnDef<NetworkSwitchItem>[] = [
    {
      header: 'ชื่อ Switch / IP',
      accessor: (sw) => (
        <div>
          <div className="font-bold text-slate-900">{sw.switchName}</div>
          <div className="text-[10px] font-mono text-indigo-700">{sw.ipAddress}</div>
        </div>
      ),
    },
    {
      header: 'ยี่ห้อ / รุ่น / S/N',
      accessor: (sw) => (
        <div>
          <div className="font-semibold text-slate-800">
            {sw.brand} {sw.model}
          </div>
          <div className="text-[10px] font-mono text-slate-500">S/N: {sw.serialNumber || '-'}</div>
        </div>
      ),
    },
    {
      header: 'ตำแหน่งติดตั้ง / ตู้ Rack',
      accessor: (sw) => sw.location || '-',
    },
    {
      header: 'จำนวนช่องสัญญาณ',
      accessor: (sw) => {
        const ports = sw.ports || [];
        const total = sw.totalPorts || ports.length;
        const onCount = ports.filter((p) => p.portStatus === 'ON').length;
        const connCount = ports.filter((p) => (p.connectedDevice || '').trim()).length;
        return (
          <div className="text-center font-mono">
            <div className="font-bold text-slate-900">{total} ช่อง</div>
            <div className="text-[10px] text-slate-600">
              ON {onCount} | ต่อ {connCount}
            </div>
          </div>
        );
      },
      className: 'text-center',
    },
    {
      header: 'สถานะตรวจรับ',
      accessor: (sw) => (
        <span
          className={`font-bold ${
            sw.handoverStatus === 'Passed'
              ? 'text-emerald-700'
              : sw.handoverStatus === 'Failed'
                ? 'text-rose-700'
                : 'text-amber-700'
          }`}
        >
          {sw.handoverStatus}
        </span>
      ),
      className: 'text-center',
    },
  ];

  const getPortTypeSelectStyle = (type?: SwitchPortType) => {
    switch (type) {
      case 'SFP+':
        return 'bg-violet-50 border-violet-200 text-violet-800 font-semibold';
      case 'SFP':
        return 'bg-sky-50 border-sky-200 text-sky-800 font-semibold';
      case 'SFP COMBO':
        return 'bg-teal-50 border-teal-200 text-teal-800 font-semibold';
      default:
        return 'bg-white border-slate-200 text-slate-800 font-medium';
    }
  };

  const getPoeSelectStyle = (poe?: SwitchPoeType) => {
    switch (poe) {
      case 'POE .AT':
        return 'bg-amber-50 border-amber-300 text-amber-900 font-semibold';
      case 'POE .AF':
        return 'bg-orange-50 border-orange-200 text-orange-800 font-semibold';
      default:
        return 'bg-slate-50 border-slate-200 text-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner (Vibrant Light Indigo-Blue-Teal Theme) */}
      <div className="bg-white rounded-2xl border border-indigo-100 shadow-xs overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-blue-500 to-teal-500" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Network className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                การตั้งค่า Network Switch และตารางช่องสัญญาณ
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                จัดการรายการ Switch เลือกจำนวนช่องสัญญาณ (5–96 พอร์ต) และกำหนดรายละเอียดอุปกรณ์ที่เชื่อมต่อแต่ละช่องครบทั้ง 7 หัวข้อ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportSwitchesCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>CSV (Switch)</span>
            </button>
            <button
              type="button"
              onClick={handleExportAllPortsCSV}
              className="px-3.5 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5 text-teal-600" />
              <span>CSV (ทุกช่องสัญญาณ)</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPdfExportOpen(true)}
              className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              <span>ส่งออก PDF</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่ม Switch ใหม่</span>
            </button>
          </div>
        </div>

        {/* Clean KPI Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-100 divide-y lg:divide-y-0 divide-x divide-slate-100 bg-slate-50/50">
          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-100/80 text-indigo-600 flex items-center justify-center shrink-0">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">อุปกรณ์ Switch</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {projectStats.totalSwitches} <span className="text-xs font-medium text-slate-500">เครื่อง</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-100/80 text-sky-600 flex items-center justify-center shrink-0">
              <Cable className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">ช่องสัญญาณทั้งหมด</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {projectStats.totalPorts} <span className="text-xs font-medium text-slate-500">ช่อง</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
              <Power className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">เปิดใช้งาน (ON) / เชื่อมต่อ</div>
              <div className="text-lg font-bold text-emerald-700 tabular-nums">
                {projectStats.onPorts}
                <span className="text-xs font-medium text-slate-500 ml-1">
                  / ต่อ {projectStats.connectedPorts} อุปกรณ์
                </span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100/80 text-amber-600 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">ช่องจ่ายไฟ POE (.AF / .AT)</div>
              <div className="text-lg font-bold text-amber-700 tabular-nums">
                {projectStats.poePorts} <span className="text-xs font-medium text-slate-500">ช่อง</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: Switch Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              รายการอุปกรณ์ Network Switch ในโครงการ ({filteredSwitches.length})
            </h3>
            <p className="text-xs text-slate-500">
              คลิกที่แถวของ Switch เพื่อเปิดแก้ไขรายละเอียดช่องสัญญาณแต่ละช่องในตารางด้านล่าง
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหาชื่อ Switch, IP, รุ่น, S/N..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | CommissionStatus)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="ALL">ทุกสถานะ</option>
              <option value="Passed">Passed</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">ชื่อ Switch / IP Address</th>
                <th className="py-3 px-4">ยี่ห้อ / รุ่น / S/N</th>
                <th className="py-3 px-4">ตำแหน่งติดตั้ง / ตู้ Rack</th>
                <th className="py-3 px-4 text-center">จำนวนช่องสัญญาณ</th>
                <th className="py-3 px-4">การใช้งานพอร์ต</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredSwitches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    <Network className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-medium text-slate-700">ยังไม่มีรายการ Network Switch</div>
                    <p className="text-xs text-slate-400 mt-1">
                      กดปุ่ม &ldquo;เพิ่ม Switch ใหม่&rdquo; เพื่อเริ่มต้นตั้งค่าช่องสัญญาณ
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSwitches.map((sw) => {
                  const isSelected = activeSwitch?.id === sw.id;
                  const total = sw.totalPorts || sw.ports?.length || 24;
                  const ports = sw.ports || [];
                  const onCount = ports.filter((p) => p.portStatus === 'ON').length;
                  const connCount = ports.filter((p) => (p.connectedDevice || '').trim()).length;
                  const usagePct = total > 0 ? Math.round((onCount / total) * 100) : 0;

                  return (
                    <tr
                      key={sw.id}
                      onClick={() => setSelectedSwitchId(sw.id)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/70 hover:bg-indigo-50'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-2 h-8 rounded-full shrink-0 ${
                              isSelected ? 'bg-indigo-600' : 'bg-slate-200'
                            }`}
                          />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{sw.switchName}</span>
                              {isSelected && (
                                <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded">
                                  กำลังตั้งค่า
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-indigo-600 mt-0.5">
                              {sw.ipAddress || '-'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">
                          {sw.brand} {sw.model}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                          S/N: {sw.serialNumber || '-'}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-700">
                        <div className="font-medium">{sw.location || '-'}</div>
                        {sw.description && (
                          <div className="text-[11px] text-slate-400 truncate max-w-[220px]">
                            {sw.description}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={SWITCH_PORT_COUNT_PRESETS.includes(total) ? total : 'CUSTOM'}
                          onChange={(e) => {
                            if (e.target.value !== 'CUSTOM') {
                              applyPortCountChange(sw, Number(e.target.value));
                            }
                          }}
                          className="px-2.5 py-1 text-xs font-bold font-mono text-indigo-800 bg-indigo-50/80 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
                          title="เลือกจำนวนช่องสัญญาณของ Switch"
                        >
                          {!SWITCH_PORT_COUNT_PRESETS.includes(total) && (
                            <option value="CUSTOM">{total} ช่อง</option>
                          )}
                          {SWITCH_PORT_COUNT_PRESETS.map((preset) => (
                            <option key={preset} value={preset}>
                              {preset} ช่อง
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4">
                        <div className="w-36">
                          <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                            <span className="font-semibold text-emerald-700">ON {onCount}/{total}</span>
                            <span className="text-slate-500">ต่อ {connCount}</span>
                          </div>
                          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-teal-500 rounded-full transition-all"
                              style={{ width: `${usagePct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            sw.handoverStatus === 'Passed'
                              ? 'text-emerald-700'
                              : sw.handoverStatus === 'Failed'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {sw.handoverStatus === 'Passed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {sw.handoverStatus === 'Pending' && <Clock className="w-3.5 h-3.5" />}
                          {sw.handoverStatus === 'Failed' && <AlertTriangle className="w-3.5 h-3.5" />}
                          <span>{sw.handoverStatus}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSelectSwitchAndScroll(sw.id)}
                            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                            title="ตั้งค่าช่องสัญญาณแต่ละช่อง"
                          >
                            ช่องสัญญาณ
                          </button>
                          {(sw.installationImage || sw.rackImage) && (
                            <button
                              type="button"
                              onClick={() => setPreviewImagesSwitch(sw)}
                              className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                              title="ดูรูปถ่าย Switch / ตู้ Rack"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(sw)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="แก้ไขข้อมูล Switch"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === sw.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteSwitch(sw.id)}
                                className="text-[10px] font-bold text-rose-700 hover:text-rose-900 px-1 cursor-pointer"
                              >
                                ยืนยันลบ
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[10px] text-slate-500 hover:text-slate-700 px-1 cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(sw.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="ลบ Switch"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: Detailed 7-Column Switch Port Configuration Table */}
      {activeSwitch && (
        <div
          ref={portSectionRef}
          className="bg-white rounded-2xl border border-indigo-200/80 shadow-xs overflow-hidden scroll-mt-6"
        >
          {/* Active Switch Toolbar */}
          <div className="px-5 py-4 bg-gradient-to-r from-indigo-50/90 via-sky-50/70 to-teal-50/70 border-b border-indigo-100">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Cable className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wide">
                      ตารางรายละเอียดช่องสัญญาณแต่ละช่อง (Port Mapping)
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <select
                        value={activeSwitch.id}
                        onChange={(e) => setSelectedSwitchId(e.target.value)}
                        className="text-sm font-bold text-slate-900 bg-white border border-indigo-200 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
                      >
                        {switches.map((sw) => (
                          <option key={sw.id} value={sw.id}>
                            {sw.switchName} ({sw.totalPorts || sw.ports?.length || 24} ช่อง)
                          </option>
                        ))}
                      </select>
                      <span className="text-xs font-mono text-indigo-700">
                        IP: {activeSwitch.ipAddress || '-'}
                      </span>
                      <span className="text-xs text-slate-500">
                        • {activeSwitch.brand} {activeSwitch.model}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Port Count Selector & Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-indigo-200 rounded-xl px-3 py-1.5 shadow-2xs">
                  <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                    ขนาด Switch:
                  </span>
                  <select
                    value={
                      SWITCH_PORT_COUNT_PRESETS.includes(activePorts.length)
                        ? activePorts.length
                        : 'CUSTOM'
                    }
                    onChange={(e) => {
                      if (e.target.value !== 'CUSTOM') {
                        applyPortCountChange(activeSwitch, Number(e.target.value));
                      }
                    }}
                    className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-1 focus:outline-none cursor-pointer"
                  >
                    {!SWITCH_PORT_COUNT_PRESETS.includes(activePorts.length) && (
                      <option value="CUSTOM">กำหนดเอง ({activePorts.length} ช่อง)</option>
                    )}
                    {SWITCH_PORT_COUNT_PRESETS.map((n) => (
                      <option key={n} value={n}>
                        {n} ช่องสัญญาณ
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] text-slate-400">หรือ</span>
                  <input
                    type="number"
                    min={1}
                    max={96}
                    value={customPortCountInput}
                    onChange={(e) => setCustomPortCountInput(e.target.value)}
                    className="w-14 px-2 py-1 text-xs font-mono font-bold text-center border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    title="กำหนดจำนวนช่องสัญญาณเอง (1-96)"
                  />
                  <button
                    type="button"
                    onClick={() => applyPortCountChange(activeSwitch, Number(customPortCountInput))}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    ปรับจำนวนช่อง
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowBulkFill((prev) => !prev)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                    showBulkFill
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>กรอกหลายช่องพร้อมกัน</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportSingleSwitchPortsCSV(activeSwitch)}
                  className="px-3 py-2 bg-white hover:bg-teal-50 text-teal-800 border border-teal-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-teal-600" />
                  <span>CSV Switch นี้</span>
                </button>
              </div>
            </div>

            {/* Shrink confirmation banner (no window.confirm) */}
            {pendingShrinkCount !== null && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-amber-900 font-medium">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    การลดจำนวนช่องจาก {activePorts.length} เหลือ {pendingShrinkCount} ช่อง จะลบข้อมูลช่องที่ {pendingShrinkCount + 1}–{activePorts.length} ที่มีอุปกรณ์เชื่อมต่ออยู่ ยืนยันหรือไม่?
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => applyPortCountChange(activeSwitch, pendingShrinkCount, true)}
                    className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg cursor-pointer"
                  >
                    ยืนยันลดเป็น {pendingShrinkCount} ช่อง
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingShrinkCount(null);
                      setCustomPortCountInput(String(activePorts.length));
                    }}
                    className="px-3 py-1 bg-white border border-slate-300 text-slate-700 font-semibold rounded-lg cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}

            {/* Collapsible Bulk Fill Panel */}
            {showBulkFill && (
              <div className="mt-3 p-4 bg-white border border-indigo-200 rounded-xl shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-600" />
                    <span>ตั้งค่าหลายช่องสัญญาณพร้อมกัน (Bulk Port Fill)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBulkFill(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">จากช่องที่</label>
                    <input
                      type="number"
                      min={1}
                      max={activePorts.length}
                      value={bulkFrom}
                      onChange={(e) => setBulkFrom(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">ถึงช่องที่</label>
                    <input
                      type="number"
                      min={1}
                      max={activePorts.length}
                      value={bulkTo}
                      onChange={(e) => setBulkTo(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">ประเภทช่อง</label>
                    <select
                      value={bulkPortType}
                      onChange={(e) => setBulkPortType(e.target.value as SwitchPortType | 'KEEP')}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="KEEP">คงค่าเดิม</option>
                      {SWITCH_PORT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">ประเภท POE</label>
                    <select
                      value={bulkPoeType}
                      onChange={(e) => setBulkPoeType(e.target.value as SwitchPoeType | 'KEEP')}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="KEEP">คงค่าเดิม</option>
                      {SWITCH_POE_TYPES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      คำนำหน้าอุปกรณ์
                    </label>
                    <input
                      type="text"
                      value={bulkDevicePrefix}
                      onChange={(e) => setBulkDevicePrefix(e.target.value)}
                      placeholder="เช่น CCTV-FL1-"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">หมายเลข VID</label>
                    <input
                      type="text"
                      value={bulkVid}
                      onChange={(e) => setBulkVid(e.target.value)}
                      placeholder="เช่น 10"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Port VLAN</label>
                    <select
                      value={bulkVlanMode}
                      onChange={(e) => setBulkVlanMode(e.target.value as SwitchPortVlanMode | 'KEEP')}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="KEEP">คงค่าเดิม</option>
                      {SWITCH_VLAN_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">สถานะช่อง</label>
                    <select
                      value={bulkPortStatus}
                      onChange={(e) => setBulkPortStatus(e.target.value as SwitchPortStatus | 'KEEP')}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="KEEP">คงค่าเดิม</option>
                      {SWITCH_PORT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleApplyBulkFill}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    นำไปใช้กับ Port {bulkFrom}–{bulkTo}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Filter & Search Bar for Ports */}
          <div className="px-5 py-3 bg-white border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: `ทั้งหมด (${activePortStats.total})` },
                  { id: 'ON', label: `ON (${activePortStats.on})` },
                  { id: 'OFF', label: `OFF (${activePortStats.off})` },
                  { id: 'CONNECTED', label: `เชื่อมต่อแล้ว (${activePortStats.connected})` },
                  { id: 'POE', label: `POE (${activePortStats.poe})` },
                  { id: 'TRUNK', label: `TRUNK (${activePortStats.trunk})` },
                ] as { id: PortFilterMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPortFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    portFilter === tab.id
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {saveToast && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                  <Check className="w-3.5 h-3.5" />
                  <span>{saveToast}</span>
                </span>
              )}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={portSearch}
                  onChange={(e) => setPortSearch(e.target.value)}
                  placeholder="ค้นหาช่อง, อุปกรณ์ที่เชื่อมต่อ, VID..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 w-64"
                />
              </div>
            </div>
          </div>

          {/* The 7-Column Switch Port Mapping Table */}
          <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-3 w-32">1. หมายเลขช่องสัญญาณ</th>
                  <th className="py-3 px-3 w-36">2. ประเภทช่องสัญญาณ</th>
                  <th className="py-3 px-3 w-32">3. ประเภท POE</th>
                  <th className="py-3 px-3">4. อุปกรณ์ที่เชื่อมต่อ</th>
                  <th className="py-3 px-3 w-32">5. หมายเลข VID</th>
                  <th className="py-3 px-3 w-40 text-center">6. สถานะ Port VLAN</th>
                  <th className="py-3 px-3 w-32 text-center">7. สถานะช่องสัญญาณ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredActivePorts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      ไม่พบช่องสัญญาณที่ตรงกับตัวกรอง
                    </td>
                  </tr>
                ) : (
                  filteredActivePorts.map(({ port, index }) => {
                    const isOn = port.portStatus === 'ON';
                    const isTrunk = port.vlanMode === 'TRUNK';
                    return (
                      <tr
                        key={port.id || `${activeSwitch.id}-row-${index}`}
                        className={`transition-colors ${
                          isOn ? 'bg-white hover:bg-indigo-50/30' : 'bg-slate-50/40 hover:bg-slate-100/60'
                        }`}
                      >
                        {/* 1. หมายเลขช่องสัญญาณ */}
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={port.portNumber}
                            onChange={(e) =>
                              handlePortFieldChange(index, 'portNumber', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                          />
                        </td>

                        {/* 2. ประเภทช่องสัญญาณ (RJ45, SFP, SFP+, SFP COMBO) */}
                        <td className="py-2 px-3">
                          <select
                            value={port.portType || 'RJ45'}
                            onChange={(e) =>
                              handlePortFieldChange(
                                index,
                                'portType',
                                e.target.value as SwitchPortType
                              )
                            }
                            className={`w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer ${getPortTypeSelectStyle(
                              port.portType
                            )}`}
                          >
                            {SWITCH_PORT_TYPES.map((typeOption) => (
                              <option key={typeOption} value={typeOption}>
                                {typeOption}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* 3. ประเภท POE (POE .AF, POE .AT, Non POE) */}
                        <td className="py-2 px-3">
                          <select
                            value={port.poeType || 'Non POE'}
                            onChange={(e) =>
                              handlePortFieldChange(
                                index,
                                'poeType',
                                e.target.value as SwitchPoeType
                              )
                            }
                            className={`w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer ${getPoeSelectStyle(
                              port.poeType
                            )}`}
                          >
                            {SWITCH_POE_TYPES.map((poeOption) => (
                              <option key={poeOption} value={poeOption}>
                                {poeOption}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* 4. ช่องแสดงรายการอุปกรณ์ที่เชื่อมต่อ */}
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={port.connectedDevice || ''}
                            onChange={(e) =>
                              handlePortFieldChange(index, 'connectedDevice', e.target.value)
                            }
                            placeholder="ระบุอุปกรณ์ที่เชื่อมต่อ (เช่น CCTV-01, AP-FL2, NVR-01...)"
                            className={`w-full px-3 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 ${
                              (port.connectedDevice || '').trim()
                                ? 'bg-white border-slate-300 text-slate-900 font-medium'
                                : 'bg-slate-50/70 border-slate-200 text-slate-500'
                            }`}
                          />
                        </td>

                        {/* 5. แสดงหมายเลข VID */}
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={port.vid || ''}
                            onChange={(e) => handlePortFieldChange(index, 'vid', e.target.value)}
                            placeholder="10"
                            className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold text-indigo-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                          />
                        </td>

                        {/* 6. แสดงสถานะ Port VLAN (ACCESS / TRUNK) */}
                        <td className="py-2 px-3 text-center">
                          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                            {SWITCH_VLAN_MODES.map((mode) => {
                              const active = (port.vlanMode || 'ACCESS') === mode;
                              return (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => handlePortFieldChange(index, 'vlanMode', mode)}
                                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                                    active
                                      ? isTrunk
                                        ? 'bg-violet-600 text-white shadow-2xs'
                                        : 'bg-sky-600 text-white shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  {mode}
                                </button>
                              );
                            })}
                          </div>
                        </td>

                        {/* 7. สถานะช่องสัญญาณ (ON / OFF) */}
                        <td className="py-2 px-3 text-center">
                          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                            {SWITCH_PORT_STATUSES.map((st) => {
                              const active = (port.portStatus || 'OFF') === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handlePortFieldChange(index, 'portStatus', st)}
                                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                                    active
                                      ? st === 'ON'
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : 'bg-slate-600 text-white shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  {st}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Switch Modal */}
      {isModalOpen && (
        <SwitchFormModal
          projectId={projectId}
          item={editingItem}
          onClose={() => {
            setIsModalOpen(false);
            setEditingItem(null);
          }}
          onSaved={(saved) => {
            setIsModalOpen(false);
            setEditingItem(null);
            setSelectedSwitchId(saved.id);
            onRefresh();
            showSavedFeedback(`บันทึก Switch ${saved.switchName} (${saved.totalPorts} ช่อง) แล้ว`);
          }}
        />
      )}

      {/* Image Preview Modal */}
      {previewImagesSwitch && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImagesSwitch(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  ภาพถ่ายการติดตั้ง — {previewImagesSwitch.switchName}
                </h3>
                <p className="text-xs text-slate-500">{previewImagesSwitch.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewImagesSwitch(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  1. ภาพถ่ายอุปกรณ์ Switch
                </div>
                {previewImagesSwitch.installationImage ? (
                  <img
                    src={previewImagesSwitch.installationImage}
                    alt="Switch Installation"
                    className="w-full h-56 object-cover rounded-xl border border-slate-200"
                  />
                ) : (
                  <div className="w-full h-56 bg-slate-50 border border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400">
                    ไม่มีภาพถ่าย
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  2. ภาพถ่ายตู้ Rack และการจัดสาย
                </div>
                {previewImagesSwitch.rackImage ? (
                  <img
                    src={previewImagesSwitch.rackImage}
                    alt="Rack Cabling"
                    className="w-full h-56 object-cover rounded-xl border border-slate-200"
                  />
                ) : (
                  <div className="w-full h-56 bg-slate-50 border border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400">
                    ไม่มีภาพถ่าย
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF Export Modal with Full 7-Column Port Mapping Tables */}
      <TablePdfExportModal<NetworkSwitchItem>
        isOpen={isPdfExportOpen}
        onClose={() => setIsPdfExportOpen(false)}
        title="รายงานการตั้งค่า Network Switch และรายละเอียดช่องสัญญาณแต่ละช่อง"
        subtitle="Network Switch Configuration & 7-Column Port Mapping Report"
        projectId={projectId}
        columns={pdfColumns}
        data={filteredSwitches}
        summaryStats={{
          total: projectStats.totalSwitches,
          passed: projectStats.passedSwitches,
          pending: projectStats.pendingSwitches,
          failed: projectStats.failedSwitches,
        }}
      >
        {/* Detailed 7-Column Port Mapping Tables per Switch */}
        <div className="mt-6 space-y-6">
          <h4 className="text-xs font-extrabold text-slate-900 uppercase border-b border-slate-300 pb-1.5">
            ภาคผนวก: รายละเอียดช่องสัญญาณแต่ละช่องของ Network Switch (Port Mapping Table)
          </h4>
          {filteredSwitches.map((sw) => {
            const count = sw.totalPorts || sw.ports?.length || 24;
            const ports = resizeSwitchPorts(sw.ports, count, sw.id);
            const onCount = ports.filter((p) => p.portStatus === 'ON').length;
            const connCount = ports.filter((p) => (p.connectedDevice || '').trim()).length;

            return (
              <div
                key={`pdf-sw-${sw.id}`}
                className="border border-slate-300 rounded-md overflow-hidden print:overflow-visible"
              >
                <div className="bg-slate-100 px-3 py-2 print:py-1.5 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[11px] print-keep-with-next">
                  <div className="font-bold text-slate-900">
                    {sw.switchName} ({sw.brand} {sw.model}) — IP: {sw.ipAddress || '-'} |{' '}
                    {sw.location || '-'}
                  </div>
                  <div className="font-mono text-[10px] text-slate-700">
                    ทั้งหมด {count} ช่อง | ON {onCount} | เชื่อมต่อ {connCount}
                  </div>
                </div>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-200/80 border-b border-slate-300 text-slate-900 font-bold">
                      <th className="p-1.5 border-r border-slate-300 w-20 text-center">
                        หมายเลขช่อง
                      </th>
                      <th className="p-1.5 border-r border-slate-300 w-24 text-center">
                        ประเภทช่อง
                      </th>
                      <th className="p-1.5 border-r border-slate-300 w-20 text-center">
                        ประเภท POE
                      </th>
                      <th className="p-1.5 border-r border-slate-300">อุปกรณ์ที่เชื่อมต่อ</th>
                      <th className="p-1.5 border-r border-slate-300 w-20 text-center">VID</th>
                      <th className="p-1.5 border-r border-slate-300 w-20 text-center">
                        Port VLAN
                      </th>
                      <th className="p-1.5 w-16 text-center">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ports.map((p, idx) => (
                      <tr
                        key={p.id || idx}
                        className="border-b border-slate-200 last:border-b-0"
                      >
                        <td className="p-1.5 border-r border-slate-200 text-center font-mono font-bold text-slate-900 bg-slate-50">
                          {p.portNumber}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-mono">
                          {p.portType || 'RJ45'}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-semibold">
                          {p.poeType || 'Non POE'}
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          {(p.connectedDevice || '').trim() ? (
                            <span className="font-medium text-slate-900">{p.connectedDevice}</span>
                          ) : (
                            <span className="text-slate-400 italic">ว่าง</span>
                          )}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-mono">
                          {p.vid || '-'}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-bold">
                          {p.vlanMode || 'ACCESS'}
                        </td>
                        <td className="p-1.5 text-center font-bold">
                          <span
                            className={
                              p.portStatus === 'ON' ? 'text-emerald-700' : 'text-slate-400'
                            }
                          >
                            {p.portStatus || 'OFF'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </TablePdfExportModal>
    </div>
  );
};

// =========================================================================
// Add / Edit Network Switch Modal
// =========================================================================
interface SwitchFormModalProps {
  projectId: string;
  item: NetworkSwitchItem | null;
  onClose: () => void;
  onSaved: (saved: NetworkSwitchItem) => void;
}

const SwitchFormModal: React.FC<SwitchFormModalProps> = ({
  projectId,
  item,
  onClose,
  onSaved,
}) => {
  const [switchName, setSwitchName] = useState(item?.switchName || '');
  const [brand, setBrand] = useState(item?.brand || '');
  const [model, setModel] = useState(item?.model || '');
  const [serialNumber, setSerialNumber] = useState(item?.serialNumber || '');
  const [ipAddress, setIpAddress] = useState(item?.ipAddress || '');
  const [location, setLocation] = useState(item?.location || '');
  const [description, setDescription] = useState(item?.description || '');
  const [totalPorts, setTotalPorts] = useState<number>(
    item?.totalPorts || item?.ports?.length || 24
  );
  const [handoverStatus, setHandoverStatus] = useState<CommissionStatus>(
    item?.handoverStatus || 'Pending'
  );
  const [inspectedBy, setInspectedBy] = useState(item?.inspectedBy || '');
  const [inspectionDate, setInspectionDate] = useState(
    item?.inspectionDate || new Date().toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState(item?.notes || '');
  const [installationImage, setInstallationImage] = useState<string | undefined>(
    item?.installationImage
  );
  const [rackImage, setRackImage] = useState<string | undefined>(item?.rackImage);
  const [formError, setFormError] = useState<string | null>(null);

  const availableSerials: SerialNumberItem[] = useMemo(() => {
    return StorageService.getSerialNumbers(projectId).filter(
      (sn) => sn.status === 'Available' || sn.serialNumber === item?.serialNumber
    );
  }, [projectId, item?.serialNumber]);

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string | undefined) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = typeof event.target?.result === 'string' ? event.target.result : '';
      if (!rawDataUrl) return;
      const img = new Image();
      img.onload = () => {
        try {
          const MAX_WIDTH = 1280;
          const MAX_HEIGHT = 720;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            setter(canvas.toDataURL('image/jpeg', 0.82));
          } else {
            setter(rawDataUrl);
          }
        } catch {
          setter(rawDataUrl);
        }
      };
      img.onerror = () => {
        setter(rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!switchName.trim()) {
      setFormError('กรุณาระบุชื่อ Switch');
      return;
    }

    const safePortCount = Math.max(1, Math.min(96, Math.round(Number(totalPorts)) || 24));
    const switchId =
      item?.id || `sw-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const normalizedPorts = resizeSwitchPorts(item?.ports, safePortCount, switchId);

    const payload: NetworkSwitchItem = {
      id: switchId,
      projectId,
      switchName: switchName.trim(),
      brand: brand.trim(),
      model: model.trim(),
      serialNumber: serialNumber.trim(),
      ipAddress: ipAddress.trim(),
      location: location.trim(),
      description: description.trim(),
      totalPorts: safePortCount,
      ports: normalizedPorts,
      installationImage,
      rackImage,
      handoverStatus,
      inspectedBy: inspectedBy.trim(),
      inspectionDate,
      notes: notes.trim(),
    };

    StorageService.saveNetworkSwitch(payload);
    if (serialNumber.trim()) {
      StorageService.assignSerialToEquipment(
        projectId,
        serialNumber.trim(),
        switchId,
        payload.switchName
      );
    }
    onSaved(payload);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl my-auto overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50 to-sky-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Network className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {item ? 'แก้ไขข้อมูล Network Switch' : 'เพิ่ม Network Switch ใหม่'}
              </h3>
              <p className="text-xs text-slate-500">
                กำหนดรายละเอียดอุปกรณ์และเลือกจำนวนช่องสัญญาณ (1–96 ช่อง)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">
          {formError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
              {formError}
            </div>
          )}

          {/* Switch Port Count Highlight Selector */}
          <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-xl">
            <label className="block text-xs font-bold text-indigo-900 mb-2">
              จำนวนช่องสัญญาณของ Switch (เลือกจำนวน Port) *
            </label>
            <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
              {SWITCH_PORT_COUNT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTotalPorts(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer ${
                    totalPorts === preset
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-indigo-200 hover:bg-indigo-100/70'
                  }`}
                >
                  {preset} ช่อง
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-600">หรือระบุจำนวนช่องเอง (1–96):</span>
              <input
                type="number"
                min={1}
                max={96}
                value={totalPorts}
                onChange={(e) => setTotalPorts(Number(e.target.value))}
                className="w-20 px-2.5 py-1 bg-white border border-indigo-300 rounded-lg font-mono font-bold text-center text-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <span className="text-[11px] text-slate-500">ช่องสัญญาณ</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ชื่อ Switch *</label>
              <input
                type="text"
                required
                value={switchName}
                onChange={(e) => {
                  setSwitchName(e.target.value);
                  setFormError(null);
                }}
                placeholder="เช่น SW-CORE-01, SW-FL02-POE"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">IP Address บริหารจัดการ</label>
              <input
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="เช่น 192.168.10.2"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">ยี่ห้อ (Brand)</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="เช่น Cisco, Aruba, Ruijie, Hikvision"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">รุ่น (Model)</label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="เช่น CBS350-24P-4G, RG-NBS3100-24GT4SFP-P"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Serial Number (S/N)</label>
              <input
                type="text"
                list="switch-serial-pool"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="ระบุหรือเลือกจากคลัง S/N"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
              {availableSerials.length > 0 && (
                <datalist id="switch-serial-pool">
                  {availableSerials.map((sn) => (
                    <option key={sn.id} value={sn.serialNumber}>
                      {sn.brand} {sn.model}
                    </option>
                  ))}
                </datalist>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">ตำแหน่งติดตั้ง / ตู้ Rack</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="เช่น Server Room Rack A (U10)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">รายละเอียดเพิ่มเติม</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="เช่น Core Switch หลักเชื่อมระบบ CCTV และ Wi-Fi"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">สถานะตรวจรับ</label>
              <select
                value={handoverStatus}
                onChange={(e) => setHandoverStatus(e.target.value as CommissionStatus)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              >
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="Passed">Passed (ผ่านการตรวจสอบ)</option>
                <option value="Failed">Failed (ต้องแก้ไข)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ผู้ตรวจสอบ / วิศวกร</label>
              <input
                type="text"
                value={inspectedBy}
                onChange={(e) => setInspectedBy(e.target.value)}
                placeholder="ชื่อผู้ตรวจสอบ"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">วันที่ตรวจสอบ</label>
              <input
                type="date"
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Photo Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-700">รูปอุปกรณ์ Switch</span>
                {installationImage && (
                  <button
                    type="button"
                    onClick={() => setInstallationImage(undefined)}
                    className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                  >
                    ลบรูป
                  </button>
                )}
              </div>
              {installationImage ? (
                <img
                  src={installationImage}
                  alt="Switch"
                  className="w-full h-28 object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <label className="flex flex-col items-center justify-center h-28 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-white transition-colors">
                  <Upload className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] text-slate-500">อัปโหลดรูปภาพ</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, setInstallationImage)}
                  />
                </label>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-700">รูปตำแหน่งตู้ Rack / สายสัญญาณ</span>
                {rackImage && (
                  <button
                    type="button"
                    onClick={() => setRackImage(undefined)}
                    className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                  >
                    ลบรูป
                  </button>
                )}
              </div>
              {rackImage ? (
                <img
                  src={rackImage}
                  alt="Rack"
                  className="w-full h-28 object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <label className="flex flex-col items-center justify-center h-28 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-white transition-colors">
                  <Upload className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] text-slate-500">อัปโหลดรูปภาพ</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, setRackImage)}
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">หมายเหตุ</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="หมายเหตุการตั้งค่าเพิ่มเติม..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              {item ? 'บันทึกการแก้ไข' : 'สร้าง Switch และเปิดตารางช่องสัญญาณ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

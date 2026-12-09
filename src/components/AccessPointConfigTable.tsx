import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  Printer,
  Wifi,
  Signal,
  Zap,
  CheckCircle2,
  Clock,
  AlertTriangle,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  AccessPointConfig,
  AccessPointSsidEntry,
  CommissionStatus,
  SerialNumberItem,
} from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface AccessPointConfigTableProps {
  projectId: string;
  apList: AccessPointConfig[];
  onRefresh: () => void;
}

const FREQUENCY_BANDS = [
  'Wi-Fi 6 (2.4/5 GHz)',
  'Wi-Fi 6E (2.4/5/6 GHz)',
  'Wi-Fi 7 (Tri-Band)',
  'Dual-Band 2.4/5 GHz (Wi-Fi 5)',
];

const POE_TYPES = [
  'POE .AT (802.3at)',
  'POE .AF (802.3af)',
  'POE++ (.bt)',
  'DC Adapter',
];

const STATUS_LABELS: Record<CommissionStatus, string> = {
  Passed: 'ผ่านทดสอบ',
  'In Progress': 'กำลังตั้งค่า',
  Pending: 'รอดำเนินการ',
  Failed: 'ไม่ผ่าน',
};

const STATUS_TEXT_CLASS: Record<CommissionStatus, string> = {
  Passed: 'text-emerald-700',
  'In Progress': 'text-amber-600',
  Pending: 'text-slate-500',
  Failed: 'text-rose-600',
};

const createEmptySsid = (): AccessPointSsidEntry => ({
  id: `ssid-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
  ssidName: '',
  password: '',
  vlanId: '',
});

const getSsidEntries = (item: Pick<AccessPointConfig, 'ssids' | 'ssidList'>): AccessPointSsidEntry[] => {
  if (Array.isArray(item.ssids) && item.ssids.length > 0) {
    return item.ssids;
  }
  if (item.ssidList && item.ssidList.trim()) {
    return item.ssidList
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((ssidName, idx) => ({
        id: `legacy-${idx}`,
        ssidName,
        password: '',
      }));
  }
  return [];
};

const formatSsidsForCsv = (item: AccessPointConfig): string => {
  const entries = getSsidEntries(item);
  if (entries.length === 0) return '-';
  return entries
    .map((s) => {
      const passPart = s.password ? `Pass: ${s.password}` : 'Open';
      const vlanPart = s.vlanId ? ` · ${s.vlanId}` : '';
      return `${s.ssidName} (${passPart}${vlanPart})`;
    })
    .join(' | ');
};

export const AccessPointConfigTable: React.FC<AccessPointConfigTableProps> = ({
  projectId,
  apList = [],
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CommissionStatus>('ALL');
  const [includeSignalInReport, setIncludeSignalInReport] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AccessPointConfig | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState<Partial<AccessPointConfig>>({
    apName: '',
    brandModel: '',
    serialNumber: '',
    macAddress: '',
    ipAddress: '',
    vlanManagement: '',
    ssidList: '',
    ssids: [createEmptySsid()],
    frequencyBand: 'Wi-Fi 6 (2.4/5 GHz)',
    channelPower: '',
    connectedSwitchPort: '',
    poeType: 'POE .AT (802.3at)',
    signalTestResult: '',
    showSignalInReport: true,
    location: '',
    commissionStatus: 'Pending',
    testedBy: '',
    testedDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const availableSerials: SerialNumberItem[] = useMemo(() => {
    return StorageService.getSerialNumbers(projectId).filter(
      (sn) => sn.status === 'Available' || sn.serialNumber === editingItem?.serialNumber
    );
  }, [projectId, editingItem?.serialNumber, isModalOpen]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return apList.filter((item) => {
      const entries = getSsidEntries(item);
      const ssidMatch = entries.some(
        (s) =>
          s.ssidName.toLowerCase().includes(q) ||
          s.password.toLowerCase().includes(q) ||
          (s.vlanId || '').toLowerCase().includes(q)
      );
      const matchesSearch =
        !q ||
        (item.apName || '').toLowerCase().includes(q) ||
        item.brandModel.toLowerCase().includes(q) ||
        item.serialNumber.toLowerCase().includes(q) ||
        item.macAddress.toLowerCase().includes(q) ||
        item.ipAddress.toLowerCase().includes(q) ||
        ssidMatch ||
        item.connectedSwitchPort.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || item.commissionStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [apList, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const passed = apList.filter((i) => i.commissionStatus === 'Passed').length;
    const pending = apList.filter(
      (i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress'
    ).length;
    const failed = apList.filter((i) => i.commissionStatus === 'Failed').length;
    const poePowered = apList.filter((i) => (i.poeType || '').toUpperCase().includes('POE')).length;
    const uniqueSsids = new Set(
      apList
        .flatMap((i) => getSsidEntries(i).map((s) => s.ssidName.trim()))
        .filter(Boolean)
    ).size;
    return { total: apList.length, passed, pending, failed, poePowered, uniqueSsids };
  }, [apList]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormError('');
    setForm({
      apName: `AP-FL01-${String(apList.length + 1).padStart(2, '0')}`,
      brandModel: '',
      serialNumber: '',
      macAddress: '',
      ipAddress: '',
      vlanManagement: 'VLAN 10 (Mgmt) / VLAN 30, 35',
      ssidList: '',
      ssids: [
        {
          id: `ssid-${Date.now()}-1`,
          ssidName: 'CORP-WIFI',
          password: '',
          vlanId: 'VLAN 30',
        },
      ],
      frequencyBand: 'Wi-Fi 6 (2.4/5 GHz)',
      channelPower: 'Auto Channel · Auto Tx',
      connectedSwitchPort: '',
      poeType: 'POE .AT (802.3at)',
      signalTestResult: '',
      showSignalInReport: true,
      location: '',
      commissionStatus: 'Pending',
      testedBy: '',
      testedDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: AccessPointConfig) => {
    setEditingItem(item);
    setFormError('');
    const existingSsids = getSsidEntries(item);
    setForm({
      ...item,
      apName: item.apName || item.apCode || '',
      ssids:
        existingSsids.length > 0
          ? existingSsids.map((s) => ({ ...s }))
          : [createEmptySsid()],
      showSignalInReport: item.showSignalInReport !== false,
    });
    setIsModalOpen(true);
  };

  const handleAddSsidRow = () => {
    setForm((prev) => ({
      ...prev,
      ssids: [...(prev.ssids || []), createEmptySsid()],
    }));
  };

  const handleUpdateSsidRow = (
    id: string,
    field: 'ssidName' | 'password' | 'vlanId',
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      ssids: (prev.ssids || []).map((row) =>
        row.id === id ? { ...row, [field]: value } : row
      ),
    }));
  };

  const handleRemoveSsidRow = (id: string) => {
    setForm((prev) => {
      const next = (prev.ssids || []).filter((row) => row.id !== id);
      return {
        ...prev,
        ssids: next.length > 0 ? next : [createEmptySsid()],
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.apName?.trim()) {
      setFormError('กรุณาระบุชื่ออุปกรณ์ (Hostname)');
      return;
    }

    const cleanedSsids: AccessPointSsidEntry[] = (form.ssids || [])
      .map((row) => ({
        id: row.id || `ssid-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        ssidName: row.ssidName.trim(),
        password: row.password.trim(),
        vlanId: row.vlanId?.trim() || '',
      }))
      .filter((row) => row.ssidName.length > 0);

    const apId =
      editingItem?.id || `ap-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const payload: AccessPointConfig = {
      id: apId,
      projectId,
      apName: form.apName.trim(),
      brandModel: form.brandModel?.trim() || '',
      serialNumber: form.serialNumber?.trim() || '',
      macAddress: form.macAddress?.trim() || '',
      ipAddress: form.ipAddress?.trim() || '',
      vlanManagement: form.vlanManagement?.trim() || '',
      ssidList: cleanedSsids.map((s) => s.ssidName).join(', '),
      ssids: cleanedSsids,
      frequencyBand: form.frequencyBand || 'Wi-Fi 6 (2.4/5 GHz)',
      channelPower: form.channelPower?.trim() || '',
      connectedSwitchPort: form.connectedSwitchPort?.trim() || '',
      poeType: form.poeType || 'POE .AT (802.3at)',
      signalTestResult: form.signalTestResult?.trim() || '',
      showSignalInReport: form.showSignalInReport !== false,
      location: form.location?.trim() || '',
      commissionStatus: form.commissionStatus || 'Pending',
      testedBy: form.testedBy?.trim() || '',
      testedDate: form.testedDate || new Date().toISOString().split('T')[0],
      notes: form.notes?.trim() || '',
    };

    StorageService.saveAccessPoint(payload);
    if (payload.serialNumber) {
      StorageService.assignSerialToEquipment(projectId, payload.serialNumber, apId, payload.apName);
    }
    setIsModalOpen(false);
    setEditingItem(null);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    StorageService.deleteAccessPoint(id);
    setPendingDeleteId(null);
    onRefresh();
  };

  const anySignalVisibleInReport =
    includeSignalInReport &&
    filteredItems.some((item) => item.showSignalInReport !== false && Boolean(item.signalTestResult));

  const handleExportCSV = () => {
    const headers = [
      'ชื่ออุปกรณ์ (Hostname)',
      'ยี่ห้อ / รุ่น',
      'Serial Number',
      'MAC Address',
      'IP Address',
      'VLAN Mgmt / SSID',
      'Wi-Fi SSID & Password',
      'ย่านความถี่ / มาตรฐาน',
      'ช่องสัญญาณ & กำลังส่ง',
      'Switch / Port ที่เชื่อมต่อ',
      'ประเภท POE',
      ...(includeSignalInReport ? ['ผลวัดสัญญาณ / Speedtest'] : []),
      'ตำแหน่งติดตั้ง',
      'สถานะทดสอบ',
      'ผู้ทดสอบ',
      'วันที่ทดสอบ',
      'หมายเหตุ',
    ];
    const rows = filteredItems.map((i) => [
      i.apName || i.apCode || '',
      i.brandModel,
      i.serialNumber,
      i.macAddress,
      i.ipAddress,
      i.vlanManagement,
      formatSsidsForCsv(i),
      i.frequencyBand,
      i.channelPower,
      i.connectedSwitchPort,
      i.poeType,
      ...(includeSignalInReport
        ? [i.showSignalInReport !== false ? i.signalTestResult : '']
        : []),
      i.location,
      STATUS_LABELS[i.commissionStatus],
      i.testedBy || '',
      i.testedDate || '',
      i.notes || '',
    ]);
    StorageService.exportTableToCSV('Access_Point_Config', headers, rows);
  };

  const pdfColumns: ColumnDef<AccessPointConfig>[] = useMemo(() => {
    const cols: ColumnDef<AccessPointConfig>[] = [
      {
        header: 'ชื่ออุปกรณ์ (Hostname)',
        accessor: (i) => (
          <div>
            <div className="font-mono font-bold text-slate-900">{i.apName || i.apCode || '-'}</div>
            <div className="text-[10px] text-slate-500">{i.brandModel || '-'}</div>
          </div>
        ),
      },
      {
        header: 'S/N / MAC / IP & Port',
        accessor: (i) => (
          <div className="font-mono">
            <div className="font-bold text-indigo-800">{i.ipAddress || '-'}</div>
            <div className="text-[9px] text-slate-600">
              S/N: {i.serialNumber || '-'} · MAC: {i.macAddress || '-'}
            </div>
            <div className="text-[9px] text-slate-500">
              {i.connectedSwitchPort || '-'} · {i.poeType}
            </div>
          </div>
        ),
      },
      {
        header: 'Wi-Fi SSID & Password',
        accessor: (i) => {
          const entries = getSsidEntries(i);
          return (
            <div className="space-y-1">
              {entries.length === 0 ? (
                <div className="text-slate-400">-</div>
              ) : (
                entries.map((s) => (
                  <div key={s.id} className="leading-tight">
                    <span className="font-bold text-slate-900">{s.ssidName}</span>
                    {s.vlanId && (
                      <span className="text-[9px] text-slate-500 ml-1">({s.vlanId})</span>
                    )}
                    <div className="text-[9px] font-mono text-indigo-700">
                      Pass: {s.password || 'Open'}
                    </div>
                  </div>
                ))
              )}
              <div className="text-[9px] text-slate-500 pt-0.5">
                {i.frequencyBand} · {i.channelPower || '-'}
              </div>
            </div>
          );
        },
      },
      {
        header: anySignalVisibleInReport ? 'ผลวัดสัญญาณ / ตำแหน่งติดตั้ง' : 'ตำแหน่งติดตั้ง',
        accessor: (i) => (
          <div>
            {includeSignalInReport && i.showSignalInReport !== false && i.signalTestResult && (
              <div className="font-mono font-semibold text-teal-700 mb-0.5">
                {i.signalTestResult}
              </div>
            )}
            <div className="text-[10px] text-slate-700">{i.location || '-'}</div>
          </div>
        ),
      },
      {
        header: 'สถานะ',
        accessor: (i) => (
          <span className={`font-bold ${STATUS_TEXT_CLASS[i.commissionStatus]}`}>
            {STATUS_LABELS[i.commissionStatus]}
          </span>
        ),
        className: 'text-center',
      },
    ];
    return cols;
  }, [includeSignalInReport, anySignalVisibleInReport]);

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="bg-white rounded-2xl border border-sky-100 shadow-xs overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Wifi className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                การตั้งค่าอุปกรณ์ Access Point (ระบบเครือข่ายไร้สาย Wi-Fi)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                จัดการ Hostname, IP Address, MAC, หลาย Wi-Fi SSID พร้อมรหัสผ่าน, VLAN, ช่องสัญญาณ RF, พอร์ต Switch POE และผลวัดสัญญาณ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIncludeSignalInReport((prev) => !prev)}
              className={`px-3 py-2 border rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                includeSignalInReport
                  ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100/70'
                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
              }`}
              title="กำหนดว่าจะแสดงช่องผลวัดสัญญาณ RSSI / Speedtest ในรายงาน PDF และ CSV หรือไม่"
            >
              {includeSignalInReport ? (
                <Eye className="w-3.5 h-3.5 text-teal-600" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>
                {includeSignalInReport
                  ? 'รายงาน: แสดงผลวัดสัญญาณ'
                  : 'รายงาน: ซ่อนผลวัดสัญญาณ'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>ส่งออก CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPdfModalOpen(true)}
              className="px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-sky-600" />
              <span>ส่งออก PDF</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่ม Access Point</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-100 divide-y lg:divide-y-0 divide-x divide-slate-100 bg-slate-50/50">
          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-100/80 text-sky-600 flex items-center justify-center shrink-0">
              <Wifi className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">Access Point ทั้งหมด</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {stats.total} <span className="text-xs font-medium text-slate-500">ตัว</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">ผ่านทดสอบสัญญาณ</div>
              <div className="text-lg font-bold text-emerald-700 tabular-nums">
                {stats.passed}{' '}
                <span className="text-xs font-medium text-slate-500">/ {stats.total}</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-100/80 text-indigo-600 flex items-center justify-center shrink-0">
              <Signal className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">SSID ที่กระจายสัญญาณ</div>
              <div className="text-lg font-bold text-indigo-700 tabular-nums">
                {stats.uniqueSsids}{' '}
                <span className="text-xs font-medium text-slate-500">เครือข่าย</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100/80 text-amber-600 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">จ่ายไฟผ่าน POE</div>
              <div className="text-lg font-bold text-amber-700 tabular-nums">
                {stats.poePowered} <span className="text-xs font-medium text-slate-500">ตัว</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Config Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'Passed', 'In Progress', 'Pending', 'Failed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {st === 'ALL' ? `ทั้งหมด (${apList.length})` : STATUS_LABELS[st]}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหา Hostname, IP, MAC, SSID, Switch..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1080px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">ชื่ออุปกรณ์ (Hostname)</th>
                <th className="py-3 px-4">ยี่ห้อ / รุ่น / S/N & MAC</th>
                <th className="py-3 px-4">IP Address / Switch Port & POE</th>
                <th className="py-3 px-4">Wi-Fi SSID & Password</th>
                <th className="py-3 px-4">ผลวัดสัญญาณ & ตำแหน่งติดตั้ง</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    <Wifi className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-medium text-slate-700">ยังไม่มีรายการอุปกรณ์ Access Point</div>
                    <p className="text-xs text-slate-400 mt-1">
                      กดปุ่ม &ldquo;เพิ่ม Access Point&rdquo; เพื่อเริ่มบันทึกการตั้งค่าระบบ Wi-Fi
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const ssidEntries = getSsidEntries(item);
                  const showSignalForRow =
                    includeSignalInReport && item.showSignalInReport !== false;
                  return (
                    <tr key={item.id} className="hover:bg-sky-50/30 transition-colors align-top">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-sky-900">
                          {item.apName || item.apCode || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {item.frequencyBand}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {item.channelPower || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{item.brandModel || '-'}</div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          S/N: {item.serialNumber || '-'}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          MAC: {item.macAddress || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-indigo-700">
                          {item.ipAddress || '-'}
                        </div>
                        <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                          {item.connectedSwitchPort || '-'} · {item.poeType}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {item.vlanManagement || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {ssidEntries.length === 0 ? (
                          <span className="text-slate-400">-</span>
                        ) : (
                          <div className="space-y-1.5">
                            {ssidEntries.map((s) => (
                              <div
                                key={s.id}
                                className="bg-slate-50/90 border border-slate-200/80 rounded-lg px-2.5 py-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-slate-900">{s.ssidName}</span>
                                  {s.vlanId && (
                                    <span className="text-[10px] font-mono text-slate-500">
                                      {s.vlanId}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 mt-0.5 text-[11px] font-mono text-indigo-700">
                                  <KeyRound className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>{s.password ? s.password : 'Open (ไม่มีรหัสผ่าน)'}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-teal-700">
                          {item.signalTestResult || '-'}
                        </div>
                        {!showSignalForRow && item.signalTestResult && (
                          <div className="inline-flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                            <EyeOff className="w-3 h-3" />
                            <span>ซ่อนในรายงาน</span>
                          </div>
                        )}
                        <div className="text-[11px] text-slate-600 mt-1">{item.location || '-'}</div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${STATUS_TEXT_CLASS[item.commissionStatus]}`}
                        >
                          {item.commissionStatus === 'Passed' && (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {(item.commissionStatus === 'In Progress' ||
                            item.commissionStatus === 'Pending') && <Clock className="w-3.5 h-3.5" />}
                          {item.commissionStatus === 'Failed' && (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          <span>{STATUS_LABELS[item.commissionStatus]}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg cursor-pointer"
                            title="แก้ไข"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {pendingDeleteId === item.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                className="text-[10px] font-bold text-rose-700 px-1 cursor-pointer"
                              >
                                ยืนยันลบ
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="text-[10px] text-slate-500 px-1 cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(item.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="ลบ"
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingItem
            ? `แก้ไขการตั้งค่า Access Point — ${editingItem.apName || editingItem.apCode}`
            : 'เพิ่มอุปกรณ์ Access Point (Wi-Fi)'
        }
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
              {formError}
            </div>
          )}

          {/* Row 1: Hostname * & Brand/Model (ยกเลิกรหัส AP ใช้ Hostname แทน) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                ชื่ออุปกรณ์ (Hostname) *
              </label>
              <input
                type="text"
                required
                value={form.apName || ''}
                onChange={(e) => setForm({ ...form, apName: e.target.value })}
                placeholder="เช่น AP-LOBBY-MAIN-01"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ยี่ห้อ / รุ่น</label>
              <input
                type="text"
                value={form.brandModel || ''}
                onChange={(e) => setForm({ ...form, brandModel: e.target.value })}
                placeholder="เช่น Aruba AP-635, Ruijie RAP2260"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Serial Number (S/N)
              </label>
              <input
                type="text"
                list="ap-serial-pool"
                value={form.serialNumber || ''}
                onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                placeholder="ระบุหรือเลือกจากคลัง S/N"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
              {availableSerials.length > 0 && (
                <datalist id="ap-serial-pool">
                  {availableSerials.map((sn) => (
                    <option key={sn.id} value={sn.serialNumber}>
                      {sn.brand} {sn.model}
                    </option>
                  ))}
                </datalist>
              )}
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">MAC Address</label>
              <input
                type="text"
                value={form.macAddress || ''}
                onChange={(e) => setForm({ ...form, macAddress: e.target.value })}
                placeholder="เช่น 94:B4:0F:C1:22:10"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                IP Address บริหารจัดการ
              </label>
              <input
                type="text"
                value={form.ipAddress || ''}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="เช่น 192.168.10.51"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          {/* Multi-SSID with Password Builder */}
          <div className="border border-sky-200/80 bg-sky-50/40 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="block font-semibold text-slate-800">
                  Wi-Fi SSID ที่กระจายสัญญาณ & รหัสผ่าน (รองรับหลาย SSID)
                </label>
                <p className="text-[11px] text-slate-500">
                  เพิ่มชื่อเครือข่าย Wi-Fi และรหัสผ่านของแต่ละ SSID ที่เปิดใช้งานบนอุปกรณ์นี้
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddSsidRow}
                className="px-3 py-1.5 bg-white hover:bg-sky-100 text-sky-700 border border-sky-300 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่ม SSID</span>
              </button>
            </div>

            <div className="space-y-2">
              {(form.ssids || []).map((row, idx) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white border border-slate-200/90 rounded-lg p-2"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                      ชื่อ SSID #{idx + 1}
                    </label>
                    <input
                      type="text"
                      value={row.ssidName}
                      onChange={(e) => handleUpdateSsidRow(row.id, 'ssidName', e.target.value)}
                      placeholder="เช่น CORP-WIFI"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                      Password / รหัสผ่าน
                    </label>
                    <input
                      type="text"
                      value={row.password}
                      onChange={(e) => handleUpdateSsidRow(row.id, 'password', e.target.value)}
                      placeholder="ระบุรหัสผ่าน (เว้นว่างหากเป็น Open Wi-Fi)"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                      VLAN
                    </label>
                    <input
                      type="text"
                      value={row.vlanId || ''}
                      onChange={(e) => handleUpdateSsidRow(row.id, 'vlanId', e.target.value)}
                      placeholder="VLAN 30"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs font-mono"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end pt-3 sm:pt-4">
                    <button
                      type="button"
                      onClick={() => handleRemoveSsidRow(row.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      title="ลบ SSID นี้"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                VLAN Mgmt / SSID VLAN
              </label>
              <input
                type="text"
                value={form.vlanManagement || ''}
                onChange={(e) => setForm({ ...form, vlanManagement: e.target.value })}
                placeholder="เช่น VLAN 10 (Mgmt) / VLAN 30, 35"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                มาตรฐาน / ย่านความถี่
              </label>
              <select
                value={form.frequencyBand || 'Wi-Fi 6 (2.4/5 GHz)'}
                onChange={(e) => setForm({ ...form, frequencyBand: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {FREQUENCY_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                เชื่อมต่อ Switch / Port
              </label>
              <input
                type="text"
                value={form.connectedSwitchPort || ''}
                onChange={(e) => setForm({ ...form, connectedSwitchPort: e.target.value })}
                placeholder="เช่น SW-FL01-POE / Port 17"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">แหล่งจ่ายไฟ POE</label>
              <select
                value={form.poeType || 'POE .AT (802.3at)'}
                onChange={(e) => setForm({ ...form, poeType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {POE_TYPES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                ช่องสัญญาณ & กำลังส่ง
              </label>
              <input
                type="text"
                value={form.channelPower || ''}
                onChange={(e) => setForm({ ...form, channelPower: e.target.value })}
                placeholder="เช่น CH 1 / CH 36 · Auto Tx"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="font-semibold text-slate-700">
                  ผลวัดสัญญาณ RSSI / Speedtest
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-teal-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.showSignalInReport !== false}
                    onChange={(e) => setForm({ ...form, showSignalInReport: e.target.checked })}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span>แสดงในรายงาน</span>
                </label>
              </div>
              <input
                type="text"
                value={form.signalTestResult || ''}
                onChange={(e) => setForm({ ...form, signalTestResult: e.target.value })}
                placeholder="เช่น -51 dBm · DL 540 / UL 490 Mbps"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
              {form.showSignalInReport === false && (
                <p className="text-[10px] text-slate-400 mt-1">
                  ผลวัดสัญญาณของอุปกรณ์นี้จะถูกซ่อนไว้เมื่อส่งออกรายงาน PDF / CSV
                </p>
              )}
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ตำแหน่งติดตั้ง</label>
              <input
                type="text"
                value={form.location || ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="เช่น ฝ้าเพดานโถงล็อบบี้ ชั้น 1"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">สถานะการทดสอบ</label>
              <select
                value={form.commissionStatus || 'Pending'}
                onChange={(e) =>
                  setForm({ ...form, commissionStatus: e.target.value as CommissionStatus })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Pending">รอดำเนินการ (Pending)</option>
                <option value="In Progress">กำลังตั้งค่า (In Progress)</option>
                <option value="Passed">ผ่านทดสอบ (Passed)</option>
                <option value="Failed">ไม่ผ่าน (Failed)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ผู้ทดสอบ</label>
              <input
                type="text"
                value={form.testedBy || ''}
                onChange={(e) => setForm({ ...form, testedBy: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">วันที่ทดสอบ</label>
              <input
                type="date"
                value={form.testedDate || ''}
                onChange={(e) => setForm({ ...form, testedDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">หมายเหตุ</label>
            <textarea
              rows={2}
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="หมายเหตุการตั้งค่า Roaming / Band Steering / Guest Portal..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 rounded-xl shadow-sm cursor-pointer"
            >
              บันทึกข้อมูล Access Point
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<AccessPointConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="รายงานการตั้งค่าอุปกรณ์ Access Point (Wi-Fi Configuration)"
        subtitle="Wireless Access Point Hostname, IP, Multi-SSID, Password, VLAN & RF Channel Report"
        projectId={projectId}
        columns={pdfColumns}
        data={filteredItems}
        summaryStats={{
          total: stats.total,
          passed: stats.passed,
          pending: stats.pending,
          failed: stats.failed,
        }}
      />
    </div>
  );
};

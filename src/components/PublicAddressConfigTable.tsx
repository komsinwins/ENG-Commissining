import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  Printer,
  Volume2,
  Speaker,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { PublicAddressConfig, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface PublicAddressConfigTableProps {
  projectId: string;
  paList: PublicAddressConfig[];
  onRefresh: () => void;
}

const PA_DEVICE_TYPES = [
  'Main Controller / Matrix',
  'Power Amplifier',
  'Paging Microphone',
  'Ceiling Speaker',
  'Wall Mount Speaker',
  'Horn Speaker',
  'Column Speaker',
  'Volume Control (Attenuator)',
  'Emergency Voice Panel',
  'IP Audio Intercom',
];

const LINE_VOLTAGES = ['100V Line', '70V Line', 'Low Impedance (8Ω)', 'IP / Dante'];
const INTERLOCK_OPTIONS = ['Tested OK', 'Connected', 'Pending', 'Not Required'];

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

export const PublicAddressConfigTable: React.FC<PublicAddressConfigTableProps> = ({
  projectId,
  paList = [],
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CommissionStatus>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PublicAddressConfig | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState<Partial<PublicAddressConfig>>({
    zoneCode: '',
    zoneName: '',
    deviceType: 'Ceiling Speaker',
    brandModel: '',
    amplifierChannel: '',
    lineVoltage: '100V Line',
    speakerCount: 1,
    wattageTap: '',
    impedanceLoad: '',
    splLevel: '',
    fireAlarmInterlock: 'Tested OK',
    location: '',
    ipAddress: '',
    commissionStatus: 'Pending',
    testedBy: '',
    testedDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return paList.filter((item) => {
      const matchesSearch =
        !q ||
        item.zoneCode.toLowerCase().includes(q) ||
        item.zoneName.toLowerCase().includes(q) ||
        item.deviceType.toLowerCase().includes(q) ||
        item.brandModel.toLowerCase().includes(q) ||
        item.amplifierChannel.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.ipAddress || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || item.commissionStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [paList, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const totalSpeakers = paList.reduce((sum, i) => sum + (Number(i.speakerCount) || 0), 0);
    const passed = paList.filter((i) => i.commissionStatus === 'Passed').length;
    const interlockOk = paList.filter(
      (i) => i.fireAlarmInterlock === 'Tested OK' || i.fireAlarmInterlock === 'Connected'
    ).length;
    const pending = paList.filter(
      (i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress'
    ).length;
    const failed = paList.filter((i) => i.commissionStatus === 'Failed').length;
    return { total: paList.length, totalSpeakers, passed, interlockOk, pending, failed };
  }, [paList]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormError('');
    setForm({
      zoneCode: `PA-Z${String(paList.length + 1).padStart(2, '0')}`,
      zoneName: '',
      deviceType: 'Ceiling Speaker',
      brandModel: '',
      amplifierChannel: 'AMP-01 / CH-1',
      lineVoltage: '100V Line',
      speakerCount: 1,
      wattageTap: '',
      impedanceLoad: '',
      splLevel: '',
      fireAlarmInterlock: 'Connected',
      location: '',
      ipAddress: '',
      commissionStatus: 'Pending',
      testedBy: '',
      testedDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: PublicAddressConfig) => {
    setEditingItem(item);
    setFormError('');
    setForm({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.zoneCode?.trim() || !form.zoneName?.trim()) {
      setFormError('กรุณาระบุรหัสโซนและชื่อโซน/อุปกรณ์');
      return;
    }

    const payload: PublicAddressConfig = {
      id: editingItem?.id || `pa-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      projectId,
      zoneCode: form.zoneCode.trim(),
      zoneName: form.zoneName.trim(),
      deviceType: form.deviceType || 'Ceiling Speaker',
      brandModel: form.brandModel?.trim() || '',
      amplifierChannel: form.amplifierChannel?.trim() || '',
      lineVoltage: form.lineVoltage || '100V Line',
      speakerCount: Math.max(0, Number(form.speakerCount) || 0),
      wattageTap: form.wattageTap?.trim() || '',
      impedanceLoad: form.impedanceLoad?.trim() || '',
      splLevel: form.splLevel?.trim() || '',
      fireAlarmInterlock: form.fireAlarmInterlock || 'Connected',
      location: form.location?.trim() || '',
      ipAddress: form.ipAddress?.trim() || '',
      commissionStatus: form.commissionStatus || 'Pending',
      testedBy: form.testedBy?.trim() || '',
      testedDate: form.testedDate || new Date().toISOString().split('T')[0],
      notes: form.notes?.trim() || '',
    };

    StorageService.savePublicAddress(payload);
    setIsModalOpen(false);
    setEditingItem(null);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    StorageService.deletePublicAddress(id);
    setPendingDeleteId(null);
    onRefresh();
  };

  const handleExportCSV = () => {
    const headers = [
      'รหัสโซน/อุปกรณ์',
      'ชื่อโซน / พื้นที่ประกาศ',
      'ประเภทอุปกรณ์',
      'ยี่ห้อ / รุ่น',
      'ตู้แอมป์ / ช่องสัญญาณ',
      'ระบบสายสัญญาณ',
      'จำนวนลำโพง',
      'กำลังขับรวม (Wattage Tap)',
      'ค่าความต้านทานสาย / Line Check',
      'ระดับความดังเสียง dB(A)',
      'Fire Alarm Interlock',
      'ตำแหน่งติดตั้ง',
      'IP Address',
      'สถานะทดสอบ',
      'ผู้ทดสอบ',
      'วันที่ทดสอบ',
      'หมายเหตุ',
    ];
    const rows = filteredItems.map((item) => [
      item.zoneCode,
      item.zoneName,
      item.deviceType,
      item.brandModel,
      item.amplifierChannel,
      item.lineVoltage,
      item.speakerCount,
      item.wattageTap,
      item.impedanceLoad,
      item.splLevel,
      item.fireAlarmInterlock,
      item.location,
      item.ipAddress || '',
      STATUS_LABELS[item.commissionStatus],
      item.testedBy || '',
      item.testedDate || '',
      item.notes || '',
    ]);
    StorageService.exportTableToCSV('Public_Address_Config', headers, rows);
  };

  const pdfColumns: ColumnDef<PublicAddressConfig>[] = [
    {
      header: 'รหัสโซน / อุปกรณ์',
      accessor: (i) => (
        <div>
          <div className="font-mono font-bold text-slate-900">{i.zoneCode}</div>
          <div className="text-[10px] text-slate-600">{i.deviceType}</div>
        </div>
      ),
    },
    {
      header: 'ชื่อโซน / ตำแหน่งติดตั้ง',
      accessor: (i) => (
        <div>
          <div className="font-semibold text-slate-900">{i.zoneName}</div>
          <div className="text-[10px] text-slate-500">{i.location || '-'}</div>
        </div>
      ),
    },
    {
      header: 'ยี่ห้อ / รุ่น / ช่องแอมป์',
      accessor: (i) => (
        <div>
          <div className="font-medium text-slate-800">{i.brandModel || '-'}</div>
          <div className="text-[10px] font-mono text-indigo-700">
            {i.amplifierChannel || '-'} · {i.lineVoltage}
          </div>
        </div>
      ),
    },
    {
      header: 'ลำโพง / กำลังขับ',
      accessor: (i) => (
        <div className="font-mono">
          <div className="font-bold text-slate-900">{i.speakerCount} ตัว</div>
          <div className="text-[10px] text-slate-600">{i.wattageTap || '-'}</div>
        </div>
      ),
      className: 'text-center',
    },
    {
      header: 'ผลวัดเสียง / Line Check',
      accessor: (i) => (
        <div className="font-mono">
          <div className="font-bold text-violet-800">{i.splLevel || '-'}</div>
          <div className="text-[10px] text-slate-500">{i.impedanceLoad || '-'}</div>
        </div>
      ),
    },
    {
      header: 'Fire Interlock',
      accessor: (i) => (
        <span className="font-semibold text-slate-800">{i.fireAlarmInterlock}</span>
      ),
      className: 'text-center',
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

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="bg-white rounded-2xl border border-violet-100 shadow-xs overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-500" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Volume2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                การตั้งค่าระบบ Public Address (ระบบเสียงตามสาย / ประกาศฉุกเฉิน)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                บันทึกโซนประกาศ กำลังขับแอมป์ 100V Line จำนวนลำโพง ระดับความดังเสียง dB(A) และการเชื่อมต่อ Fire Alarm Interlock
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              className="px-3.5 py-2 bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-violet-600" />
              <span>ส่งออก PDF</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มโซน / อุปกรณ์ PA</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-100 divide-y lg:divide-y-0 divide-x divide-slate-100 bg-slate-50/50">
          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-violet-100/80 text-violet-600 flex items-center justify-center shrink-0">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">โซน / ชุดควบคุม PA</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {stats.total} <span className="text-xs font-medium text-slate-500">รายการ</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-100/80 text-indigo-600 flex items-center justify-center shrink-0">
              <Speaker className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">จำนวนลำโพงรวม</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {stats.totalSpeakers} <span className="text-xs font-medium text-slate-500">ตัว</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">ผ่านทดสอบแล้ว</div>
              <div className="text-lg font-bold text-emerald-700 tabular-nums">
                {stats.passed}{' '}
                <span className="text-xs font-medium text-slate-500">/ {stats.total}</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100/80 text-amber-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">เชื่อม Fire Alarm</div>
              <div className="text-lg font-bold text-amber-700 tabular-nums">
                {stats.interlockOk} <span className="text-xs font-medium text-slate-500">โซน</span>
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
                    ? 'bg-violet-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {st === 'ALL' ? `ทั้งหมด (${paList.length})` : STATUS_LABELS[st]}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหารหัสโซน, พื้นที่, รุ่น, แอมป์..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[980px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">รหัสโซน / ประเภท</th>
                <th className="py-3 px-4">ชื่อโซนพื้นที่ & ตำแหน่ง</th>
                <th className="py-3 px-4">ยี่ห้อ / รุ่น & ช่องแอมป์</th>
                <th className="py-3 px-4 text-center">ลำโพง / กำลังขับ</th>
                <th className="py-3 px-4">ความดัง dB(A) / Line Check</th>
                <th className="py-3 px-4 text-center">Fire Interlock</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    <Volume2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-medium text-slate-700">ยังไม่มีรายการตั้งค่าระบบ Public Address</div>
                    <p className="text-xs text-slate-400 mt-1">
                      กดปุ่ม &ldquo;เพิ่มโซน / อุปกรณ์ PA&rdquo; เพื่อเริ่มบันทึกการตั้งค่า
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-violet-50/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-violet-800">{item.zoneCode}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.deviceType}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{item.zoneName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.location || '-'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{item.brandModel || '-'}</div>
                      <div className="text-[11px] font-mono text-indigo-600 mt-0.5">
                        {item.amplifierChannel || '-'} · {item.lineVoltage}
                        {item.ipAddress && item.ipAddress !== '-' ? ` · IP ${item.ipAddress}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono tabular-nums">
                      <div className="font-bold text-slate-900">{item.speakerCount} ตัว</div>
                      <div className="text-[11px] text-slate-500">{item.wattageTap || '-'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      <div className="font-semibold text-violet-700">{item.splLevel || '-'}</div>
                      <div className="text-[11px] text-slate-500">{item.impedanceLoad || '-'}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`text-[11px] font-semibold ${
                          item.fireAlarmInterlock === 'Tested OK'
                            ? 'text-emerald-700'
                            : item.fireAlarmInterlock === 'Connected'
                              ? 'text-indigo-700'
                              : item.fireAlarmInterlock === 'Pending'
                                ? 'text-amber-600'
                                : 'text-slate-400'
                        }`}
                      >
                        {item.fireAlarmInterlock}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${STATUS_TEXT_CLASS[item.commissionStatus]}`}
                      >
                        {item.commissionStatus === 'Passed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {(item.commissionStatus === 'In Progress' ||
                          item.commissionStatus === 'Pending') && <Clock className="w-3.5 h-3.5" />}
                        {item.commissionStatus === 'Failed' && <AlertTriangle className="w-3.5 h-3.5" />}
                        <span>{STATUS_LABELS[item.commissionStatus]}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors cursor-pointer"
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
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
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
            ? `แก้ไขการตั้งค่า PA — ${editingItem.zoneCode}`
            : 'เพิ่มโซน / อุปกรณ์ระบบ Public Address'
        }
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">รหัสโซน / อุปกรณ์ *</label>
              <input
                type="text"
                required
                value={form.zoneCode || ''}
                onChange={(e) => setForm({ ...form, zoneCode: e.target.value })}
                placeholder="เช่น PA-Z01, PA-AMP-01"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">ชื่อโซนพื้นที่ประกาศ / อุปกรณ์ *</label>
              <input
                type="text"
                required
                value={form.zoneName || ''}
                onChange={(e) => setForm({ ...form, zoneName: e.target.value })}
                placeholder="เช่น โซนชั้น 1 โถงต้อนรับ ล็อบบี้และทางเดินหลัก"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ประเภทอุปกรณ์</label>
              <select
                value={form.deviceType || 'Ceiling Speaker'}
                onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              >
                {PA_DEVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">ยี่ห้อ / รุ่น</label>
              <input
                type="text"
                value={form.brandModel || ''}
                onChange={(e) => setForm({ ...form, brandModel: e.target.value })}
                placeholder="เช่น TOA PC-1869EN, Bosch Praesensa"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ตู้แอมป์ / ช่องสัญญาณ</label>
              <input
                type="text"
                value={form.amplifierChannel || ''}
                onChange={(e) => setForm({ ...form, amplifierChannel: e.target.value })}
                placeholder="เช่น AMP-01 / CH-1"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ระบบสายสัญญาณ</label>
              <select
                value={form.lineVoltage || '100V Line'}
                onChange={(e) => setForm({ ...form, lineVoltage: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              >
                {LINE_VOLTAGES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">จำนวนลำโพงในโซน (ตัว)</label>
              <input
                type="number"
                min={0}
                value={form.speakerCount ?? 0}
                onChange={(e) => setForm({ ...form, speakerCount: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">กำลังขับ / Wattage Tap</label>
              <input
                type="text"
                value={form.wattageTap || ''}
                onChange={(e) => setForm({ ...form, wattageTap: e.target.value })}
                placeholder="เช่น 6W x 16 ตัว = 96W"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ความต้านทานสาย / Line Check</label>
              <input
                type="text"
                value={form.impedanceLoad || ''}
                onChange={(e) => setForm({ ...form, impedanceLoad: e.target.value })}
                placeholder="เช่น 104 Ω (Normal)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ระดับความดังเสียง dB(A)</label>
              <input
                type="text"
                value={form.splLevel || ''}
                onChange={(e) => setForm({ ...form, splLevel: e.target.value })}
                placeholder="เช่น 78.5 dB(A)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">เชื่อมต่อ Fire Alarm Interlock</label>
              <select
                value={form.fireAlarmInterlock || 'Connected'}
                onChange={(e) => setForm({ ...form, fireAlarmInterlock: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              >
                {INTERLOCK_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">IP Address (ถ้ามี)</label>
              <input
                type="text"
                value={form.ipAddress || ''}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="เช่น 192.168.50.10"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">สถานะการทดสอบ</label>
              <select
                value={form.commissionStatus || 'Pending'}
                onChange={(e) =>
                  setForm({ ...form, commissionStatus: e.target.value as CommissionStatus })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              >
                <option value="Pending">รอดำเนินการ (Pending)</option>
                <option value="In Progress">กำลังตั้งค่า (In Progress)</option>
                <option value="Passed">ผ่านทดสอบ (Passed)</option>
                <option value="Failed">ไม่ผ่าน (Failed)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ตำแหน่งติดตั้ง</label>
              <input
                type="text"
                value={form.location || ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="เช่น ฝ้าเพดานชั้น 1 / ห้องควบคุม"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ผู้ทดสอบ</label>
              <input
                type="text"
                value={form.testedBy || ''}
                onChange={(e) => setForm({ ...form, testedBy: e.target.value })}
                placeholder="ชื่อวิศวกรผู้ทดสอบ"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">วันที่ทดสอบ</label>
              <input
                type="date"
                value={form.testedDate || ''}
                onChange={(e) => setForm({ ...form, testedDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">หมายเหตุ</label>
            <textarea
              rows={2}
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="รายละเอียดการตั้งค่าเสียง BGM / Emergency Priority เพิ่มเติม..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30"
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
              className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 rounded-xl shadow-sm cursor-pointer"
            >
              บันทึกข้อมูล PA
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<PublicAddressConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="รายงานการตั้งค่าระบบ Public Address (ระบบเสียงตามสาย)"
        subtitle="Public Address & Voice Evacuation Commissioning Configuration"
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

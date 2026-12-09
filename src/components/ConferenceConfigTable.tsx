import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  Printer,
  Mic,
  Video,
  Radio,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { ConferenceConfig, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface ConferenceConfigTableProps {
  projectId: string;
  conferenceList: ConferenceConfig[];
  onRefresh: () => void;
}

const CONFERENCE_DEVICE_TYPES = [
  'Central Control Unit (CCU)',
  'Chairman Unit (ไมค์ประธาน)',
  'Delegate Unit (ไมค์ผู้ร่วมประชุม)',
  'Wireless Access Point (WAP)',
  'Audio DSP / Mixer',
  'Auto-Tracking Camera',
  'Interpreter Desk',
  'Voting / RFID Module',
  'Amplifier & Room Speaker',
  'Video Conferencing Codec',
];

const CONNECTION_TYPES = [
  'Wired Cat6 / Daisy-Chain',
  'Wireless 2.4/5GHz',
  'Dante / IP Network',
  'XLR / Analog',
  'USB / HDMI',
];

const MIC_MODES = [
  'Open / Normal',
  'Override (Chairman)',
  'FIFO',
  'FIFO (Max 4 Open)',
  'Voice Activated',
  'N/A',
];

const AUDIO_RESULTS = [
  'Clear / No Feedback',
  'AEC Calibrated',
  'Needs Tuning',
  'Pending',
];

const CAMERA_TRACKING_OPTIONS = [
  'Synced Preset',
  'Auto-Framing OK',
  'Pending',
  'Not Required',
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

export const ConferenceConfigTable: React.FC<ConferenceConfigTableProps> = ({
  projectId,
  conferenceList = [],
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CommissionStatus>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ConferenceConfig | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState<Partial<ConferenceConfig>>({
    unitCode: '',
    roomName: '',
    deviceType: 'Delegate Unit (ไมค์ผู้ร่วมประชุม)',
    brandModel: '',
    seatNumber: '',
    connectionType: 'Wired Cat6 / Daisy-Chain',
    ipOrChannel: '',
    micMode: 'FIFO',
    audioTestResult: 'Clear / No Feedback',
    cameraTracking: 'Synced Preset',
    commissionStatus: 'Pending',
    testedBy: '',
    testedDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return conferenceList.filter((item) => {
      const matchesSearch =
        !q ||
        item.unitCode.toLowerCase().includes(q) ||
        item.roomName.toLowerCase().includes(q) ||
        item.deviceType.toLowerCase().includes(q) ||
        item.brandModel.toLowerCase().includes(q) ||
        item.seatNumber.toLowerCase().includes(q) ||
        item.ipOrChannel.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || item.commissionStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [conferenceList, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const rooms = new Set(conferenceList.map((i) => i.roomName.trim()).filter(Boolean)).size;
    const passed = conferenceList.filter((i) => i.commissionStatus === 'Passed').length;
    const trackingSynced = conferenceList.filter(
      (i) => i.cameraTracking === 'Synced Preset' || i.cameraTracking === 'Auto-Framing OK'
    ).length;
    const pending = conferenceList.filter(
      (i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress'
    ).length;
    const failed = conferenceList.filter((i) => i.commissionStatus === 'Failed').length;
    return { total: conferenceList.length, rooms, passed, trackingSynced, pending, failed };
  }, [conferenceList]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormError('');
    setForm({
      unitCode: `CONF-${String(conferenceList.length + 1).padStart(2, '0')}`,
      roomName: conferenceList[0]?.roomName || 'ห้องประชุมใหญ่ชั้น 5',
      deviceType: 'Delegate Unit (ไมค์ผู้ร่วมประชุม)',
      brandModel: '',
      seatNumber: '',
      connectionType: 'Wired Cat6 / Daisy-Chain',
      ipOrChannel: '',
      micMode: 'FIFO',
      audioTestResult: 'Clear / No Feedback',
      cameraTracking: 'Synced Preset',
      commissionStatus: 'Pending',
      testedBy: '',
      testedDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: ConferenceConfig) => {
    setEditingItem(item);
    setFormError('');
    setForm({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.unitCode?.trim() || !form.roomName?.trim()) {
      setFormError('กรุณาระบุรหัสอุปกรณ์และชื่อห้องประชุม');
      return;
    }

    const payload: ConferenceConfig = {
      id: editingItem?.id || `conf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      projectId,
      unitCode: form.unitCode.trim(),
      roomName: form.roomName.trim(),
      deviceType: form.deviceType || 'Delegate Unit (ไมค์ผู้ร่วมประชุม)',
      brandModel: form.brandModel?.trim() || '',
      seatNumber: form.seatNumber?.trim() || '',
      connectionType: form.connectionType || 'Wired Cat6 / Daisy-Chain',
      ipOrChannel: form.ipOrChannel?.trim() || '',
      micMode: form.micMode || 'FIFO',
      audioTestResult: form.audioTestResult || 'Pending',
      cameraTracking: form.cameraTracking || 'Not Required',
      commissionStatus: form.commissionStatus || 'Pending',
      testedBy: form.testedBy?.trim() || '',
      testedDate: form.testedDate || new Date().toISOString().split('T')[0],
      notes: form.notes?.trim() || '',
    };

    StorageService.saveConference(payload);
    setIsModalOpen(false);
    setEditingItem(null);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    StorageService.deleteConference(id);
    setPendingDeleteId(null);
    onRefresh();
  };

  const handleExportCSV = () => {
    const headers = [
      'รหัสชุดอุปกรณ์',
      'ชื่อห้องประชุม',
      'ประเภทอุปกรณ์',
      'ยี่ห้อ / รุ่น',
      'ตำแหน่งที่นั่ง / จุดติดตั้ง',
      'รูปแบบการเชื่อมต่อ',
      'IP Address / ช่องสัญญาณ RF / ID',
      'โหมดการทำงานไมค์',
      'ผลทดสอบเสียง / Feedback',
      'กล้อง Auto-Tracking',
      'สถานะทดสอบ',
      'ผู้ทดสอบ',
      'วันที่ทดสอบ',
      'หมายเหตุ',
    ];
    const rows = filteredItems.map((item) => [
      item.unitCode,
      item.roomName,
      item.deviceType,
      item.brandModel,
      item.seatNumber,
      item.connectionType,
      item.ipOrChannel,
      item.micMode,
      item.audioTestResult,
      item.cameraTracking,
      STATUS_LABELS[item.commissionStatus],
      item.testedBy || '',
      item.testedDate || '',
      item.notes || '',
    ]);
    StorageService.exportTableToCSV('Conference_System_Config', headers, rows);
  };

  const pdfColumns: ColumnDef<ConferenceConfig>[] = [
    {
      header: 'รหัสชุด / ประเภท',
      accessor: (i) => (
        <div>
          <div className="font-mono font-bold text-slate-900">{i.unitCode}</div>
          <div className="text-[10px] text-slate-600">{i.deviceType}</div>
        </div>
      ),
    },
    {
      header: 'ห้องประชุม / ตำแหน่งที่นั่ง',
      accessor: (i) => (
        <div>
          <div className="font-semibold text-slate-900">{i.roomName}</div>
          <div className="text-[10px] text-slate-500">{i.seatNumber || '-'}</div>
        </div>
      ),
    },
    {
      header: 'ยี่ห้อ / รุ่น & การเชื่อมต่อ',
      accessor: (i) => (
        <div>
          <div className="font-medium text-slate-800">{i.brandModel || '-'}</div>
          <div className="text-[10px] font-mono text-indigo-700">
            {i.connectionType} · {i.ipOrChannel || '-'}
          </div>
        </div>
      ),
    },
    {
      header: 'โหมดไมค์ / ผลเสียง',
      accessor: (i) => (
        <div>
          <div className="font-semibold text-slate-800">{i.micMode}</div>
          <div className="text-[10px] text-teal-700">{i.audioTestResult}</div>
        </div>
      ),
    },
    {
      header: 'Auto-Tracking',
      accessor: (i) => <span className="font-semibold text-slate-700">{i.cameraTracking}</span>,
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
      <div className="bg-white rounded-2xl border border-fuchsia-100 shadow-xs overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-fuchsia-600 via-violet-500 to-indigo-500" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-fuchsia-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Mic className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                การตั้งค่าระบบชุดประชุม (Conference System)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                จัดการเครื่องควบคุม CCU ไมค์ประธาน-ผู้ร่วมประชุม ระบบเสียง Dante/DSP โหมดไมค์ และการเชื่อมกล้อง Auto-Tracking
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
              className="px-3.5 py-2 bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-fuchsia-600" />
              <span>ส่งออก PDF</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-700 hover:to-violet-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มอุปกรณ์ชุดประชุม</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-100 divide-y lg:divide-y-0 divide-x divide-slate-100 bg-slate-50/50">
          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-fuchsia-100/80 text-fuchsia-600 flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">อุปกรณ์ชุดประชุม</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {stats.total} <span className="text-xs font-medium text-slate-500">รายการ</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-violet-100/80 text-violet-600 flex items-center justify-center shrink-0">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">จำนวนห้องประชุม</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {stats.rooms} <span className="text-xs font-medium text-slate-500">ห้อง</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">ผ่านทดสอบเสียงแล้ว</div>
              <div className="text-lg font-bold text-emerald-700 tabular-nums">
                {stats.passed}{' '}
                <span className="text-xs font-medium text-slate-500">/ {stats.total}</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-100/80 text-sky-600 flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">ซิงค์กล้อง Tracking</div>
              <div className="text-lg font-bold text-sky-700 tabular-nums">
                {stats.trackingSynced} <span className="text-xs font-medium text-slate-500">ชุด</span>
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
                    ? 'bg-fuchsia-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {st === 'ALL' ? `ทั้งหมด (${conferenceList.length})` : STATUS_LABELS[st]}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหารหัส, ห้องประชุม, รุ่น, IP..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-fuchsia-500/30 focus:border-fuchsia-500 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[980px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">รหัสอุปกรณ์ / ประเภท</th>
                <th className="py-3 px-4">ห้องประชุม & ที่นั่ง/จุดติดตั้ง</th>
                <th className="py-3 px-4">ยี่ห้อ / รุ่น & การเชื่อมต่อ</th>
                <th className="py-3 px-4">โหมดไมค์ / IP-ID</th>
                <th className="py-3 px-4">ผลทดสอบเสียง & Tracking</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    <Mic className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-medium text-slate-700">ยังไม่มีรายการตั้งค่าระบบชุดประชุม</div>
                    <p className="text-xs text-slate-400 mt-1">
                      กดปุ่ม &ldquo;เพิ่มอุปกรณ์ชุดประชุม&rdquo; เพื่อเริ่มบันทึกการตั้งค่า
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-fuchsia-50/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-fuchsia-800">{item.unitCode}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.deviceType}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{item.roomName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.seatNumber || '-'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{item.brandModel || '-'}</div>
                      <div className="text-[11px] text-indigo-600 mt-0.5">{item.connectionType}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{item.micMode}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {item.ipOrChannel || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-teal-700">{item.audioTestResult}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Tracking: {item.cameraTracking}
                      </div>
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
                          className="p-1.5 text-slate-500 hover:text-fuchsia-600 hover:bg-fuchsia-50 rounded-lg cursor-pointer"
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
            ? `แก้ไขอุปกรณ์ชุดประชุม — ${editingItem.unitCode}`
            : 'เพิ่มอุปกรณ์ระบบชุดประชุม (Conference System)'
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
              <label className="block font-semibold text-slate-700 mb-1">รหัสชุดอุปกรณ์ *</label>
              <input
                type="text"
                required
                value={form.unitCode || ''}
                onChange={(e) => setForm({ ...form, unitCode: e.target.value })}
                placeholder="เช่น CONF-CCU-01, CONF-CH-01"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-fuchsia-500/30"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">ชื่อห้องประชุม *</label>
              <input
                type="text"
                required
                value={form.roomName || ''}
                onChange={(e) => setForm({ ...form, roomName: e.target.value })}
                placeholder="เช่น ห้องประชุมใหญ่ชั้น 5 (Boardroom A)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-fuchsia-500/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ประเภทอุปกรณ์</label>
              <select
                value={form.deviceType || 'Delegate Unit (ไมค์ผู้ร่วมประชุม)'}
                onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {CONFERENCE_DEVICE_TYPES.map((t) => (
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
                placeholder="เช่น Bosch DICENTIS, Shure MXCW, TOA TS-D1000"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ตำแหน่งที่นั่ง / จุดติดตั้ง</label>
              <input
                type="text"
                value={form.seatNumber || ''}
                onChange={(e) => setForm({ ...form, seatNumber: e.target.value })}
                placeholder="เช่น โต๊ะประธาน, ที่นั่ง 01–16"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">รูปแบบการเชื่อมต่อ</label>
              <select
                value={form.connectionType || 'Wired Cat6 / Daisy-Chain'}
                onChange={(e) => setForm({ ...form, connectionType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {CONNECTION_TYPES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">IP / ช่องสัญญาณ RF / ID</label>
              <input
                type="text"
                value={form.ipOrChannel || ''}
                onChange={(e) => setForm({ ...form, ipOrChannel: e.target.value })}
                placeholder="เช่น 192.168.40.10 หรือ ID 01"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">โหมดการทำงานไมค์</label>
              <select
                value={form.micMode || 'FIFO'}
                onChange={(e) => setForm({ ...form, micMode: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {MIC_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ผลทดสอบเสียง / Feedback</label>
              <select
                value={form.audioTestResult || 'Clear / No Feedback'}
                onChange={(e) => setForm({ ...form, audioTestResult: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {AUDIO_RESULTS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">เชื่อมกล้อง Auto-Tracking</label>
              <select
                value={form.cameraTracking || 'Synced Preset'}
                onChange={(e) => setForm({ ...form, cameraTracking: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {CAMERA_TRACKING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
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
              placeholder="รายละเอียดการจูน EQ / AEC / Video Conference เพิ่มเติม..."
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
              className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-700 hover:to-violet-700 rounded-xl shadow-sm cursor-pointer"
            >
              บันทึกข้อมูลชุดประชุม
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<ConferenceConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="รายงานการตั้งค่าระบบชุดประชุม (Conference System Configuration)"
        subtitle="Conference Microphone, DSP Audio & Auto-Tracking Camera Settings"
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

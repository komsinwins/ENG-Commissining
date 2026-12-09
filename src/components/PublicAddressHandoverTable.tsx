import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  Printer,
  RefreshCw,
  Volume2,
  Camera,
  Check,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { PublicAddressHandoverItem, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface PublicAddressHandoverTableProps {
  projectId: string;
  handoverList: PublicAddressHandoverItem[];
  onRefresh: () => void;
}

const STATUS_LABELS: Record<CommissionStatus, string> = {
  Passed: 'ผ่านส่งมอบ',
  'In Progress': 'กำลังตรวจรับ',
  Pending: 'รอตรวจรับ',
  Failed: 'ต้องแก้ไข',
};

const STATUS_TEXT_CLASS: Record<CommissionStatus, string> = {
  Passed: 'text-emerald-700',
  'In Progress': 'text-amber-600',
  Pending: 'text-slate-500',
  Failed: 'text-rose-600',
};

const resizeTo16x9DataUrl = (file: File, onDone: (dataUrl: string) => void) => {
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const targetWidth = 1280;
      const targetHeight = 720;
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, targetWidth, targetHeight);

      const srcAspect = img.width / img.height;
      const targetAspect = 16 / 9;
      let sw = img.width;
      let sh = img.height;
      let sx = 0;
      let sy = 0;

      if (srcAspect > targetAspect) {
        sw = img.height * targetAspect;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / targetAspect;
        sy = (img.height - sh) / 2;
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
      onDone(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.src = String(event.target?.result || '');
  };
  reader.readAsDataURL(file);
};

export const PublicAddressHandoverTable: React.FC<PublicAddressHandoverTableProps> = ({
  projectId,
  handoverList = [],
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CommissionStatus>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PublicAddressHandoverItem | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<PublicAddressHandoverItem | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [form, setForm] = useState<Partial<PublicAddressHandoverItem>>({
    zoneCode: '',
    zoneName: '',
    deviceType: 'Ceiling Speaker',
    brandModel: '',
    speakerCount: 0,
    splLevel: '',
    fireAlarmInterlock: 'Tested OK',
    location: '',
    installationImage: '',
    testProofImage: '',
    details: '',
    handoverStatus: 'Passed',
    inspectedBy: '',
    inspectionDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return handoverList.filter((item) => {
      const matchesSearch =
        !q ||
        item.zoneCode.toLowerCase().includes(q) ||
        item.zoneName.toLowerCase().includes(q) ||
        item.deviceType.toLowerCase().includes(q) ||
        (item.brandModel || '').toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.details || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || item.handoverStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [handoverList, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const passed = handoverList.filter((i) => i.handoverStatus === 'Passed').length;
    const pending = handoverList.filter(
      (i) => i.handoverStatus === 'Pending' || i.handoverStatus === 'In Progress'
    ).length;
    const failed = handoverList.filter((i) => i.handoverStatus === 'Failed').length;
    const withPhotos = handoverList.filter(
      (i) => i.installationImage && i.testProofImage
    ).length;
    return { total: handoverList.length, passed, pending, failed, withPhotos };
  }, [handoverList]);

  const handleSyncFromConfig = () => {
    const added = StorageService.syncFromPublicAddress(projectId);
    onRefresh();
    setSyncNotice(
      added > 0
        ? `ดึงข้อมูลจากตารางตั้งค่า PA เพิ่มสำเร็จ ${added} รายการ`
        : 'ข้อมูลโซน PA ทั้งหมดถูกดึงมาในตารางส่งมอบครบแล้ว'
    );
    window.setTimeout(() => setSyncNotice(null), 3200);
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      zoneCode: `PA-Z${String(handoverList.length + 1).padStart(2, '0')}`,
      zoneName: '',
      deviceType: 'Ceiling Speaker',
      brandModel: '',
      speakerCount: 0,
      splLevel: '',
      fireAlarmInterlock: 'Tested OK',
      location: '',
      installationImage: '',
      testProofImage: '',
      details: '',
      handoverStatus: 'Passed',
      inspectedBy: '',
      inspectionDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: PublicAddressHandoverItem) => {
    setEditingItem(item);
    setForm({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.zoneCode?.trim() || !form.zoneName?.trim()) return;

    const payload: PublicAddressHandoverItem = {
      id: editingItem?.id || `pa-ho-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      projectId,
      zoneCode: form.zoneCode.trim(),
      zoneName: form.zoneName.trim(),
      deviceType: form.deviceType || 'Ceiling Speaker',
      brandModel: form.brandModel?.trim() || '',
      speakerCount: Math.max(0, Number(form.speakerCount) || 0),
      splLevel: form.splLevel?.trim() || '',
      fireAlarmInterlock: form.fireAlarmInterlock?.trim() || '',
      location: form.location?.trim() || '',
      installationImage: form.installationImage || '',
      testProofImage: form.testProofImage || '',
      details: form.details?.trim() || '',
      handoverStatus: form.handoverStatus || 'Passed',
      inspectedBy: form.inspectedBy?.trim() || '',
      inspectionDate: form.inspectionDate || new Date().toISOString().split('T')[0],
      notes: form.notes?.trim() || '',
    };

    StorageService.savePublicAddressHandover(payload);
    setIsModalOpen(false);
    setEditingItem(null);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    StorageService.deletePublicAddressHandover(id);
    setPendingDeleteId(null);
    onRefresh();
  };

  const handleExportCSV = () => {
    const headers = [
      'รหัสโซน',
      'ชื่อโซน / พื้นที่ประกาศ',
      'ประเภทอุปกรณ์',
      'ยี่ห้อ / รุ่น',
      'จำนวนลำโพง',
      'ระดับความดังเสียง dB(A)',
      'Fire Interlock',
      'ตำแหน่งติดตั้ง',
      'รายละเอียดผลการตรวจรับ',
      'สถานะส่งมอบ',
      'ผู้ตรวจรับ',
      'วันที่ตรวจรับ',
      'หมายเหตุ',
    ];
    const rows = filteredItems.map((i) => [
      i.zoneCode,
      i.zoneName,
      i.deviceType,
      i.brandModel || '',
      i.speakerCount ?? 0,
      i.splLevel || '',
      i.fireAlarmInterlock || '',
      i.location,
      i.details || '',
      STATUS_LABELS[i.handoverStatus],
      i.inspectedBy || '',
      i.inspectionDate || '',
      i.notes || '',
    ]);
    StorageService.exportTableToCSV('Public_Address_Handover', headers, rows);
  };

  const pdfColumns: ColumnDef<PublicAddressHandoverItem>[] = [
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
      header: 'ภาพจุดติดตั้ง (16:9)',
      accessor: (i) =>
        i.installationImage ? (
          <img
            src={i.installationImage}
            alt="Installation"
            className="w-28 h-16 object-cover rounded border border-slate-300 mx-auto"
          />
        ) : (
          <span className="text-[10px] text-slate-400">ไม่มีภาพ</span>
        ),
      className: 'text-center',
    },
    {
      header: 'ภาพผลทดสอบเสียง (16:9)',
      accessor: (i) =>
        i.testProofImage ? (
          <img
            src={i.testProofImage}
            alt="Test Proof"
            className="w-28 h-16 object-cover rounded border border-slate-300 mx-auto"
          />
        ) : (
          <span className="text-[10px] text-slate-400">ไม่มีภาพ</span>
        ),
      className: 'text-center',
    },
    {
      header: 'ความดัง dB / ผลตรวจรับ',
      accessor: (i) => (
        <div>
          <div className="font-mono font-bold text-violet-800">{i.splLevel || '-'}</div>
          <div className="text-[10px] text-slate-600">{i.details || '-'}</div>
        </div>
      ),
    },
    {
      header: 'สถานะส่งมอบ',
      accessor: (i) => (
        <span className={`font-bold ${STATUS_TEXT_CLASS[i.handoverStatus]}`}>
          {STATUS_LABELS[i.handoverStatus]}
        </span>
      ),
      className: 'text-center',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-emerald-100 shadow-xs overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-violet-500" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Volume2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                ตารางส่งมอบงานระบบ Public Address (PA Handover)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                เอกสารตรวจรับส่งมอบระบบเสียงตามสาย พร้อมภาพถ่ายจุดติดตั้ง 16:9 ภาพผลวัดความดัง dB(A) และการเชื่อมต่อ Fire Alarm
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncFromConfig}
              className="px-3.5 py-2 bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-violet-600" />
              <span>ดึงข้อมูลจากตารางตั้งค่า PA</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPdfModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-600" />
              <span>ส่งออก PDF</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรายการส่งมอบ PA</span>
            </button>
          </div>
        </div>

        {syncNotice && (
          <div className="mx-5 mb-4 px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{syncNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-100 divide-y lg:divide-y-0 divide-x divide-slate-100 bg-slate-50/50 text-xs">
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">รายการส่งมอบทั้งหมด</div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">{stats.total}</div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">ผ่านส่งมอบแล้ว</div>
            <div className="text-lg font-bold text-emerald-700 tabular-nums">{stats.passed}</div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">แนบภาพครบ 2 จุด</div>
            <div className="text-lg font-bold text-violet-700 tabular-nums">{stats.withPhotos}</div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">รอตรวจรับ / แก้ไข</div>
            <div className="text-lg font-bold text-amber-600 tabular-nums">
              {stats.pending + stats.failed}
            </div>
          </div>
        </div>
      </div>

      {/* Handover Table */}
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
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {st === 'ALL' ? `ทั้งหมด (${handoverList.length})` : STATUS_LABELS[st]}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหารหัสโซน, พื้นที่, รายละเอียด..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">รหัสโซน / อุปกรณ์</th>
                <th className="py-3 px-4">ชื่อโซนพื้นที่ & ตำแหน่ง</th>
                <th className="py-3 px-4 text-center">ภาพถ่ายส่งมอบ (16:9)</th>
                <th className="py-3 px-4">ความดังเสียง / รายละเอียดตรวจรับ</th>
                <th className="py-3 px-4">ผู้ตรวจรับ / วันที่</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    ยังไม่มีรายการส่งมอบงานระบบ Public Address กดปุ่ม &ldquo;ดึงข้อมูลจากตารางตั้งค่า PA&rdquo; หรือเพิ่มรายการใหม่
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-emerald-50/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{item.zoneCode}</div>
                      <div className="text-[11px] text-slate-500">{item.deviceType}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{item.zoneName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.location || '-'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-2">
                        {item.installationImage ? (
                          <button
                            type="button"
                            onClick={() => setViewingPhotoItem(item)}
                            className="w-16 h-10 rounded-md overflow-hidden border border-slate-200 hover:border-emerald-400 cursor-pointer"
                            title="ดูภาพจุดติดตั้ง"
                          >
                            <img
                              src={item.installationImage}
                              alt="Install"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="w-16 h-10 rounded-md bg-slate-100 border border-dashed border-slate-200 flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-3.5 h-3.5" />
                          </div>
                        )}
                        {item.testProofImage ? (
                          <button
                            type="button"
                            onClick={() => setViewingPhotoItem(item)}
                            className="w-16 h-10 rounded-md overflow-hidden border border-slate-200 hover:border-emerald-400 cursor-pointer"
                            title="ดูภาพผลทดสอบเสียง"
                          >
                            <img
                              src={item.testProofImage}
                              alt="Test"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="w-16 h-10 rounded-md bg-slate-100 border border-dashed border-slate-200 flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-mono font-semibold text-violet-700">
                        {item.splLevel || '-'}
                        {item.fireAlarmInterlock ? ` · Interlock: ${item.fireAlarmInterlock}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        {item.details || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{item.inspectedBy || '-'}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {item.inspectionDate || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`font-semibold ${STATUS_TEXT_CLASS[item.handoverStatus]}`}>
                        {STATUS_LABELS[item.handoverStatus]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer"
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
            ? `แก้ไขเอกสารส่งมอบ PA — ${editingItem.zoneCode}`
            : 'เพิ่มรายการส่งมอบงานระบบ Public Address'
        }
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">รหัสโซน *</label>
              <input
                type="text"
                required
                value={form.zoneCode || ''}
                onChange={(e) => setForm({ ...form, zoneCode: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">ชื่อโซนพื้นที่ประกาศ *</label>
              <input
                type="text"
                required
                value={form.zoneName || ''}
                onChange={(e) => setForm({ ...form, zoneName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ประเภทอุปกรณ์</label>
              <input
                type="text"
                value={form.deviceType || ''}
                onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ระดับความดังเสียง dB(A)</label>
              <input
                type="text"
                value={form.splLevel || ''}
                onChange={(e) => setForm({ ...form, splLevel: e.target.value })}
                placeholder="เช่น 78.5 dB(A)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fire Alarm Interlock</label>
              <input
                type="text"
                value={form.fireAlarmInterlock || ''}
                onChange={(e) => setForm({ ...form, fireAlarmInterlock: e.target.value })}
                placeholder="Tested OK"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ตำแหน่งติดตั้ง</label>
              <input
                type="text"
                value={form.location || ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ยี่ห้อ / รุ่น</label>
              <input
                type="text"
                value={form.brandModel || ''}
                onChange={(e) => setForm({ ...form, brandModel: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* 16:9 Photo Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-700">1. ภาพจุดติดตั้งลำโพง / ตู้ Rack PA (16:9)</span>
                {form.installationImage && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, installationImage: '' })}
                    className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                  >
                    ลบรูป
                  </button>
                )}
              </div>
              {form.installationImage ? (
                <img
                  src={form.installationImage}
                  alt="Install"
                  className="w-full aspect-video object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <label className="flex flex-col items-center justify-center aspect-video border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-white">
                  <Camera className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] text-slate-500">อัปโหลดภาพ (ปรับขนาด 16:9 อัตโนมัติ)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        resizeTo16x9DataUrl(file, (url) =>
                          setForm((prev) => ({ ...prev, installationImage: url }))
                        );
                      }
                    }}
                  />
                </label>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-700">2. ภาพผลวัดเสียง dB / หน้าจอตู้ควบคุม (16:9)</span>
                {form.testProofImage && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, testProofImage: '' })}
                    className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                  >
                    ลบรูป
                  </button>
                )}
              </div>
              {form.testProofImage ? (
                <img
                  src={form.testProofImage}
                  alt="Test Proof"
                  className="w-full aspect-video object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <label className="flex flex-col items-center justify-center aspect-video border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-white">
                  <Camera className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] text-slate-500">อัปโหลดภาพ (ปรับขนาด 16:9 อัตโนมัติ)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        resizeTo16x9DataUrl(file, (url) =>
                          setForm((prev) => ({ ...prev, testProofImage: url }))
                        );
                      }
                    }}
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">รายละเอียดผลการตรวจรับ</label>
            <textarea
              rows={2}
              value={form.details || ''}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">สถานะส่งมอบ</label>
              <select
                value={form.handoverStatus || 'Passed'}
                onChange={(e) =>
                  setForm({ ...form, handoverStatus: e.target.value as CommissionStatus })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Passed">ผ่านส่งมอบ (Passed)</option>
                <option value="In Progress">กำลังตรวจรับ (In Progress)</option>
                <option value="Pending">รอตรวจรับ (Pending)</option>
                <option value="Failed">ต้องแก้ไข (Failed)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ผู้ตรวจรับ</label>
              <input
                type="text"
                value={form.inspectedBy || ''}
                onChange={(e) => setForm({ ...form, inspectedBy: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">วันที่ตรวจรับ</label>
              <input
                type="date"
                value={form.inspectionDate || ''}
                onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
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
              className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-sm cursor-pointer"
            >
              บันทึกเอกสารส่งมอบ PA
            </button>
          </div>
        </form>
      </Modal>

      {/* Photo Lightbox */}
      {viewingPhotoItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewingPhotoItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  ภาพถ่ายส่งมอบระบบ PA — {viewingPhotoItem.zoneCode} ({viewingPhotoItem.zoneName})
                </h3>
                <p className="text-xs text-slate-500">{viewingPhotoItem.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingPhotoItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  1. ภาพจุดติดตั้งลำโพง / ตู้ Rack PA (16:9)
                </div>
                {viewingPhotoItem.installationImage ? (
                  <img
                    src={viewingPhotoItem.installationImage}
                    alt="Install"
                    className="w-full aspect-video object-cover rounded-xl border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-video bg-slate-50 border border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400">
                    ไม่มีภาพ
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  2. ภาพผลวัดเสียง dB / หน้าจอตู้ควบคุม (16:9)
                </div>
                {viewingPhotoItem.testProofImage ? (
                  <img
                    src={viewingPhotoItem.testProofImage}
                    alt="Test"
                    className="w-full aspect-video object-cover rounded-xl border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-video bg-slate-50 border border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400">
                    ไม่มีภาพ
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF Export Modal */}
      <TablePdfExportModal<PublicAddressHandoverItem>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="รายงานส่งมอบงานระบบ Public Address (PA Handover Report)"
        subtitle="Public Address System Installation & Commissioning Handover"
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

import React, { useState } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  Network,
  Camera,
  Printer,
  RefreshCw,
  Image as ImageIcon,
  Check,
  X,
} from 'lucide-react';
import { NetworkHandoverItem, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface NetworkHandoverTableProps {
  projectId: string;
  handoverList: NetworkHandoverItem[];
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

export const NetworkHandoverTable: React.FC<NetworkHandoverTableProps> = ({
  projectId,
  handoverList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CommissionStatus>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NetworkHandoverItem | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<NetworkHandoverItem | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [form, setForm] = useState<Partial<NetworkHandoverItem>>({
    nodeCode: '',
    deviceName: '',
    brandModel: '',
    ipAddress: '',
    vlanSummary: '',
    location: '',
    installationImage: '',
    cablingImage: '',
    details: '',
    handoverStatus: 'Passed',
    inspectedBy: '',
    inspectionDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const filteredItems = handoverList.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.nodeCode || '').toLowerCase().includes(q) ||
      (item.deviceName || '').toLowerCase().includes(q) ||
      (item.brandModel || '').toLowerCase().includes(q) ||
      (item.ipAddress || '').toLowerCase().includes(q) ||
      (item.vlanSummary || '').toLowerCase().includes(q) ||
      (item.location || '').toLowerCase().includes(q) ||
      (item.details || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || item.handoverStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalCount = handoverList.length;
  const passedCount = handoverList.filter((i) => i.handoverStatus === 'Passed').length;
  const pendingCount = handoverList.filter(
    (i) => i.handoverStatus === 'Pending' || i.handoverStatus === 'In Progress'
  ).length;
  const failedCount = handoverList.filter((i) => i.handoverStatus === 'Failed').length;

  const handleOpenAdd = () => {
    setEditingItem(null);
    const nextNum = handoverList.length + 1;
    setForm({
      nodeCode: `SW-NODE-${String(nextNum).padStart(2, '0')}`,
      deviceName: '',
      brandModel: '',
      ipAddress: '',
      vlanSummary: '',
      location: '',
      installationImage: '',
      cablingImage: '',
      details: '',
      handoverStatus: 'Passed',
      inspectedBy: '',
      inspectionDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: NetworkHandoverItem) => {
    setEditingItem(item);
    setForm({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const newItem: NetworkHandoverItem = {
      id: editingItem ? editingItem.id : `net-ho-${Date.now()}`,
      projectId,
      nodeCode: (form.nodeCode || '').trim() || `SW-${Date.now().toString().slice(-4)}`,
      deviceName: (form.deviceName || '').trim() || 'Network Switch',
      brandModel: (form.brandModel || '').trim(),
      ipAddress: (form.ipAddress || '').trim(),
      vlanSummary: (form.vlanSummary || '').trim(),
      location: (form.location || '').trim() || '-',
      installationImage: form.installationImage || '',
      cablingImage: form.cablingImage || '',
      details: (form.details || '').trim(),
      handoverStatus: (form.handoverStatus as CommissionStatus) || 'Passed',
      inspectedBy: (form.inspectedBy || '').trim(),
      inspectionDate: form.inspectionDate || new Date().toISOString().split('T')[0],
      notes: (form.notes || '').trim(),
    };
    StorageService.saveNetworkHandover(newItem);
    onRefresh();
    setIsModalOpen(false);
  };

  const handleConfirmDelete = (id: string) => {
    StorageService.deleteNetworkHandover(id);
    setPendingDeleteId(null);
    onRefresh();
  };

  const handleSyncFromSwitches = () => {
    const added = StorageService.syncFromNetworkSwitches(projectId);
    onRefresh();
    setSyncNotice(
      added > 0
        ? `ดึงข้อมูลสวิตช์จากตาราง Network Switch เพิ่ม ${added} รายการแล้ว`
        : 'ข้อมูลสวิตช์ทั้งหมดอยู่ในรายการส่งมอบครบแล้ว'
    );
  };

  const handleQuickImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    item: NetworkHandoverItem,
    field: 'installationImage' | 'cablingImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    resizeTo16x9DataUrl(file, (dataUrl) => {
      StorageService.saveNetworkHandover({ ...item, [field]: dataUrl });
      onRefresh();
    });
    e.target.value = '';
  };

  const handleExportCSV = () => {
    const headers = [
      'รหัสจุด / Switch',
      'ชื่ออุปกรณ์ / ตู้ Rack',
      'ยี่ห้อ / รุ่น',
      'IP Address',
      'VLAN / Uplink',
      'ตำแหน่งติดตั้ง',
      'รายละเอียดผลการตรวจรับ',
      'สถานะส่งมอบ',
      'ผู้ตรวจรับ',
      'วันที่ตรวจรับ',
      'หมายเหตุ',
    ];
    const rows = filteredItems.map((item) => [
      item.nodeCode,
      item.deviceName,
      item.brandModel || '-',
      item.ipAddress || '-',
      item.vlanSummary || '-',
      item.location,
      item.details || '-',
      STATUS_LABELS[item.handoverStatus],
      item.inspectedBy || '-',
      item.inspectionDate || '-',
      item.notes || '-',
    ]);
    StorageService.exportTableToCSV(`Network_Handover_${projectId}`, headers, rows);
  };

  const pdfColumns: ColumnDef<NetworkHandoverItem>[] = [
    { header: 'รหัส / Switch', accessor: (item) => item.nodeCode },
    { header: 'อุปกรณ์ / รุ่น', accessor: (item) => item.brandModel || item.deviceName },
    { header: 'IP Address', accessor: (item) => item.ipAddress || '-' },
    { header: 'ตำแหน่ง / ตู้ Rack', accessor: (item) => item.location },
    { header: 'VLAN / Uplink', accessor: (item) => item.vlanSummary || '-' },
    { header: 'สถานะส่งมอบ', accessor: (item) => STATUS_LABELS[item.handoverStatus] },
    { header: 'ผู้ตรวจรับ', accessor: (item) => item.inspectedBy || '-' },
  ];

  return (
    <div className="space-y-5">
      {/* Header & Summary Card */}
      <div className="bg-white border border-indigo-100/90 rounded-2xl overflow-hidden shadow-[0_2px_10px_-6px_rgba(79,70,229,0.1)]">
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-blue-500 to-sky-500" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600">
              <Network className="w-4 h-4" />
              <span>เอกสารตรวจรับและส่งมอบงานระบบโครงข่ายและสวิตช์</span>
            </div>
            <h2 className="text-lg font-heading font-semibold text-slate-900">
              ส่งมอบระบบโครงข่าย & Switch (Network Handover)
            </h2>
            <p className="text-xs text-slate-500">
              บันทึกภาพถ่ายการติดตั้งตู้ Rack / Switch การจัดระเบียบสาย Patch Panel และผลทดสอบการเชื่อมต่อสำหรับส่งมอบงาน
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncFromSwitches}
              className="px-3.5 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>ดึงจากตาราง Switch</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPdfModalOpen(true)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์เอกสารส่งมอบ</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm shadow-indigo-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มรายการส่งมอบ</span>
            </button>
          </div>
        </div>

        {/* Quiet inline stats row */}
        <div className="px-5 sm:px-6 py-3 bg-indigo-50/40 border-t border-indigo-100/70 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 tabular-nums">
          <span>
            จุดส่งมอบทั้งหมด <strong className="font-mono text-slate-900">{totalCount}</strong> จุด
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-emerald-700">
            ผ่านส่งมอบ <strong className="font-mono">{passedCount}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-amber-700">
            รอ/กำลังตรวจรับ <strong className="font-mono">{pendingCount}</strong>
          </span>
          {failedCount > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-rose-700">
                ต้องแก้ไข <strong className="font-mono">{failedCount}</strong>
              </span>
            </>
          )}
        </div>
      </div>

      {syncNotice && (
        <div className="px-4 py-2.5 bg-blue-50 border border-blue-200/80 rounded-xl text-xs text-blue-800 flex items-center justify-between gap-3">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="text-blue-500 hover:text-blue-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหาชื่อ Switch, รุ่น, IP Address, VLAN, ตู้ Rack..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200/90 rounded-xl overflow-x-auto">
          {(['ALL', 'Passed', 'In Progress', 'Pending', 'Failed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {status === 'ALL' ? 'ทั้งหมด' : STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Handover Table */}
      <div className="bg-white border border-indigo-100/90 rounded-2xl overflow-hidden shadow-[0_2px_10px_-6px_rgba(79,70,229,0.08)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gradient-to-r from-indigo-50/90 via-blue-50/70 to-sky-50/50 text-slate-700 font-semibold text-[11px] border-b border-indigo-100">
                <th className="py-3.5 px-3 text-center w-11">#</th>
                <th className="py-3.5 px-3.5 min-w-[140px]">รหัสจุด / IP</th>
                <th className="py-3.5 px-3.5 min-w-[175px]">อุปกรณ์ & รุ่น / VLAN</th>
                <th className="py-3.5 px-3.5 min-w-[155px]">ตำแหน่ง / ตู้ Rack</th>
                <th className="py-3.5 px-3 text-center min-w-[125px] text-indigo-700">ภาพตู้ Rack / Switch (16:9)</th>
                <th className="py-3.5 px-3 text-center min-w-[125px] text-sky-700">ภาพสาย Patch Panel (16:9)</th>
                <th className="py-3.5 px-3.5 min-w-[180px]">รายละเอียดตรวจรับ</th>
                <th className="py-3.5 px-3.5 min-w-[110px]">สถานะส่งมอบ</th>
                <th className="py-3.5 px-3 text-center w-24">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-50/80 text-slate-800">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-slate-400">
                    <ImageIcon className="w-8 h-8 mx-auto mb-2.5 text-indigo-300" />
                    <div className="text-sm font-medium text-slate-600">
                      ยังไม่มีรายการส่งมอบงานระบบโครงข่าย & Switch
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      กดปุ่ม "ดึงจากตาราง Switch" หรือ "เพิ่มรายการส่งมอบ" เพื่อเริ่มต้นบันทึก
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-indigo-50/30 transition-colors align-top">
                    <td className="py-4 px-3 text-center font-mono text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-4 px-3.5">
                      <div className="font-mono font-semibold text-indigo-700">{item.nodeCode}</div>
                      {item.ipAddress && (
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                          {item.ipAddress}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-3.5">
                      <div className="font-medium text-slate-900">{item.deviceName}</div>
                      {item.brandModel && (
                        <div className="text-[11px] text-slate-600 mt-0.5">{item.brandModel}</div>
                      )}
                      {item.vlanSummary && (
                        <div className="text-[11px] text-indigo-600/90 mt-0.5">{item.vlanSummary}</div>
                      )}
                    </td>
                    <td className="py-4 px-3.5 text-slate-700 leading-relaxed">{item.location}</td>

                    {/* Photo 1: Rack / Switch Installation */}
                    <td className="py-3.5 px-2.5 text-center">
                      {item.installationImage ? (
                        <div className="inline-flex flex-col items-center gap-1">
                          <img
                            src={item.installationImage}
                            alt={`ติดตั้ง ${item.nodeCode}`}
                            onClick={() => setViewingPhotoItem(item)}
                            className="w-24 h-13.5 rounded-lg object-cover border border-indigo-200 hover:border-indigo-500 cursor-pointer transition-colors"
                          />
                          <label className="text-[10px] text-indigo-600 hover:underline cursor-pointer">
                            เปลี่ยนรูป
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleQuickImageUpload(e, item, 'installationImage')}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        <label className="inline-flex flex-col items-center justify-center w-24 h-13.5 border border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/40 rounded-lg text-[10px] font-medium text-indigo-600 cursor-pointer">
                          <Camera className="w-3.5 h-3.5 mb-0.5" />
                          <span>+ ตู้ Rack</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleQuickImageUpload(e, item, 'installationImage')}
                            className="hidden"
                          />
                        </label>
                      )}
                    </td>

                    {/* Photo 2: Patch Panel / Cabling */}
                    <td className="py-3.5 px-2.5 text-center">
                      {item.cablingImage ? (
                        <div className="inline-flex flex-col items-center gap-1">
                          <img
                            src={item.cablingImage}
                            alt={`สายสัญญาณ ${item.nodeCode}`}
                            onClick={() => setViewingPhotoItem(item)}
                            className="w-24 h-13.5 rounded-lg object-cover border border-sky-200 hover:border-sky-500 cursor-pointer transition-colors"
                          />
                          <label className="text-[10px] text-sky-600 hover:underline cursor-pointer">
                            เปลี่ยนรูป
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleQuickImageUpload(e, item, 'cablingImage')}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        <label className="inline-flex flex-col items-center justify-center w-24 h-13.5 border border-dashed border-sky-200 hover:border-sky-500 bg-sky-50/40 rounded-lg text-[10px] font-medium text-sky-600 cursor-pointer">
                          <Camera className="w-3.5 h-3.5 mb-0.5" />
                          <span>+ งานสาย</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleQuickImageUpload(e, item, 'cablingImage')}
                            className="hidden"
                          />
                        </label>
                      )}
                    </td>

                    <td className="py-4 px-3.5 text-slate-600 leading-relaxed">
                      {item.details || item.notes || '-'}
                    </td>

                    <td className="py-4 px-3.5">
                      <div className={`font-semibold ${STATUS_TEXT_CLASS[item.handoverStatus]}`}>
                        {STATUS_LABELS[item.handoverStatus]}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {item.inspectedBy || 'ยังไม่ระบุผู้ตรวจ'}
                      </div>
                      {item.inspectionDate && (
                        <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                          {item.inspectionDate}
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-3 text-center">
                      {pendingDeleteId === item.id ? (
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(item.id)}
                            className="px-2 py-1 text-[11px] font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                          >
                            ลบ
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="px-2 py-1 text-[11px] text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="แก้ไข"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="ลบรายการ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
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
            ? 'แก้ไขรายการส่งมอบระบบโครงข่าย & Switch'
            : 'เพิ่มรายการส่งมอบระบบโครงข่าย & Switch'
        }
        subtitle="บันทึกข้อมูลตู้ Rack สวิตช์เครือข่าย และภาพถ่ายการจัดเก็บสายสัญญาณเพื่อส่งมอบงาน"
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-medium text-slate-700 mb-1">รหัสจุด / ชื่อ Switch *</label>
              <input
                type="text"
                required
                value={form.nodeCode || ''}
                onChange={(e) => setForm({ ...form, nodeCode: e.target.value })}
                placeholder="เช่น SW-FL01-CORE"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">ชื่ออุปกรณ์ / ตู้ Rack *</label>
              <input
                type="text"
                required
                value={form.deviceName || ''}
                onChange={(e) => setForm({ ...form, deviceName: e.target.value })}
                placeholder="เช่น Core Switch ห้องเซิร์ฟเวอร์หลัก"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-medium text-slate-700 mb-1">ยี่ห้อ / รุ่น</label>
              <input
                type="text"
                value={form.brandModel || ''}
                onChange={(e) => setForm({ ...form, brandModel: e.target.value })}
                placeholder="เช่น Cisco Catalyst C9300-24T"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">IP Address</label>
              <input
                type="text"
                value={form.ipAddress || ''}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="เช่น 192.168.10.2"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">VLAN / Uplink</label>
              <input
                type="text"
                value={form.vlanSummary || ''}
                onChange={(e) => setForm({ ...form, vlanSummary: e.target.value })}
                placeholder="เช่น VLAN 10-40 | 10G SFP+"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">ตำแหน่งติดตั้ง / ตู้ Rack *</label>
            <input
              type="text"
              required
              value={form.location || ''}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="เช่น Server Room ชั้น 2 - Rack A (U10)"
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="font-medium text-slate-700">ภาพการติดตั้งในตู้ Rack (16:9)</div>
              {form.installationImage && (
                <img
                  src={form.installationImage}
                  alt="การติดตั้งตู้ Rack"
                  className="w-full aspect-video object-cover rounded-lg border border-slate-200"
                />
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-indigo-400 rounded-lg text-xs font-medium text-slate-700 cursor-pointer">
                <Camera className="w-3.5 h-3.5 text-indigo-500" />
                <span>{form.installationImage ? 'เปลี่ยนรูปภาพ' : 'อัปโหลดรูปภาพ'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      resizeTo16x9DataUrl(file, (url) =>
                        setForm((prev) => ({ ...prev, installationImage: url }))
                      );
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="font-medium text-slate-700">ภาพสาย Patch Panel & Labeling (16:9)</div>
              {form.cablingImage && (
                <img
                  src={form.cablingImage}
                  alt="สาย Patch Panel"
                  className="w-full aspect-video object-cover rounded-lg border border-slate-200"
                />
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-sky-400 rounded-lg text-xs font-medium text-slate-700 cursor-pointer">
                <Camera className="w-3.5 h-3.5 text-sky-500" />
                <span>{form.cablingImage ? 'เปลี่ยนรูปภาพ' : 'อัปโหลดรูปภาพ'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      resizeTo16x9DataUrl(file, (url) =>
                        setForm((prev) => ({ ...prev, cablingImage: url }))
                      );
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">รายละเอียดผลการตรวจรับ</label>
            <textarea
              rows={2}
              value={form.details || ''}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder="บันทึกผลทดสอบ Link Speed, PoE Budget, Labeling และสภาพตู้ Rack..."
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-medium text-slate-700 mb-1">สถานะการส่งมอบ</label>
              <select
                value={form.handoverStatus || 'Passed'}
                onChange={(e) =>
                  setForm({ ...form, handoverStatus: e.target.value as CommissionStatus })
                }
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl cursor-pointer"
              >
                <option value="Passed">ผ่านส่งมอบ (Passed)</option>
                <option value="In Progress">กำลังตรวจรับ (In Progress)</option>
                <option value="Pending">รอตรวจรับ (Pending)</option>
                <option value="Failed">ต้องแก้ไข (Failed)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">ผู้ตรวจรับ / วิศวกร</label>
              <input
                type="text"
                value={form.inspectedBy || ''}
                onChange={(e) => setForm({ ...form, inspectedBy: e.target.value })}
                placeholder="เช่น วิศวกรสมชาย สายฟ้า"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">วันที่ตรวจรับ</label>
              <input
                type="date"
                value={form.inspectionDate || ''}
                onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>บันทึกข้อมูลส่งมอบ</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Photo Preview Modal */}
      {viewingPhotoItem && (
        <Modal
          isOpen={!!viewingPhotoItem}
          onClose={() => setViewingPhotoItem(null)}
          title={`ภาพถ่ายส่งมอบระบบโครงข่าย: ${viewingPhotoItem.nodeCode}`}
          subtitle={`${viewingPhotoItem.deviceName} · ${viewingPhotoItem.location}`}
          maxWidth="xl"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-indigo-700">1. ภาพการติดตั้งในตู้ Rack (16:9)</div>
              {viewingPhotoItem.installationImage ? (
                <img
                  src={viewingPhotoItem.installationImage}
                  alt="การติดตั้งตู้ Rack"
                  className="w-full aspect-video object-cover rounded-xl border border-slate-200"
                />
              ) : (
                <div className="aspect-video rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  ยังไม่มีรูปภาพตู้ Rack
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-sky-700">2. ภาพสาย Patch Panel & Labeling (16:9)</div>
              {viewingPhotoItem.cablingImage ? (
                <img
                  src={viewingPhotoItem.cablingImage}
                  alt="สาย Patch Panel"
                  className="w-full aspect-video object-cover rounded-xl border border-slate-200"
                />
              ) : (
                <div className="aspect-video rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  ยังไม่มีรูปภาพงานสายสัญญาณ
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* PDF Export Modal */}
      <TablePdfExportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="รายงานการส่งมอบงานระบบโครงข่าย & Switch (Network Handover Report)"
        subtitle="สรุปรายการตรวจรับมอบตู้ Rack สวิตช์เครือข่าย และงานเดินสายสัญญาณ"
        projectId={projectId}
        columns={pdfColumns}
        data={filteredItems}
        summaryStats={{
          total: totalCount,
          passed: passedCount,
          pending: pendingCount,
          failed: failedCount,
        }}
      />
    </div>
  );
};

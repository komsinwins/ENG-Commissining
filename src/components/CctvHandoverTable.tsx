import React, { useState } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Camera,
  Upload,
  X,
  Printer,
  Eye,
  RefreshCw,
  Image as ImageIcon,
  Check,
  Building,
  UserCheck,
} from 'lucide-react';
import { CctvHandoverItem, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface CctvHandoverTableProps {
  projectId: string;
  handoverList: CctvHandoverItem[];
  onRefresh: () => void;
}

export const CctvHandoverTable: React.FC<CctvHandoverTableProps> = ({
  projectId,
  handoverList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CctvHandoverItem | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<CctvHandoverItem | null>(null);

  const [form, setForm] = useState<Partial<CctvHandoverItem>>({
    cameraId: '',
    cameraName: '',
    location: '',
    modelBrand: '',
    ipAddress: '',
    installationImage: '',
    viewAngleImage: '',
    details: '',
    handoverStatus: 'Passed',
    inspectedBy: '',
    inspectionDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  // Filter items
  const filteredItems = handoverList.filter((item) => {
    const matchesSearch =
      (item.cameraId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.cameraName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.location || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.details || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.ipAddress || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || item.handoverStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // 16:9 Image Upload & Auto-Crop Canvas Helper
  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'installationImage' | 'viewAngleImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Standard 16:9 aspect ratio target dimensions
        const TARGET_WIDTH = 1280;
        const TARGET_HEIGHT = 720;

        canvas.width = TARGET_WIDTH;
        canvas.height = TARGET_HEIGHT;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          // Fill background in dark slate for padding if needed
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);

          // Calculate center crop maintaining 16:9 aspect ratio
          const srcAspect = img.width / img.height;
          const targetAspect = 16 / 9;

          let renderableWidth, renderableHeight, xStart, yStart;

          if (srcAspect > targetAspect) {
            // Source is wider than 16:9 - crop horizontally
            renderableHeight = img.height;
            renderableWidth = img.height * targetAspect;
            xStart = (img.width - renderableWidth) / 2;
            yStart = 0;
          } else {
            // Source is taller than 16:9 - crop vertically
            renderableWidth = img.width;
            renderableHeight = img.width / targetAspect;
            xStart = 0;
            yStart = (img.height - renderableHeight) / 2;
          }

          ctx.drawImage(
            img,
            xStart,
            yStart,
            renderableWidth,
            renderableHeight,
            0,
            0,
            TARGET_WIDTH,
            TARGET_HEIGHT
          );

          // Quality 0.75 JPEG
          const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
          setForm((prev) => ({ ...prev, [field]: dataUrl }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      cameraId: `CAM-${(handoverList.length + 1).toString().padStart(2, '0')}`,
      cameraName: '',
      location: '',
      modelBrand: '',
      ipAddress: '',
      installationImage: '',
      viewAngleImage: '',
      details: '',
      handoverStatus: 'Passed',
      inspectedBy: '',
      inspectionDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CctvHandoverItem) => {
    setEditingItem(item);
    setForm({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('คุณต้องการลบรายการส่งมอบกล้องนี้ใช่หรือไม่?')) {
      StorageService.deleteCctvHandover(id);
      onRefresh();
    }
  };

  const handleSyncFromCctv = () => {
    const addedCount = StorageService.syncFromCctvConfigs(projectId);
    if (addedCount > 0) {
      alert(`ดึงข้อมูลกล้อง CCTV สำเร็จ! เพิ่มรายการใหม่ ${addedCount} รายการ`);
      onRefresh();
    } else {
      alert('ข้อมูลกล้อง CCTV ในระบบตรงกันทั้งหมดแล้ว หรือยังไม่มีกล้องในตารางหลัก');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.cameraId || !form.cameraName) {
      alert('กรุณากรอกรหัสกล้องและชื่อกล้อง');
      return;
    }

    const newItem: CctvHandoverItem = {
      id: editingItem ? editingItem.id : `cctv-ho-${Date.now()}`,
      projectId,
      cameraId: form.cameraId || '',
      cameraName: form.cameraName || '',
      location: form.location || '',
      modelBrand: form.modelBrand || '',
      ipAddress: form.ipAddress || '',
      installationImage: form.installationImage || '',
      viewAngleImage: form.viewAngleImage || '',
      details: form.details || '',
      handoverStatus: (form.handoverStatus as CommissionStatus) || 'Passed',
      inspectedBy: form.inspectedBy || '',
      inspectionDate: form.inspectionDate || new Date().toISOString().split('T')[0],
      notes: form.notes || '',
    };

    StorageService.saveCctvHandover(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleExportCSV = () => {
    const headers = [
      'รหัสกล้อง (Camera ID)',
      'ชื่อกล้อง (Camera Name)',
      'ตำแหน่งติดตั้ง (Location)',
      'ยี่ห้อ/รุ่น (Model)',
      'IP Address',
      'สถานะส่งมอบ (Status)',
      'ผู้ตรวจรับ (Inspector)',
      'วันที่ตรวจ (Date)',
      'รายละเอียดการติดตั้งและมุมภาพ (Details)',
      'มีรูปจุดติดตั้ง',
      'มีรูปมุมภาพที่ได้',
    ];

    const rows = filteredItems.map((item) => [
      item.cameraId,
      item.cameraName,
      item.location,
      item.modelBrand || '',
      item.ipAddress || '',
      item.handoverStatus,
      item.inspectedBy || '',
      item.inspectionDate || '',
      item.details || '',
      item.installationImage ? 'มี (Yes)' : 'ไม่มี (No)',
      item.viewAngleImage ? 'มี (Yes)' : 'ไม่มี (No)',
    ]);

    StorageService.exportTableToCSV('CCTV_Handover_Document_Report', headers, rows);
  };

  const getStatusBadge = (status: CommissionStatus) => {
    switch (status) {
      case 'Passed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ผ่านการตรวจรับ (Passed)
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold border border-amber-300">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            รอปรับมุมภาพ (Adjustment)
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-800 rounded-full text-xs font-bold border border-slate-300">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            รอดำเนินการ (Pending)
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-100 text-rose-800 rounded-full text-xs font-bold border border-rose-300">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            ไม่อนุมัติ (Failed)
          </span>
        );
    }
  };

  // Stats
  const totalCount = filteredItems.length;
  const passedCount = filteredItems.filter((i) => i.handoverStatus === 'Passed').length;
  const inProgressCount = filteredItems.filter((i) => i.handoverStatus === 'In Progress' || i.handoverStatus === 'Pending').length;
  const photoCompleteCount = filteredItems.filter((i) => i.installationImage && i.viewAngleImage).length;

  return (
    <div className="space-y-4">
      {/* Top Banner Card */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-5 rounded-2xl shadow-xl border border-blue-900/50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 rounded-full text-[11px] font-mono font-bold border border-blue-400/30">
                16:9 HANDOVER DOCUMENTATION
              </span>
              <span className="text-slate-400 text-xs">ระบบส่งมอบงานกล้องวงจรปิด</span>
            </div>
            <h2 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
              <Camera className="w-6 h-6 text-blue-400" />
              เอกสารส่งมอบงานระบบ CCTV (CCTV Handover Documentation)
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              จัดเก็บภาพถ่ายจุดติดตั้งและมุมภาพที่ได้สัดส่วน 16:9 สำหรับประกอบเอกสารส่งมอบงาน (Handover Report) พร้อมระบบดึงข้อมูลกล้องอัตโนมัติ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSyncFromCctv}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 border border-blue-400/40"
              title="ดึงกล้องจากตาราง CctvConfig มาสร้างเป็นรายการตรวจรับอัตโนมัติ"
            >
              <RefreshCw className="w-4 h-4 text-blue-200" />
              <span>ดึงข้อมูลจากตาราง CCTV</span>
            </button>

            <button
              onClick={handleOpenAdd}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 border border-emerald-400/40"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรายการกล้อง</span>
            </button>
          </div>
        </div>

        {/* Quick Summary Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800/80 text-xs">
          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-bold">
              {totalCount}
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-semibold">จำนวนกล้องทั้งหมด</div>
              <div className="text-sm font-bold text-white">{totalCount} รายการ</div>
            </div>
          </div>

          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
              {passedCount}
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-semibold">ตรวจผ่านสมบูรณ์</div>
              <div className="text-sm font-bold text-emerald-400">{passedCount} รายการ</div>
            </div>
          </div>

          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 font-bold">
              {inProgressCount}
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-semibold">รอปรับมุม / รอดำเนินการ</div>
              <div className="text-sm font-bold text-amber-400">{inProgressCount} รายการ</div>
            </div>
          </div>

          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold">
              {photoCompleteCount}
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-semibold">มีรูปครบ 2 ภาพ (16:9)</div>
              <div className="text-sm font-bold text-indigo-300">{photoCompleteCount} / {totalCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Export */}
      <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row items-center gap-2">
          {/* Search Box */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหารหัสกล้อง, ตำแหน่ง, รายละเอียด..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Status Filter Dropdown */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">สถานะทั้งหมด</option>
              <option value="Passed">ผ่านการตรวจรับ (Passed)</option>
              <option value="In Progress">รอปรับมุมภาพ (In Progress)</option>
              <option value="Pending">รอดำเนินการ (Pending)</option>
              <option value="Failed">ไม่อนุมัติ (Failed)</option>
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border border-slate-300"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 border border-rose-500"
          >
            <Printer className="w-3.5 h-3.5 text-rose-200" />
            <span>พิมพ์รายงาน PDF</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[11px] border-b border-slate-800">
                <th className="py-3 px-3 text-center w-12">ลำดับ</th>
                <th className="py-3 px-4">รหัสกล้อง / ชื่อกล้อง</th>
                <th className="py-3 px-4">ตำแหน่งติดตั้ง & IP</th>
                <th className="py-3 px-4 text-center w-48">1. ภาพจุดติดตั้ง (16:9)</th>
                <th className="py-3 px-4 text-center w-48">2. ภาพมุมภาพที่ได้ (16:9)</th>
                <th className="py-3 px-4">รายละเอียดการตรวจรับ</th>
                <th className="py-3 px-3 text-center">สถานะ</th>
                <th className="py-3 px-3 text-center">ผู้ตรวจ/วันที่</th>
                <th className="py-3 px-3 text-center w-24">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <Camera className="w-10 h-10 mx-auto mb-2 opacity-30 text-blue-500" />
                    <p className="font-semibold text-slate-600">ยังไม่มีข้อมูลในตารางส่งมอบกล้อง CCTV</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      สามารถกด <strong className="text-blue-600">"ดึงข้อมูลจากตาราง CCTV"</strong> หรือกดเพิ่มรายการกล้องเพื่อสร้างเอกสารส่งมอบ
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 text-center font-mono text-slate-400 font-bold">
                      {idx + 1}
                    </td>

                    {/* Camera ID & Name */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-bold text-blue-900 font-mono text-xs">
                        <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded-sm">
                          {item.cameraId}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-800 mt-1 text-xs">{item.cameraName}</div>
                      {item.modelBrand && (
                        <div className="text-[10px] text-slate-500 mt-0.5">{item.modelBrand}</div>
                      )}
                    </td>

                    {/* Location & IP */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 flex items-center gap-1">
                        <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{item.location}</span>
                      </div>
                      {item.ipAddress && (
                        <div className="font-mono text-[11px] text-indigo-600 font-bold mt-0.5">
                          IP: {item.ipAddress}
                        </div>
                      )}
                    </td>

                    {/* Photo 1: Installation Image (16:9) */}
                    <td className="py-3 px-4 text-center">
                      {item.installationImage ? (
                        <div
                          onClick={() => setViewingPhotoItem(item)}
                          className="relative group cursor-pointer overflow-hidden rounded-lg border border-slate-300 aspect-16/9 bg-slate-900 shadow-2xs hover:border-blue-500 transition-all max-w-[160px] mx-auto"
                        >
                          <img
                            src={item.installationImage}
                            alt="จุดติดตั้ง"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold gap-1">
                            <Eye className="w-3.5 h-3.5" /> ขยายรูป
                          </div>
                          <span className="absolute bottom-1 left-1 px-1 py-0.2 bg-black/70 text-white rounded-xs text-[9px] font-mono">
                            16:9
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="px-2 py-2 border border-dashed border-slate-300 hover:border-blue-400 rounded-lg text-[10px] text-slate-400 hover:text-blue-600 flex flex-col items-center justify-center gap-0.5 w-32 aspect-16/9 mx-auto transition-colors bg-slate-50/50"
                        >
                          <Camera className="w-4 h-4 text-slate-400" />
                          <span>+ เพิ่มภาพจุดติดตั้ง</span>
                        </button>
                      )}
                    </td>

                    {/* Photo 2: View Angle Image (16:9) */}
                    <td className="py-3 px-4 text-center">
                      {item.viewAngleImage ? (
                        <div
                          onClick={() => setViewingPhotoItem(item)}
                          className="relative group cursor-pointer overflow-hidden rounded-lg border border-emerald-400 aspect-16/9 bg-slate-900 shadow-2xs hover:border-emerald-600 transition-all max-w-[160px] mx-auto"
                        >
                          <img
                            src={item.viewAngleImage}
                            alt="มุมภาพที่ได้"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-emerald-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold gap-1">
                            <Eye className="w-3.5 h-3.5" /> ขยายรูป
                          </div>
                          <span className="absolute bottom-1 left-1 px-1 py-0.2 bg-emerald-900/80 text-white rounded-xs text-[9px] font-mono">
                            16:9 LIVE
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="px-2 py-2 border border-dashed border-slate-300 hover:border-emerald-400 rounded-lg text-[10px] text-slate-400 hover:text-emerald-600 flex flex-col items-center justify-center gap-0.5 w-32 aspect-16/9 mx-auto transition-colors bg-slate-50/50"
                        >
                          <Camera className="w-4 h-4 text-slate-400" />
                          <span>+ เพิ่มภาพมุมภาพ</span>
                        </button>
                      )}
                    </td>

                    {/* Details / Notes */}
                    <td className="py-3 px-4">
                      <div className="text-slate-800 text-xs line-clamp-3 leading-relaxed whitespace-pre-wrap">
                        {item.details || <span className="text-slate-400 italic">ไม่มีรายละเอียด</span>}
                      </div>
                      {item.notes && (
                        <div className="text-[10px] text-slate-500 mt-1 font-medium bg-slate-100 px-1.5 py-0.5 rounded-xs inline-block">
                          หมายเหตุ: {item.notes}
                        </div>
                      )}
                    </td>

                    {/* Handover Status */}
                    <td className="py-3 px-3 text-center">
                      {getStatusBadge(item.handoverStatus)}
                    </td>

                    {/* Inspector / Date */}
                    <td className="py-3 px-3 text-center">
                      <div className="font-semibold text-slate-700 text-[11px] flex items-center justify-center gap-1">
                        <UserCheck className="w-3 h-3 text-slate-400" />
                        <span>{item.inspectedBy || '-'}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {item.inspectionDate || '-'}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {(item.installationImage || item.viewAngleImage) && (
                          <button
                            onClick={() => setViewingPhotoItem(item)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="ดูรูปภาพ 16:9 ขนาดใหญ่"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="แก้ไข"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="ลบ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Form Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingItem ? 'แก้ไขเอกสารส่งมอบกล้อง CCTV' : 'เพิ่มรายการตรวจรับส่งมอบกล้อง CCTV'}
          subtitle="กรอกรายละเอียดกล้อง และอัปโหลดภาพถ่ายจุดติดตั้ง/มุมภาพที่ได้ (อัตราส่วน 16:9)"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  รหัสกล้อง (Camera ID) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CAM-FL01-01"
                  value={form.cameraId}
                  onChange={(e) => setForm({ ...form, cameraId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ชื่อกล้อง / จุดติดตั้ง <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. กล้องโถงลิฟต์ ชั้น 1"
                  value={form.cameraName}
                  onChange={(e) => setForm({ ...form, cameraName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ตำแหน่งติดตั้ง</label>
                <input
                  type="text"
                  placeholder="e.g. โถงลิฟต์ ชั้น 1"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ยี่ห้อ / รุ่นกล้อง</label>
                <input
                  type="text"
                  placeholder="e.g. Hikvision 4K Dome"
                  value={form.modelBrand}
                  onChange={(e) => setForm({ ...form, modelBrand: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">IP Address</label>
                <input
                  type="text"
                  placeholder="e.g. 192.168.20.101"
                  value={form.ipAddress}
                  onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-medium text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* 16:9 Photo Upload Section */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-blue-400" />
                  การอัปโหลดรูปภาพส่งมอบงาน (มาตรฐานอัตราส่วน 16:9)
                </span>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-400/30">
                  ASPECT RATIO 16:9 AUTO-CROP
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Installation Image Box */}
                <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                  <label className="block text-[11px] font-bold text-slate-200 mb-1.5">
                    1. ภาพจุดติดตั้งกล้อง (Camera Installation Point)
                  </label>
                  {form.installationImage ? (
                    <div className="relative group rounded-lg overflow-hidden border border-blue-500/50 aspect-16/9 bg-black flex items-center justify-center">
                      <img
                        src={form.installationImage}
                        alt="ภาพจุดติดตั้ง"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, installationImage: '' })}
                        className="absolute top-1.5 right-1.5 p-1 bg-rose-600 text-white rounded-full hover:bg-rose-700 shadow-md transition-transform group-hover:scale-105"
                        title="ลบรูปภาพจุดติดตั้ง"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 bg-black/80 text-blue-400 text-[9px] font-mono font-bold rounded-xs">
                        16:9 OK
                      </span>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center aspect-16/9 border-2 border-dashed border-slate-600 hover:border-blue-400 rounded-lg cursor-pointer bg-slate-900/50 hover:bg-blue-950/30 transition-colors">
                      <Upload className="w-5 h-5 text-blue-400 mb-1" />
                      <span className="text-[11px] font-semibold text-slate-300">
                        อัปโหลดภาพจุดติดตั้ง
                      </span>
                      <span className="text-[9px] text-slate-500 mt-0.5">ระบบจะปรับขนาดเป็นสัดส่วน 16:9</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, 'installationImage')}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* 2. View Angle Image Box */}
                <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                  <label className="block text-[11px] font-bold text-slate-200 mb-1.5">
                    2. ภาพมุมภาพที่ได้ (Live View Angle Photo)
                  </label>
                  {form.viewAngleImage ? (
                    <div className="relative group rounded-lg overflow-hidden border border-emerald-500/50 aspect-16/9 bg-black flex items-center justify-center">
                      <img
                        src={form.viewAngleImage}
                        alt="ภาพมุมภาพที่ได้"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, viewAngleImage: '' })}
                        className="absolute top-1.5 right-1.5 p-1 bg-rose-600 text-white rounded-full hover:bg-rose-700 shadow-md transition-transform group-hover:scale-105"
                        title="ลบรูปภาพมุมภาพ"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 bg-black/80 text-emerald-400 text-[9px] font-mono font-bold rounded-xs">
                        16:9 LIVE OK
                      </span>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center aspect-16/9 border-2 border-dashed border-slate-600 hover:border-emerald-400 rounded-lg cursor-pointer bg-slate-900/50 hover:bg-emerald-950/30 transition-colors">
                      <Upload className="w-5 h-5 text-emerald-400 mb-1" />
                      <span className="text-[11px] font-semibold text-slate-300">
                        อัปโหลดภาพมุมภาพที่ได้
                      </span>
                      <span className="text-[9px] text-slate-500 mt-0.5">ระบบจะปรับขนาดเป็นสัดส่วน 16:9</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, 'viewAngleImage')}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Details Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รายละเอียดการติดตั้งและตรวจรับ (Details)
              </label>
              <textarea
                rows={3}
                placeholder="ระบุรายละเอียด เช่น ระดับความสูง ทิศทาง มุมกล้อง ระยะโฟกัส การย้อนแสง (WDR) หรือผลการทดสอบ..."
                value={form.details}
                onChange={(e) => setForm({ ...form, details: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">สถานะการส่งมอบ</label>
                <select
                  value={form.handoverStatus}
                  onChange={(e) =>
                    setForm({ ...form, handoverStatus: e.target.value as CommissionStatus })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Passed">ผ่านการตรวจรับ (Passed)</option>
                  <option value="In Progress">รอปรับมุมภาพ (In Progress)</option>
                  <option value="Pending">รอดำเนินการ (Pending)</option>
                  <option value="Failed">ไม่อนุมัติ (Failed)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ผู้ตรวจรับ / วิศวกร</label>
                <input
                  type="text"
                  placeholder="e.g. วิศวกรสมชาย สายฟ้า"
                  value={form.inspectedBy}
                  onChange={(e) => setForm({ ...form, inspectedBy: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">วันที่ตรวจรับ</label>
                <input
                  type="date"
                  value={form.inspectionDate}
                  onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
              <input
                type="text"
                placeholder="หมายเหตุหรือเงื่อนไขพิเศษ..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-sm"
              >
                บันทึกข้อมูลส่งมอบ
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Lightbox Photo Modal */}
      {viewingPhotoItem && (
        <Modal
          isOpen={!!viewingPhotoItem}
          onClose={() => setViewingPhotoItem(null)}
          title={`รูปถ่ายส่งมอบงานกล้อง: ${viewingPhotoItem.cameraId} - ${viewingPhotoItem.cameraName}`}
          subtitle={`ตำแหน่ง: ${viewingPhotoItem.location} | IP: ${viewingPhotoItem.ipAddress || '-'} | สถานะ: ${viewingPhotoItem.handoverStatus}`}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Photo 1: Installation Point */}
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 text-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-blue-400" />
                      1. ภาพจุดติดตั้งกล้อง (16:9)
                    </span>
                    <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-400/30">
                      INSTALLATION POINT
                    </span>
                  </div>
                  {viewingPhotoItem.installationImage ? (
                    <div className="relative group overflow-hidden rounded-lg border border-slate-700 aspect-16/9 bg-black flex items-center justify-center">
                      <img
                        src={viewingPhotoItem.installationImage}
                        alt="ภาพจุดติดตั้ง"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-16/9 border-2 border-dashed border-slate-700 rounded-lg flex flex-col items-center justify-center text-slate-500 bg-slate-950">
                      <ImageIcon className="w-8 h-8 mb-1 opacity-40" />
                      <span className="text-xs">ไม่มีรูปภาพจุดติดตั้งกล้อง</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Photo 2: Live View Angle */}
              <div className="bg-emerald-950 p-3 rounded-xl border border-emerald-900 text-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      2. ภาพมุมภาพที่ได้ (16:9 Live View)
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-400/30">
                      CAMERA VIEW ANGLE
                    </span>
                  </div>
                  {viewingPhotoItem.viewAngleImage ? (
                    <div className="relative group overflow-hidden rounded-lg border border-emerald-800 aspect-16/9 bg-black flex items-center justify-center">
                      <img
                        src={viewingPhotoItem.viewAngleImage}
                        alt="ภาพมุมภาพที่ได้"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-16/9 border-2 border-dashed border-emerald-900 rounded-lg flex flex-col items-center justify-center text-emerald-600 bg-emerald-950/50">
                      <ImageIcon className="w-8 h-8 mb-1 opacity-40" />
                      <span className="text-xs">ไม่มีรูปภาพมุมภาพที่ได้</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Detailed Inspection Notes */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="font-bold text-slate-800">รายละเอียดและผลการตรวจรับ:</div>
              <div className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                {viewingPhotoItem.details || 'ไม่มีรายละเอียดเพิ่มเติม'}
              </div>
              <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                <div>ผู้ตรวจรับ: <span className="font-bold text-slate-800">{viewingPhotoItem.inspectedBy || '-'}</span></div>
                <div>วันที่ตรวจรับ: <span className="font-mono font-bold text-slate-800">{viewingPhotoItem.inspectionDate || '-'}</span></div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => {
                  const item = viewingPhotoItem;
                  setViewingPhotoItem(null);
                  handleOpenEdit(item);
                }}
                className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold rounded-lg border border-blue-200 flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>แก้ไขข้อมูล / เปลี่ยนรูปภาพ</span>
              </button>

              <button
                type="button"
                onClick={() => setViewingPhotoItem(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* PDF Export Modal */}
      <TablePdfExportModal<CctvHandoverItem>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="เอกสารและรายงานส่งมอบงานระบบกล้องวงจรปิด (CCTV Handover Documentation)"
        subtitle="รายงานจัดเก็บภาพถ่ายจุดติดตั้งและมุมภาพที่ได้ (16:9 Aspect Ratio) พร้อมรายละเอียดส่งมอบงาน"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((e) => e.handoverStatus === 'Passed').length,
          pending: filteredItems.filter((e) => e.handoverStatus === 'Pending' || e.handoverStatus === 'In Progress').length,
          failed: filteredItems.filter((e) => e.handoverStatus === 'Failed').length,
        }}
        columns={[
          { header: 'รหัสกล้อง', accessor: (item) => item.cameraId, className: 'font-mono font-bold text-blue-900' },
          { header: 'ชื่อกล้อง / จุดติดตั้ง', accessor: (item) => item.cameraName, className: 'font-bold' },
          { header: 'ตำแหน่งติดตั้ง', accessor: (item) => item.location },
          { header: 'IP Address', accessor: (item) => item.ipAddress || '-', className: 'font-mono' },
          { header: 'รายละเอียดตรวจรับ', accessor: (item) => item.details || '-' },
          { header: 'สถานะส่งมอบ', accessor: (item) => item.handoverStatus, className: 'font-bold' },
          { header: 'ผู้ตรวจ/วันที่', accessor: (item) => `${item.inspectedBy || '-'} (${item.inspectionDate || '-'})` },
        ]}
      />
    </div>
  );
};

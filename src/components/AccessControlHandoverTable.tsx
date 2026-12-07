import React, { useState } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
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
  KeyRound,
  ShieldCheck,
  DoorClosed,
  Lock,
} from 'lucide-react';
import { AccessControlHandoverItem, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface AccessControlHandoverTableProps {
  projectId: string;
  handoverList: AccessControlHandoverItem[];
  onRefresh: () => void;
}

export const PHOTO_SLOTS = [
  {
    key: 'readerImage' as const,
    legacyKey: 'installationImage' as const,
    label: '1. หัวอ่าน / สแกนใบหน้า (Reader)',
    shortLabel: '1. Reader',
    placeholder: 'อัปโหลดรูปจุดติดตั้ง & หัวอ่าน',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
    description: 'หัวอ่าน / สแกนใบหน้า',
  },
  {
    key: 'lockImage' as const,
    legacyKey: 'lockControllerImage' as const,
    label: '2. กลอนประตู (EM Lock / Bolt)',
    shortLabel: '2. Lock',
    placeholder: 'อัปโหลดรูปกลอนประตู',
    badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    description: 'กลอนไฟฟ้า / EM Lock',
  },
  {
    key: 'exitButtonImage' as const,
    label: '3. ปุ่มกดทางออก (Exit Switch / Sensor)',
    shortLabel: '3. Exit Switch',
    placeholder: 'อัปโหลดรูปปุ่มกดทางออก',
    badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    description: 'ปุ่มกดออก / Touch Switch',
  },
  {
    key: 'controllerImage' as const,
    label: '4. ตู้ Controller & Power Supply',
    shortLabel: '4. Controller',
    placeholder: 'อัปโหลดรูปตู้ Controller',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
    description: 'ตู้ควบคุม & แบตเตอรี่',
  },
  {
    key: 'doorOverviewImage' as const,
    label: '5. สภาพรวมประตู & วงกบ (Door Overview)',
    shortLabel: '5. Overview',
    placeholder: 'อัปโหลดรูปสภาพรวมประตู',
    badgeBg: 'bg-green-100 text-green-900 border-green-300',
    description: 'ภาพรวมบานประตู & วงกบ',
  },
  {
    key: 'wiringImage' as const,
    label: '6. เดินสาย & ท่อร้อยสาย (Wiring)',
    shortLabel: '6. Wiring',
    placeholder: 'อัปโหลดรูปงานเดินสาย & ท่อ',
    badgeBg: 'bg-purple-100 text-purple-900 border-purple-300',
    description: 'งานเดินสาย & ท่อร้อยสาย',
  },
] as const;

export function getSlotImage(item: Partial<AccessControlHandoverItem>, slotIndex: number): string {
  if (!item) return '';
  const slot = PHOTO_SLOTS[slotIndex];
  if (!slot) return '';
  const val = item[slot.key as keyof AccessControlHandoverItem];
  if (val && typeof val === 'string') return val;
  if ('legacyKey' in slot && slot.legacyKey) {
    const legacyVal = item[slot.legacyKey as keyof AccessControlHandoverItem];
    if (legacyVal && typeof legacyVal === 'string') return legacyVal;
  }
  if (item.images && item.images[slotIndex]) return item.images[slotIndex];
  return '';
}

export function countItemPhotos(item: AccessControlHandoverItem): number {
  let count = 0;
  for (let i = 0; i < 6; i++) {
    if (getSlotImage(item, i)) count++;
  }
  return count;
}

export const AccessControlHandoverTable: React.FC<AccessControlHandoverTableProps> = ({
  projectId,
  handoverList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AccessControlHandoverItem | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<AccessControlHandoverItem | null>(null);

  const [form, setForm] = useState<Partial<AccessControlHandoverItem>>({
    doorNumber: 'DOOR-01',
    doorName: '',
    location: '',
    controllerInfo: '',
    readerType: 'Face Recognition',
    lockType: 'EM Lock (Magnetic)',
    readerImage: '',
    lockImage: '',
    exitButtonImage: '',
    controllerImage: '',
    doorOverviewImage: '',
    wiringImage: '',
    installationImage: '',
    lockControllerImage: '',
    details: '',
    handoverStatus: 'Passed',
    inspectedBy: '',
    inspectionDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  // Filter items
  const filteredItems = handoverList.filter((item) => {
    const matchesSearch =
      (item.doorNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.doorName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.location || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.controllerInfo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.readerType || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.lockType || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.details || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || item.handoverStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // 16:9 Image Upload & Auto-Crop Canvas Helper for 6 Photo Fields
  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: keyof AccessControlHandoverItem
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const TARGET_WIDTH = 1280;
        const TARGET_HEIGHT = 720;

        canvas.width = TARGET_WIDTH;
        canvas.height = TARGET_HEIGHT;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);

          const sourceAspect = img.width / img.height;
          const targetAspect = TARGET_WIDTH / TARGET_HEIGHT;

          let renderWidth = TARGET_WIDTH;
          let renderHeight = TARGET_HEIGHT;
          let offsetX = 0;
          let offsetY = 0;

          if (sourceAspect > targetAspect) {
            renderHeight = TARGET_HEIGHT;
            renderWidth = img.width * (TARGET_HEIGHT / img.height);
            offsetX = (TARGET_WIDTH - renderWidth) / 2;
          } else {
            renderWidth = TARGET_WIDTH;
            renderHeight = img.height * (TARGET_WIDTH / img.width);
            offsetY = (TARGET_HEIGHT - renderHeight) / 2;
          }

          ctx.drawImage(img, offsetX, offsetY, renderWidth, renderHeight);
          const base64Data = canvas.toDataURL('image/jpeg', 0.85);

          setForm((prev) => {
            const updated = {
              ...prev,
              [field]: base64Data,
            };
            // Keep legacy fallback synced
            if (field === 'readerImage') updated.installationImage = base64Data;
            if (field === 'lockImage') updated.lockControllerImage = base64Data;
            return updated;
          });
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    const nextDoor = handoverList.length + 1;
    setForm({
      doorNumber: `DOOR-${nextDoor < 10 ? '0' + nextDoor : nextDoor}`,
      doorName: `ประตูทางเข้าห้องทำงาน ${100 + nextDoor}`,
      location: `โถงทางเดิน ชั้น 1`,
      controllerInfo: `ACC-CTRL-FL01 (IP: 192.168.30.10)`,
      readerType: 'Face Recognition (สแกนใบหน้า + บัตร)',
      lockType: 'EM Lock (Magnetic) 600lbs',
      readerImage: '',
      lockImage: '',
      exitButtonImage: '',
      controllerImage: '',
      doorOverviewImage: '',
      wiringImage: '',
      installationImage: '',
      lockControllerImage: '',
      details: 'ทดสอบการสแกนใบหน้าและบัตรประจำตัว ปลดล็อกประตูราบรื่น และทดสอบ Fire Interlock ปลดล็อกอัตโนมัติ',
      handoverStatus: 'Passed',
      inspectedBy: 'วิศวกรสมชาย สายฟ้า',
      inspectionDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: AccessControlHandoverItem) => {
    setEditingItem(item);
    setForm({
      ...item,
      readerImage: getSlotImage(item, 0),
      lockImage: getSlotImage(item, 1),
      exitButtonImage: getSlotImage(item, 2),
      controllerImage: getSlotImage(item, 3),
      doorOverviewImage: getSlotImage(item, 4),
      wiringImage: getSlotImage(item, 5),
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('คุณต้องการลบรายการส่งมอบงาน Access Control นี้ใช่หรือไม่?')) {
      StorageService.deleteAccessControlHandover(id);
      onRefresh();
    }
  };

  const handleSyncFromConfigs = () => {
    const added = StorageService.syncFromAccessControlConfigs(projectId);
    if (added > 0) {
      alert(`ดึงรายการประตูจากตารางตั้งค่าสำเร็จ เพิ่ม ${added} รายการ`);
      onRefresh();
    } else {
      alert('รายการประตูส่งมอบงานตรงกันแล้ว ไม่พบข้อมูลประตูใหม่');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.doorNumber || !form.doorName) return;

    const rImg = form.readerImage || form.installationImage || '';
    const lImg = form.lockImage || form.lockControllerImage || '';
    const eImg = form.exitButtonImage || '';
    const cImg = form.controllerImage || '';
    const dImg = form.doorOverviewImage || '';
    const wImg = form.wiringImage || '';

    const newItem: AccessControlHandoverItem = {
      id: editingItem ? editingItem.id : `acc-ho-${Date.now()}`,
      projectId,
      doorNumber: form.doorNumber || '',
      doorName: form.doorName || '',
      location: form.location || '',
      controllerInfo: form.controllerInfo || '',
      readerType: form.readerType || '',
      lockType: form.lockType || '',
      readerImage: rImg,
      lockImage: lImg,
      exitButtonImage: eImg,
      controllerImage: cImg,
      doorOverviewImage: dImg,
      wiringImage: wImg,
      installationImage: rImg,
      lockControllerImage: lImg,
      details: form.details || '',
      handoverStatus: (form.handoverStatus as CommissionStatus) || 'Passed',
      inspectedBy: form.inspectedBy || '',
      inspectionDate: form.inspectionDate || new Date().toISOString().split('T')[0],
      notes: form.notes || '',
    };

    StorageService.saveAccessControlHandover(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  // Status Badge Helper
  const renderStatusBadge = (status: CommissionStatus) => {
    switch (status) {
      case 'Passed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ส่งมอบเรียบร้อย
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            กำลังทดสอบ
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            รอดำเนินการ
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            ต้องแก้ไข
          </span>
        );
      default:
        return null;
    }
  };

  const passedCount = handoverList.filter((i) => i.handoverStatus === 'Passed').length;
  const inProgressCount = handoverList.filter((i) => i.handoverStatus === 'In Progress').length;
  const itemsWithPhotos = handoverList.filter((i) => countItemPhotos(i) > 0).length;
  const totalPhotos = handoverList.reduce((acc, item) => acc + countItemPhotos(item), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-900 via-amber-800 to-slate-900 rounded-2xl p-6 text-white shadow-lg border border-amber-700/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-bold">
                6.1 Access Control Handover (6 รูป/ประตู)
              </span>
              <span className="text-amber-200 text-xs">
                เอกสารส่งมอบงานระบบควบคุมการเข้า-ออกประตู
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-amber-100 flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-amber-400 shrink-0" />
              ตารางส่งมอบงานระบบ Access Control
            </h2>
            <p className="text-amber-200/80 text-xs sm:text-sm mt-1 max-w-2xl">
              บันทึกภาพถ่ายอุปกรณ์ 6 รูปต่อประตู (1. Reader, 2. Lock, 3. Exit Switch, 4. Controller, 5. Door Frame, 6. Wiring) สำหรับแนบรายงานส่งมอบงาน
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleSyncFromConfigs}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-950/60 hover:bg-amber-900/80 text-amber-200 border border-amber-600/50 rounded-lg text-xs font-semibold transition-all shadow-xs"
              title="ดึงข้อมูลประตูจากตารางตั้งค่า Access Control"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              ดึงรายการประตู
            </button>
            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 rounded-lg text-xs font-semibold transition-all shadow-xs"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400" />
              พิมพ์รายงาน / PDF
            </button>
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition-all shadow-md active:scale-95"
            >
              <Plus className="w-4 h-4" />
              เพิ่มประตูส่งมอบงาน
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-amber-700/30 text-xs">
          <div className="bg-amber-950/40 backdrop-blur-xs p-3 rounded-xl border border-amber-500/20">
            <div className="text-amber-300/80 text-[11px]">ประตูทั้งหมด</div>
            <div className="text-xl font-black text-amber-100">{handoverList.length} <span className="text-xs font-normal">จุด</span></div>
          </div>
          <div className="bg-amber-950/40 backdrop-blur-xs p-3 rounded-xl border border-amber-500/20">
            <div className="text-emerald-300/80 text-[11px]">ตรวจรับผ่านแล้ว</div>
            <div className="text-xl font-black text-emerald-400">{passedCount} <span className="text-xs font-normal">จุด</span></div>
          </div>
          <div className="bg-amber-950/40 backdrop-blur-xs p-3 rounded-xl border border-amber-500/20">
            <div className="text-amber-300/80 text-[11px]">กำลังทดสอบ</div>
            <div className="text-xl font-black text-amber-400">{inProgressCount} <span className="text-xs font-normal">จุด</span></div>
          </div>
          <div className="bg-amber-950/40 backdrop-blur-xs p-3 rounded-xl border border-amber-500/20">
            <div className="text-blue-300/80 text-[11px]">จำนวนรูปถ่ายอุปกรณ์</div>
            <div className="text-xl font-black text-blue-300">{totalPhotos} <span className="text-xs font-normal">รูป ({itemsWithPhotos}/{handoverList.length} ประตู)</span></div>
          </div>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="ค้นหาตามชื่อประตู, หมายเลข, ตำแหน่ง, หัวอ่าน..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs text-slate-500 font-medium">สถานะ:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
          >
            <option value="ALL">ทั้งหมด ({handoverList.length})</option>
            <option value="Passed">Passed (ผ่านแล้ว)</option>
            <option value="In Progress">In Progress (กำลังดำเนินการ)</option>
            <option value="Pending">Pending (รอดำเนินการ)</option>
            <option value="Failed">Failed (ต้องแก้ไข)</option>
          </select>
        </div>
      </div>

      {/* Main Handover Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">ประตู / ตำแหน่ง</th>
                <th className="py-3 px-4">Controller & IP</th>
                <th className="py-3 px-4">ประเภทหัวอ่าน & กลอน</th>
                <th className="py-3 px-4 text-center">รูปถ่ายอุปกรณ์ (6 รูปต่อประตู)</th>
                <th className="py-3 px-4">ผลการทดสอบ / รายละเอียด</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4">ผู้ตรวจรับ / วันที่</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <DoorClosed className="w-10 h-10 mx-auto mb-2 opacity-30 text-amber-600" />
                    <div>ยังไม่มีรายการเอกสารส่งมอบงาน Access Control ในตารางนี้</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      คลิกที่ปุ่ม <span className="text-amber-600 font-semibold">"เพิ่มประตูส่งมอบงาน"</span> หรือ <span className="text-amber-600 font-semibold">"ดึงรายการประตู"</span> เพื่อเริ่มต้น
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const pCount = countItemPhotos(item);
                  return (
                    <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                      {/* Door Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2">
                          <div className="p-1.5 rounded-md bg-amber-100 text-amber-800 font-mono font-bold text-[11px] shrink-0 border border-amber-200 mt-0.5">
                            {item.doorNumber}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-xs">{item.doorName}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{item.location}</div>
                          </div>
                        </div>
                      </td>

                      {/* Controller Info */}
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        <div className="font-semibold text-slate-800">{item.controllerInfo || '-'}</div>
                      </td>

                      {/* Reader & Lock Type */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-semibold">
                            Reader: {item.readerType || 'N/A'}
                          </span>
                          <br />
                          <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200 text-[10px] font-semibold">
                            Lock: {item.lockType || 'N/A'}
                          </span>
                        </div>
                      </td>

                      {/* 6 Equipment Photos Column */}
                      <td className="py-3.5 px-4 text-center min-w-[220px]">
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="grid grid-cols-3 gap-1 cursor-pointer group" onClick={() => setViewingPhotoItem(item)}>
                            {PHOTO_SLOTS.map((slot, idx) => {
                              const imgUrl = getSlotImage(item, idx);
                              return (
                                <div
                                  key={slot.key}
                                  className="relative w-14 h-9 rounded overflow-hidden border border-slate-200 bg-slate-900 shadow-2xs group-hover:border-amber-500 transition-all"
                                  title={slot.label}
                                >
                                  {imgUrl ? (
                                    <img src={imgUrl} alt={slot.shortLabel} className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-500 font-bold bg-slate-100">
                                      {idx + 1}
                                    </div>
                                  )}
                                  <div className="absolute top-0.5 left-0.5 px-1 bg-black/60 text-white text-[8px] font-bold rounded">
                                    {idx + 1}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <button
                            onClick={() => setViewingPhotoItem(item)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-800 border border-slate-200 transition-colors"
                          >
                            <Camera className="w-3 h-3 text-amber-600" />
                            ดูรูปอุปกรณ์ ({pCount}/6 รูป)
                          </button>
                        </div>
                      </td>

                      {/* Details */}
                      <td className="py-3.5 px-4 max-w-xs text-slate-600 leading-relaxed text-[11px]">
                        {item.details || '-'}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {renderStatusBadge(item.handoverStatus)}
                      </td>

                      {/* Inspector Info */}
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        <div className="font-semibold text-slate-800">{item.inspectedBy || '-'}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{item.inspectionDate || '-'}</div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setViewingPhotoItem(item)}
                            className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                            title="ดูรูปภาพถ่ายอุปกรณ์ทั้ง 6 รูป"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title="แก้ไขข้อมูลส่งมอบ"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            title="ลบ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
            ? `แก้ไขเอกสารส่งมอบ Access Control (${form.doorNumber})`
            : 'เพิ่มประตูส่งมอบงานระบบ Access Control'
        }
        subtitle="6.1 บันทึกข้อมูลการตรวจรับงานติดตั้งประตู หัวอ่าน กลอนประตู ตู้ควบคุม ปุ่มกดเปิดประตู และรูปถ่ายประกอบเอกสารส่งมอบ (6 รูป/ประตู)"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                หมายเลขประตู (Door Number) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น DOOR-01"
                value={form.doorNumber}
                onChange={(e) => setForm({ ...form, doorNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่อประตู / ตำแหน่ง <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น ประตูทางเข้าโถงลิฟต์หลัก ชั้น 1"
                value={form.doorName}
                onChange={(e) => setForm({ ...form, doorName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานที่ติดตั้ง (Location)
              </label>
              <input
                type="text"
                placeholder="เช่น โถงลิฟต์ ชั้น 1"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รายละเอียด Controller / IP Address
              </label>
              <input
                type="text"
                placeholder="เช่น ACC-CTRL-FL01-MAIN (IP: 192.168.30.10)"
                value={form.controllerInfo}
                onChange={(e) => setForm({ ...form, controllerInfo: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ประเภทหัวอ่าน (Reader Type)
              </label>
              <input
                type="text"
                placeholder="เช่น Face Recognition / Card Reader"
                value={form.readerType}
                onChange={(e) => setForm({ ...form, readerType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ประเภทกลอนประตู (Lock Type)
              </label>
              <input
                type="text"
                placeholder="เช่น EM Lock (Magnetic) 600lbs / Drop Bolt"
                value={form.lockType}
                onChange={(e) => setForm({ ...form, lockType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* 6 Photo Upload Section */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-amber-600" />
                แนบรูปถ่ายติดตั้งอุปกรณ์ Access Control (6 รูปต่อ 1 ประตู - ครอบตัด 16:9 อัตโนมัติ)
              </h4>
              <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200">
                {PHOTO_SLOTS.filter((s) => !!(form as any)[s.key]).length} / 6 รูป
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PHOTO_SLOTS.map((slot, idx) => {
                const currentImg = (form as any)[slot.key] as string | undefined;
                return (
                  <div key={slot.key} className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-slate-800 truncate">
                        {idx + 1}. {slot.label}
                      </label>
                      <span className="text-[9px] text-slate-400 font-medium shrink-0 ml-1">
                        {slot.description}
                      </span>
                    </div>

                    {currentImg ? (
                      <div className="relative rounded-lg overflow-hidden border border-slate-300 group bg-slate-900">
                        <img
                          src={currentImg}
                          alt={slot.label}
                          className="w-full h-28 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, [slot.key]: '' })}
                          className="absolute top-1.5 right-1.5 p-1 bg-rose-600 text-white rounded-full shadow-md hover:bg-rose-700 transition-colors"
                          title="ลบรูปภาพ"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="absolute bottom-1.5 left-1.5 bg-slate-900/85 px-2 py-0.5 rounded text-[9px] text-amber-300 font-bold border border-amber-500/30">
                          {slot.shortLabel}
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-300 hover:border-amber-500 rounded-lg cursor-pointer bg-slate-50/50 hover:bg-amber-50/30 transition-all text-center p-2 group">
                        <Upload className="w-5 h-5 text-slate-400 group-hover:text-amber-600 group-hover:scale-110 transition-all mb-1" />
                        <span className="text-[11px] font-semibold text-slate-700 group-hover:text-amber-700">
                          อัปโหลดรูปภาพ {idx + 1}
                        </span>
                        <span className="text-[9px] text-slate-400 mt-0.5">
                          ({slot.shortLabel})
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, slot.key)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              รายละเอียดผลการทดสอบการใช้งาน / Fire Interlock
            </label>
            <textarea
              rows={2}
              placeholder="เช่น ทดสอบสแกนใบหน้าปลดล็อกภายใน 0.3 วินาที สัญญาณ Fire Alarm ทริกเกอร์แล้วปลดล็อกประตูถูกต้อง"
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ผู้ตรวจรับ / วิศวกร
              </label>
              <input
                type="text"
                placeholder="เช่น วิศวกรสมชาย สายฟ้า"
                value={form.inspectedBy}
                onChange={(e) => setForm({ ...form, inspectedBy: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                วันที่ตรวจรับ
              </label>
              <input
                type="date"
                value={form.inspectionDate}
                onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานะการตรวจรับ
              </label>
              <select
                value={form.handoverStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    handoverStatus: e.target.value as CommissionStatus,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 cursor-pointer font-bold"
              >
                <option value="Passed">Passed (ผ่านการตรวจรับ)</option>
                <option value="In Progress">In Progress (กำลังทดสอบ)</option>
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="Failed">Failed (ต้องแก้ไข)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              หมายเหตุเพิ่มเติม
            </label>
            <input
              type="text"
              placeholder="หมายเหตุเพิ่มเติมสำหรับการส่งมอบงาน"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs transition-all shadow-md"
            >
              บันทึกข้อมูลส่งมอบ
            </button>
          </div>
        </form>
      </Modal>

      {/* 6 Photo Lightbox / Preview Modal */}
      {viewingPhotoItem && (
        <Modal
          isOpen={!!viewingPhotoItem}
          onClose={() => setViewingPhotoItem(null)}
          title={`รูปถ่ายการติดตั้งอุปกรณ์ Access Control (6 รูป) - ${viewingPhotoItem.doorNumber} (${viewingPhotoItem.doorName})`}
          subtitle={`สถานที่: ${viewingPhotoItem.location} | ผู้ตรวจรับ: ${viewingPhotoItem.inspectedBy || '-'}`}
        >
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PHOTO_SLOTS.map((slot, idx) => {
                const imgUrl = getSlotImage(viewingPhotoItem, idx);
                return (
                  <div key={slot.key} className="bg-slate-900 rounded-xl overflow-hidden border border-slate-700 shadow-md">
                    <div className="bg-slate-800 px-3 py-2 border-b border-slate-700 text-xs font-bold text-amber-300 flex items-center justify-between">
                      <span className="truncate">{idx + 1}. {slot.label}</span>
                      <span className="text-[10px] text-amber-400/80 font-mono shrink-0 ml-1">16:9</span>
                    </div>
                    {imgUrl ? (
                      <div className="relative group">
                        <img
                          src={imgUrl}
                          alt={slot.label}
                          className="w-full h-44 object-cover"
                        />
                        <div className="absolute bottom-1.5 left-1.5 bg-slate-900/85 px-2 py-0.5 rounded text-[10px] text-amber-200 font-semibold border border-amber-500/30">
                          {slot.description}
                        </div>
                      </div>
                    ) : (
                      <div className="h-44 flex flex-col items-center justify-center text-slate-500 text-xs bg-slate-900/50">
                        <ImageIcon className="w-7 h-7 mb-1 opacity-30 text-amber-500" />
                        <span>ยังไม่ได้แนบรูป{slot.label}</span>
                        <span className="text-[10px] text-slate-600 mt-0.5">({slot.description})</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-800 text-sm">
                รายละเอียดการตรวจรับและทดสอบระบบ:
              </div>
              <div className="text-slate-600 leading-relaxed">
                {viewingPhotoItem.details || 'ไม่มีรายละเอียดเพิ่มเติม'}
              </div>
              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between text-slate-500">
                <div>ประเภทหัวอ่าน: <strong className="text-slate-800">{viewingPhotoItem.readerType || '-'}</strong></div>
                <div>ประเภทกลอน: <strong className="text-slate-800">{viewingPhotoItem.lockType || '-'}</strong></div>
                <div>สถานะ: {renderStatusBadge(viewingPhotoItem.handoverStatus)}</div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewingPhotoItem(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Export Table PDF Modal */}
      <TablePdfExportModal<AccessControlHandoverItem>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="เอกสารและรายงานส่งมอบงานระบบ Access Control (Access Control Handover Documentation)"
        subtitle="รายงานจัดเก็บข้อมูลการตรวจรับงานติดตั้งประตู หัวอ่าน บัตร/สแกนใบหน้า กลอนประตู และรูปถ่ายประกอบเอกสารส่งมอบ"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((e) => e.handoverStatus === 'Passed').length,
          pending: filteredItems.filter((e) => e.handoverStatus === 'Pending' || e.handoverStatus === 'In Progress').length,
          failed: filteredItems.filter((e) => e.handoverStatus === 'Failed').length,
        }}
        columns={[
          { header: 'หมายเลขประตู', accessor: (item) => item.doorNumber, className: 'font-mono font-bold text-amber-900' },
          { header: 'ชื่อประตู / ตำแหน่ง', accessor: (item) => item.doorName, className: 'font-bold' },
          { header: 'สถานที่ติดตั้ง', accessor: (item) => item.location },
          { header: 'Controller & IP', accessor: (item) => item.controllerInfo || '-' },
          { header: 'ประเภทหัวอ่าน', accessor: (item) => item.readerType || '-' },
          { header: 'ประเภทกลอนประตู', accessor: (item) => item.lockType || '-' },
          { header: 'รายละเอียดตรวจรับ', accessor: (item) => item.details || '-' },
          { header: 'สถานะส่งมอบ', accessor: (item) => item.handoverStatus, className: 'font-bold' },
          { header: 'ผู้ตรวจ/วันที่', accessor: (item) => `${item.inspectedBy || '-'} (${item.inspectionDate || '-'})` },
        ]}
      />
    </div>
  );
};

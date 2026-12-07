import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  XCircle,
  Cpu,
  Camera,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Upload,
  X,
  Barcode,
  Printer,
  Tag,
  MapPin,
  FileText,
} from 'lucide-react';
import { Equipment, SystemType, CommissionStatus, SerialNumberItem } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { SerialNumberManagerModal } from './SerialNumberManagerModal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface EquipmentTableProps {
  projectId: string;
  equipmentList: Equipment[];
  onRefresh: () => void;
}

const SHOW_ASSET_STORAGE_KEY = 'commissioning_show_asset_number';

export const EquipmentTable: React.FC<EquipmentTableProps> = ({
  projectId,
  equipmentList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSystem, setSelectedSystem] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [showAssetNumber, setShowAssetNumber] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SHOW_ASSET_STORAGE_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Equipment | null>(null);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<Equipment | null>(null);
  const [isSerialPoolOpen, setIsSerialPoolOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SHOW_ASSET_STORAGE_KEY, JSON.stringify(showAssetNumber));
    } catch {
      // ignore localStorage errors
    }
  }, [showAssetNumber]);

  // Serial Number Pool Data
  const allSerialsInPool = StorageService.getSerialNumbers(projectId);
  const availableSerialsInPool = allSerialsInPool.filter((s) => s.status === 'Available');

  const handleSelectSerialFromPool = (serialItem: SerialNumberItem) => {
    setForm((prev) => ({
      ...prev,
      serialNumber: serialItem.serialNumber,
      brand: prev.brand || serialItem.brand || '',
      model: prev.model || serialItem.model || '',
      systemType: (serialItem.systemType as SystemType) || prev.systemType || 'CCTV',
    }));
  };

  const [form, setForm] = useState<Partial<Equipment>>({
    systemType: 'CCTV',
    deviceType: '',
    brand: '',
    model: '',
    serialNumber: '',
    assetNumber: '',
    location: '',
    status: 'Pending',
    beforeImage: '',
    afterImage: '',
    notes: '',
  });

  const filteredItems = equipmentList.filter((item) => {
    const query = searchTerm.toLowerCase();
    const matchSearch =
      item.deviceType.toLowerCase().includes(query) ||
      item.brand.toLowerCase().includes(query) ||
      item.model.toLowerCase().includes(query) ||
      item.serialNumber.toLowerCase().includes(query) ||
      (item.assetNumber && item.assetNumber.toLowerCase().includes(query)) ||
      item.location.toLowerCase().includes(query) ||
      (item.notes && item.notes.toLowerCase().includes(query));

    const matchSystem = selectedSystem === 'ALL' || item.systemType === selectedSystem;
    const matchStatus = selectedStatus === 'ALL' || item.status === selectedStatus;

    return matchSearch && matchSystem && matchStatus;
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      systemType: 'CCTV',
      deviceType: '',
      brand: '',
      model: '',
      serialNumber: '',
      assetNumber: '',
      location: '',
      status: 'Pending',
      beforeImage: '',
      afterImage: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: Equipment) => {
    setEditingItem(item);
    setForm({
      ...item,
      assetNumber: item.assetNumber || '',
    });
    setIsModalOpen(true);
  };

  // Compress and convert image file to base64 Data URL
  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'beforeImage' | 'afterImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setForm((prev) => ({ ...prev, [field]: compressedDataUrl }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Direct quick upload from table row for either 7.1 beforeImage or 7.2 afterImage
  const handleQuickRowImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    item: Equipment,
    field: 'beforeImage' | 'afterImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          const updatedItem: Equipment = {
            ...item,
            [field]: compressedDataUrl,
          };
          StorageService.saveEquipment(updatedItem);
          onRefresh();
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.deviceType || !form.brand) return;

    const newItem: Equipment = {
      id: editingItem ? editingItem.id : `eq-${Date.now()}`,
      projectId,
      systemType: (form.systemType as SystemType) || 'CCTV',
      deviceType: form.deviceType || '',
      brand: form.brand || '',
      model: form.model || '',
      serialNumber: form.serialNumber || '',
      assetNumber: form.assetNumber?.trim() || '',
      location: form.location || '',
      status: (form.status as CommissionStatus) || 'Pending',
      beforeImage: form.beforeImage || '',
      afterImage: form.afterImage || '',
      notes: form.notes || '',
    };

    StorageService.saveEquipment(newItem);
    if (newItem.serialNumber) {
      StorageService.assignSerialToEquipment(
        projectId,
        newItem.serialNumber,
        newItem.id,
        newItem.deviceType
      );
    }
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (item: Equipment) => {
    if (confirm('คุณต้องการลบรายการอุปกรณ์นี้หรือไม่?')) {
      if (item.serialNumber) {
        StorageService.unassignSerialFromEquipment(projectId, item.serialNumber);
      }
      StorageService.deleteEquipment(item.id);
      onRefresh();
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'ประเภทระบบ',
      '1. ประเภทอุปกรณ์',
      '2. ยี่ห้อ (Brand)',
      '3. รุ่น (Model)',
      '4. หมายเลขซีเรียลนัมเบอร์ (Serial Number)',
      ...(showAssetNumber ? ['5. หมายเลขครุภัณฑ์ (Asset No.)'] : []),
      '6. จุดติดตั้งของอุปกรณ์ (Location)',
      '7.1 ภาพอุปกรณ์ก่อนติดตั้ง',
      '7.2 ภาพอุปกรณ์หลังติดตั้ง',
      'สถานะคอมมิสชันนิ่ง',
      '8. หมายเหตุ',
    ];

    const rows = filteredItems.map((item) => [
      item.systemType,
      item.deviceType,
      item.brand,
      item.model,
      item.serialNumber,
      ...(showAssetNumber ? [item.assetNumber || '-'] : []),
      item.location,
      item.beforeImage ? 'มีรูปภาพ' : 'ไม่มี',
      item.afterImage ? 'มีรูปภาพ' : 'ไม่มี',
      item.status,
      item.notes || '',
    ]);

    StorageService.exportTableToCSV('equipment_inventory_list', headers, rows);
  };

  const statusBadge = (status: CommissionStatus) => {
    switch (status) {
      case 'Passed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Passed
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> In Progress
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3.5 h-3.5 text-red-600" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
            Pending
          </span>
        );
    }
  };

  // PDF Export Columns respecting showAssetNumber toggle
  const pdfColumns: ColumnDef<Equipment>[] = [
    { header: '1. ประเภทอุปกรณ์', accessor: (item) => `${item.deviceType} (${item.systemType})`, className: 'font-bold' },
    { header: '2. ยี่ห้อ', accessor: (item) => item.brand, className: 'font-semibold text-blue-800' },
    { header: '3. รุ่น', accessor: (item) => item.model || '-', className: 'font-mono' },
    { header: '4. หมายเลขซีเรียลนัมเบอร์', accessor: (item) => item.serialNumber || '-', className: 'font-mono font-bold' },
    ...(showAssetNumber
      ? [
          {
            header: '5. หมายเลขครุภัณฑ์',
            accessor: (item: Equipment) => item.assetNumber || '-',
            className: 'font-mono text-indigo-800',
          },
        ]
      : []),
    { header: '6. จุดติดตั้งของอุปกรณ์', accessor: (item) => item.location || '-' },
    {
      header: '7.1 ภาพก่อนติดตั้ง',
      accessor: (item) =>
        item.beforeImage ? (
          <img
            src={item.beforeImage}
            alt="7.1 ก่อนติดตั้ง"
            className="w-10 h-8 mx-auto rounded border border-blue-300 object-cover"
          />
        ) : (
          <span className="text-[9px] text-slate-400 font-mono">ไม่มี</span>
        ),
      className: 'text-center',
    },
    {
      header: '7.2 ภาพหลังติดตั้ง',
      accessor: (item) =>
        item.afterImage ? (
          <img
            src={item.afterImage}
            alt="7.2 หลังติดตั้ง"
            className="w-10 h-8 mx-auto rounded border border-emerald-400 object-cover"
          />
        ) : (
          <span className="text-[9px] text-slate-400 font-mono">ไม่มี</span>
        ),
      className: 'text-center',
    },
    {
      header: 'สถานะ',
      accessor: (item) => (
        <span
          className={`font-bold px-2 py-0.5 rounded text-[10px] ${
            item.status === 'Passed'
              ? 'bg-emerald-100 text-emerald-800'
              : item.status === 'Failed'
              ? 'bg-red-100 text-red-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {item.status}
        </span>
      ),
    },
    { header: '8. หมายเหตุ', accessor: (item) => item.notes || '-' },
  ];

  const totalColsCount = showAssetNumber ? 12 : 11;

  return (
    <div className="space-y-4">
      {/* Header Description Banner */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-200/80">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-heading font-bold text-slate-800 flex items-center gap-2">
              ตารางรายการอุปกรณ์ในโครงการ (Project Equipment Inventory)
              <span className="px-2 py-0.5 text-[11px] bg-blue-50 text-blue-700 border border-blue-200 rounded-full font-mono">
                {filteredItems.length} รายการ
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              บันทึกข้อมูล 1.ประเภทอุปกรณ์ • 2.ยี่ห้อ • 3.รุ่น • 4.ซีเรียลนัมเบอร์ • 5.หมายเลขครุภัณฑ์ (เลือกแสดง/ซ่อนได้) • 6.จุดติดตั้ง • 7.ภาพก่อน/หลังติดตั้ง • 8.หมายเหตุ
            </p>
          </div>
        </div>

        {/* Toggle Asset Number Column Visibility */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAssetNumber(!showAssetNumber)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
              showAssetNumber
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
            title="คลิกเพื่อเลือกแสดงหรือซ่อนคอลัมน์หมายเลขครุภัณฑ์ในตารางและรายงาน"
          >
            {showAssetNumber ? (
              <>
                <Eye className="w-3.5 h-3.5 text-indigo-600" />
                <span>แสดงหมายเลขครุภัณฑ์: เปิด</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                <span>แสดงหมายเลขครุภัณฑ์: ปิด</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Top Filter & Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          {/* Search Bar */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหา ประเภทอุปกรณ์, ยี่ห้อ, รุ่น, S/N, เลขครุภัณฑ์, จุดติดตั้ง, หมายเหตุ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* System Filter */}
          <select
            value={selectedSystem}
            onChange={(e) => setSelectedSystem(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">ทุกระบบ (All Systems)</option>
            <option value="CCTV">CCTV System</option>
            <option value="Access Control">Access Control System</option>
            <option value="Fire Alarm">Fire Alarm System</option>
            <option value="Network">Network Infrastructure</option>
            <option value="Other">ประเภทอื่นๆ</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">ทุกสถานะ (All Status)</option>
            <option value="Passed">Passed (ผ่าน)</option>
            <option value="In Progress">In Progress (กำลังทดสอบ)</option>
            <option value="Pending">Pending (รอดำเนินการ)</option>
            <option value="Failed">Failed (ไม่ผ่าน)</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsSerialPoolOpen(true)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs border border-slate-700 cursor-pointer"
            title="ใส่ Serial Number ล่วงหน้า / สแกนบาร์โค้ดเข้าคลัง"
          >
            <Barcode className="w-4 h-4 text-emerald-400" />
            <span>คลัง S/N ({availableSerialsInPool.length} พร้อมใช้)</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 border border-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 border border-rose-200 shadow-2xs cursor-pointer"
            title="ส่งออกหน้ารายงานตารางอุปกรณ์เป็น PDF"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>ลงทะเบียนอุปกรณ์ใหม่</span>
          </button>
        </div>
      </div>

      {/* Main Equipment Inventory Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-200 font-bold tracking-wider text-[11px]">
                <th className="py-3 px-3 border-r border-slate-700/60 text-center w-10">#</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">1. ประเภทอุปกรณ์</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">2. ยี่ห้อ</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">3. รุ่น</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">4. หมายเลขซีเรียลนัมเบอร์</th>
                {showAssetNumber && (
                  <th className="py-3 px-3.5 border-r border-slate-700/60 bg-indigo-950/70 text-indigo-200">
                    <div className="flex items-center justify-between gap-1.5">
                      <span>5. หมายเลขครุภัณฑ์</span>
                      <button
                        type="button"
                        onClick={() => setShowAssetNumber(false)}
                        className="text-[10px] text-indigo-300 hover:text-white bg-indigo-900/80 px-1.5 py-0.5 rounded border border-indigo-700/60 cursor-pointer"
                        title="ซ่อนคอลัมน์หมายเลขครุภัณฑ์"
                      >
                        ซ่อน
                      </button>
                    </div>
                  </th>
                )}
                <th className="py-3 px-3.5 border-r border-slate-700/60">6. จุดติดตั้งของอุปกรณ์</th>
                <th className="py-3 px-3 border-r border-slate-700/60 text-center bg-blue-950/40 text-blue-200">
                  7.1 อุปกรณ์ก่อนติดตั้ง
                </th>
                <th className="py-3 px-3 border-r border-slate-700/60 text-center bg-emerald-950/40 text-emerald-200">
                  7.2 อุปกรณ์หลังติดตั้ง
                </th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">8. หมายเหตุ</th>
                <th className="py-3 px-3 border-r border-slate-700/60">สถานะ</th>
                <th className="py-3 px-3 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={totalColsCount} className="py-8 text-center text-slate-400">
                    <Cpu className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    ไม่พบข้อมูลรายการอุปกรณ์ในโครงการนี้
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* # */}
                    <td className="py-3 px-3 font-mono font-semibold text-slate-400 text-center">
                      {index + 1}
                    </td>

                    {/* 1. ประเภทอุปกรณ์ */}
                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-slate-900">{item.deviceType}</div>
                      <span className="inline-block mt-1 px-2 py-0.2 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                        {item.systemType}
                      </span>
                    </td>

                    {/* 2. ยี่ห้อ */}
                    <td className="py-3 px-3.5 font-bold text-blue-700">
                      {item.brand || '-'}
                    </td>

                    {/* 3. รุ่น */}
                    <td className="py-3 px-3.5 font-mono text-slate-700 font-medium">
                      {item.model || '-'}
                    </td>

                    {/* 4. หมายเลขซีเรียลนัมเบอร์ */}
                    <td className="py-3 px-3.5 font-mono font-bold text-slate-900">
                      <span className="bg-slate-50 rounded-md px-2 py-1 inline-block border border-slate-200 text-[11px]">
                        {item.serialNumber || '-'}
                      </span>
                    </td>

                    {/* 5. หมายเลขครุภัณฑ์ (ถ้ามี - เลือกแสดงหรือไม่แสดงได้) */}
                    {showAssetNumber && (
                      <td className="py-3 px-3.5 font-mono bg-indigo-50/25">
                        {item.assetNumber ? (
                          <span className="bg-indigo-50 text-indigo-800 font-semibold rounded-md px-2 py-1 inline-flex items-center gap-1 border border-indigo-200/80 text-[11px]">
                            <Tag className="w-3 h-3 text-indigo-500" />
                            {item.assetNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">ไม่มี</span>
                        )}
                      </td>
                    )}

                    {/* 6. จุดติดตั้งของอุปกรณ์ */}
                    <td className="py-3 px-3.5">
                      <div className="flex items-start gap-1 text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{item.location || '-'}</span>
                      </div>
                    </td>

                    {/* 7.1 ช่องอุปกรณ์ก่อนติดตั้ง */}
                    <td className="py-2.5 px-3 text-center bg-blue-50/15">
                      {item.beforeImage ? (
                        <div className="inline-flex flex-col items-center gap-1 group">
                          <div className="relative">
                            <img
                              src={item.beforeImage}
                              alt="7.1 อุปกรณ์ก่อนติดตั้ง"
                              onClick={() => setViewingPhotoItem(item)}
                              className="w-16 h-12 rounded-lg object-cover border border-blue-400 shadow-2xs cursor-pointer group-hover:scale-105 transition-transform"
                              title="คลิกเพื่อดูภาพขยาย"
                            />
                            <button
                              type="button"
                              onClick={() => setViewingPhotoItem(item)}
                              className="absolute -bottom-1 -right-1 p-1 bg-blue-600 text-white rounded-full shadow-xs hover:bg-blue-500 cursor-pointer"
                              title="ดูภาพขนาดใหญ่"
                            >
                              <Eye className="w-2.5 h-2.5" />
                            </button>
                          </div>
                          <label className="text-[10px] text-blue-600 hover:text-blue-800 underline cursor-pointer">
                            เปลี่ยนรูป
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleQuickRowImageUpload(e, item, 'beforeImage')}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        <label
                          className="inline-flex flex-col items-center justify-center w-16 h-12 border border-dashed border-blue-300 hover:border-blue-500 bg-blue-50/40 hover:bg-blue-50 rounded-lg text-[10px] font-semibold text-blue-600 transition-colors cursor-pointer"
                          title="คลิกเพื่อใส่ภาพอุปกรณ์ก่อนติดตั้ง"
                        >
                          <Camera className="w-3.5 h-3.5 mb-0.5 text-blue-500" />
                          <span>+ ก่อนติดตั้ง</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleQuickRowImageUpload(e, item, 'beforeImage')}
                            className="hidden"
                          />
                        </label>
                      )}
                    </td>

                    {/* 7.2 ช่องอุปกรณ์หลังติดตั้ง */}
                    <td className="py-2.5 px-3 text-center bg-emerald-50/15">
                      {item.afterImage ? (
                        <div className="inline-flex flex-col items-center gap-1 group">
                          <div className="relative">
                            <img
                              src={item.afterImage}
                              alt="7.2 อุปกรณ์หลังติดตั้ง"
                              onClick={() => setViewingPhotoItem(item)}
                              className="w-16 h-12 rounded-lg object-cover border border-emerald-500 shadow-2xs cursor-pointer group-hover:scale-105 transition-transform"
                              title="คลิกเพื่อดูภาพขยาย"
                            />
                            <button
                              type="button"
                              onClick={() => setViewingPhotoItem(item)}
                              className="absolute -bottom-1 -right-1 p-1 bg-emerald-600 text-white rounded-full shadow-xs hover:bg-emerald-500 cursor-pointer"
                              title="ดูภาพขนาดใหญ่"
                            >
                              <Eye className="w-2.5 h-2.5" />
                            </button>
                          </div>
                          <label className="text-[10px] text-emerald-700 hover:text-emerald-900 underline cursor-pointer">
                            เปลี่ยนรูป
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleQuickRowImageUpload(e, item, 'afterImage')}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        <label
                          className="inline-flex flex-col items-center justify-center w-16 h-12 border border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50 rounded-lg text-[10px] font-semibold text-emerald-700 transition-colors cursor-pointer"
                          title="คลิกเพื่อใส่ภาพอุปกรณ์หลังติดตั้ง"
                        >
                          <Camera className="w-3.5 h-3.5 mb-0.5 text-emerald-600" />
                          <span>+ หลังติดตั้ง</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleQuickRowImageUpload(e, item, 'afterImage')}
                            className="hidden"
                          />
                        </label>
                      )}
                    </td>

                    {/* 8. ช่องหมายเหตุ */}
                    <td className="py-3 px-3.5 max-w-[180px]">
                      {item.notes ? (
                        <span className="text-slate-700 leading-relaxed block break-words">
                          {item.notes}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* สถานะ */}
                    <td className="py-3 px-3">{statusBadge(item.status)}</td>

                    {/* จัดการ */}
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                          title="แก้ไขรายการ"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          title="ลบรายการ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Photo Viewer / Comparison Lightbox Modal */}
      {viewingPhotoItem && (
        <Modal
          isOpen={!!viewingPhotoItem}
          onClose={() => setViewingPhotoItem(null)}
          title={`ภาพอุปกรณ์ในโครงการ: ${viewingPhotoItem.deviceType}`}
          subtitle={`ยี่ห้อ: ${viewingPhotoItem.brand} | รุ่น: ${viewingPhotoItem.model || '-'} | S/N: ${viewingPhotoItem.serialNumber || '-'}${
            viewingPhotoItem.assetNumber ? ` | เลขครุภัณฑ์: ${viewingPhotoItem.assetNumber}` : ''
          } | จุดติดตั้ง: ${viewingPhotoItem.location || '-'}`}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 7.1 Pre-installation photo */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-blue-600" />
                      7.1 ช่องอุปกรณ์ก่อนติดตั้ง (Before Installation)
                    </span>
                    <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                      BEFORE
                    </span>
                  </div>
                  {viewingPhotoItem.beforeImage ? (
                    <div className="relative group overflow-hidden rounded-lg border border-slate-300 bg-black/5 aspect-4/3 flex items-center justify-center">
                      <img
                        src={viewingPhotoItem.beforeImage}
                        alt="7.1 รูปถ่ายก่อนติดตั้ง"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="h-48 border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-400 bg-white">
                      <ImageIcon className="w-8 h-8 mb-1 opacity-30" />
                      <span className="text-xs">ไม่มีรูปอุปกรณ์ก่อนติดตั้ง</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 7.2 Post-installation photo */}
              <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-200 text-center flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      7.2 ช่องอุปกรณ์หลังติดตั้ง (After Installation)
                    </span>
                    <span className="text-[10px] font-bold bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full">
                      AFTER
                    </span>
                  </div>
                  {viewingPhotoItem.afterImage ? (
                    <div className="relative group overflow-hidden rounded-lg border border-emerald-300 bg-black/5 aspect-4/3 flex items-center justify-center">
                      <img
                        src={viewingPhotoItem.afterImage}
                        alt="7.2 รูปถ่ายหลังติดตั้ง"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="h-48 border-2 border-dashed border-emerald-200 rounded-lg flex flex-col items-center justify-center text-slate-400 bg-white">
                      <ImageIcon className="w-8 h-8 mb-1 opacity-30" />
                      <span className="text-xs">ไม่มีรูปอุปกรณ์หลังติดตั้ง</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {viewingPhotoItem.notes && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <span className="font-bold text-slate-700 mr-1.5">8. หมายเหตุ:</span>
                <span className="text-slate-600">{viewingPhotoItem.notes}</span>
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-200">
              <button
                onClick={() => {
                  const item = viewingPhotoItem;
                  setViewingPhotoItem(null);
                  handleOpenEdit(item);
                }}
                className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold rounded-lg border border-blue-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>แก้ไขข้อมูล / อัปโหลดรูปภาพใหม่</span>
              </button>

              <button
                onClick={() => setViewingPhotoItem(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'แก้ไขรายการอุปกรณ์ในโครงการ' : 'เพิ่มรายการอุปกรณ์ในโครงการ'}
        subtitle="กรอกรายละเอียดอุปกรณ์ หมายเลขซีเรียล เลขครุภัณฑ์ จุดติดตั้ง รูปก่อน/หลังติดตั้ง และหมายเหตุ"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          {/* 1. ประเภทอุปกรณ์ & หมวดหมู่ระบบ */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                1. ประเภทอุปกรณ์ <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น กล้องวงจรปิด IP Camera 4K Dome, Core Switch L3"
                value={form.deviceType}
                onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                หมวดหมู่ระบบ <span className="text-red-500">*</span>
              </label>
              <select
                value={form.systemType}
                onChange={(e) => setForm({ ...form, systemType: e.target.value as SystemType })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                <option value="CCTV">CCTV System</option>
                <option value="Access Control">Access Control System</option>
                <option value="Fire Alarm">Fire Alarm System</option>
                <option value="Network">Network Infrastructure</option>
                <option value="Other">อื่นๆ</option>
              </select>
            </div>
          </div>

          {/* 2. ยี่ห้อ & 3. รุ่น */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                2. ยี่ห้อ (Brand) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น Hikvision, Dahua, Cisco, Honeywell"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                3. รุ่น (Model)
              </label>
              <input
                type="text"
                placeholder="เช่น DS-2CD2186G2-IS, Catalyst C9300"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
              />
            </div>
          </div>

          {/* 4. หมายเลขซีเรียลนัมเบอร์ & 5. หมายเลขครุภัณฑ์ (ถ้ามี) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">
                  4. หมายเลขซีเรียลนัมเบอร์ (Serial Number)
                </label>
                <button
                  type="button"
                  onClick={() => setIsSerialPoolOpen(true)}
                  className="text-[11px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-md border border-blue-200 transition-colors cursor-pointer"
                >
                  <Barcode className="w-3.5 h-3.5 text-blue-600" />
                  <span>คลัง S/N ({availableSerialsInPool.length})</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {availableSerialsInPool.length > 0 && (
                  <select
                    onChange={(e) => {
                      if (!e.target.value) return;
                      const found = availableSerialsInPool.find((s) => s.serialNumber === e.target.value);
                      if (found) {
                        handleSelectSerialFromPool(found);
                      }
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-900 font-bold cursor-pointer"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      ⚡ เลือก S/N จากคลัง ({availableSerialsInPool.length} รายการพร้อมใช้)...
                    </option>
                    {availableSerialsInPool.map((s) => (
                      <option key={s.id} value={s.serialNumber}>
                        {s.serialNumber} {s.brand ? `[${s.brand} ${s.model || ''}]` : ''}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="text"
                  placeholder="ระบุหมายเลข Serial Number"
                  value={form.serialNumber}
                  onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold text-slate-800"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                  <span>5. หมายเลขครุภัณฑ์ (ถ้ามี)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-indigo-700 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAssetNumber}
                    onChange={(e) => setShowAssetNumber(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>แสดงในตาราง</span>
                </label>
              </div>
              <input
                type="text"
                placeholder="เช่น AST-CCTV-69001 (เว้นว่างได้หากไม่มี)"
                value={form.assetNumber || ''}
                onChange={(e) => setForm({ ...form, assetNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-mono text-slate-800"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                * สามารถเลือกเปิด/ปิดการแสดงคอลัมน์หมายเลขครุภัณฑ์บนหัวตารางได้ตลอดเวลา
              </p>
            </div>
          </div>

          {/* 6. จุดติดตั้งของอุปกรณ์ & สถานะ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                6. จุดติดตั้งของอุปกรณ์ (Installation Location)
              </label>
              <input
                type="text"
                placeholder="เช่น โถงลิฟต์ ชั้น 1, ห้อง Server Room ชั้น 2"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานะการคอมมิสชันนิ่ง
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as CommissionStatus })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="In Progress">In Progress (กำลังทดสอบ)</option>
                <option value="Passed">Passed (ผ่านการทดสอบ)</option>
                <option value="Failed">Failed (ไม่ผ่านการทดสอบ)</option>
              </select>
            </div>
          </div>

          {/* 7. ช่องสำหรับใส่ภาพอุปกรณ์ในโครงการ (7.1 ก่อนติดตั้ง & 7.2 หลังติดตั้ง) */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-blue-600" />
              7. ช่องสำหรับใส่ภาพอุปกรณ์ในโครงการ (ก่อนติดตั้ง และ หลังติดตั้ง)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 7.1 Photo Before */}
              <div className="bg-white p-3 rounded-lg border border-blue-200/80">
                <label className="block text-[11px] font-bold text-blue-800 mb-1.5">
                  7.1 ช่องอุปกรณ์ก่อนติดตั้ง (Before Installation)
                </label>
                {form.beforeImage ? (
                  <div className="relative group rounded-lg overflow-hidden border border-slate-300 h-32 bg-black/5 flex items-center justify-center">
                    <img
                      src={form.beforeImage}
                      alt="7.1 อุปกรณ์ก่อนติดตั้ง"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, beforeImage: '' })}
                      className="absolute top-1.5 right-1.5 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 shadow-md transition-transform group-hover:scale-105 cursor-pointer"
                      title="ลบรูปก่อนติดตั้ง"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-blue-300 hover:border-blue-500 rounded-lg cursor-pointer bg-blue-50/30 hover:bg-blue-50/60 transition-colors">
                    <Upload className="w-5 h-5 text-blue-500 mb-1" />
                    <span className="text-[11px] font-semibold text-blue-700">
                      คลิกเพื่อใส่ภาพอุปกรณ์ก่อนติดตั้ง
                    </span>
                    <span className="text-[9px] text-slate-400">รองรับไฟล์ JPG, PNG (ย่อขนาดอัตโนมัติ)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'beforeImage')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* 7.2 Photo After */}
              <div className="bg-white p-3 rounded-lg border border-emerald-200/80">
                <label className="block text-[11px] font-bold text-emerald-800 mb-1.5">
                  7.2 ช่องอุปกรณ์หลังติดตั้ง (After Installation)
                </label>
                {form.afterImage ? (
                  <div className="relative group rounded-lg overflow-hidden border border-emerald-300 h-32 bg-black/5 flex items-center justify-center">
                    <img
                      src={form.afterImage}
                      alt="7.2 อุปกรณ์หลังติดตั้ง"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, afterImage: '' })}
                      className="absolute top-1.5 right-1.5 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 shadow-md transition-transform group-hover:scale-105 cursor-pointer"
                      title="ลบรูปหลังติดตั้ง"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-lg cursor-pointer bg-emerald-50/30 hover:bg-emerald-50/60 transition-colors">
                    <Upload className="w-5 h-5 text-emerald-600 mb-1" />
                    <span className="text-[11px] font-semibold text-emerald-800">
                      คลิกเพื่อใส่ภาพอุปกรณ์หลังติดตั้ง
                    </span>
                    <span className="text-[9px] text-slate-400">รองรับไฟล์ JPG, PNG (ย่อขนาดอัตโนมัติ)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'afterImage')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* 8. ช่องหมายเหตุ */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>8. ช่องหมายเหตุ (Remarks / Notes)</span>
            </label>
            <textarea
              rows={2}
              placeholder="ระบุหมายเหตุ ข้อสังเกต หรือรายละเอียดการติดตั้งเพิ่มเติม..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-md cursor-pointer"
            >
              {editingItem ? 'บันทึกการแก้ไข' : 'บันทึกรายการอุปกรณ์'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Serial Number Pool Manager Modal */}
      <SerialNumberManagerModal
        isOpen={isSerialPoolOpen}
        onClose={() => setIsSerialPoolOpen(false)}
        projectId={projectId}
        onRefresh={onRefresh}
        onSelectSerialForEquipment={(serialItem) => {
          if (!isModalOpen) {
            handleOpenAdd();
          }
          handleSelectSerialFromPool(serialItem);
        }}
      />

      {/* PDF Export Modal */}
      <TablePdfExportModal<Equipment>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางรายการอุปกรณ์ในโครงการ (Equipment Inventory Table)"
        subtitle={`1.ประเภทอุปกรณ์ • 2.ยี่ห้อ • 3.รุ่น • 4.ซีเรียลนัมเบอร์${
          showAssetNumber ? ' • 5.หมายเลขครุภัณฑ์' : ''
        } • 6.จุดติดตั้ง • 7.ภาพก่อน/หลังติดตั้ง • 8.หมายเหตุ`}
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((e) => e.status === 'Passed').length,
          pending: filteredItems.filter((e) => e.status === 'Pending' || e.status === 'In Progress').length,
          failed: filteredItems.filter((e) => e.status === 'Failed').length,
        }}
        columns={pdfColumns}
      />
    </div>
  );
};

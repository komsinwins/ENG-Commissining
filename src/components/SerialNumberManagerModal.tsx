import React, { useState } from 'react';
import {
  Barcode,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Package,
  ListPlus,
  FileSpreadsheet,
  Building2,
  Tag,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { SerialNumberItem, SerialStatus, SystemType, Equipment } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';

interface SerialNumberManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onRefresh?: () => void;
  onSelectSerialForEquipment?: (serialItem: SerialNumberItem) => void;
}

export const SerialNumberManagerModal: React.FC<SerialNumberManagerModalProps> = ({
  isOpen,
  onClose,
  projectId,
  onRefresh,
  onSelectSerialForEquipment,
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'bulk_add' | 'single_add'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Single Add form
  const [singleSn, setSingleSn] = useState('');
  const [singleBrand, setSingleBrand] = useState('');
  const [singleModel, setSingleModel] = useState('');
  const [singleSystemType, setSingleSystemType] = useState<SystemType>('CCTV');
  const [singleNotes, setSingleNotes] = useState('');

  // Bulk Add form
  const [bulkText, setBulkText] = useState('');
  const [bulkBrand, setBulkBrand] = useState('');
  const [bulkModel, setBulkModel] = useState('');
  const [bulkSystemType, setBulkSystemType] = useState<SystemType>('CCTV');

  // Load data
  const serialList = StorageService.getSerialNumbers(projectId);

  const filteredSerials = serialList.filter((item) => {
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      item.serialNumber.toLowerCase().includes(q) ||
      (item.brand && item.brand.toLowerCase().includes(q)) ||
      (item.model && item.model.toLowerCase().includes(q)) ||
      (item.assignedToDeviceName && item.assignedToDeviceName.toLowerCase().includes(q)) ||
      (item.notes && item.notes.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  const availableCount = serialList.filter((s) => s.status === 'Available').length;
  const assignedCount = serialList.filter((s) => s.status === 'Assigned').length;

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleSn.trim()) return;

    StorageService.addSerialNumber({
      projectId,
      serialNumber: singleSn.trim(),
      brand: singleBrand.trim(),
      model: singleModel.trim(),
      systemType: singleSystemType,
      status: 'Available',
      notes: singleNotes.trim(),
    });

    setSingleSn('');
    setSingleBrand('');
    setSingleModel('');
    setSingleNotes('');
    setActiveTab('list');
    if (onRefresh) onRefresh();
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawLines = bulkText
      .split('\n')
      .flatMap((line) => line.split(','))
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (rawLines.length === 0) return;

    StorageService.bulkAddSerialNumbers(
      projectId,
      rawLines,
      bulkBrand.trim(),
      bulkModel.trim(),
      bulkSystemType
    );

    setBulkText('');
    setBulkBrand('');
    setBulkModel('');
    setActiveTab('list');
    if (onRefresh) onRefresh();
  };

  const handleDelete = (id: string) => {
    if (window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบซีเรียลนัมเบอร์นี้ออกจากคลัง?')) {
      StorageService.deleteSerialNumber(id);
      if (onRefresh) onRefresh();
    }
  };

  const handleToggleStatus = (item: SerialNumberItem, newStatus: SerialStatus) => {
    StorageService.saveSerialNumber({
      ...item,
      status: newStatus,
    });
    if (onRefresh) onRefresh();
  };

  const handleExportCsv = () => {
    const headers = ['Serial Number', 'ยี่ห้อ (Brand)', 'รุ่น (Model)', 'ระบบ', 'สถานะ', 'ผูกกับอุปกรณ์', 'หมายเหตุ'];
    const rows = serialList.map((s) => [
      s.serialNumber,
      s.brand || '-',
      s.model || '-',
      s.systemType || '-',
      s.status,
      s.assignedToDeviceName || '-',
      s.notes || '',
    ]);
    StorageService.exportTableToCSV(`Serial_Number_Pool_${projectId}`, headers, rows);
  };

  const statusBadge = (status: SerialStatus) => {
    switch (status) {
      case 'Available':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            พร้อมใช้งาน
          </span>
        );
      case 'Assigned':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
            <Clock className="w-3 h-3 text-blue-600" />
            ติดตั้งแล้ว
          </span>
        );
      case 'Defective':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-300">
            <AlertTriangle className="w-3 h-3 text-red-600" />
            ชำรุด/เคลม
          </span>
        );
      case 'Reserved':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <Package className="w-3 h-3 text-amber-600" />
            จองไว้
          </span>
        );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="คลังซีเรียลนัมเบอร์ (Serial Number Inventory Pool)"
      subtitle="บันทึก/สแกน Serial Number ล่วงหน้า เพื่อนำไปเลือกใส่ในรายการอุปกรณ์คอมมิสชันนิ่ง"
    >
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'list'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Barcode className="w-4 h-4" />
              <span>รายการซีเรียลนัมเบอร์ ({serialList.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('bulk_add')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'bulk_add'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListPlus className="w-4 h-4 text-emerald-600" />
              <span>+ เพิ่มลอตใหญ่ (Bulk Paste)</span>
            </button>

            <button
              onClick={() => setActiveTab('single_add')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'single_add'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Plus className="w-4 h-4 text-blue-600" />
              <span>+ เพิ่มทีละรายการ</span>
            </button>
          </div>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ส่งออก CSV</span>
          </button>
        </div>

        {/* Tab 1: Serial List View */}
        {activeTab === 'list' && (
          <div className="space-y-3">
            {/* Stats summary banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              <div className="bg-slate-50 border border-slate-200 p-2 rounded-xl">
                <span className="text-slate-500 block text-[10px] font-bold">ทั้งหมดในคลัง</span>
                <span className="text-base font-extrabold text-slate-800">{serialList.length}</span>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-xl">
                <span className="text-emerald-700 block text-[10px] font-bold">พร้อมใช้งาน (Available)</span>
                <span className="text-base font-extrabold text-emerald-700">{availableCount}</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 p-2 rounded-xl">
                <span className="text-blue-700 block text-[10px] font-bold">ติดตั้งแล้ว (Assigned)</span>
                <span className="text-base font-extrabold text-blue-700">{assignedCount}</span>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-2 rounded-xl">
                <span className="text-amber-700 block text-[10px] font-bold">สำรอง/อื่นๆ</span>
                <span className="text-base font-extrabold text-amber-700">
                  {serialList.length - availableCount - assignedCount}
                </span>
              </div>
            </div>

            {/* Filter & Search Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="ค้นหาตาม ซีเรียลนัมเบอร์, ยี่ห้อ, รุ่น, หรือหมายเหตุ..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-1 overflow-x-auto text-[11px]">
                {['ALL', 'Available', 'Assigned', 'Defective', 'Reserved'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                      statusFilter === st
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'ALL'
                      ? 'ทั้งหมด'
                      : st === 'Available'
                      ? 'พร้อมใช้งาน'
                      : st === 'Assigned'
                      ? 'ติดตั้งแล้ว'
                      : st === 'Defective'
                      ? 'ชำรุด'
                      : 'จองไว้'}
                  </button>
                ))}
              </div>
            </div>

            {/* Serial List Table */}
            <div className="overflow-x-auto max-h-[380px] overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Serial Number</th>
                    <th className="py-2.5 px-3">ยี่ห้อ / รุ่น</th>
                    <th className="py-2.5 px-3">ระบบ</th>
                    <th className="py-2.5 px-3">สถานะ</th>
                    <th className="py-2.5 px-3">ผูกกับอุปกรณ์</th>
                    <th className="py-2.5 px-3 text-center">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSerials.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400">
                        ไม่พบข้อมูล Serial Number ในคลัง
                      </td>
                    </tr>
                  ) : (
                    filteredSerials.map((item, index) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 text-slate-400 text-[11px] font-mono">{index + 1}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          <span className="bg-slate-100 border border-slate-300 px-2 py-0.5 rounded text-[11px] text-blue-900">
                            {item.serialNumber}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">{item.brand || '-'}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{item.model || '-'}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 font-medium">{item.systemType || '-'}</td>
                        <td className="py-2.5 px-3">{statusBadge(item.status)}</td>
                        <td className="py-2.5 px-3 text-slate-700 font-medium">
                          {item.assignedToDeviceName ? (
                            <span className="text-blue-700 font-bold text-[11px]">
                              {item.assignedToDeviceName}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">ยังไม่ได้ผูก</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {onSelectSerialForEquipment && item.status === 'Available' && (
                              <button
                                onClick={() => {
                                  onSelectSerialForEquipment(item);
                                  onClose();
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs"
                                title="เลือกซีเรียลนี้ใส่ลงในอุปกรณ์"
                              >
                                <span>เลือกใส่</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}

                            <select
                              value={item.status}
                              onChange={(e) => handleToggleStatus(item, e.target.value as SerialStatus)}
                              className="text-[10px] py-0.5 px-1 bg-white border border-slate-300 rounded font-bold text-slate-700"
                            >
                              <option value="Available">พร้อมใช้งาน</option>
                              <option value="Assigned">ติดตั้งแล้ว</option>
                              <option value="Reserved">จองไว้</option>
                              <option value="Defective">ชำรุด/เคลม</option>
                            </select>

                            <button
                              onClick={() => handleDelete(item.id)}
                              className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded transition-colors"
                              title="ลบออกจากคลัง"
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
        )}

        {/* Tab 2: Bulk Add (สแกน/วางเป็นชุด) */}
        {activeTab === 'bulk_add' && (
          <form onSubmit={handleBulkSubmit} className="space-y-4">
            <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl text-xs text-blue-900 space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-600" />
                คำแนะนำในการเพิ่ม Serial Number แบบกลุ่ม (Bulk Paste / Barcode Scan)
              </span>
              <p className="text-slate-600 text-[11px]">
                สามารถใช้เครื่องสแกนบาร์โค้ดสแกนทีละบรรทัด หรือคัดลอกจากไฟล์ Excel / Notepad วางลงในช่องด้านล่างได้ทันที (แบ่งตามบรรทัด หรือเครื่องหมายจุลภาค)
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ยี่ห้อเริ่มต้น (Brand)</label>
                <input
                  type="text"
                  placeholder="e.g. Hikvision"
                  value={bulkBrand}
                  onChange={(e) => setBulkBrand(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">รุ่นเริ่มต้น (Model)</label>
                <input
                  type="text"
                  placeholder="e.g. DS-2CD2186G2-IS"
                  value={bulkModel}
                  onChange={(e) => setBulkModel(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ระบบงาน (System Type)</label>
                <select
                  value={bulkSystemType}
                  onChange={(e) => setBulkSystemType(e.target.value as SystemType)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                >
                  <option value="CCTV">CCTV (กล้องวงจรปิด)</option>
                  <option value="Access Control">Access Control (ควบคุมการเข้าออก)</option>
                  <option value="Fire Alarm">Fire Alarm (แจ้งเหตุเพลิงไหม้)</option>
                  <option value="Network">Network (ระบบเครือข่าย)</option>
                  <option value="Management">Management (ระบบบริหารจัดการ)</option>
                  <option value="Other">อื่นๆ</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รายการ Serial Number (วางทีละบรรทัด) <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={7}
                placeholder="SN-HKV-998101
SN-HKV-998102
SN-HKV-998103
SN-HKV-998104"
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                required
                className="w-full px-3 py-2 font-mono text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-4 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>บันทึกเข้าคลัง</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Single Add */}
        {activeTab === 'single_add' && (
          <form onSubmit={handleSingleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Serial Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SN-HKV-88392109"
                  value={singleSn}
                  onChange={(e) => setSingleSn(e.target.value)}
                  className="w-full px-3 py-1.5 font-mono font-bold text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ระบบงาน (System Type)</label>
                <select
                  value={singleSystemType}
                  onChange={(e) => setSingleSystemType(e.target.value as SystemType)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-bold"
                >
                  <option value="CCTV">CCTV</option>
                  <option value="Access Control">Access Control</option>
                  <option value="Fire Alarm">Fire Alarm</option>
                  <option value="Network">Network</option>
                  <option value="Management">Management</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ยี่ห้อ (Brand)</label>
                <input
                  type="text"
                  placeholder="e.g. Hikvision"
                  value={singleBrand}
                  onChange={(e) => setSingleBrand(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">รุ่น (Model)</label>
                <input
                  type="text"
                  placeholder="e.g. DS-2CD2186G2-IS"
                  value={singleModel}
                  onChange={(e) => setSingleModel(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
              <textarea
                rows={3}
                placeholder="ระบุเลขลอต วันที่รับเข้า หรือตู้จัดเก็บ..."
                value={singleNotes}
                onChange={(e) => setSingleNotes(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-4 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>บันทึกซีเรียลนัมเบอร์</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};

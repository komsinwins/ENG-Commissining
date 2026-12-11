import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  ArrowRight,
  Sparkles,
  X,
} from 'lucide-react';
import { SerialNumberItem, SerialStatus, SystemType } from '../types';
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

  // Multi-select & inline delete confirmation states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [lastClickedIndex, setLastClickedIndex] = useState<number | null>(null);
  const [pendingSingleDeleteId, setPendingSingleDeleteId] = useState<string | null>(null);
  const [confirmBulkAction, setConfirmBulkAction] = useState<'selected' | 'all' | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const selectAllCheckboxRef = useRef<HTMLInputElement | null>(null);

  // Reset transient selection/confirmation states when modal closes or project changes
  useEffect(() => {
    if (!isOpen) {
      setSelectedIds([]);
      setLastClickedIndex(null);
      setPendingSingleDeleteId(null);
      setConfirmBulkAction(null);
    }
  }, [isOpen, projectId]);

  // Load data (refreshTick ensures immediate re-read on local mutations)
  const serialList = useMemo(
    () => StorageService.getSerialNumbers(projectId),
    [projectId, isOpen, refreshTick]
  );

  const validSelectedIds = useMemo(() => {
    const existingSet = new Set(serialList.map((s) => s.id));
    return selectedIds.filter((id) => existingSet.has(id));
  }, [selectedIds, serialList]);

  const selectedIdSet = useMemo(() => new Set(validSelectedIds), [validSelectedIds]);

  const isFiltered = statusFilter !== 'ALL' || searchQuery.trim() !== '';

  const filteredSerials = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return serialList.filter((item) => {
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesQuery =
        !q ||
        item.serialNumber.toLowerCase().includes(q) ||
        (item.brand && item.brand.toLowerCase().includes(q)) ||
        (item.model && item.model.toLowerCase().includes(q)) ||
        (item.assignedToDeviceName && item.assignedToDeviceName.toLowerCase().includes(q)) ||
        (item.notes && item.notes.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [serialList, statusFilter, searchQuery]);

  const visibleSelectedCount = useMemo(
    () => filteredSerials.filter((item) => selectedIdSet.has(item.id)).length,
    [filteredSerials, selectedIdSet]
  );

  const allVisibleSelected =
    filteredSerials.length > 0 && visibleSelectedCount === filteredSerials.length;
  const someVisibleSelected =
    visibleSelectedCount > 0 && visibleSelectedCount < filteredSerials.length;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const availableCount = serialList.filter((s) => s.status === 'Available').length;
  const assignedCount = serialList.filter((s) => s.status === 'Assigned').length;

  const triggerRefresh = () => {
    setRefreshTick((t) => t + 1);
    if (onRefresh) onRefresh();
  };

  const handleToggleSelectAllVisible = () => {
    setConfirmBulkAction(null);
    if (allVisibleSelected) {
      const visibleIdSet = new Set(filteredSerials.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIdSet.has(id)));
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredSerials.forEach((item) => next.add(item.id));
        return Array.from(next);
      });
    }
  };

  const handleToggleRowSelection = (
    id: string,
    index: number,
    shiftKey: boolean
  ) => {
    setConfirmBulkAction(null);
    if (shiftKey && lastClickedIndex !== null && lastClickedIndex < filteredSerials.length) {
      const start = Math.min(lastClickedIndex, index);
      const end = Math.max(lastClickedIndex, index);
      const rangeIds = filteredSerials.slice(start, end + 1).map((i) => i.id);
      const shouldSelect = !selectedIdSet.has(id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        rangeIds.forEach((rid) => {
          if (shouldSelect) {
            next.add(rid);
          } else {
            next.delete(rid);
          }
        });
        return Array.from(next);
      });
    } else {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((existing) => existing !== id) : [...prev, id]
      );
    }
    setLastClickedIndex(index);
  };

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
    triggerRefresh();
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
    triggerRefresh();
  };

  const handleConfirmSingleDelete = (id: string) => {
    StorageService.deleteSerialNumber(id);
    setPendingSingleDeleteId(null);
    setSelectedIds((prev) => prev.filter((existing) => existing !== id));
    triggerRefresh();
  };

  const handleConfirmDeleteSelected = () => {
    if (validSelectedIds.length === 0) return;
    StorageService.deleteSerialNumbers(validSelectedIds);
    setSelectedIds([]);
    setLastClickedIndex(null);
    setConfirmBulkAction(null);
    setPendingSingleDeleteId(null);
    triggerRefresh();
  };

  const handleConfirmDeleteFiltered = () => {
    const idsToDelete = filteredSerials.map((i) => i.id);
    if (idsToDelete.length === 0) return;
    StorageService.deleteSerialNumbers(idsToDelete);
    const removedSet = new Set(idsToDelete);
    setSelectedIds((prev) => prev.filter((id) => !removedSet.has(id)));
    setLastClickedIndex(null);
    setConfirmBulkAction(null);
    setPendingSingleDeleteId(null);
    triggerRefresh();
  };

  const handleConfirmDeleteAll = () => {
    StorageService.deleteAllSerialNumbers(projectId);
    setSelectedIds([]);
    setLastClickedIndex(null);
    setConfirmBulkAction(null);
    setPendingSingleDeleteId(null);
    triggerRefresh();
  };

  const handleToggleStatus = (item: SerialNumberItem, newStatus: SerialStatus) => {
    StorageService.saveSerialNumber({
      ...item,
      status: newStatus,
    });
    triggerRefresh();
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

            {/* Bulk Selection & Delete Action Bar */}
            {serialList.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-600">
                    {validSelectedIds.length > 0 ? (
                      <>
                        <span className="font-semibold text-blue-700 tabular-nums">
                          เลือกแล้ว {validSelectedIds.length} รายการ
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedIds([]);
                            setLastClickedIndex(null);
                            setConfirmBulkAction(null);
                          }}
                          className="text-slate-500 hover:text-slate-800 underline cursor-pointer whitespace-nowrap shrink-0"
                        >
                          ล้างการเลือก
                        </button>
                      </>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        ติ๊กช่องหน้าแถวเพื่อเลือกลบหลายรายการ (กด Shift+คลิก เพื่อเลือกเป็นช่วงได้)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={validSelectedIds.length === 0}
                      onClick={() => {
                        setPendingSingleDeleteId(null);
                        setConfirmBulkAction('selected');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        validSelectedIds.length > 0
                          ? 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-2xs'
                          : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        ลบที่เลือก{validSelectedIds.length > 0 ? ` (${validSelectedIds.length})` : ''}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPendingSingleDeleteId(null);
                        setConfirmBulkAction('all');
                      }}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 hover:border-rose-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ลบทั้งหมด ({serialList.length})</span>
                    </button>
                  </div>
                </div>

                {/* Inline Confirmation Banner for Bulk / Delete All */}
                {confirmBulkAction === 'selected' && validSelectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs">
                    <div className="flex items-center gap-2 text-rose-900 font-medium">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span className="tabular-nums">
                        ยืนยันการลบซีเรียลนัมเบอร์ที่เลือกจำนวน <strong>{validSelectedIds.length}</strong> รายการออกจากคลัง?
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleConfirmDeleteSelected}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                      >
                        ยืนยันลบ {validSelectedIds.length} รายการ
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkAction(null)}
                        className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        <span>ยกเลิก</span>
                      </button>
                    </div>
                  </div>
                )}

                {confirmBulkAction === 'all' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs">
                    <div className="flex items-center gap-2 text-rose-900 font-medium">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span className="tabular-nums">
                        ยืนยันการลบซีเรียลนัมเบอร์ทั้งหมด <strong>{serialList.length}</strong> รายการในคลังของโครงการนี้?
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isFiltered && filteredSerials.length > 0 && filteredSerials.length < serialList.length && (
                        <button
                          type="button"
                          onClick={handleConfirmDeleteFiltered}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                        >
                          ลบเฉพาะที่กรอง ({filteredSerials.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleConfirmDeleteAll}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                      >
                        ยืนยันลบทั้งหมด ({serialList.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkAction(null)}
                        className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        <span>ยกเลิก</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Serial List Table */}
            <div className="overflow-x-auto max-h-[380px] overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 border-b border-slate-200 z-10">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">
                      <input
                        ref={selectAllCheckboxRef}
                        type="checkbox"
                        checked={allVisibleSelected}
                        disabled={filteredSerials.length === 0}
                        onChange={handleToggleSelectAllVisible}
                        aria-label="เลือกทั้งหมดที่แสดงอยู่"
                        title={allVisibleSelected ? 'ยกเลิกการเลือกทั้งหมด' : 'เลือกทั้งหมดที่แสดงอยู่'}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                      />
                    </th>
                    <th className="py-2.5 px-2.5">#</th>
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
                      <td colSpan={8} className="text-center py-8 text-slate-400">
                        ไม่พบข้อมูล Serial Number ในคลัง
                      </td>
                    </tr>
                  ) : (
                    filteredSerials.map((item, index) => {
                      const isSelected = selectedIdSet.has(item.id);
                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${
                            isSelected ? 'bg-blue-50/60 hover:bg-blue-50' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleRowSelection(item.id, index, e.shiftKey);
                              }}
                              onChange={() => {}}
                              aria-label={`เลือกซีเรียล ${item.serialNumber}`}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                            />
                          </td>
                          <td className="py-2.5 px-2.5 text-slate-400 text-[11px] font-mono tabular-nums">
                            {index + 1}
                          </td>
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
                            {pendingSingleDeleteId === item.id ? (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmSingleDelete(item.id)}
                                  className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  ยืนยันลบ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingSingleDeleteId(null)}
                                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-md text-[10px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  ยกเลิก
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-1.5">
                                {onSelectSerialForEquipment && item.status === 'Available' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectSerialForEquipment(item);
                                      onClose();
                                    }}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs cursor-pointer whitespace-nowrap shrink-0"
                                    title="เลือกซีเรียลนี้ใส่ลงในอุปกรณ์"
                                  >
                                    <span>เลือกใส่</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                )}

                                <select
                                  value={item.status}
                                  onChange={(e) => handleToggleStatus(item, e.target.value as SerialStatus)}
                                  className="text-[10px] py-0.5 px-1 bg-white border border-slate-300 rounded font-bold text-slate-700 cursor-pointer"
                                >
                                  <option value="Available">พร้อมใช้งาน</option>
                                  <option value="Assigned">ติดตั้งแล้ว</option>
                                  <option value="Reserved">จองไว้</option>
                                  <option value="Defective">ชำรุด/เคลม</option>
                                </select>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmBulkAction(null);
                                    setPendingSingleDeleteId(item.id);
                                  }}
                                  className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                  title="ลบออกจากคลัง"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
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

import React, { useState } from 'react';
import {
  Network,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Eye,
  Camera,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
  Download,
  Upload,
  X,
  ImageIcon,
  HardDrive,
  Cpu,
  Layers,
  Settings,
  ChevronDown,
  ChevronUp,
  Server,
  Activity,
  ListOrdered,
  PlusCircle,
} from 'lucide-react';
import { NetworkSwitchItem, NetworkSwitchPort, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface NetworkSwitchTableProps {
  projectId: string;
  switchList: NetworkSwitchItem[];
  onRefresh: () => void;
}

export const NetworkSwitchTable: React.FC<NetworkSwitchTableProps> = ({
  projectId,
  switchList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NetworkSwitchItem | null>(null);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<NetworkSwitchItem | null>(null);
  const [activePortMappingItem, setActivePortMappingItem] = useState<NetworkSwitchItem | null>(null);

  // Form State for Add / Edit Switch Header
  const [form, setForm] = useState<Partial<NetworkSwitchItem>>({
    switchName: '',
    brand: '',
    model: '',
    serialNumber: '',
    ipAddress: '',
    location: '',
    description: '',
    totalPorts: 24,
    installationImage: '',
    rackImage: '',
    handoverStatus: 'Passed',
    inspectedBy: '',
    inspectionDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  // Filtered List
  const filteredItems = switchList.filter((item) => {
    const matchesSearch =
      item.switchName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.ipAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'All' || item.handoverStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Handle Open Add / Edit Modal
  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      switchName: '',
      brand: '',
      model: '',
      serialNumber: '',
      ipAddress: '',
      location: '',
      description: '',
      totalPorts: 24,
      installationImage: '',
      rackImage: '',
      handoverStatus: 'Passed',
      inspectedBy: '',
      inspectionDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: NetworkSwitchItem) => {
    setEditingItem(item);
    setForm({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('คุณต้องการลบข้อมูล Network Switch นี้หรือไม่?')) {
      StorageService.deleteNetworkSwitch(id);
      onRefresh();
    }
  };

  // Image Upload Handler with 16:9 Aspect Ratio Crop
  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'installationImage' | 'rackImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const targetWidth = 1280;
        const targetHeight = 720; // 16:9
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, targetWidth, targetHeight);

          // Calculate aspect cover ratio
          const scale = Math.max(targetWidth / img.width, targetHeight / img.height);
          const x = (targetWidth - img.width * scale) / 2;
          const y = (targetHeight - img.height * scale) / 2;

          ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

          const croppedBase64 = canvas.toDataURL('image/jpeg', 0.85);
          setForm((prev) => ({ ...prev, [field]: croppedBase64 }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Save Switch Header Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.switchName || !form.brand) return;

    // Generate ports array if new item or totalPorts changed
    let existingPorts = editingItem?.ports || [];
    if (!editingItem && (!existingPorts || existingPorts.length === 0)) {
      const portCount = Number(form.totalPorts) || 24;
      existingPorts = Array.from({ length: portCount }, (_, i) => ({
        portNumber: `Port ${i + 1}`,
        connectedDevice: '',
        vlanId: 'VLAN 1',
        poeStatus: 'Non-PoE',
        speedStatus: '1Gbps Full',
        notes: '',
      }));
    }

    const newItem: NetworkSwitchItem = {
      id: editingItem ? editingItem.id : `sw-${Date.now()}`,
      projectId,
      switchName: form.switchName || '',
      brand: form.brand || '',
      model: form.model || '',
      serialNumber: form.serialNumber || '',
      ipAddress: form.ipAddress || '',
      location: form.location || '',
      description: form.description || '',
      totalPorts: Number(form.totalPorts) || existingPorts.length || 24,
      ports: existingPorts,
      installationImage: form.installationImage || '',
      rackImage: form.rackImage || '',
      handoverStatus: (form.handoverStatus as CommissionStatus) || 'Passed',
      inspectedBy: form.inspectedBy || '',
      inspectionDate: form.inspectionDate || new Date().toISOString().split('T')[0],
      notes: form.notes || '',
    };

    StorageService.saveNetworkSwitch(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'ชื่อ Switch',
      'ยี่ห้อ',
      'รุ่น',
      'Serial Number',
      'Management IP',
      'ตำแหน่ง/ตู้ Rack',
      'Description',
      'จำนวน Port',
      'สถานะส่งมอบ',
      'ผู้ตรวจรับ',
      'วันที่ตรวจรับ',
    ];

    const rows = switchList.map((item) => [
      item.switchName,
      item.brand,
      item.model,
      item.serialNumber,
      item.ipAddress,
      item.location,
      item.description || '',
      item.totalPorts || item.ports?.length || 0,
      item.handoverStatus,
      item.inspectedBy || '',
      item.inspectionDate || '',
    ]);

    StorageService.exportTableToCSV(`network_switch_handover_${projectId}`, headers, rows);
  };

  // Status Badge Renderer
  const renderStatusBadge = (status: CommissionStatus) => {
    switch (status) {
      case 'Passed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> ผ่าน (Passed)
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3.5 h-3.5" /> ดำเนินการ (In Progress)
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300">
            <AlertCircle className="w-3.5 h-3.5" /> ไม่ผ่าน (Failed)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Clock className="w-3.5 h-3.5" /> รอดำเนินการ
          </span>
        );
    }
  };

  const totalSwitches = switchList.length;
  const passedCount = switchList.filter((i) => i.handoverStatus === 'Passed').length;
  const withPhotosCount = switchList.filter((i) => i.installationImage || i.rackImage).length;
  const totalPortsConfigured = switchList.reduce((acc, sw) => {
    const active = (sw.ports || []).filter((p) => p.connectedDevice && p.connectedDevice.trim() !== '').length;
    return acc + active;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 rounded-2xl shadow-xl border border-slate-700 text-white relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-xs font-bold">
                8. Network Switch Handover & Port Mapping
              </span>
              <span className="text-cyan-200 text-xs">
                ตารางตั้งค่า และเอกสารส่งมอบงานอุปกรณ์ Network Switch
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <Network className="w-7 h-7 text-cyan-400" />
              ตารางตั้งค่า & ส่งมอบงาน Network Switch
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
              บันทึกรายละเอียด ชื่ออุปกรณ์, ยี่ห้อ, รุ่น, ซีเรียลนัมเบอร์ (S/N), Management IP, ตู้ Rack, แผนผัง Port Connected Devices และแนบรูปถ่ายจุดติดตั้งสำหรับรายงานส่งมอบงาน
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 shadow-sm transition-all"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              ส่งออก CSV
            </button>
            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-semibold border border-indigo-400/30 shadow-sm transition-all"
            >
              <Download className="w-4 h-4" />
              ส่งออก PDF
            </button>
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md transition-all hover:scale-105"
            >
              <Plus className="w-4 h-4" />
              เพิ่ม Network Switch
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-700/60">
          <div className="bg-slate-800/60 backdrop-blur-xs p-3 rounded-xl border border-slate-700">
            <div className="text-slate-400 text-[11px]">จำนวน Switch ทั้งหมด</div>
            <div className="text-xl font-black text-cyan-300">{totalSwitches} <span className="text-xs font-normal">เครื่อง</span></div>
          </div>
          <div className="bg-slate-800/60 backdrop-blur-xs p-3 rounded-xl border border-slate-700">
            <div className="text-emerald-400/80 text-[11px]">ผ่านการตรวจรับ (Passed)</div>
            <div className="text-xl font-black text-emerald-400">{passedCount} <span className="text-xs font-normal">เครื่อง</span></div>
          </div>
          <div className="bg-slate-800/60 backdrop-blur-xs p-3 rounded-xl border border-slate-700">
            <div className="text-amber-300/80 text-[11px]">จำนวน Port ที่เชื่อมต่ออุปกรณ์</div>
            <div className="text-xl font-black text-amber-300">{totalPortsConfigured} <span className="text-xs font-normal">Ports</span></div>
          </div>
          <div className="bg-slate-800/60 backdrop-blur-xs p-3 rounded-xl border border-slate-700">
            <div className="text-blue-300/80 text-[11px]">แนบรูปถ่ายการติดตั้ง</div>
            <div className="text-xl font-black text-blue-300">{withPhotosCount} / {totalSwitches} <span className="text-xs font-normal">เครื่อง</span></div>
          </div>
        </div>
      </div>

      {/* Control Bar: Filter & Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="ค้นหา Switch Name, ยี่ห้อ, รุ่น, S/N, IP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-600 shrink-0">สถานะ:</span>
          {['All', 'Passed', 'In Progress', 'Pending', 'Failed'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                statusFilter === st
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'All' ? 'ทั้งหมด' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Switch Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider border-b border-slate-800">
                <th className="py-3 px-4">ชื่อ Switch / IP Address</th>
                <th className="py-3 px-4">ยี่ห้อ & รุ่น</th>
                <th className="py-3 px-4">Serial Number (S/N)</th>
                <th className="py-3 px-4">ตำแหน่งติดตั้ง / ตู้ Rack</th>
                <th className="py-3 px-4 text-center">แผนผัง Port Connected</th>
                <th className="py-3 px-4 text-center">รูปจุดติดตั้ง & Patch Panel (16:9)</th>
                <th className="py-3 px-4 text-center">สถานะส่งมอบ</th>
                <th className="py-3 px-4">ผู้ตรวจรับ / วันที่</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <Network className="w-10 h-10 mx-auto mb-2 opacity-30 text-cyan-600" />
                    <div>ยังไม่มีรายการ Network Switch ในตารางนี้</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      คลิกปุ่ม "+ เพิ่ม Network Switch" เพื่อเริ่มบันทึกข้อมูล
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const activePorts = (item.ports || []).filter(
                    (p) => p.connectedDevice && p.connectedDevice.trim() !== ''
                  ).length;
                  const totalP = item.totalPorts || item.ports?.length || 24;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Switch Name & IP */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2">
                          <div className="p-1.5 rounded-md bg-cyan-100 text-cyan-900 font-mono font-bold text-[11px] shrink-0 border border-cyan-200 mt-0.5">
                            <Server className="w-3.5 h-3.5 text-cyan-700" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-xs">{item.switchName}</div>
                            <div className="text-[11px] font-mono text-cyan-700 font-semibold mt-0.5">
                              IP: {item.ipAddress || 'ยังไม่ระบุ'}
                            </div>
                            {item.description && (
                              <div className="text-[10px] text-slate-500 truncate max-w-[200px] mt-0.5" title={item.description}>
                                {item.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Brand & Model */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{item.brand || '-'}</div>
                        <div className="text-[11px] text-slate-500 font-medium">{item.model || '-'}</div>
                      </td>

                      {/* Serial Number */}
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-800 font-bold">
                        {item.serialNumber ? (
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                            {item.serialNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic font-normal">ยังไม่มี S/N</span>
                        )}
                      </td>

                      {/* Location & Rack */}
                      <td className="py-3.5 px-4 font-medium text-slate-700 max-w-[180px]">
                        <div className="truncate" title={item.location}>
                          {item.location || '-'}
                        </div>
                      </td>

                      {/* Port Mapping Summary */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex flex-col items-center">
                          <button
                            onClick={() => setActivePortMappingItem(item)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-[11px] transition-colors shadow-2xs group"
                          >
                            <Layers className="w-3.5 h-3.5 text-indigo-600 group-hover:scale-110 transition-transform" />
                            ตั้งค่า Port ({activePorts}/{totalP})
                          </button>
                          <span className="text-[9px] text-slate-400 mt-1">
                            {activePorts > 0 ? `เชื่อมต่อแล้ว ${activePorts} Ports` : 'ยังไม่ได้ระบุอุปกรณ์ต่อพ่วง'}
                          </span>
                        </div>
                      </td>

                      {/* Photos (1. Location/Rack, 2. Patch Panel) */}
                      <td className="py-3.5 px-4 text-center min-w-[170px]">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Photo 1: Location / Switch Rack Mount */}
                          {item.installationImage ? (
                            <div
                              onClick={() => setViewingPhotoItem(item)}
                              className="relative group cursor-pointer rounded overflow-hidden border border-slate-300 shadow-2xs hover:border-cyan-500 transition-all"
                              title="รูปตำแหน่งติดตั้ง Switch ในตู้ Rack"
                            >
                              <img
                                src={item.installationImage}
                                alt="Switch Rack Mount"
                                className="w-16 h-10 object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute top-0.5 left-0.5 px-1 bg-black/70 text-white text-[8px] font-bold rounded">
                                1. Switch
                              </div>
                            </div>
                          ) : (
                            <div className="w-16 h-10 rounded border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-[9px] text-slate-400 font-medium">
                              1. ไม่มีรูป
                            </div>
                          )}

                          {/* Photo 2: Patch Panel / Cable */}
                          {item.rackImage ? (
                            <div
                              onClick={() => setViewingPhotoItem(item)}
                              className="relative group cursor-pointer rounded overflow-hidden border border-slate-300 shadow-2xs hover:border-cyan-500 transition-all"
                              title="รูปสาย Patch Panel & Port Wiring"
                            >
                              <img
                                src={item.rackImage}
                                alt="Patch Panel & Cables"
                                className="w-16 h-10 object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute top-0.5 left-0.5 px-1 bg-black/70 text-white text-[8px] font-bold rounded">
                                2. Cable
                              </div>
                            </div>
                          ) : (
                            <div className="w-16 h-10 rounded border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-[9px] text-slate-400 font-medium">
                              2. ไม่มีรูป
                            </div>
                          )}

                          {(item.installationImage || item.rackImage) && (
                            <button
                              onClick={() => setViewingPhotoItem(item)}
                              className="p-1 rounded bg-slate-100 hover:bg-cyan-100 text-slate-600 hover:text-cyan-800 transition-colors"
                              title="ดูรูปภาพขนาดใหญ่"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Handover Status */}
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
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title="แก้ไขข้อมูล Switch"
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

      {/* Add / Edit Switch Header Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingItem
            ? `แก้ไขข้อมูล Network Switch (${form.switchName})`
            : 'เพิ่มอุปกรณ์ Network Switch ใหม่'
        }
        subtitle="บันทึกข้อมูลยี่ห้อ, รุ่น, S/N, IP Address, ตำแหน่งตู้ Rack และรูปถ่ายสำหรับส่งมอบงาน"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่ออุปกรณ์ Switch <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น SW-FL01-CORE-01, SW-CCTV-01"
                value={form.switchName || ''}
                onChange={(e) => setForm({ ...form, switchName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ยี่ห้อ (Brand) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น Cisco, Aruba, Ruijie, Ubiquiti, Zyxel"
                value={form.brand || ''}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">รุ่น (Model)</label>
              <input
                type="text"
                placeholder="เช่น CBS350-24P-4G, XS1930-12HP"
                value={form.model || ''}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Serial Number (S/N)</label>
              <input
                type="text"
                placeholder="เช่น SN-2026-CSC-9901"
                value={form.serialNumber || ''}
                onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Management IP Address
              </label>
              <input
                type="text"
                placeholder="เช่น 192.168.1.10"
                value={form.ipAddress || ''}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ตำแหน่งติดตั้ง / ตู้ Rack
              </label>
              <input
                type="text"
                placeholder="เช่น ตู้ Server Rack A (U12) ห้อง Server ชั้น 1"
                value={form.location || ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                จำนวน Port ทั้งหมด (Total Ports)
              </label>
              <select
                value={form.totalPorts || 24}
                onChange={(e) => setForm({ ...form, totalPorts: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value={8}>8 Ports Switch</option>
                <option value={16}>16 Ports Switch</option>
                <option value={24}>24 Ports Switch (Standard)</option>
                <option value={48}>48 Ports Switch</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">สถานะส่งมอบงาน</label>
              <select
                value={form.handoverStatus || 'Passed'}
                onChange={(e) => setForm({ ...form, handoverStatus: e.target.value as CommissionStatus })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="Passed">ผ่าน (Passed)</option>
                <option value="In Progress">กำลังดำเนินการ (In Progress)</option>
                <option value="Pending">รอดำเนินการ (Pending)</option>
                <option value="Failed">ไม่ผ่าน (Failed)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description / รายละเอียดสวิตช์</label>
            <textarea
              rows={2}
              placeholder="คำอธิบาย เช่น Core Switch 24-Port PoE+ (370W) สำหรับจ่ายไฟกลอน Access Control และกล้อง CCTV"
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          {/* Photo Attachment Section */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-cyan-600" />
              แนบรูปถ่ายการติดตั้งและสภาพตู้ Rack (16:9 Aspect Ratio)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Photo 1: Switch Installation / Location */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1. รูปจุดติดตั้ง / ตำแหน่ง Switch ในตู้ Rack
                </label>
                {form.installationImage ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-300 group bg-slate-900">
                    <img
                      src={form.installationImage}
                      alt="Switch Rack"
                      className="w-full h-36 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, installationImage: '' })}
                      className="absolute top-2 right-2 p-1.5 bg-rose-600 text-white rounded-full shadow-md hover:bg-rose-700 transition-colors"
                      title="ลบรูปภาพ"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute bottom-2 left-2 bg-slate-900/80 px-2 py-0.5 rounded text-[10px] text-cyan-300 font-semibold border border-cyan-500/30">
                      ตำแหน่ง Switch ในตู้ Rack
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-36 border-2 border-dashed border-slate-300 hover:border-cyan-500 rounded-lg cursor-pointer bg-white transition-all text-center p-3 group">
                    <Upload className="w-6 h-6 text-slate-400 group-hover:text-cyan-600 group-hover:scale-110 transition-all mb-1" />
                    <span className="text-xs font-semibold text-slate-600 group-hover:text-cyan-600">
                      อัปโหลดรูปจุดติดตั้ง Switch
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      (ระบบจะครอบตัดอัตราส่วน 16:9 อัตโนมัติ)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'installationImage')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Photo 2: Patch Panel / Cable Wiring */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  2. รูปการเดินสาย Patch Panel & Port Wiring
                </label>
                {form.rackImage ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-300 group bg-slate-900">
                    <img
                      src={form.rackImage}
                      alt="Patch Panel Wiring"
                      className="w-full h-36 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, rackImage: '' })}
                      className="absolute top-2 right-2 p-1.5 bg-rose-600 text-white rounded-full shadow-md hover:bg-rose-700 transition-colors"
                      title="ลบรูปภาพ"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute bottom-2 left-2 bg-slate-900/80 px-2 py-0.5 rounded text-[10px] text-emerald-300 font-semibold border border-emerald-500/30">
                      การเดินสาย Patch Panel & Labeling
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-36 border-2 border-dashed border-slate-300 hover:border-cyan-500 rounded-lg cursor-pointer bg-white transition-all text-center p-3 group">
                    <Upload className="w-6 h-6 text-slate-400 group-hover:text-cyan-600 group-hover:scale-110 transition-all mb-1" />
                    <span className="text-xs font-semibold text-slate-600 group-hover:text-cyan-600">
                      อัปโหลดรูปการเข้าสาย Patch Panel
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      (ระบบจะครอบตัดอัตราส่วน 16:9 อัตโนมัติ)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'rackImage')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ผู้ตรวจรับ / วิศวกร</label>
              <input
                type="text"
                placeholder="ชื่อผู้ทำการตรวจรับ"
                value={form.inspectedBy || ''}
                onChange={(e) => setForm({ ...form, inspectedBy: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">วันที่ตรวจรับ</label>
              <input
                type="date"
                value={form.inspectionDate || ''}
                onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md transition-colors"
            >
              บันทึกข้อมูล Switch
            </button>
          </div>
        </form>
      </Modal>

      {/* Port Mapping Management Modal */}
      {activePortMappingItem && (
        <PortMappingModal
          switchItem={activePortMappingItem}
          onClose={() => setActivePortMappingItem(null)}
          onSave={(updatedSwitch) => {
            StorageService.saveNetworkSwitch(updatedSwitch);
            setActivePortMappingItem(null);
            onRefresh();
          }}
        />
      )}

      {/* Photo Lightbox Modal */}
      {viewingPhotoItem && (
        <Modal
          isOpen={!!viewingPhotoItem}
          onClose={() => setViewingPhotoItem(null)}
          title={`รูปถ่ายจุดติดตั้ง Network Switch - ${viewingPhotoItem.switchName}`}
          subtitle={`สถานที่: ${viewingPhotoItem.location} | S/N: ${viewingPhotoItem.serialNumber || '-'}`}
        >
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Photo 1 */}
              <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-700 shadow-md">
                <div className="bg-slate-800 px-3 py-2 border-b border-slate-700 text-xs font-bold text-cyan-300 flex items-center justify-between">
                  <span>1. จุดติดตั้ง Switch ในตู้ Server Rack</span>
                  <span className="text-[10px] text-slate-400">16:9 HD</span>
                </div>
                {viewingPhotoItem.installationImage ? (
                  <img
                    src={viewingPhotoItem.installationImage}
                    alt="Switch Location"
                    className="w-full h-56 object-cover"
                  />
                ) : (
                  <div className="h-56 flex flex-col items-center justify-center text-slate-500 text-xs">
                    <ImageIcon className="w-8 h-8 mb-1 opacity-40" />
                    ไม่มีรูปถ่ายจุดติดตั้ง Switch
                  </div>
                )}
              </div>

              {/* Photo 2 */}
              <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-700 shadow-md">
                <div className="bg-slate-800 px-3 py-2 border-b border-slate-700 text-xs font-bold text-emerald-300 flex items-center justify-between">
                  <span>2. การเดินสาย Patch Panel & Port Cable</span>
                  <span className="text-[10px] text-slate-400">16:9 HD</span>
                </div>
                {viewingPhotoItem.rackImage ? (
                  <img
                    src={viewingPhotoItem.rackImage}
                    alt="Patch Panel"
                    className="w-full h-56 object-cover"
                  />
                ) : (
                  <div className="h-56 flex flex-col items-center justify-center text-slate-500 text-xs">
                    <ImageIcon className="w-8 h-8 mb-1 opacity-40" />
                    ไม่มีรูปถ่าย Patch Panel
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-800 text-sm">{viewingPhotoItem.switchName}</div>
              <div className="grid grid-cols-2 gap-2 text-slate-600">
                <div>ยี่ห้อ/รุ่น: {viewingPhotoItem.brand} {viewingPhotoItem.model}</div>
                <div>Management IP: {viewingPhotoItem.ipAddress || '-'}</div>
                <div>ตู้ Rack: {viewingPhotoItem.location || '-'}</div>
                <div>ผู้ตรวจรับ: {viewingPhotoItem.inspectedBy || '-'}</div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setViewingPhotoItem(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-700 transition-colors"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* PDF Export Modal */}
      {isPdfModalOpen && (
        <TablePdfExportModal<NetworkSwitchItem>
          isOpen={isPdfModalOpen}
          onClose={() => setIsPdfModalOpen(false)}
          title="เอกสารส่งมอบงาน และตั้งค่าอุปกรณ์ Network Switch"
          subtitle="ตารางที่ 1: รายการสรุปอุปกรณ์ Network Switch | ตารางที่ 2: รายละเอียดการเชื่อมต่อพอร์ตสายสัญญาณ (Port Mapping Table)"
          projectId={projectId}
          columns={[
            { header: 'ชื่อ Switch', accessor: (i) => i.switchName },
            { header: 'ยี่ห้อ / รุ่น', accessor: (i) => `${i.brand} ${i.model}`.trim() },
            { header: 'S/N', accessor: (i) => i.serialNumber || '-' },
            { header: 'Management IP', accessor: (i) => i.ipAddress || '-' },
            { header: 'ตำแหน่ง / ตู้ Rack', accessor: (i) => i.location || '-' },
            { header: 'รายละเอียด/คำอธิบาย', accessor: (i) => i.description || '-' },
            {
              header: 'จำนวน Port ที่ใช้งาน',
              accessor: (i) => {
                const connectedCount = (i.ports || []).filter((p) => p.connectedDevice).length;
                const total = i.totalPorts || (i.ports ? i.ports.length : 24);
                return `${connectedCount} / ${total} Ports`;
              },
            },
            { header: 'สถานะส่งมอบ', accessor: (i) => i.handoverStatus },
          ]}
          data={filteredItems}
        >
          {/* Table 2: Separate Table for Port Connection Details */}
          <div className="mt-8 pt-6 border-t-2 border-slate-300">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-tight mb-3 flex items-center justify-between">
              <span>2. ตารางรายละเอียดการเชื่อมต่อพอร์ตสายสัญญาณ (SWITCH PORT CONNECTION & MAPPING TABLE)</span>
              <span className="text-xs font-normal text-slate-500 font-mono">
                จำนวน Switch ทั้งหมด {filteredItems.length} เครื่อง
              </span>
            </h3>

            {filteredItems.map((sw, swIdx) => (
              <div key={sw.id || swIdx} className="mb-6 border border-slate-300 rounded-lg p-3 bg-slate-50/50 page-break-inside-avoid">
                <div className="flex flex-wrap justify-between items-center mb-2 pb-1.5 border-b border-slate-300 gap-2">
                  <div className="font-bold text-xs text-slate-900">
                    Switch #{swIdx + 1}: <span className="text-cyan-800">{sw.switchName}</span> ({sw.brand} {sw.model})
                  </div>
                  <div className="text-[10px] font-mono text-slate-600 flex gap-3">
                    <span>IP: <strong className="text-slate-800">{sw.ipAddress || '-'}</strong></span>
                    <span>S/N: <strong className="text-slate-800">{sw.serialNumber || '-'}</strong></span>
                    <span>ตู้ Rack/ตำแหน่ง: <strong className="text-slate-800">{sw.location || '-'}</strong></span>
                  </div>
                </div>

                {sw.ports && sw.ports.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[10px] border border-slate-300 bg-white">
                      <thead>
                        <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300">
                          <th className="p-1.5 border-r border-slate-300 w-16 text-center">Port #</th>
                          <th className="p-1.5 border-r border-slate-300">อุปกรณ์ที่เชื่อมต่อ (Connected Device / Location)</th>
                          <th className="p-1.5 border-r border-slate-300 w-24 text-center">VLAN ID</th>
                          <th className="p-1.5 border-r border-slate-300 w-24 text-center">PoE Status</th>
                          <th className="p-1.5 border-r border-slate-300 w-24 text-center">Speed</th>
                          <th className="p-1.5">หมายเหตุ (Notes)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {sw.ports.map((p, pIdx) => (
                          <tr key={p.id || pIdx} className="hover:bg-slate-50">
                            <td className="p-1.5 border-r border-slate-200 text-center font-bold font-mono text-cyan-900 bg-slate-50">
                              {p.portNumber}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 font-medium">
                              {p.connectedDevice ? (
                                <span className="text-slate-900 font-semibold">{p.connectedDevice}</span>
                              ) : (
                                <span className="text-slate-400 italic">ว่าง (Unused Port)</span>
                              )}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 text-center font-mono text-slate-700">
                              {p.vlanId || '-'}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 text-center">
                              {p.poeStatus && p.poeStatus !== 'Non-PoE' && p.poeStatus !== 'Off' ? (
                                <span className="font-bold text-amber-700">{p.poeStatus}</span>
                              ) : (
                                <span className="text-slate-500">{p.poeStatus || '-'}</span>
                              )}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 text-center font-mono text-slate-700">
                              {p.speedStatus || '-'}
                            </td>
                            <td className="p-1.5 text-slate-600">
                              {p.notes || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-3 text-center text-slate-400 text-[10px] italic bg-white border border-dashed border-slate-200 rounded">
                    ยังไม่มีการตั้งค่ารายละเอียดพอร์ตสำหรับ Switch เครื่องนี้
                  </div>
                )}
              </div>
            ))}
          </div>
        </TablePdfExportModal>
      )}
    </div>
  );
};

// Sub-component: Port Mapping Modal for Switch Ports Editor
interface PortMappingModalProps {
  switchItem: NetworkSwitchItem;
  onClose: () => void;
  onSave: (updated: NetworkSwitchItem) => void;
}

const PortMappingModal: React.FC<PortMappingModalProps> = ({ switchItem, onClose, onSave }) => {
  const [ports, setPorts] = useState<NetworkSwitchPort[]>(
    switchItem.ports && switchItem.ports.length > 0
      ? switchItem.ports
      : Array.from({ length: switchItem.totalPorts || 24 }, (_, i) => ({
          portNumber: `Port ${i + 1}`,
          connectedDevice: '',
          vlanId: 'VLAN 1',
          poeStatus: 'Non-PoE',
          speedStatus: '1Gbps Full',
          notes: '',
        }))
  );

  const [bulkPrefix, setBulkPrefix] = useState('CCTV-FL1-');
  const [bulkVlan, setBulkVlan] = useState('VLAN 10 (CCTV)');
  const [bulkPoe, setBulkPoe] = useState('PoE+ 15.4W');

  // Handle individual port field edit
  const handlePortChange = (index: number, field: keyof NetworkSwitchPort, value: string) => {
    const next = [...ports];
    next[index] = { ...next[index], [field]: value };
    setPorts(next);
  };

  // Add new Port
  const handleAddPort = () => {
    const nextNum = ports.length + 1;
    setPorts([
      ...ports,
      {
        portNumber: `Port ${nextNum}`,
        connectedDevice: '',
        vlanId: 'VLAN 1',
        poeStatus: 'Non-PoE',
        speedStatus: '1Gbps Full',
        notes: '',
      },
    ]);
  };

  // Add SFP Uplink Port
  const handleAddSfpPort = () => {
    const sfpCount = ports.filter((p) => p.portNumber.includes('SFP')).length + 1;
    setPorts([
      ...ports,
      {
        portNumber: `SFP ${sfpCount}`,
        connectedDevice: 'Uplink to Core Router',
        vlanId: 'Trunk (VLAN All)',
        poeStatus: 'Non-PoE',
        speedStatus: '10Gbps SFP+',
        notes: 'Fiber Optic Link',
      },
    ]);
  };

  // Delete Port
  const handleDeletePort = (index: number) => {
    setPorts(ports.filter((_, i) => i !== index));
  };

  // Quick Preset Generator (8 / 16 / 24 / 48 Ports)
  const handleGeneratePreset = (count: number) => {
    if (confirm(`คุณต้องการสร้างตาราง Port ทั้งหมด ${count} Ports ใหม่หรือไม่?`)) {
      const newPorts: NetworkSwitchPort[] = Array.from({ length: count }, (_, i) => ({
        portNumber: `Port ${i + 1}`,
        connectedDevice: '',
        vlanId: 'VLAN 1',
        poeStatus: 'Non-PoE',
        speedStatus: '1Gbps Full',
        notes: '',
      }));

      // Add 2 SFP Uplink ports for 24 & 48 port switches
      if (count >= 24) {
        newPorts.push({
          portNumber: 'SFP 1',
          connectedDevice: 'Uplink to Core Router',
          vlanId: 'Trunk (VLAN All)',
          poeStatus: 'Non-PoE',
          speedStatus: '10Gbps SFP+',
          notes: 'Fiber Uplink',
        });
        newPorts.push({
          portNumber: 'SFP 2',
          connectedDevice: 'Uplink to Secondary SW',
          vlanId: 'Trunk (VLAN All)',
          poeStatus: 'Non-PoE',
          speedStatus: '10Gbps SFP+',
          notes: 'Fiber Redundant',
        });
      }

      setPorts(newPorts);
    }
  };

  // Bulk Apply VLAN / PoE to Empty Ports
  const handleBulkApply = () => {
    const next = ports.map((p, idx) => {
      if (!p.connectedDevice || p.connectedDevice.trim() === '') {
        return {
          ...p,
          connectedDevice: `${bulkPrefix}${String(idx + 1).padStart(2, '0')}`,
          vlanId: bulkVlan,
          poeStatus: bulkPoe,
        };
      }
      return p;
    });
    setPorts(next);
  };

  const handleSave = () => {
    onSave({
      ...switchItem,
      totalPorts: ports.length,
      ports,
    });
  };

  const activePortsCount = ports.filter((p) => p.connectedDevice && p.connectedDevice.trim() !== '').length;

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`รายละเอียดการเชื่อมต่อ Port - ${switchItem.switchName}`}
      subtitle={`สวิตช์ยี่ห้อ: ${switchItem.brand} ${switchItem.model} | S/N: ${switchItem.serialNumber || '-'} | IP: ${switchItem.ipAddress || '-'}`}
    >
      <div className="space-y-4 text-slate-800">
        {/* Quick Toolbar */}
        <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-white flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-cyan-400">สร้างแบบรวดเร็ว:</span>
            <button
              onClick={() => handleGeneratePreset(8)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold"
            >
              8 Ports
            </button>
            <button
              onClick={() => handleGeneratePreset(16)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold"
            >
              16 Ports
            </button>
            <button
              onClick={() => handleGeneratePreset(24)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold"
            >
              24 Ports
            </button>
            <button
              onClick={() => handleGeneratePreset(48)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold"
            >
              48 Ports
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-300 font-medium">การเชื่อมต่อแล้ว:</span>
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-black border border-cyan-400/30">
              {activePortsCount} / {ports.length} Ports
            </span>
          </div>
        </div>

        {/* Bulk Fill Helper */}
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-700">ใส่ชื่ออุปกรณ์อัตโนมัติ:</span>
            <input
              type="text"
              placeholder="Prefix เช่น CCTV-FL1-"
              value={bulkPrefix}
              onChange={(e) => setBulkPrefix(e.target.value)}
              className="w-32 px-2 py-1 bg-white border border-slate-300 rounded font-semibold text-xs"
            />
            <input
              type="text"
              placeholder="VLAN เช่น VLAN 10 (CCTV)"
              value={bulkVlan}
              onChange={(e) => setBulkVlan(e.target.value)}
              className="w-36 px-2 py-1 bg-white border border-slate-300 rounded text-xs"
            />
            <select
              value={bulkPoe}
              onChange={(e) => setBulkPoe(e.target.value)}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-semibold"
            >
              <option value="PoE+ 15.4W">PoE+ 15.4W</option>
              <option value="PoE++ 30W">PoE++ 30W</option>
              <option value="Non-PoE">Non-PoE</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleBulkApply}
            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-xs shadow-2xs transition-colors"
          >
            เติม Port ว่างอัตโนมัติ
          </button>
        </div>

        {/* Ports Table Editor */}
        <div className="max-h-[50vh] overflow-y-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-800 text-white font-bold sticky top-0 z-10 text-[11px] uppercase">
              <tr>
                <th className="py-2.5 px-3 w-20">หมายเลข Port</th>
                <th className="py-2.5 px-3">รายละเอียดอุปกรณ์ที่เชื่อมต่อ (Connected Device)</th>
                <th className="py-2.5 px-3 w-36">VLAN ID / Name</th>
                <th className="py-2.5 px-3 w-32">PoE Status</th>
                <th className="py-2.5 px-3 w-28">Speed / Link</th>
                <th className="py-2.5 px-3">หมายเหตุ</th>
                <th className="py-2.5 px-3 text-center w-12">ลบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {ports.map((port, idx) => (
                <tr key={idx} className={port.connectedDevice ? 'bg-cyan-50/20' : 'hover:bg-slate-50'}>
                  {/* Port Number */}
                  <td className="py-2 px-3 font-mono font-bold text-slate-800">
                    <input
                      type="text"
                      value={port.portNumber}
                      onChange={(e) => handlePortChange(idx, 'portNumber', e.target.value)}
                      className="w-full px-1.5 py-1 bg-slate-100 border border-slate-300 rounded font-mono font-bold text-xs"
                    />
                  </td>

                  {/* Connected Device */}
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      placeholder="เช่น CAM-01 โถงลิฟต์, AP-Office-01, Uplink Core"
                      value={port.connectedDevice}
                      onChange={(e) => handlePortChange(idx, 'connectedDevice', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold text-xs focus:ring-1 focus:ring-cyan-500"
                    />
                  </td>

                  {/* VLAN ID */}
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      placeholder="VLAN 10"
                      value={port.vlanId || ''}
                      onChange={(e) => handlePortChange(idx, 'vlanId', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                    />
                  </td>

                  {/* PoE Status */}
                  <td className="py-2 px-3">
                    <select
                      value={port.poeStatus || 'Non-PoE'}
                      onChange={(e) => handlePortChange(idx, 'poeStatus', e.target.value)}
                      className="w-full px-1.5 py-1 bg-white border border-slate-300 rounded text-xs font-semibold"
                    >
                      <option value="Non-PoE">Non-PoE</option>
                      <option value="PoE 7.5W">PoE (7.5W)</option>
                      <option value="PoE+ 15.4W">PoE+ (15.4W)</option>
                      <option value="PoE++ 30W">PoE++ (30W)</option>
                      <option value="Off / Disabled">Off / Disabled</option>
                    </select>
                  </td>

                  {/* Link Speed */}
                  <td className="py-2 px-3">
                    <select
                      value={port.speedStatus || '1Gbps Full'}
                      onChange={(e) => handlePortChange(idx, 'speedStatus', e.target.value)}
                      className="w-full px-1.5 py-1 bg-white border border-slate-300 rounded text-xs"
                    >
                      <option value="1Gbps Full">1Gbps Full</option>
                      <option value="100Mbps Full">100Mbps Full</option>
                      <option value="10Gbps SFP+">10Gbps SFP+</option>
                      <option value="Auto / 1G">Auto / 1G</option>
                      <option value="Down">Down / Unplugged</option>
                    </select>
                  </td>

                  {/* Notes */}
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      placeholder="หมายเหตุเพิ่มเติม"
                      value={port.notes || ''}
                      onChange={(e) => handlePortChange(idx, 'notes', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                    />
                  </td>

                  {/* Action Delete Port */}
                  <td className="py-2 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeletePort(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      title="ลบ Port"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Modal Footer Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddPort}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5 text-cyan-600" />
              + เพิ่ม Port
            </button>
            <button
              type="button"
              onClick={handleAddSfpPort}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5 text-indigo-600" />
              + เพิ่ม SFP Uplink
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md transition-colors"
            >
              บันทึกการตั้งค่า Port
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

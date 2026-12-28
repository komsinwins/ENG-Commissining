import React, { useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Camera,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  EyeOff,
  Video,
  Printer,
} from 'lucide-react';
import { CctvConfig, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface CctvConfigTableProps {
  projectId: string;
  cctvList: CctvConfig[];
  onRefresh: () => void;
}

export const CctvConfigTable: React.FC<CctvConfigTableProps> = ({
  projectId,
  cctvList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [showPasswords, setShowPasswords] = useState<{ [key: string]: boolean }>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CctvConfig | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  const [form, setForm] = useState<Partial<CctvConfig>>({
    cameraId: '',
    location: '',
    cameraType: 'Dome',
    ipAddress: '',
    subnetMask: '255.255.255.0',
    gateway: '192.168.20.1',
    firmware: '',
    httpPort: 80,
    rtspPort: 554,
    resolution: '4K / 8MP (3840x2160)',
    nvrName: 'NVR-MAIN-SERVER',
    nvrChannel: 1,
    username: 'admin',
    password: 'P@ssw0rd2026!',
    commissionStatus: 'Passed',
    notes: '',
  });

  const filteredItems = cctvList.filter((item) => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      item.cameraId.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.ipAddress.toLowerCase().includes(q) ||
      (item.subnetMask || '').toLowerCase().includes(q) ||
      (item.gateway || '').toLowerCase().includes(q) ||
      (item.firmware || '').toLowerCase().includes(q) ||
      item.nvrName.toLowerCase().includes(q);

    const matchStatus = selectedStatus === 'ALL' || item.commissionStatus === selectedStatus;

    return matchSearch && matchStatus;
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    const nextNum = cctvList.length + 1;
    setForm({
      cameraId: `CAM-FL01-${nextNum < 10 ? '0' + nextNum : nextNum}`,
      location: '',
      cameraType: 'Dome',
      ipAddress: `192.168.20.${100 + nextNum}`,
      subnetMask: '255.255.255.0',
      gateway: '192.168.20.1',
      firmware: '',
      httpPort: 80,
      rtspPort: 554,
      resolution: '4K / 8MP (3840x2160)',
      nvrName: 'NVR-MAIN-SERVER',
      nvrChannel: nextNum,
      username: 'admin',
      password: 'P@ssw0rd2026!',
      commissionStatus: 'Passed',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CctvConfig) => {
    setEditingItem(item);
    setForm({
      ...item,
      subnetMask: item.subnetMask || '',
      gateway: item.gateway || '',
      firmware: item.firmware || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.cameraId || !form.ipAddress) return;

    const streamUrl =
      form.streamUrl ||
      `rtsp://${form.username || 'admin'}:${form.password || ''}@${
        form.ipAddress
      }:554/h264/ch1/main`;

    const newItem: CctvConfig = {
      id: editingItem ? editingItem.id : `cctv-${Date.now()}`,
      projectId,
      cameraId: form.cameraId || '',
      location: form.location || '',
      cameraType: form.cameraType || 'Dome',
      ipAddress: form.ipAddress || '',
      subnetMask: (form.subnetMask || '').trim(),
      gateway: (form.gateway || '').trim(),
      firmware: (form.firmware || '').trim(),
      httpPort: Number(form.httpPort) || 80,
      rtspPort: Number(form.rtspPort) || 554,
      resolution: form.resolution || '4K / 8MP (3840x2160)',
      nvrName: form.nvrName || 'NVR-MAIN',
      nvrChannel: Number(form.nvrChannel) || 1,
      streamUrl,
      username: form.username || 'admin',
      password: form.password || '',
      commissionStatus: (form.commissionStatus as CommissionStatus) || 'Passed',
      notes: form.notes || '',
    };

    StorageService.saveCctv(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('คุณต้องการลบข้อมูลกล้อง CCTV นี้หรือไม่?')) {
      StorageService.deleteCctv(id);
      onRefresh();
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'รหัสกล้อง (Camera ID)',
      'ตำแหน่งติดตั้ง',
      'ประเภทกล้อง',
      'IP Address',
      'Subnet Mask',
      'Gateway',
      'Firmware',
      'HTTP Port',
      'RTSP Port',
      'ความละเอียด (Resolution)',
      'เครื่องบันทึกที่ต่ออยู่ (NVR)',
      'ช่องสัญญาณ (Channel)',
      'Username',
      'Password',
      'สถานะการคอมมิสชันนิ่ง',
      'หมายเหตุ',
    ];

    const rows = filteredItems.map((item) => [
      item.cameraId,
      item.location,
      item.cameraType,
      item.ipAddress,
      item.subnetMask || '',
      item.gateway || '',
      item.firmware || '',
      item.httpPort,
      item.rtspPort,
      item.resolution,
      item.nvrName,
      item.nvrChannel,
      item.username,
      item.password,
      item.commissionStatus,
      item.notes || '',
    ]);

    StorageService.exportTableToCSV('cctv_camera_configurations', headers, rows);
  };

  const togglePasswordVisibility = (id: string) => {
    setShowPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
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

  return (
    <div className="space-y-4">
      {/* Top Filter & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหา รหัสกล้อง, ตำแหน่ง, IP, Subnet, Gateway, Firmware, NVR..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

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

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 border border-slate-200"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 border border-rose-200 shadow-2xs"
            title="ส่งออกตารางตั้งค่ากล้อง CCTV เป็น PDF"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มตั้งค่ากล้อง CCTV</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">รหัสกล้อง</th>
                <th className="py-3 px-3">ตำแหน่งติดตั้ง</th>
                <th className="py-3 px-3">ชนิดกล้อง</th>
                <th className="py-3 px-3">IP Address (Port)</th>
                <th className="py-3 px-3">Subnet Mask</th>
                <th className="py-3 px-3">Gateway</th>
                <th className="py-3 px-3">Firmware</th>
                <th className="py-3 px-3">ความละเอียด</th>
                <th className="py-3 px-3">NVR / Channel</th>
                <th className="py-3 px-3">Login / Password</th>
                <th className="py-3 px-3">สถานะ</th>
                <th className="py-3 px-3 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-slate-400">
                    <Camera className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    ยังไม่มีข้อมูลตั้งค่ากล้อง CCTV ในตารางนี้
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        {item.cameraId}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">{item.location}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        {item.cameraType}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-900 whitespace-nowrap">
                      <span className="font-bold text-blue-700">{item.ipAddress}</span>
                      <div className="text-[10px] text-slate-400">
                        HTTP:{item.httpPort} | RTSP:{item.rtspPort}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                      {item.subnetMask || '-'}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                      {item.gateway || '-'}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                      {item.firmware || '-'}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-800">{item.resolution}</span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">
                      <div>{item.nvrName}</div>
                      <div className="text-[10px] font-mono text-blue-600 font-bold">
                        Channel {item.nvrChannel}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      <div className="text-slate-600 font-semibold">{item.username}</div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                        <span>
                          {showPasswords[item.id] ? item.password : '••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility(item.id)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          {showPasswords[item.id] ? (
                            <EyeOff className="w-3 h-3" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">{statusBadge(item.commissionStatus)}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="แก้ไข"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="ลบ"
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'แก้ไขการตั้งค่ากล้อง CCTV' : 'เพิ่มการตั้งค่ากล้อง CCTV'}
        subtitle="4. ตารางการตั้งค่ากล้อง CCTV (IP, Subnet Mask, Gateway, Firmware, Resolution, NVR)"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รหัสกล้อง (Camera ID) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น CAM-FL01-01"
                value={form.cameraId}
                onChange={(e) => setForm({ ...form, cameraId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ตำแหน่งติดตั้ง <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น โถงลิฟต์ ชั้น 1"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ประเภทกล้อง</label>
              <select
                value={form.cameraType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cameraType: e.target.value as CctvConfig['cameraType'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="Dome">Dome Camera</option>
                <option value="Bullet">Bullet Camera</option>
                <option value="PTZ">PTZ Speed Dome</option>
                <option value="Turret">Turret Camera</option>
                <option value="Fisheye">Fisheye 360°</option>
                <option value="Thermal">Thermal Camera</option>
                <option value="Other">ประเภทอื่น</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                IP Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 192.168.20.101"
                value={form.ipAddress}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Subnet Mask</label>
              <input
                type="text"
                placeholder="เช่น 255.255.255.0"
                value={form.subnetMask || ''}
                onChange={(e) => setForm({ ...form, subnetMask: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Gateway</label>
              <input
                type="text"
                placeholder="เช่น 192.168.20.1"
                value={form.gateway || ''}
                onChange={(e) => setForm({ ...form, gateway: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">HTTP Port</label>
              <input
                type="number"
                value={form.httpPort}
                onChange={(e) => setForm({ ...form, httpPort: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">RTSP Port</label>
              <input
                type="number"
                value={form.rtspPort}
                onChange={(e) => setForm({ ...form, rtspPort: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Firmware</label>
              <input
                type="text"
                placeholder="เช่น V5.7.15 build 240618"
                value={form.firmware || ''}
                onChange={(e) => setForm({ ...form, firmware: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ความละเอียด</label>
              <select
                value={form.resolution}
                onChange={(e) => setForm({ ...form, resolution: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="4K / 8MP (3840x2160)">4K / 8MP (3840x2160)</option>
                <option value="5MP (2560x1920)">5MP (2560x1920)</option>
                <option value="4MP (2560x1440)">4MP (2560x1440)</option>
                <option value="1080p Full HD (1920x1080)">1080p Full HD (1920x1080)</option>
                <option value="720p HD (1280x720)">720p HD (1280x720)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                เชื่อมต่อ NVR เครื่องไหน
              </label>
              <input
                type="text"
                placeholder="เช่น NVR-MAIN-SERVER"
                value={form.nvrName}
                onChange={(e) => setForm({ ...form, nvrName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                NVR Channel No.
              </label>
              <input
                type="number"
                value={form.nvrChannel}
                onChange={(e) => setForm({ ...form, nvrChannel: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <input
                type="text"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานะการคอมมิสชันนิ่ง
              </label>
              <select
                value={form.commissionStatus}
                onChange={(e) =>
                  setForm({ ...form, commissionStatus: e.target.value as CommissionStatus })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="Passed">Passed (ผ่านการทดสอบภาพ)</option>
                <option value="In Progress">In Progress (กำลังปรับมุมภาพ)</option>
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="Failed">Failed (ภาพเสีย / ไม่ติด)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              placeholder="ข้อสังเกตการปรับ WDR, IR, หรือระยะเลนส์"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-md"
            >
              {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูลกล้อง'}
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<CctvConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางการตั้งค่ากล้องวงจรปิด CCTV (CCTV Camera Configuration Table)"
        subtitle="ตารางรายละเอียดตำแหน่ง IP Address, Subnet Mask, Gateway, Firmware, พอร์ต, ความละเอียด และ NVR Target"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((i) => i.commissionStatus === 'Passed').length,
          pending: filteredItems.filter((i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress').length,
          failed: filteredItems.filter((i) => i.commissionStatus === 'Failed').length,
        }}
        columns={[
          { header: 'Camera ID / ชื่อกล้อง', accessor: (item) => item.cameraId, className: 'font-bold' },
          { header: 'ตำแหน่งติดตั้ง', accessor: (item) => item.location },
          { header: 'ประเภทกล้อง', accessor: (item) => item.cameraType },
          { header: 'IP Address', accessor: (item) => item.ipAddress, className: 'font-mono font-bold text-blue-900' },
          { header: 'Subnet Mask', accessor: (item) => item.subnetMask || '-', className: 'font-mono' },
          { header: 'Gateway', accessor: (item) => item.gateway || '-', className: 'font-mono' },
          { header: 'Firmware', accessor: (item) => item.firmware || '-', className: 'font-mono' },
          { header: 'ความละเอียด', accessor: (item) => item.resolution },
          { header: 'เครื่องบันทึก NVR', accessor: (item) => item.nvrName || '-', className: 'font-semibold' },
          { header: 'สถานะ', accessor: (item) => item.commissionStatus, className: 'font-bold' },
        ]}
      />
    </div>
  );
};

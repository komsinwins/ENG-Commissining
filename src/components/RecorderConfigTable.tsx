import React, { useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  HardDrive,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  EyeOff,
  Server,
  Database,
  FileCheck,
  Tv,
  Sliders,
  Printer,
  Camera,
  Upload,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { RecorderConfig, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { RecorderChannelManagerModal } from './RecorderChannelManagerModal';
import { RecorderCameraSettingsPanel } from './RecorderCameraSettingsPanel';
import { TablePdfExportModal } from './TablePdfExportModal';
import {
  calculateRecorderBandwidth,
  compressCameraPhotoFile,
} from '../utils/recorderCamera';

interface RecorderConfigTableProps {
  projectId: string;
  recorderList: RecorderConfig[];
  onRefresh: () => void;
}

export const RecorderConfigTable: React.FC<RecorderConfigTableProps> = ({
  projectId,
  recorderList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showPasswords, setShowPasswords] = useState<{ [key: string]: boolean }>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecorderConfig | null>(null);

  const [selectedRecorderIdForModal, setSelectedRecorderIdForModal] = useState<string | null>(null);
  const [activeCameraRecorderId, setActiveCameraRecorderId] = useState<string>(
    recorderList[0]?.id || ''
  );
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<RecorderConfig | null>(null);
  const [confirmDeleteRecorderId, setConfirmDeleteRecorderId] = useState<string | null>(null);

  const selectedRecorderForChannels =
    recorderList.find((r) => r.id === selectedRecorderIdForModal) || null;
  const activeCameraRecorder =
    recorderList.find((r) => r.id === activeCameraRecorderId) || recorderList[0] || null;

  const [form, setForm] = useState<Partial<RecorderConfig>>({
    recorderName: '',
    location: 'ห้อง Server Room ชั้น 2',
    brand: 'Hikvision',
    model: '',
    ipAddress: '',
    subnetMask: '255.255.255.0',
    gateway: '192.168.20.1',
    webPort: 80,
    rtspPort: 554,
    totalChannels: 32,
    usedChannels: 16,
    hddInfo: '4 x 8TB Surveillance HDD',
    totalHddCapacity: '32 TB',
    raidType: 'RAID 5',
    retentionDaysGoal: 30,
    firmwareVersion: 'V4.61.025',
    configBackedUp: true,
    username: 'admin',
    password: 'Password123!',
    commissionStatus: 'Passed',
    notes: '',
    installationImage: '',
    locationImage: '',
  });

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'installationImage' | 'locationImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressCameraPhotoFile(file, (compressedDataUrl) => {
      setForm((prev) => ({ ...prev, [field]: compressedDataUrl }));
    });
    e.target.value = '';
  };

  const handleOpenChannelManager = (item: RecorderConfig) => {
    setActiveCameraRecorderId(item.id);
    setSelectedRecorderIdForModal(item.id);
    setIsChannelModalOpen(true);
  };

  const filteredItems = recorderList.filter(
    (item) =>
      item.recorderName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.ipAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.subnetMask || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.gateway || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.totalHddCapacity || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      recorderName: `NVR-SERVER-0${recorderList.length + 1}`,
      location: 'ห้อง Server Room ชั้น 2',
      brand: 'Hikvision',
      model: 'DS-9664NI-I8',
      ipAddress: `192.168.20.${10 + recorderList.length}`,
      subnetMask: '255.255.255.0',
      gateway: '192.168.20.1',
      webPort: 80,
      rtspPort: 554,
      totalChannels: 32,
      usedChannels: 16,
      hddInfo: '4 x 8TB Surveillance HDD',
      totalHddCapacity: '32 TB',
      raidType: 'RAID 5',
      retentionDaysGoal: 30,
      firmwareVersion: 'V4.61.025',
      configBackedUp: true,
      username: 'admin',
      password: 'Password123!',
      commissionStatus: 'Passed',
      notes: '',
      installationImage: '',
      locationImage: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: RecorderConfig) => {
    setEditingItem(item);
    setForm({
      ...item,
      subnetMask: item.subnetMask || '',
      gateway: item.gateway || '',
      totalHddCapacity: item.totalHddCapacity || '',
    });
    setIsModalOpen(true);
  };

  const suggestedTotalHdd = (() => {
    const match = (form.hddInfo || '').match(/(\d+)\s*[xX×]\s*(\d+(?:\.\d+)?)\s*(TB|GB)/i);
    if (!match) return '';
    const count = Number(match[1]);
    const size = Number(match[2]);
    const unit = match[3].toUpperCase();
    if (!count || !size) return '';
    const total = count * size;
    return `${Number.isInteger(total) ? total : total.toFixed(1)} ${unit}`;
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.recorderName || !form.ipAddress) return;

    const newItem: RecorderConfig = {
      id: editingItem ? editingItem.id : `rec-${Date.now()}`,
      projectId,
      recorderName: form.recorderName || '',
      location: form.location || '',
      brand: form.brand || '',
      model: form.model || '',
      ipAddress: form.ipAddress || '',
      subnetMask: (form.subnetMask || '').trim(),
      gateway: (form.gateway || '').trim(),
      webPort: Number(form.webPort) || 80,
      rtspPort: Number(form.rtspPort) || 554,
      totalChannels: Number(form.totalChannels) || 32,
      usedChannels: Number(form.usedChannels) || 0,
      hddInfo: form.hddInfo || '',
      totalHddCapacity: (form.totalHddCapacity || '').trim(),
      raidType: form.raidType || 'N/A',
      retentionDaysGoal: Number(form.retentionDaysGoal) || 30,
      firmwareVersion: form.firmwareVersion || '',
      configBackedUp: !!form.configBackedUp,
      username: form.username || 'admin',
      password: form.password || '',
      commissionStatus: (form.commissionStatus as CommissionStatus) || 'Passed',
      notes: form.notes || '',
      installationImage: form.installationImage || '',
      locationImage: form.locationImage || '',
      channelDetails: form.channelDetails || editingItem?.channelDetails || [],
    };

    StorageService.saveRecorder(newItem);
    void StorageService.flushAllToDurableStorage();
    setActiveCameraRecorderId(newItem.id);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    StorageService.deleteRecorder(id);
    void StorageService.flushAllToDurableStorage();
    setConfirmDeleteRecorderId(null);
    if (selectedRecorderIdForModal === id) {
      setSelectedRecorderIdForModal(null);
      setIsChannelModalOpen(false);
    }
    onRefresh();
  };

  const handleExportCSV = () => {
    const headers = [
      'ชื่อเครื่องบันทึก',
      'ตำแหน่งติดตั้ง (Rack / Room)',
      'ยี่ห้อ (Brand)',
      'รุ่น (Model)',
      'IP Address',
      'Subnet Mask',
      'Gateway',
      'Web Port',
      'RTSP Port',
      'จำนวนช่องทั้งหมด (Total Ch.)',
      'ช่องที่ใช้ (Used Ch.)',
      'รายละเอียด HDD',
      'ความจุ HDD รวม',
      'รูปแบบ RAID',
      'เป้าหมายการเก็บบันทึก (วัน)',
      'Firmware Version',
      'สำรองไฟล์ Config',
      'Username',
      'Password',
      'สถานะการคอมมิสชันนิ่ง',
      'หมายเหตุ',
    ];

    const rows = filteredItems.map((item) => [
      item.recorderName,
      item.location,
      item.brand,
      item.model,
      item.ipAddress,
      item.subnetMask || '',
      item.gateway || '',
      item.webPort,
      item.rtspPort,
      item.totalChannels,
      item.usedChannels,
      item.hddInfo,
      item.totalHddCapacity || '',
      item.raidType,
      item.retentionDaysGoal,
      item.firmwareVersion,
      item.configBackedUp ? 'เรียบร้อย' : 'ยังไม่ได้สำรอง',
      item.username,
      item.password,
      item.commissionStatus,
      item.notes || '',
    ]);

    StorageService.exportTableToCSV('recorder_configurations', headers, rows);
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
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="ค้นหา ชื่อเครื่องบันทึก, ยี่ห้อ, รุ่น, IP, ห้อง..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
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
            title="ส่งออกตารางเครื่องบันทึก NVR/DVR เป็น PDF"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มตั้งค่าเครื่องบันทึก NVR/DVR</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">ชื่อเครื่องบันทึก NVR/DVR</th>
                <th className="py-3 px-4">ยี่ห้อ / รุ่น</th>
                <th className="py-3 px-4">ตำแหน่งตู้/ห้อง</th>
                <th className="py-3 px-4 whitespace-nowrap">IP Address / Network</th>
                <th className="py-3 px-4 whitespace-nowrap">ความจุช่องสัญญาณ</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">รูปถ่ายจุดติดตั้ง/ตำแหน่ง</th>
                <th className="py-3 px-4 whitespace-nowrap">การติดตั้ง HDD / ความจุรวม / RAID</th>
                <th className="py-3 px-4 whitespace-nowrap">เป้าหมายเก็บบันทึก</th>
                <th className="py-3 px-4">Backup Config</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    <Server className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    ยังไม่มีข้อมูลเครื่องบันทึกในตารางนี้
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <HardDrive className="w-4 h-4 text-emerald-600 shrink-0" />
                        {item.recorderName}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-blue-700">
                      <div>{item.brand}</div>
                      <div className="text-[10px] font-mono text-slate-500">{item.model}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-800">{item.location}</td>
                    <td className="py-3 px-4 font-mono text-slate-900 whitespace-nowrap">
                      <span className="font-bold text-blue-700">{item.ipAddress}</span>
                      {(item.subnetMask || item.gateway) && (
                        <div className="text-[10px] text-slate-600 mt-0.5 leading-tight">
                          {item.subnetMask && <div>SM: {item.subnetMask}</div>}
                          {item.gateway && <div>GW: {item.gateway}</div>}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Web:{item.webPort} | RTSP:{item.rtspPort}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">
                        {item.usedChannels} / {item.totalChannels} Channels
                      </div>
                      <div className="w-20 bg-slate-200 h-1.5 rounded-full mt-1 overflow-hidden">
                        <div
                          className="bg-blue-600 h-full"
                          style={{
                            width: `${
                              item.totalChannels > 0
                                ? (item.usedChannels / item.totalChannels) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenChannelManager(item)}
                        className="mt-1.5 text-[11px] font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-md border border-blue-200 transition-colors cursor-pointer whitespace-nowrap"
                        title="ตั้งค่ากล้อง Main/Sub Stream และรูปถ่ายแต่ละช่องสัญญาณ"
                      >
                        <Tv className="w-3.5 h-3.5 text-blue-600" />
                        <span>ตั้งค่ากล้อง ({item.channelDetails?.length || 0})</span>
                      </button>
                    </td>

                    {/* Photos Column */}
                    <td className="py-3 px-4 text-center">
                      {item.installationImage || item.locationImage ? (
                        <button
                          type="button"
                          onClick={() => setViewingPhotoItem(item)}
                          className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-[11px] font-bold text-slate-800 transition-all hover:shadow-2xs mx-auto cursor-pointer"
                        >
                          <div className="flex -space-x-2">
                            {item.installationImage ? (
                              <img
                                src={item.installationImage}
                                alt="จุดติดตั้ง"
                                referrerPolicy="no-referrer"
                                className="w-5 h-5 rounded-full object-cover border border-white"
                              />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-slate-200 border border-white flex items-center justify-center text-[9px] text-slate-500 font-bold">
                                -
                              </div>
                            )}
                            {item.locationImage ? (
                              <img
                                src={item.locationImage}
                                alt="ตำแหน่ง"
                                referrerPolicy="no-referrer"
                                className="w-5 h-5 rounded-full object-cover border border-white"
                              />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-slate-200 border border-white flex items-center justify-center text-[9px] text-slate-500 font-bold">
                                -
                              </div>
                            )}
                          </div>
                          <Eye className="w-3.5 h-3.5 text-blue-600 ml-0.5" />
                          <span>ดูรูปภาพ</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="px-2 py-1 border border-dashed border-slate-300 rounded-lg text-[10px] font-semibold text-slate-400 hover:text-blue-600 hover:border-blue-300 flex items-center gap-1 transition-colors mx-auto cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                          <span>เพิ่มรูปภาพ</span>
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{item.hddInfo}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {item.totalHddCapacity && (
                          <span className="inline-block px-1.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xs text-[10px] font-mono font-bold">
                            รวม {item.totalHddCapacity}
                          </span>
                        )}
                        <span className="inline-block px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xs text-[10px] font-bold">
                          {item.raidType}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-700 font-mono tabular-nums">
                      {item.retentionDaysGoal} วัน
                    </td>
                    <td className="py-3 px-4">
                      {item.configBackedUp ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <FileCheck className="w-3 h-3" /> สำรองแล้ว
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                          ยังไม่ได้สำรอง
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{statusBadge(item.commissionStatus)}</td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {confirmDeleteRecorderId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-medium cursor-pointer"
                          >
                            ลบ
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRecorderId(null)}
                            className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900 text-[11px] cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenChannelManager(item)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            title="จัดการตารางตั้งค่ากล้อง (Main/Sub Stream & รูปภาพ)"
                          >
                            <Tv className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            title="แก้ไข"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRecorderId(item.id)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            title="ลบ"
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

      {/* Inline Camera Stream & Photo Settings Section for Selected Recorder */}
      {activeCameraRecorder && (
        <div className="pt-2 space-y-3">
          {recorderList.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
              {recorderList.map((rec) => {
                const bw = calculateRecorderBandwidth(rec.channelDetails || []);
                const isActive = activeCameraRecorder.id === rec.id;
                return (
                  <button
                    key={`cam-tab-${rec.id}`}
                    type="button"
                    onClick={() => setActiveCameraRecorderId(rec.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{rec.recorderName}</span>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {rec.channelDetails?.length || 0} Ch · {bw.totalMbps} Mbps
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <RecorderCameraSettingsPanel
            recorder={activeCameraRecorder}
            projectId={projectId}
            onRefresh={onRefresh}
          />
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'แก้ไขการตั้งค่าเครื่องบันทึก' : 'เพิ่มการตั้งค่าเครื่องบันทึก'}
        subtitle="5. ตารางการตั้งค่าเครื่องบันทึก (NVR/DVR, Channels, HDD Capacity, RAID)"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่อเครื่องบันทึก <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น NVR-SERVER-01"
                value={form.recorderName}
                onChange={(e) => setForm({ ...form, recorderName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ยี่ห้อ (Brand) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น Hikvision, Dahua, Uniview"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">รุ่น (Model)</label>
              <input
                type="text"
                placeholder="เช่น DS-9664NI-I8"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ตำแหน่งตู้ Rack / ห้อง Server <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น ห้อง Server Room ชั้น 2 ตู้ A01"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                IP Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 192.168.20.10"
                value={form.ipAddress}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Firmware Version</label>
              <input
                type="text"
                placeholder="เช่น V4.61.025"
                value={form.firmwareVersion}
                onChange={(e) => setForm({ ...form, firmwareVersion: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                จำนวนช่องทั้งหมด (Channels)
              </label>
              <input
                type="number"
                value={form.totalChannels}
                onChange={(e) => setForm({ ...form, totalChannels: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                จำนวนช่องที่ใช้งานจริง
              </label>
              <input
                type="number"
                value={form.usedChannels}
                onChange={(e) => setForm({ ...form, usedChannels: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Web Port</label>
              <input
                type="number"
                value={form.webPort}
                onChange={(e) => setForm({ ...form, webPort: Number(e.target.value) })}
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รายละเอียด HDD ที่ติดตั้ง
              </label>
              <input
                type="text"
                placeholder="เช่น 8 x 10TB Surveillance HDD"
                value={form.hddInfo}
                onChange={(e) => setForm({ ...form, hddInfo: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  ความจุ HDD รวม
                </label>
                {suggestedTotalHdd && form.totalHddCapacity !== suggestedTotalHdd && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, totalHddCapacity: suggestedTotalHdd })}
                    className="text-[10.5px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                    title="เติมค่าคำนวณอัตโนมัติจากรายละเอียด HDD"
                  >
                    คำนวณ: {suggestedTotalHdd}
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="เช่น 80 TB หรือ 63.5 TB (Usable)"
                value={form.totalHddCapacity || ''}
                onChange={(e) => setForm({ ...form, totalHddCapacity: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold text-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รูปแบบการต่อ RAID
              </label>
              <select
                value={form.raidType}
                onChange={(e) =>
                  setForm({ ...form, raidType: e.target.value as RecorderConfig['raidType'] })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="RAID 5">RAID 5 (แนะนำสำหรับ CCTV)</option>
                <option value="RAID 6">RAID 6 (ป้องดิสก์เสีย 2 ลูก)</option>
                <option value="RAID 10">RAID 10 (High Performance)</option>
                <option value="RAID 1">RAID 1 (Mirroring)</option>
                <option value="RAID 0">RAID 0 (Striping)</option>
                <option value="Single / JBOD">Single / JBOD (แยกดิสก์อิสระ)</option>
                <option value="N/A">N/A (ไม่ใช้ RAID)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                เป้าหมายการเก็บบันทึก (จำนวนวัน)
              </label>
              <input
                type="number"
                placeholder="เช่น 30"
                value={form.retentionDaysGoal}
                onChange={(e) => setForm({ ...form, retentionDaysGoal: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Admin Username
              </label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Admin Password
              </label>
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
                <option value="Passed">Passed (บันทึกภาพปกติ / RAID พร้อม)</option>
                <option value="In Progress">In Progress (กำลังฟอร์แมตดิสก์)</option>
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="Failed">Failed (ดิสก์เสีย / บันทึกไม่ได้)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <input
              type="checkbox"
              id="backupCheck"
              checked={form.configBackedUp}
              onChange={(e) => setForm({ ...form, configBackedUp: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded-sm cursor-pointer"
            />
            <label htmlFor="backupCheck" className="text-xs font-bold text-slate-800 cursor-pointer">
              สำรองไฟล์ตั้งค่าเครื่องบันทึก (Backup Configuration File .bin/.json) เรียบร้อยแล้ว
            </label>
          </div>

          {/* Recorder Photos Section: Installation Point & Location */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-800 block flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-blue-600" />
              การเก็บรูปถ่ายเครื่องบันทึก (ภาพจุดติดตั้ง และ ภาพตำแหน่งเครื่องบันทึก)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 1. Installation Point Image */}
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  1. ภาพจุดติดตั้งเครื่องบันทึก (Installation Point Photo)
                </label>
                {form.installationImage ? (
                  <div className="relative group rounded-lg overflow-hidden border border-slate-300 h-28 bg-black/5 flex items-center justify-center">
                    <img
                      src={form.installationImage}
                      alt="ภาพจุดติดตั้งเครื่องบันทึก"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, installationImage: '' })}
                      className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 shadow-md transition-transform group-hover:scale-105"
                      title="ลบรูปภาพจุดติดตั้ง"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg cursor-pointer bg-slate-50 hover:bg-blue-50/30 transition-colors">
                    <Upload className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[11px] font-semibold text-slate-600">
                      อัปโหลดภาพจุดติดตั้งเครื่องบันทึก
                    </span>
                    <span className="text-[9px] text-slate-400">JPG, PNG (Auto-compressed)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'installationImage')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* 2. Location Image */}
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  2. ภาพตำแหน่งเครื่องบันทึก (Rack / Placement Location Photo)
                </label>
                {form.locationImage ? (
                  <div className="relative group rounded-lg overflow-hidden border border-emerald-300 h-28 bg-black/5 flex items-center justify-center">
                    <img
                      src={form.locationImage}
                      alt="ภาพตำแหน่งเครื่องบันทึก"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, locationImage: '' })}
                      className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 shadow-md transition-transform group-hover:scale-105"
                      title="ลบรูปภาพตำแหน่ง"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-lg cursor-pointer bg-slate-50 hover:bg-emerald-50/30 transition-colors">
                    <Upload className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[11px] font-semibold text-slate-600">
                      อัปโหลดภาพตำแหน่งเครื่องบันทึก
                    </span>
                    <span className="text-[9px] text-slate-400">JPG, PNG (Auto-compressed)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'locationImage')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              placeholder="ระบุข้อมูลเพิ่มเติม หรือ IP / Port สัญญาณเตือน"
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
              {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มเครื่องบันทึก'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Recorder Channel Details Manager Modal */}
      <RecorderChannelManagerModal
        isOpen={isChannelModalOpen}
        onClose={() => setIsChannelModalOpen(false)}
        recorder={selectedRecorderForChannels}
        projectId={projectId}
        onRefresh={onRefresh}
      />

      {/* Photo Viewer / Lightbox Modal */}
      {viewingPhotoItem && (
        <Modal
          isOpen={!!viewingPhotoItem}
          onClose={() => setViewingPhotoItem(null)}
          title={`รูปถ่ายเครื่องบันทึก: ${viewingPhotoItem.recorderName}`}
          subtitle={`${viewingPhotoItem.brand} ${viewingPhotoItem.model} | IP: ${viewingPhotoItem.ipAddress}:${viewingPhotoItem.webPort} | ตำแหน่ง: ${viewingPhotoItem.location}`}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Installation Point Photo */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-blue-600" />
                      1. ภาพจุดติดตั้งเครื่องบันทึก
                    </span>
                    <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                      INSTALLATION POINT
                    </span>
                  </div>
                  {viewingPhotoItem.installationImage ? (
                    <div className="relative group overflow-hidden rounded-lg border border-slate-300 bg-black/5 aspect-4/3 flex items-center justify-center">
                      <img
                        src={viewingPhotoItem.installationImage}
                        alt="ภาพจุดติดตั้งเครื่องบันทึก"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="h-48 border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-400 bg-white">
                      <ImageIcon className="w-8 h-8 mb-1 opacity-30" />
                      <span className="text-xs">ไม่มีรูปภาพจุดติดตั้งเครื่องบันทึก</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Location Photo */}
              <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-200 text-center flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      2. ภาพตำแหน่งเครื่องบันทึก
                    </span>
                    <span className="text-[10px] font-bold bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full">
                      RACK LOCATION
                    </span>
                  </div>
                  {viewingPhotoItem.locationImage ? (
                    <div className="relative group overflow-hidden rounded-lg border border-emerald-300 bg-black/5 aspect-4/3 flex items-center justify-center">
                      <img
                        src={viewingPhotoItem.locationImage}
                        alt="ภาพตำแหน่งเครื่องบันทึก"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="h-48 border-2 border-dashed border-emerald-200 rounded-lg flex flex-col items-center justify-center text-slate-400 bg-white">
                      <ImageIcon className="w-8 h-8 mb-1 opacity-30" />
                      <span className="text-xs">ไม่มีรูปภาพตำแหน่งเครื่องบันทึก</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const item = viewingPhotoItem;
                  setViewingPhotoItem(null);
                  handleOpenEdit(item);
                }}
                className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold rounded-lg border border-blue-200 flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>แก้ไข/อัปโหลดรูปภาพใหม่</span>
              </button>

              <button
                type="button"
                onClick={() => setViewingPhotoItem(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* PDF Export Modal */}
      <TablePdfExportModal<RecorderConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางตั้งค่าเครื่องบันทึก NVR/DVR และ RAID (Recorder Configuration Table)"
        subtitle="ตารางรายละเอียด IP Address, จำนวนช่องสัญญาณ, HDD, RAID Type และเป้าหมายการเก็บบันทึก"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((i) => i.commissionStatus === 'Passed').length,
          pending: filteredItems.filter((i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress').length,
          failed: filteredItems.filter((i) => i.commissionStatus === 'Failed').length,
        }}
        columns={[
          { header: 'เครื่องบันทึก NVR/DVR', accessor: (item) => item.recorderName, className: 'font-bold' },
          { header: 'ยี่ห้อ / รุ่น', accessor: (item) => `${item.brand} ${item.model}` },
          { header: 'ตำแหน่งตู้/ห้อง', accessor: (item) => item.location },
          { header: 'IP Address / Network', accessor: (item) => (
            <div className="font-mono text-[10px]">
              <div className="font-bold text-blue-900">{item.ipAddress}:{item.webPort}</div>
              {item.subnetMask && <div className="text-slate-600">SM: {item.subnetMask}</div>}
              {item.gateway && <div className="text-slate-600">GW: {item.gateway}</div>}
            </div>
          ) },
          { header: 'ช่องสัญญาณ (Used/Total)', accessor: (item) => `${item.usedChannels} / ${item.totalChannels} Ch`, className: 'font-mono' },
          { header: 'HDD / ความจุรวม / RAID', accessor: (item) => (
            <div className="text-[10px]">
              <div>{item.hddInfo}</div>
              <div className="font-bold text-slate-900">
                {item.totalHddCapacity ? `รวม ${item.totalHddCapacity} · ` : ''}{item.raidType}
              </div>
            </div>
          ) },
          { header: 'เป้าหมายบันทึก', accessor: (item) => `${item.retentionDaysGoal} วัน`, className: 'font-mono font-bold' },
          { header: 'Username / Password', accessor: (item) => (
            <div className="font-mono text-[10px] leading-tight space-y-0.5">
              <div className="text-slate-900">
                <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">U:</span>
                {item.username || '-'}
              </div>
              <div className="text-slate-700">
                <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">P:</span>
                {item.password || '-'}
              </div>
            </div>
          ) },
          { header: 'สถานะ', accessor: (item) => item.commissionStatus, className: 'font-bold' },
        ]}
      />
    </div>
  );
};

import React, { useMemo, useState } from 'react';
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
  Upload,
  Image as ImageIcon,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { CctvConfig, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';
import { compressCameraPhotoFile } from '../utils/recorderCamera';
import {
  CCTV_REPORT_FIELD_OPTIONS,
  CctvReportFieldKey,
  CctvReportFields,
  ALL_CCTV_REPORT_FIELDS,
  DEFAULT_CCTV_REPORT_FIELDS,
  loadCctvReportFields,
  saveCctvReportFields,
} from '../utils/cctvReportFields';

interface CctvConfigTableProps {
  projectId: string;
  cctvList: CctvConfig[];
  onRefresh: () => void;
}

const DEFAULT_FORM: Partial<CctvConfig> = {
  cameraId: '',
  cameraDetails: '',
  location: '',
  cameraType: 'Dome',
  ipAddress: '',
  subnetMask: '255.255.255.0',
  gateway: '192.168.20.1',
  macAddress: '',
  firmware: '',
  httpPort: 80,
  rtspPort: 554,
  resolution: '4K / 8MP (3840x2160)',
  nvrName: 'NVR-MAIN-SERVER',
  nvrChannel: 1,
  username: 'admin',
  password: 'P@ssw0rd2026!',
  installationImage: '',
  viewAngleImage: '',
  commissionStatus: 'Passed',
  notes: '',
};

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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<CctvConfig | null>(null);
  const [reportFields, setReportFields] = useState<CctvReportFields>(loadCctvReportFields);

  const [form, setForm] = useState<Partial<CctvConfig>>(DEFAULT_FORM);

  const filteredItems = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return cctvList.filter((item) => {
      const matchSearch =
        !q ||
        item.cameraId.toLowerCase().includes(q) ||
        (item.cameraDetails || '').toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.ipAddress.toLowerCase().includes(q) ||
        (item.subnetMask || '').toLowerCase().includes(q) ||
        (item.gateway || '').toLowerCase().includes(q) ||
        (item.macAddress || '').toLowerCase().includes(q) ||
        (item.firmware || '').toLowerCase().includes(q) ||
        item.nvrName.toLowerCase().includes(q);

      const matchStatus = selectedStatus === 'ALL' || item.commissionStatus === selectedStatus;
      return matchSearch && matchStatus;
    });
  }, [cctvList, searchTerm, selectedStatus]);

  const updateReportFields = (next: CctvReportFields) => {
    setReportFields(next);
    saveCctvReportFields(next);
  };

  const toggleReportField = (key: CctvReportFieldKey) => {
    updateReportFields({ ...reportFields, [key]: !reportFields[key] });
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    const nextNum = cctvList.length + 1;
    setForm({
      ...DEFAULT_FORM,
      cameraId: `CAM-FL01-${nextNum < 10 ? '0' + nextNum : nextNum}`,
      ipAddress: `192.168.20.${100 + nextNum}`,
      nvrChannel: nextNum,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CctvConfig) => {
    setEditingItem(item);
    setForm({
      ...item,
      cameraDetails: item.cameraDetails || '',
      subnetMask: item.subnetMask || '',
      gateway: item.gateway || '',
      macAddress: item.macAddress || '',
      firmware: item.firmware || '',
      installationImage: item.installationImage || '',
      viewAngleImage: item.viewAngleImage || '',
    });
    setIsModalOpen(true);
  };

  const handleFormImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'installationImage' | 'viewAngleImage'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    compressCameraPhotoFile(file, (dataUrl) => {
      setForm((prev) => ({ ...prev, [field]: dataUrl }));
    });
  };

  const handleQuickRowImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    item: CctvConfig,
    field: 'installationImage' | 'viewAngleImage'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    compressCameraPhotoFile(file, (dataUrl) => {
      StorageService.saveCctv({ ...item, [field]: dataUrl });
      onRefresh();
    });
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
      cameraId: form.cameraId.trim(),
      cameraDetails: (form.cameraDetails || '').trim(),
      location: (form.location || '').trim(),
      cameraType: form.cameraType || 'Dome',
      ipAddress: form.ipAddress.trim(),
      subnetMask: (form.subnetMask || '').trim(),
      gateway: (form.gateway || '').trim(),
      macAddress: (form.macAddress || '').trim().toUpperCase(),
      firmware: (form.firmware || '').trim(),
      httpPort: Number(form.httpPort) || 80,
      rtspPort: Number(form.rtspPort) || 554,
      resolution: form.resolution || '4K / 8MP (3840x2160)',
      nvrName: (form.nvrName || 'NVR-MAIN').trim(),
      nvrChannel: Number(form.nvrChannel) || 1,
      streamUrl,
      username: form.username || 'admin',
      password: form.password || '',
      installationImage: form.installationImage || '',
      viewAngleImage: form.viewAngleImage || '',
      commissionStatus: (form.commissionStatus as CommissionStatus) || 'Passed',
      notes: form.notes || '',
    };

    StorageService.saveCctv(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    StorageService.deleteCctv(id);
    setConfirmDeleteId(null);
    onRefresh();
  };

  const handleExportCSV = () => {
    const headers = [
      'รหัสกล้อง (Camera ID)',
      'รายละเอียดกล้อง',
      'ตำแหน่งติดตั้ง',
      'ประเภทกล้อง',
      'IP Address',
      'Subnet Mask',
      'Gateway',
      'MAC Address',
      'Firmware',
      'HTTP Port',
      'RTSP Port',
      'ความละเอียด (Resolution)',
      'เครื่องบันทึกที่ต่ออยู่ (NVR)',
      'ช่องสัญญาณ (Channel)',
      'Username',
      'Password',
      'ภาพจุดติดตั้ง',
      'ภาพมุมภาพ',
      'สถานะการคอมมิสชันนิ่ง',
      'หมายเหตุ',
    ];

    const rows = filteredItems.map((item) => [
      item.cameraId,
      item.cameraDetails || '',
      item.location,
      item.cameraType,
      item.ipAddress,
      item.subnetMask || '',
      item.gateway || '',
      item.macAddress || '',
      item.firmware || '',
      item.httpPort,
      item.rtspPort,
      item.resolution,
      item.nvrName,
      item.nvrChannel,
      item.username,
      item.password,
      item.installationImage ? 'มี (Yes)' : 'ไม่มี (No)',
      item.viewAngleImage ? 'มี (Yes)' : 'ไม่มี (No)',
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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Passed
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> In Progress
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200 whitespace-nowrap">
            <XCircle className="w-3.5 h-3.5 text-red-600" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300 whitespace-nowrap">
            Pending
          </span>
        );
    }
  };

  const pdfColumns: ColumnDef<CctvConfig>[] = useMemo(() => {
    const cols: ColumnDef<CctvConfig>[] = [];
    if (reportFields.cameraId) {
      cols.push({
        header: 'รหัส / ประเภทกล้อง',
        accessor: (item) => (
          <div>
            <div className="font-mono font-bold text-slate-900">{item.cameraId}</div>
            <div className="text-[10px] text-slate-500">{item.cameraType}</div>
          </div>
        ),
      });
    }
    if (reportFields.cameraDetails) {
      cols.push({
        header: 'รายละเอียดกล้อง',
        accessor: (item) => item.cameraDetails || '-',
      });
    }
    if (reportFields.location) {
      cols.push({
        header: 'ตำแหน่งติดตั้ง',
        accessor: (item) => item.location || '-',
      });
    }
    if (reportFields.ipAddress) {
      cols.push({
        header: 'IP Address',
        accessor: (item) => item.ipAddress,
        className: 'font-mono font-bold text-blue-900 whitespace-nowrap',
      });
    }
    if (reportFields.subnetMask) {
      cols.push({
        header: 'Subnet Mask',
        accessor: (item) => item.subnetMask || '-',
        className: 'font-mono whitespace-nowrap',
      });
    }
    if (reportFields.gateway) {
      cols.push({
        header: 'Gateway',
        accessor: (item) => item.gateway || '-',
        className: 'font-mono whitespace-nowrap',
      });
    }
    if (reportFields.macAddress) {
      cols.push({
        header: 'MAC Address',
        accessor: (item) => item.macAddress || '-',
        className: 'font-mono whitespace-nowrap',
      });
    }
    if (reportFields.firmware) {
      cols.push({
        header: 'Firmware',
        accessor: (item) => item.firmware || '-',
        className: 'font-mono',
      });
    }
    if (reportFields.ports) {
      cols.push({
        header: 'Port (HTTP/RTSP)',
        accessor: (item) => `${item.httpPort} / ${item.rtspPort}`,
        className: 'font-mono whitespace-nowrap',
      });
    }
    if (reportFields.resolution) {
      cols.push({
        header: 'ความละเอียด',
        accessor: (item) => item.resolution,
      });
    }
    if (reportFields.nvr) {
      cols.push({
        header: 'NVR / Channel',
        accessor: (item) => `${item.nvrName || '-'} (CH${item.nvrChannel})`,
        className: 'font-semibold whitespace-nowrap',
      });
    }
    if (reportFields.credentials) {
      cols.push({
        header: 'Username / Password',
        accessor: (item) => `${item.username} / ${item.password}`,
        className: 'font-mono text-[10px]',
      });
    }
    if (reportFields.status) {
      cols.push({
        header: 'สถานะ',
        accessor: (item) => item.commissionStatus,
        className: 'font-bold whitespace-nowrap',
      });
    }
    if (reportFields.notes) {
      cols.push({
        header: 'หมายเหตุ',
        accessor: (item) => item.notes || '-',
      });
    }
    return cols;
  }, [reportFields]);

  const showInstallPhotosInPdf = reportFields.installationImage;
  const showViewPhotosInPdf = reportFields.viewAngleImage;
  const showAnyPhotoInPdf = showInstallPhotosInPdf || showViewPhotosInPdf;

  const camerasWithSelectedPhotos = useMemo(() => {
    if (!showAnyPhotoInPdf) return [];
    return filteredItems.filter(
      (item) =>
        (showInstallPhotosInPdf && item.installationImage) ||
        (showViewPhotosInPdf && item.viewAngleImage)
    );
  }, [filteredItems, showAnyPhotoInPdf, showInstallPhotosInPdf, showViewPhotosInPdf]);

  const pdfFieldSelector = (
    <div className="space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-blue-900">
          <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
          <span>เลือกข้อมูลที่จะแสดงในรายงานกล้อง CCTV:</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateReportFields({ ...ALL_CCTV_REPORT_FIELDS })}
            className="px-2 py-0.5 bg-white hover:bg-blue-100 text-blue-800 border border-blue-200 rounded font-semibold cursor-pointer"
          >
            เลือกทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => updateReportFields({ ...DEFAULT_CCTV_REPORT_FIELDS })}
            className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded font-semibold cursor-pointer"
          >
            ค่าเริ่มต้น
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1.5">
        {CCTV_REPORT_FIELD_OPTIONS.map((opt) => (
          <label
            key={opt.key}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-medium cursor-pointer select-none transition-colors ${
              reportFields[opt.key]
                ? opt.group === 'photo'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-white border-blue-300 text-blue-900'
                : 'bg-slate-100/80 border-slate-200 text-slate-500'
            }`}
          >
            <input
              type="checkbox"
              checked={reportFields[opt.key]}
              onChange={() => toggleReportField(opt.key)}
              className="rounded accent-blue-600 cursor-pointer"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Filter & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหา รหัสกล้อง, รายละเอียด, ตำแหน่ง, IP, MAC, Firmware..."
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

        <div className="flex flex-wrap items-center gap-2">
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
            title="ส่งออกตารางตั้งค่ากล้อง CCTV เป็น PDF พร้อมเลือกข้อมูลที่จะแสดงได้"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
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
                <th className="py-3 px-3 whitespace-nowrap">รหัสกล้อง</th>
                <th className="py-3 px-3 min-w-[180px]">รายละเอียดกล้อง</th>
                <th className="py-3 px-3 min-w-[140px]">ตำแหน่งติดตั้ง</th>
                <th className="py-3 px-3 whitespace-nowrap">ชนิดกล้อง</th>
                <th className="py-3 px-3 whitespace-nowrap">IP Address (Port)</th>
                <th className="py-3 px-3 whitespace-nowrap">Subnet Mask</th>
                <th className="py-3 px-3 whitespace-nowrap">Gateway</th>
                <th className="py-3 px-3 whitespace-nowrap">MAC Address</th>
                <th className="py-3 px-3 whitespace-nowrap">Firmware</th>
                <th className="py-3 px-3">ความละเอียด</th>
                <th className="py-3 px-3 whitespace-nowrap">NVR / Channel</th>
                <th className="py-3 px-3 whitespace-nowrap">Login / Password</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">ภาพจุดติดตั้ง / มุมภาพ</th>
                <th className="py-3 px-3 whitespace-nowrap">สถานะ</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={15} className="py-8 text-center text-slate-400">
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
                    <td className="py-3 px-3 text-slate-700 max-w-[240px]">
                      {item.cameraDetails ? (
                        <span className="leading-snug block">{item.cameraDetails}</span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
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
                    <td className="py-3 px-3 font-mono text-slate-800 whitespace-nowrap">
                      {item.macAddress || '-'}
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
                    <td className="py-3 px-3 font-mono text-xs whitespace-nowrap">
                      <div className="text-slate-600 font-semibold">{item.username}</div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                        <span>{showPasswords[item.id] ? item.password : '••••••••'}</span>
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility(item.id)}
                          className="text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPasswords[item.id] ? (
                            <EyeOff className="w-3 h-3" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center justify-center gap-2">
                        {/* Installation Image Slot */}
                        <div className="flex flex-col items-center gap-1">
                          {item.installationImage ? (
                            <button
                              type="button"
                              onClick={() => setViewingPhotoItem(item)}
                              className="group relative w-14 h-9 rounded overflow-hidden border border-blue-200 hover:border-blue-500 shadow-2xs cursor-pointer"
                              title="คลิกดูภาพจุดติดตั้งขนาดใหญ่"
                            >
                              <img
                                src={item.installationImage}
                                alt={`จุดติดตั้ง ${item.cameraId}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ) : (
                            <label
                              className="w-14 h-9 rounded border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50 flex items-center justify-center text-slate-400 hover:text-blue-600 cursor-pointer transition-colors"
                              title="อัปโหลดภาพจุดติดตั้ง"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleQuickRowImageUpload(e, item, 'installationImage')
                                }
                              />
                            </label>
                          )}
                          <span className="text-[9px] font-semibold text-blue-700 leading-none">
                            จุดติดตั้ง
                          </span>
                        </div>

                        {/* View Angle Image Slot */}
                        <div className="flex flex-col items-center gap-1">
                          {item.viewAngleImage ? (
                            <button
                              type="button"
                              onClick={() => setViewingPhotoItem(item)}
                              className="group relative w-14 h-9 rounded overflow-hidden border border-emerald-200 hover:border-emerald-500 shadow-2xs cursor-pointer"
                              title="คลิกดูภาพมุมภาพขนาดใหญ่"
                            >
                              <img
                                src={item.viewAngleImage}
                                alt={`มุมภาพ ${item.cameraId}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ) : (
                            <label
                              className="w-14 h-9 rounded border border-dashed border-slate-300 hover:border-emerald-400 hover:bg-emerald-50 flex items-center justify-center text-slate-400 hover:text-emerald-600 cursor-pointer transition-colors"
                              title="อัปโหลดภาพมุมภาพ"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleQuickRowImageUpload(e, item, 'viewAngleImage')
                                }
                              />
                            </label>
                          )}
                          <span className="text-[9px] font-semibold text-emerald-700 leading-none">
                            มุมภาพ
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">{statusBadge(item.commissionStatus)}</td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold rounded cursor-pointer"
                          >
                            ยืนยันลบ
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-semibold rounded cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          {(item.installationImage || item.viewAngleImage) && (
                            <button
                              type="button"
                              onClick={() => setViewingPhotoItem(item)}
                              className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                              title="ดูภาพจุดติดตั้งและมุมภาพ"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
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
                            onClick={() => setConfirmDeleteId(item.id)}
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'แก้ไขการตั้งค่ากล้อง CCTV' : 'เพิ่มการตั้งค่ากล้อง CCTV'}
        subtitle="4. ตารางการตั้งค่ากล้อง CCTV (รายละเอียดกล้อง, IP, Subnet Mask, Gateway, MAC, Firmware, ภาพจุดติดตั้ง/มุมภาพ)"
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
                value={form.cameraId || ''}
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
                value={form.location || ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ประเภทกล้อง</label>
              <select
                value={form.cameraType || 'Dome'}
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

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              รายละเอียดกล้อง (ยี่ห้อ / รุ่น / เลนส์ / สเปก)
            </label>
            <input
              type="text"
              placeholder="เช่น Hikvision DS-2CD2186G2-IS 8MP Dome เลนส์ 2.8mm IR 30m PoE"
              value={form.cameraDetails || ''}
              onChange={(e) => setForm({ ...form, cameraDetails: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                IP Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 192.168.20.101"
                value={form.ipAddress || ''}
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

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">MAC Address</label>
              <input
                type="text"
                placeholder="เช่น B4:A3:82:11:20:01"
                value={form.macAddress || ''}
                onChange={(e) => setForm({ ...form, macAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">HTTP Port</label>
              <input
                type="number"
                value={form.httpPort ?? 80}
                onChange={(e) => setForm({ ...form, httpPort: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">RTSP Port</label>
              <input
                type="number"
                value={form.rtspPort ?? 554}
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
                value={form.resolution || '4K / 8MP (3840x2160)'}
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
                value={form.nvrName || ''}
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
                value={form.nvrChannel ?? 1}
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
                value={form.username || ''}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <input
                type="text"
                value={form.password || ''}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานะการคอมมิสชันนิ่ง
              </label>
              <select
                value={form.commissionStatus || 'Passed'}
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

          {/* Camera Photo Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            {/* Installation Point Photo */}
            <div className="p-3 bg-blue-50/50 border border-blue-200/80 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-blue-600" />
                  <span>ภาพจุดติดตั้งกล้อง</span>
                </label>
                {form.installationImage && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, installationImage: '' })}
                    className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    ลบรูป
                  </button>
                )}
              </div>

              {form.installationImage ? (
                <div className="aspect-video w-full rounded-lg overflow-hidden border border-blue-200 bg-white">
                  <img
                    src={form.installationImage}
                    alt="ตัวอย่างภาพจุดติดตั้ง"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <label className="aspect-video w-full rounded-lg border-2 border-dashed border-blue-200 hover:border-blue-400 bg-white flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-blue-600 cursor-pointer transition-colors">
                  <Upload className="w-5 h-5" />
                  <span className="text-xs font-semibold">คลิกอัปโหลดภาพจุดติดตั้ง</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFormImageUpload(e, 'installationImage')}
                  />
                </label>
              )}

              {form.installationImage && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 hover:text-blue-900 cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>เปลี่ยนรูปภาพ</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFormImageUpload(e, 'installationImage')}
                  />
                </label>
              )}
            </div>

            {/* View Angle Photo */}
            <div className="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ภาพมุมภาพที่ได้</span>
                </label>
                {form.viewAngleImage && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, viewAngleImage: '' })}
                    className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    ลบรูป
                  </button>
                )}
              </div>

              {form.viewAngleImage ? (
                <div className="aspect-video w-full rounded-lg overflow-hidden border border-emerald-200 bg-white">
                  <img
                    src={form.viewAngleImage}
                    alt="ตัวอย่างภาพมุมภาพ"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <label className="aspect-video w-full rounded-lg border-2 border-dashed border-emerald-200 hover:border-emerald-400 bg-white flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-emerald-600 cursor-pointer transition-colors">
                  <Upload className="w-5 h-5" />
                  <span className="text-xs font-semibold">คลิกอัปโหลดภาพมุมภาพ</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFormImageUpload(e, 'viewAngleImage')}
                  />
                </label>
              )}

              {form.viewAngleImage && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>เปลี่ยนรูปภาพ</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFormImageUpload(e, 'viewAngleImage')}
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              placeholder="ข้อสังเกตการปรับ WDR, IR, หรือระยะเลนส์"
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
              {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูลกล้อง'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Photo Lightbox Modal */}
      {viewingPhotoItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewingPhotoItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Camera className="w-4 h-4 text-blue-400" />
                  <span>{viewingPhotoItem.cameraId} — {viewingPhotoItem.location}</span>
                </h3>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {viewingPhotoItem.cameraDetails ? `${viewingPhotoItem.cameraDetails} · ` : ''}
                  IP: {viewingPhotoItem.ipAddress}
                  {viewingPhotoItem.macAddress ? ` · MAC: ${viewingPhotoItem.macAddress}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingPhotoItem(null)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50">
              <div className="space-y-2">
                <div className="text-xs font-bold text-blue-900">ภาพจุดติดตั้งกล้อง</div>
                {viewingPhotoItem.installationImage ? (
                  <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-white">
                    <img
                      src={viewingPhotoItem.installationImage}
                      alt={`จุดติดตั้ง ${viewingPhotoItem.cameraId}`}
                      className="w-full h-full object-contain bg-slate-900"
                    />
                  </div>
                ) : (
                  <div className="aspect-video rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-xs text-slate-400">
                    ยังไม่มีภาพจุดติดตั้ง
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-emerald-900">ภาพมุมภาพที่ได้</div>
                {viewingPhotoItem.viewAngleImage ? (
                  <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-white">
                    <img
                      src={viewingPhotoItem.viewAngleImage}
                      alt={`มุมภาพ ${viewingPhotoItem.cameraId}`}
                      className="w-full h-full object-contain bg-slate-900"
                    />
                  </div>
                ) : (
                  <div className="aspect-video rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-xs text-slate-400">
                    ยังไม่มีภาพมุมภาพ
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF Export Modal with Selectable Fields */}
      <TablePdfExportModal<CctvConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางการตั้งค่ากล้องวงจรปิด CCTV (CCTV Camera Configuration Table)"
        subtitle="เลือกข้อมูลและภาพถ่ายที่ต้องการนำมาแสดงในรายงานได้จากแถบตัวเลือกด้านบน"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((i) => i.commissionStatus === 'Passed').length,
          pending: filteredItems.filter(
            (i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress'
          ).length,
          failed: filteredItems.filter((i) => i.commissionStatus === 'Failed').length,
        }}
        toolbarExtra={pdfFieldSelector}
        columns={pdfColumns}
      >
        {showAnyPhotoInPdf && camerasWithSelectedPhotos.length > 0 && (
          <div className="mt-6 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5">
              ภาพประกอบกล้อง CCTV (
              {[
                showInstallPhotosInPdf ? 'ภาพจุดติดตั้ง' : '',
                showViewPhotosInPdf ? 'ภาพมุมภาพ' : '',
              ]
                .filter(Boolean)
                .join(' และ ')}
              ) — {camerasWithSelectedPhotos.length} กล้อง
            </h3>

            <div className="grid grid-cols-1 gap-4">
              {camerasWithSelectedPhotos.map((cam) => (
                <div
                  key={cam.id}
                  className="border border-slate-300 rounded-lg p-3 bg-slate-50/60 break-inside-avoid"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-200 text-[11px]">
                    <div className="font-bold text-slate-900">
                      <span className="font-mono text-blue-900">{cam.cameraId}</span>
                      {reportFields.location && cam.location ? ` — ${cam.location}` : ''}
                    </div>
                    <div className="text-[10px] text-slate-600 font-mono">
                      {[
                        reportFields.ipAddress ? `IP: ${cam.ipAddress}` : '',
                        reportFields.macAddress && cam.macAddress ? `MAC: ${cam.macAddress}` : '',
                        reportFields.firmware && cam.firmware ? `FW: ${cam.firmware}` : '',
                      ]
                        .filter(Boolean)
                        .join(' | ')}
                    </div>
                  </div>
                  {reportFields.cameraDetails && cam.cameraDetails && (
                    <div className="text-[10px] text-slate-600 mb-2">{cam.cameraDetails}</div>
                  )}

                  <div
                    className={`grid gap-3 ${
                      showInstallPhotosInPdf && showViewPhotosInPdf
                        ? 'grid-cols-2'
                        : 'grid-cols-1 max-w-md'
                    }`}
                  >
                    {showInstallPhotosInPdf && (
                      <div>
                        <div className="text-[10px] font-bold text-blue-900 mb-1">
                          ภาพจุดติดตั้งกล้อง
                        </div>
                        {cam.installationImage ? (
                          <div className="aspect-video w-full rounded border border-slate-300 overflow-hidden bg-white rpt-img-box">
                            <img
                              src={cam.installationImage}
                              alt={`จุดติดตั้ง ${cam.cameraId}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="aspect-video w-full rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[10px] text-slate-400">
                            ไม่มีภาพจุดติดตั้ง
                          </div>
                        )}
                      </div>
                    )}

                    {showViewPhotosInPdf && (
                      <div>
                        <div className="text-[10px] font-bold text-emerald-900 mb-1">
                          ภาพมุมภาพที่ได้
                        </div>
                        {cam.viewAngleImage ? (
                          <div className="aspect-video w-full rounded border border-slate-300 overflow-hidden bg-white rpt-img-box">
                            <img
                              src={cam.viewAngleImage}
                              alt={`มุมภาพ ${cam.cameraId}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="aspect-video w-full rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[10px] text-slate-400">
                            ไม่มีภาพมุมภาพ
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </TablePdfExportModal>
    </div>
  );
};

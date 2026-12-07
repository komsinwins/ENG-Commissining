import React, { useState } from 'react';
import {
  Tv,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Download,
  Video,
  ListPlus,
  Save,
  Sliders,
  Printer,
} from 'lucide-react';
import { RecorderConfig, RecorderChannelDetail, CctvConfig } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface RecorderChannelManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  recorder: RecorderConfig | null;
  projectId: string;
  onRefresh: () => void;
}

export const RecorderChannelManagerModal: React.FC<RecorderChannelManagerModalProps> = ({
  isOpen,
  onClose,
  recorder,
  projectId,
  onRefresh,
}) => {
  if (!recorder) return null;

  const [channels, setChannels] = useState<RecorderChannelDetail[]>(
    recorder.channelDetails || []
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [editingChId, setEditingChId] = useState<string | null>(null);

  // Single Add / Quick Form State
  const [newChNo, setNewChNo] = useState<number>(
    channels.length > 0 ? Math.max(...channels.map((c) => c.channelNo)) + 1 : 1
  );
  const [newChName, setNewChName] = useState('');
  const [newCameraIp, setNewCameraIp] = useState('');
  const [newResolution, setNewResolution] = useState('4K (3840x2160)');
  const [newMode, setNewMode] = useState('24/7 Continuous');
  const [newFps, setNewFps] = useState(25);
  const [newStatus, setNewStatus] = useState<'Connected' | 'Disconnected' | 'Not Used'>('Connected');
  const [newNotes, setNewNotes] = useState('');

  // Bulk add modal state
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  // Search filtered channels
  const filteredChannels = channels.filter((ch) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      ch.channelNo.toString().includes(q) ||
      ch.channelName.toLowerCase().includes(q) ||
      (ch.cameraIp && ch.cameraIp.toLowerCase().includes(q)) ||
      (ch.resolution && ch.resolution.toLowerCase().includes(q)) ||
      (ch.notes && ch.notes.toLowerCase().includes(q))
    );
  });

  // Save current channels state back to storage
  const handleSaveAll = (updatedChannels?: RecorderChannelDetail[]) => {
    const finalChannels = updatedChannels || channels;
    const sorted = [...finalChannels].sort((a, b) => a.channelNo - b.channelNo);
    
    // Auto update usedChannels count
    const connectedCount = sorted.filter((c) => c.status === 'Connected').length;

    const updatedRecorder: RecorderConfig = {
      ...recorder,
      usedChannels: connectedCount > 0 ? connectedCount : sorted.length,
      channelDetails: sorted,
    };

    StorageService.saveRecorder(updatedRecorder);
    onRefresh();
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChName.trim()) return;

    const newChItem: RecorderChannelDetail = {
      id: 'ch-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
      channelNo: Number(newChNo),
      channelName: newChName.trim(),
      cameraIp: newCameraIp.trim(),
      resolution: newResolution,
      recordingMode: newMode,
      fps: Number(newFps) || 25,
      status: newStatus,
      notes: newNotes.trim(),
    };

    const nextChannels = [...channels, newChItem];
    setChannels(nextChannels);
    handleSaveAll(nextChannels);

    // Reset form for next channel
    setNewChNo(Number(newChNo) + 1);
    setNewChName('');
    setNewCameraIp('');
    setNewNotes('');
  };

  const handleDeleteChannel = (id?: string, chNo?: number) => {
    if (confirm('คุณต้องการลบช่องสัญญาณนี้หรือไม่?')) {
      const next = channels.filter((c) => (id ? c.id !== id : c.channelNo !== chNo));
      setChannels(next);
      handleSaveAll(next);
    }
  };

  const handleUpdateChannelField = (
    chNo: number,
    field: keyof RecorderChannelDetail,
    value: any
  ) => {
    const next = channels.map((ch) => {
      if (ch.channelNo === chNo) {
        return { ...ch, [field]: value };
      }
      return ch;
    });
    setChannels(next);
    handleSaveAll(next);
  };

  // Smart Sync from CCTV Table
  const handleSyncFromCctv = () => {
    const cctvList: CctvConfig[] = StorageService.getCctvs(projectId);
    if (cctvList.length === 0) {
      alert('ไม่พบข้อมูลกล้องในตาราง CCTV Camera Config ของโครงการนี้');
      return;
    }

    // Filter cameras associated with this NVR recorder name or match by index
    const matchingCctvs = cctvList.filter(
      (c) =>
        !c.nvrName ||
        c.nvrName.toLowerCase().trim() === recorder.recorderName.toLowerCase().trim()
    );

    const sourceCameras = matchingCctvs.length > 0 ? matchingCctvs : cctvList;

    let updatedCount = 0;
    const newChannelsMap = new Map<number, RecorderChannelDetail>();

    // Map existing channels
    channels.forEach((ch) => newChannelsMap.set(ch.channelNo, { ...ch }));

    sourceCameras.forEach((cam, index) => {
      const chNo = cam.nvrChannel || index + 1;
      const existing = newChannelsMap.get(chNo);

      const channelObj: RecorderChannelDetail = {
        id: existing?.id || 'ch-' + Date.now() + '-' + index,
        channelNo: chNo,
        channelName: `${cam.cameraId} - ${cam.location}`,
        cameraIp: cam.ipAddress,
        resolution: cam.resolution,
        recordingMode: cam.recordingMode,
        fps: cam.fps || 25,
        status: cam.commissionStatus === 'Passed' ? 'Connected' : 'Disconnected',
        notes: `Auto-synced from CCTV table (${cam.cameraType})`,
      };

      newChannelsMap.set(chNo, channelObj);
      updatedCount++;
    });

    const nextList = Array.from(newChannelsMap.values()).sort((a, b) => a.channelNo - b.channelNo);
    setChannels(nextList);
    handleSaveAll(nextList);

    alert(`ดึงและซิงค์ข้อมูลสำเร็จ! อัปเดตผังช่องสัญญาณเรียบร้อย ${updatedCount} กล้อง`);
  };

  // Auto Generate Empty Channels 1..Total
  const handleAutoGenerateChannels = () => {
    const total = recorder.totalChannels || 16;
    if (
      channels.length > 0 &&
      !confirm(`ระบบจะสร้างและเติมช่องสัญญาณให้ครบ 1 ถึง ${total} ช่อง คุณต้องการดำเนินการต่อหรือไม่?`)
    ) {
      return;
    }

    const currentMap = new Map<number, RecorderChannelDetail>();
    channels.forEach((ch) => currentMap.set(ch.channelNo, ch));

    const generated: RecorderChannelDetail[] = [];
    for (let i = 1; i <= total; i++) {
      if (currentMap.has(i)) {
        generated.push(currentMap.get(i)!);
      } else {
        generated.push({
          id: 'ch-' + Date.now() + '-' + i,
          channelNo: i,
          channelName: `CH-${i < 10 ? '0' + i : i} (รอดำเนินการระบุชื่อกล้อง)`,
          cameraIp: `192.168.20.${100 + i}`,
          resolution: '4K (3840x2160)',
          recordingMode: '24/7 Continuous',
          fps: 25,
          status: 'Not Used',
          notes: 'เตรียมพร้อมสำหรับติดตั้งเพิ่ม',
        });
      }
    }

    setChannels(generated);
    handleSaveAll(generated);
  };

  // Bulk Paste Handle
  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) return;

    let startCh = channels.length > 0 ? Math.max(...channels.map((c) => c.channelNo)) + 1 : 1;
    const addedList: RecorderChannelDetail[] = [];

    lines.forEach((line, idx) => {
      const parts = line.split(/[,;\t]/).map((p) => p.trim());
      const chName = parts[0] || `CAM-CH${startCh + idx}`;
      const chIp = parts[1] || '';
      const chRes = parts[2] || '4K';

      addedList.push({
        id: 'ch-' + Date.now() + '-' + idx,
        channelNo: startCh + idx,
        channelName: chName,
        cameraIp: chIp,
        resolution: chRes,
        recordingMode: '24/7 Continuous',
        fps: 25,
        status: 'Connected',
        notes: 'Bulk imported',
      });
    });

    const next = [...channels, ...addedList];
    setChannels(next);
    handleSaveAll(next);
    setBulkText('');
    setIsBulkOpen(false);
  };

  const handleExportCSV = () => {
    const headers = [
      'เครื่องบันทึก',
      'ช่องสัญญาณ (Channel No.)',
      'ชื่อช่อง / กล้อง',
      'IP Address กล้อง',
      'ความละเอียด (Resolution)',
      'รูปแบบการบันทึก',
      'Frame Rate (FPS)',
      'สถานะเชื่อมต่อ',
      'หมายเหตุ',
    ];

    const rows = channels.map((c) => [
      recorder.recorderName,
      `CH-${c.channelNo}`,
      c.channelName,
      c.cameraIp || '-',
      c.resolution || '-',
      c.recordingMode || '-',
      c.fps || 25,
      c.status || 'Connected',
      c.notes || '',
    ]);

    StorageService.exportTableToCSV(
      `Recorder_${recorder.recorderName}_Channels`,
      headers,
      rows
    );
  };

  const connectedCount = channels.filter((c) => c.status === 'Connected').length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`รายละเอียดช่องสัญญาณ (Channel Details) - ${recorder.recorderName}`}
      subtitle={`ตั้งค่าและระบุรายละเอียดกล้อง/สัญญาณสำหรับแต่ละช่อง (Total: ${recorder.totalChannels} Channels | IP: ${recorder.ipAddress})`}
    >
      <div className="space-y-4 text-slate-800">
        {/* Header Summary Banner & Actions */}
        <div className="bg-slate-900 text-white p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-md border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/30 border border-blue-500/40 rounded-xl text-blue-300">
              <Tv className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white flex items-center gap-2">
                <span>{recorder.recorderName}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {recorder.brand} {recorder.model}
                </span>
              </div>
              <div className="text-xs text-slate-300 mt-0.5 font-mono">
                IP: <span className="text-emerald-400 font-bold">{recorder.ipAddress}</span> | ใช้งาน:{' '}
                <span className="text-amber-300 font-bold">{connectedCount}</span> / {recorder.totalChannels} ช่อง
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncFromCctv}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 border border-emerald-500"
              title="ดึงข้อมูลกล้อง CCTV จากตารางกล้องมาแมปใส่ช่องสัญญาณให้อัตโนมัติ"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>⚡ ซิงค์จากตารางกล้อง CCTV</span>
            </button>

            <button
              type="button"
              onClick={handleAutoGenerateChannels}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 border border-blue-500"
              title="สร้างช่องสัญญาณเรียงตามลำดับ 1 ถึง Total Channels"
            >
              <ListPlus className="w-3.5 h-3.5 text-blue-200" />
              <span>เติมช่อง 1-{recorder.totalChannels}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1 border border-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPdfModalOpen(true)}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 border border-rose-500"
              title="ส่งออกใบริพอร์ตตารางช่องสัญญาณเครื่องบันทึกเป็น PDF"
            >
              <Printer className="w-3.5 h-3.5 text-rose-200" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Quick Search & Tools Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาตาม หมายเลขช่อง, ชื่อกล้อง, IP Address, ความละเอียด..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-sans"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsBulkOpen(!isBulkOpen)}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600" />
              <span>วางแบบกลุ่ม (Bulk Paste)</span>
            </button>
          </div>
        </div>

        {/* Bulk Add Collapsible Form */}
        {isBulkOpen && (
          <form onSubmit={handleBulkSubmit} className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2 text-xs">
            <div className="font-bold text-indigo-900 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-indigo-600" />
              วางชื่อกล้อง / สัญญาณหลายรายการ (คัดลอกจาก Excel หรือ Text)
            </div>
            <p className="text-[11px] text-slate-600">
              รูปแบบแต่ละบรรทัด: <code className="bg-white px-1 py-0.5 rounded border border-indigo-200 font-mono text-indigo-800">ชื่อกล้อง, IP Address, ความละเอียด</code>
            </p>
            <textarea
              rows={4}
              placeholder="CAM-01 โถงทางเข้า, 192.168.20.101, 4K
CAM-02 ทางเดินชั้น 1, 192.168.20.102, 5MP
CAM-03 ลานจอดรถ, 192.168.20.103, 1080p"
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              className="w-full p-2 bg-white border border-indigo-200 rounded-lg font-mono text-xs focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsBulkOpen(false)}
                className="px-3 py-1 bg-slate-200 text-slate-700 rounded-md font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-bold shadow-xs"
              >
                บันทึกนำเข้า
              </button>
            </div>
          </form>
        )}

        {/* Add Single Channel Form */}
        <form onSubmit={handleAddSingle} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-blue-600" />
            <span>เพิ่ม / กำหนดช่องสัญญาณรายช่อง</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">ช่องที่ (CH)</label>
              <input
                type="number"
                min={1}
                max={256}
                value={newChNo}
                onChange={(e) => setNewChNo(Number(e.target.value))}
                className="w-full px-2 py-1 border border-slate-300 rounded-md font-mono font-bold bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                ชื่อช่อง / ตำแหน่งกล้อง <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น CAM-01 โถงทางเข้าหลัก"
                value={newChName}
                onChange={(e) => setNewChName(e.target.value)}
                className="w-full px-2 py-1 border border-slate-300 rounded-md font-semibold bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">IP Address กล้อง</label>
              <input
                type="text"
                placeholder="เช่น 192.168.20.101"
                value={newCameraIp}
                onChange={(e) => setNewCameraIp(e.target.value)}
                className="w-full px-2 py-1 border border-slate-300 rounded-md font-mono bg-white text-blue-800 font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">ความละเอียด</label>
              <select
                value={newResolution}
                onChange={(e) => setNewResolution(e.target.value)}
                className="w-full px-2 py-1 border border-slate-300 rounded-md bg-white font-medium"
              >
                <option value="4K (3840x2160)">4K (3840x2160)</option>
                <option value="5MP (2560x1920)">5MP (2560x1920)</option>
                <option value="4MP (2560x1440)">4MP (2560x1440)</option>
                <option value="1080p (1920x1080)">1080p (1920x1080)</option>
                <option value="720p (1280x720)">720p (1280x720)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">สถานะ</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as any)}
                className="w-full px-2 py-1 border border-slate-300 rounded-md bg-white font-bold"
              >
                <option value="Connected">Connected (ปกติ)</option>
                <option value="Disconnected">Disconnected (ขัดข้อง)</option>
                <option value="Not Used">Not Used (ว่าง)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <input
              type="text"
              placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)..."
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
            />

            <button
              type="submit"
              className="px-4 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-xs font-bold transition-all shadow-xs flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มช่องสัญญาณ</span>
            </button>
          </div>
        </form>

        {/* Channel Details Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[380px] overflow-y-auto shadow-xs">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-800 text-slate-200 font-bold sticky top-0 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-2.5 px-3">CH #</th>
                <th className="py-2.5 px-3">ชื่อช่องสัญญาณ / กล้อง</th>
                <th className="py-2.5 px-3">IP Address</th>
                <th className="py-2.5 px-3">ความละเอียด</th>
                <th className="py-2.5 px-3">การบันทึก (Mode)</th>
                <th className="py-2.5 px-3">สถานะ</th>
                <th className="py-2.5 px-3">หมายเหตุ</th>
                <th className="py-2.5 px-3 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredChannels.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    <Video className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                    ยังไม่มีข้อมูลรายละเอียดช่องสัญญาณสำหรับเครื่องบันทึกนี้
                    <div className="text-[11px] text-slate-400 mt-1">
                      สามารถกด <strong className="text-emerald-700">"⚡ ซิงค์จากตารางกล้อง CCTV"</strong> หรือ <strong className="text-blue-700">"เติมช่อง 1-{recorder.totalChannels}"</strong> ด้านบนเพื่อสร้างข้อมูลอัตโนมัติ
                    </div>
                  </td>
                </tr>
              ) : (
                filteredChannels.map((ch) => (
                  <tr key={ch.id || ch.channelNo} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2 px-3 font-mono font-extrabold text-blue-900 bg-slate-50/60">
                      CH-{ch.channelNo < 10 ? `0${ch.channelNo}` : ch.channelNo}
                    </td>

                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={ch.channelName}
                        onChange={(e) =>
                          handleUpdateChannelField(ch.channelNo, 'channelName', e.target.value)
                        }
                        className="w-full bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-blue-500 rounded px-1.5 py-0.5 font-bold text-slate-900"
                      />
                    </td>

                    <td className="py-2 px-3 font-mono">
                      <input
                        type="text"
                        value={ch.cameraIp || ''}
                        placeholder="192.168.x.x"
                        onChange={(e) =>
                          handleUpdateChannelField(ch.channelNo, 'cameraIp', e.target.value)
                        }
                        className="w-full bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-blue-500 rounded px-1.5 py-0.5 text-blue-800 font-bold"
                      />
                    </td>

                    <td className="py-2 px-3">
                      <select
                        value={ch.resolution || '4K (3840x2160)'}
                        onChange={(e) =>
                          handleUpdateChannelField(ch.channelNo, 'resolution', e.target.value)
                        }
                        className="bg-transparent hover:bg-white border border-transparent hover:border-slate-300 rounded px-1 py-0.5 text-[11px]"
                      >
                        <option value="4K (3840x2160)">4K (3840x2160)</option>
                        <option value="5MP (2560x1920)">5MP (2560x1920)</option>
                        <option value="4MP (2560x1440)">4MP (2560x1440)</option>
                        <option value="1080p (1920x1080)">1080p (1920x1080)</option>
                        <option value="720p (1280x720)">720p (1280x720)</option>
                      </select>
                    </td>

                    <td className="py-2 px-3 text-[11px]">
                      <select
                        value={ch.recordingMode || '24/7 Continuous'}
                        onChange={(e) =>
                          handleUpdateChannelField(ch.channelNo, 'recordingMode', e.target.value)
                        }
                        className="bg-transparent hover:bg-white border border-transparent hover:border-slate-300 rounded px-1 py-0.5 text-[11px]"
                      >
                        <option value="24/7 Continuous">24/7 Continuous</option>
                        <option value="Motion Detection">Motion Detection</option>
                        <option value="AI Event / Line Crossing">AI Event / Line Crossing</option>
                        <option value="Schedule">Schedule</option>
                        <option value="Disabled">Disabled</option>
                      </select>
                    </td>

                    <td className="py-2 px-3">
                      <select
                        value={ch.status || 'Connected'}
                        onChange={(e) =>
                          handleUpdateChannelField(ch.channelNo, 'status', e.target.value)
                        }
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          ch.status === 'Connected'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : ch.status === 'Disconnected'
                            ? 'bg-red-100 text-red-800 border-red-300'
                            : 'bg-slate-100 text-slate-600 border-slate-300'
                        }`}
                      >
                        <option value="Connected">Connected</option>
                        <option value="Disconnected">Disconnected</option>
                        <option value="Not Used">Not Used</option>
                      </select>
                    </td>

                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={ch.notes || ''}
                        placeholder="หมายเหตุ..."
                        onChange={(e) =>
                          handleUpdateChannelField(ch.channelNo, 'notes', e.target.value)
                        }
                        className="w-full bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-blue-500 rounded px-1.5 py-0.5 text-[11px]"
                      />
                    </td>

                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteChannel(ch.id, ch.channelNo)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        title="ลบช่องนี้"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <div className="text-xs text-slate-500">
            จำนวนช่องทั้งหมดในเครื่อง: <strong className="text-slate-800">{recorder.totalChannels}</strong> | บันทึกรายละเอียดแล้ว: <strong className="text-blue-700">{channels.length}</strong> ช่อง
          </div>

          <button
            type="button"
            onClick={() => {
              handleSaveAll();
              onClose();
            }}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>เสร็จสิ้น / ปิดหน้าต่าง</span>
          </button>
        </div>
      </div>

      {/* Channel Details PDF Export Modal */}
      <TablePdfExportModal<RecorderChannelDetail>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title={`ผังรายละเอียดช่องสัญญาณ (Channel Details List) - ${recorder.recorderName}`}
        subtitle={`เครื่องบันทึก: ${recorder.brand} ${recorder.model} | IP: ${recorder.ipAddress}:${recorder.webPort} | ตำแหน่ง: ${recorder.location}`}
        projectId={projectId}
        data={filteredChannels}
        summaryStats={{
          total: filteredChannels.length,
          passed: filteredChannels.filter((c) => c.status === 'Connected').length,
          pending: filteredChannels.filter((c) => c.status === 'Not Used').length,
          failed: filteredChannels.filter((c) => c.status === 'Disconnected').length,
        }}
        columns={[
          { header: 'ช่อง (CH)', accessor: (item) => `CH-${item.channelNo < 10 ? '0' + item.channelNo : item.channelNo}`, className: 'font-mono font-bold text-blue-900' },
          { header: 'ชื่อช่องสัญญาณ / กล้อง', accessor: (item) => item.channelName, className: 'font-bold' },
          { header: 'IP Address กล้อง', accessor: (item) => item.cameraIp || '-', className: 'font-mono' },
          { header: 'ความละเอียด', accessor: (item) => item.resolution || '-' },
          { header: 'รูปแบบการบันทึก', accessor: (item) => item.recordingMode || '-' },
          { header: 'สถานะ', accessor: (item) => item.status || 'Connected', className: 'font-bold' },
          { header: 'หมายเหตุ', accessor: (item) => item.notes || '-' },
        ]}
      />
    </Modal>
  );
};

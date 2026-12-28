import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Printer,
  ListPlus,
  RefreshCw,
  Mic,
  MicOff,
  CheckCircle2,
  AlertCircle,
  Video,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  RecorderConfig,
  RecorderChannelDetail,
  RecorderStreamConfig,
  CctvConfig,
} from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';
import {
  MAIN_RESOLUTION_OPTIONS,
  SUB_RESOLUTION_OPTIONS,
  COMPRESSION_OPTIONS,
  DEFAULT_MAIN_STREAM,
  DEFAULT_SUB_STREAM,
  getMainStream,
  getSubStream,
  formatChannelCode,
  formatBandwidthShort,
  formatAudioLabel,
  calculateRecorderBandwidth,
  DEFAULT_RECORDER_PROTOCOLS,
  DEFAULT_RECORDER_SIGNAL_PORTS,
  loadRecorderProtocols,
  saveRecorderProtocols,
  loadRecorderSignalPorts,
  saveRecorderSignalPorts,
  getCameraOnlyName,
} from '../utils/recorderCamera';

interface RecorderCameraSettingsPanelProps {
  recorder: RecorderConfig;
  projectId: string;
  onRefresh: () => void;
  compactHeader?: boolean;
}

const RECORDING_MODE_OPTIONS = [
  '24/7 Continuous',
  'Motion Detection',
  'AI Event / Line Crossing',
  'Schedule',
  'Disabled',
];

function createEmptyForm(nextChannelNo: number): RecorderChannelDetail {
  return {
    channelNo: nextChannelNo,
    channelName: '',
    cameraIp: '',
    protocol: 'ONVIF',
    signalPort: '8000',
    resolution: DEFAULT_MAIN_STREAM.resolution,
    fps: DEFAULT_MAIN_STREAM.fps,
    recordingMode: '24/7 Continuous',
    mainStream: { ...DEFAULT_MAIN_STREAM },
    subStream: { ...DEFAULT_SUB_STREAM },
    status: 'Connected',
    notes: '',
  };
}

export const RecorderCameraSettingsPanel: React.FC<RecorderCameraSettingsPanelProps> = ({
  recorder,
  projectId,
  onRefresh,
  compactHeader = false,
}) => {
  const [channels, setChannels] = useState<RecorderChannelDetail[]>(
    recorder.channelDetails || []
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Connected' | 'Disconnected' | 'Not Used'>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add / Edit camera modal
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingChannel, setEditingChannel] = useState<RecorderChannelDetail | null>(null);
  const [form, setForm] = useState<RecorderChannelDetail>(() => createEmptyForm(1));
  const [formError, setFormError] = useState<string | null>(null);

  // Inline delete confirmation
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [confirmAutoFill, setConfirmAutoFill] = useState(false);

  // Bulk paste
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // PDF export
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  // Customizable Protocol & Signal Port catalogs
  const [protocolOptions, setProtocolOptions] = useState<string[]>(loadRecorderProtocols);
  const [showManageProtocols, setShowManageProtocols] = useState(false);
  const [newProtocolName, setNewProtocolName] = useState('');
  const [protocolError, setProtocolError] = useState('');

  const [signalPortOptions, setSignalPortOptions] = useState<string[]>(loadRecorderSignalPorts);
  const [showManagePorts, setShowManagePorts] = useState(false);
  const [newPortValue, setNewPortValue] = useState('');
  const [portError, setPortError] = useState('');

  const handleAddProtocol = () => {
    const trimmed = newProtocolName.trim();
    if (!trimmed) {
      setProtocolError('กรุณากรอกชื่อ Protocol');
      return;
    }
    if (protocolOptions.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setProtocolError('มี Protocol นี้อยู่แล้ว');
      return;
    }
    const next = [...protocolOptions, trimmed];
    setProtocolOptions(next);
    saveRecorderProtocols(next);
    setForm((prev) => ({ ...prev, protocol: trimmed }));
    setNewProtocolName('');
    setProtocolError('');
  };

  const handleDeleteProtocol = (value: string) => {
    if (protocolOptions.length <= 1) {
      setProtocolError('ต้องมี Protocol อย่างน้อย 1 รายการ');
      return;
    }
    const next = protocolOptions.filter((p) => p !== value);
    setProtocolOptions(next);
    saveRecorderProtocols(next);
    if (form.protocol === value) {
      setForm((prev) => ({ ...prev, protocol: next[0] || '' }));
    }
    setProtocolError('');
  };

  const handleResetProtocols = () => {
    const next = [...DEFAULT_RECORDER_PROTOCOLS];
    setProtocolOptions(next);
    saveRecorderProtocols(next);
    if (!next.includes(form.protocol || '')) {
      setForm((prev) => ({ ...prev, protocol: next[0] }));
    }
    setProtocolError('');
  };

  const handleAddSignalPort = () => {
    const trimmed = newPortValue.trim();
    if (!trimmed) {
      setPortError('กรุณากรอกหมายเลข Port');
      return;
    }
    if (signalPortOptions.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setPortError('มี Port นี้อยู่แล้ว');
      return;
    }
    const next = [...signalPortOptions, trimmed];
    setSignalPortOptions(next);
    saveRecorderSignalPorts(next);
    setForm((prev) => ({ ...prev, signalPort: trimmed }));
    setNewPortValue('');
    setPortError('');
  };

  const handleDeleteSignalPort = (value: string) => {
    if (signalPortOptions.length <= 1) {
      setPortError('ต้องมี Port อย่างน้อย 1 รายการ');
      return;
    }
    const next = signalPortOptions.filter((p) => p !== value);
    setSignalPortOptions(next);
    saveRecorderSignalPorts(next);
    if (form.signalPort === value) {
      setForm((prev) => ({ ...prev, signalPort: next[0] || '' }));
    }
    setPortError('');
  };

  const handleResetSignalPorts = () => {
    const next = [...DEFAULT_RECORDER_SIGNAL_PORTS];
    setSignalPortOptions(next);
    saveRecorderSignalPorts(next);
    if (!next.includes(form.signalPort || '')) {
      setForm((prev) => ({ ...prev, signalPort: next[0] }));
    }
    setPortError('');
  };

  useEffect(() => {
    setChannels(recorder.channelDetails || []);
    setConfirmDeleteKey(null);
    setConfirmAutoFill(false);
  }, [recorder.id, recorder.channelDetails]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const persistChannels = (updatedChannels: RecorderChannelDetail[], flushImmediately = false) => {
    const sorted = [...updatedChannels].sort((a, b) => a.channelNo - b.channelNo);
    const connectedCount = sorted.filter((c) => c.status === 'Connected').length;

    const updatedRecorder: RecorderConfig = {
      ...recorder,
      usedChannels: connectedCount > 0 ? connectedCount : sorted.length,
      channelDetails: sorted,
    };

    setChannels(sorted);
    StorageService.saveRecorder(updatedRecorder);
    if (flushImmediately) {
      void StorageService.flushAllToDurableStorage();
    }
    onRefresh();
  };

  const bandwidthSummary = useMemo(
    () => calculateRecorderBandwidth(channels),
    [channels]
  );

  const filteredChannels = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return channels.filter((ch) => {
      if (statusFilter !== 'ALL' && (ch.status || 'Connected') !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const main = getMainStream(ch);
      const sub = getSubStream(ch);
      return (
        String(ch.channelNo).includes(q) ||
        formatChannelCode(ch.channelNo).toLowerCase().includes(q) ||
        ch.channelName.toLowerCase().includes(q) ||
        (ch.cameraIp || '').toLowerCase().includes(q) ||
        (ch.protocol || '').toLowerCase().includes(q) ||
        (ch.signalPort || '').toLowerCase().includes(q) ||
        main.resolution.toLowerCase().includes(q) ||
        sub.resolution.toLowerCase().includes(q) ||
        main.compression.toLowerCase().includes(q) ||
        sub.compression.toLowerCase().includes(q) ||
        (ch.notes || '').toLowerCase().includes(q)
      );
    });
  }, [channels, searchQuery, statusFilter]);

  const getChannelKey = (ch: RecorderChannelDetail) => ch.id || `ch-no-${ch.channelNo}`;

  const handleOpenAdd = () => {
    const nextNo =
      channels.length > 0 ? Math.max(...channels.map((c) => c.channelNo)) + 1 : 1;
    setEditingChannel(null);
    setForm({
      ...createEmptyForm(nextNo),
      protocol: protocolOptions[0] || 'ONVIF',
      signalPort: signalPortOptions[0] || '8000',
    });
    setShowManageProtocols(false);
    setShowManagePorts(false);
    setProtocolError('');
    setPortError('');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (ch: RecorderChannelDetail) => {
    setEditingChannel(ch);
    setForm({
      ...ch,
      protocol: ch.protocol || '',
      signalPort: ch.signalPort || '',
      mainStream: getMainStream(ch),
      subStream: getSubStream(ch),
      status: ch.status || 'Connected',
      recordingMode: ch.recordingMode || '24/7 Continuous',
    });
    setShowManageProtocols(false);
    setShowManagePorts(false);
    setProtocolError('');
    setPortError('');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const updateStreamField = <K extends keyof RecorderStreamConfig>(
    streamKey: 'mainStream' | 'subStream',
    field: K,
    value: RecorderStreamConfig[K]
  ) => {
    setForm((prev) => {
      const current = streamKey === 'mainStream' ? getMainStream(prev) : getSubStream(prev);
      const nextStream: RecorderStreamConfig = { ...current, [field]: value };
      return {
        ...prev,
        [streamKey]: nextStream,
        ...(streamKey === 'mainStream' && field === 'resolution'
          ? { resolution: String(value) }
          : {}),
        ...(streamKey === 'mainStream' && field === 'fps'
          ? { fps: Number(value) || 0 }
          : {}),
      };
    });
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.channelName.trim()) {
      setFormError('กรุณาระบุชื่อกล้อง');
      return;
    }

    const mainStream = getMainStream(form);
    const subStream = getSubStream(form);

    const payload: RecorderChannelDetail = {
      id:
        editingChannel?.id ||
        `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      channelNo: Math.max(1, Math.round(Number(form.channelNo) || 1)),
      channelName: form.channelName.trim(),
      cameraIp: (form.cameraIp || '').trim(),
      protocol: (form.protocol || '').trim(),
      signalPort: (form.signalPort || '').trim(),
      resolution: mainStream.resolution,
      fps: mainStream.fps,
      recordingMode: form.recordingMode || '24/7 Continuous',
      mainStream: {
        ...mainStream,
        fps: Math.max(1, Math.round(Number(mainStream.fps) || 25)),
        bandwidthKbps: Math.max(0, Math.round(Number(mainStream.bandwidthKbps) || 0)),
        audioRecording: Boolean(mainStream.audioRecording),
      },
      subStream: {
        ...subStream,
        fps: Math.max(1, Math.round(Number(subStream.fps) || 15)),
        bandwidthKbps: Math.max(0, Math.round(Number(subStream.bandwidthKbps) || 0)),
        audioRecording: Boolean(subStream.audioRecording),
      },
      status: form.status || 'Connected',
      notes: (form.notes || '').trim(),
    };

    const next = editingChannel
      ? channels.map((item) =>
          getChannelKey(item) === getChannelKey(editingChannel) ? payload : item
        )
      : [...channels, payload];

    persistChannels(next, true);
    setIsFormModalOpen(false);
    showNotice(
      'success',
      editingChannel
        ? `อัปเดตการตั้งค่ากล้อง ${formatChannelCode(payload.channelNo)} เรียบร้อยแล้ว`
        : `เพิ่มการตั้งค่ากล้อง ${formatChannelCode(payload.channelNo)} เรียบร้อยแล้ว`
    );
  };

  const handleToggleAudioInline = (
    ch: RecorderChannelDetail,
    streamKey: 'mainStream' | 'subStream'
  ) => {
    const key = getChannelKey(ch);
    const updated = channels.map((item) => {
      if (getChannelKey(item) !== key) return item;
      const stream = streamKey === 'mainStream' ? getMainStream(item) : getSubStream(item);
      return {
        ...item,
        [streamKey]: {
          ...stream,
          audioRecording: !stream.audioRecording,
        },
      };
    });
    persistChannels(updated, false);
  };

  const handleDeleteChannel = (ch: RecorderChannelDetail) => {
    const key = getChannelKey(ch);
    const next = channels.filter((item) => getChannelKey(item) !== key);
    persistChannels(next, true);
    setConfirmDeleteKey(null);
    showNotice('success', `ลบช่องสัญญาณ ${formatChannelCode(ch.channelNo)} แล้ว`);
  };

  const handleSyncFromCctv = () => {
    const cctvList: CctvConfig[] = StorageService.getCctvs(projectId);

    if (cctvList.length === 0) {
      showNotice('error', 'ไม่พบข้อมูลกล้องในเมนู "ตั้งค่ากล้อง CCTV" ของโครงการนี้');
      return;
    }

    const matchingCctvs = cctvList.filter(
      (c) =>
        !c.nvrName ||
        c.nvrName.toLowerCase().trim() === recorder.recorderName.toLowerCase().trim()
    );
    const sourceCameras = matchingCctvs.length > 0 ? matchingCctvs : cctvList;

    const map = new Map<number, RecorderChannelDetail>();
    channels.forEach((ch) => map.set(ch.channelNo, { ...ch }));

    let syncedCount = 0;
    sourceCameras.forEach((cam, idx) => {
      const chNo = cam.nvrChannel || idx + 1;
      const existing = map.get(chNo);
      const existingMain = existing ? getMainStream(existing) : DEFAULT_MAIN_STREAM;
      const existingSub = existing ? getSubStream(existing) : DEFAULT_SUB_STREAM;

      const mainStream: RecorderStreamConfig = {
        resolution: cam.resolution || existingMain.resolution,
        fps: cam.fps ?? existingMain.fps,
        bandwidthKbps: cam.bitrateKbps ?? existingMain.bandwidthKbps,
        compression: cam.encoding || existingMain.compression,
        audioRecording: existingMain.audioRecording,
      };

      map.set(chNo, {
        id: existing?.id || `ch-${Date.now()}-${idx}`,
        channelNo: chNo,
        channelName: cam.cameraId,
        cameraIp: cam.ipAddress,
        protocol: existing?.protocol || 'ONVIF',
        signalPort: existing?.signalPort || (cam.httpPort ? String(cam.httpPort) : '80'),
        resolution: mainStream.resolution,
        fps: mainStream.fps,
        recordingMode: cam.recordingMode || existing?.recordingMode || '24/7 Continuous',
        mainStream,
        subStream: existingSub,
        status: cam.commissionStatus === 'Passed' ? 'Connected' : 'Disconnected',
        notes: existing?.notes || `ซิงค์จากตาราง CCTV (${cam.cameraType})`,
      });
      syncedCount += 1;
    });

    persistChannels(Array.from(map.values()), true);
    showNotice('success', `ซิงค์ข้อมูลกล้องสำเร็จ ${syncedCount} ช่อง`);
  };

  const handleAutoGenerateChannels = () => {
    const total = Math.max(1, Math.min(128, recorder.totalChannels || 16));
    const currentMap = new Map<number, RecorderChannelDetail>();
    channels.forEach((ch) => currentMap.set(ch.channelNo, ch));

    const generated: RecorderChannelDetail[] = [];
    for (let i = 1; i <= total; i++) {
      if (currentMap.has(i)) {
        generated.push(currentMap.get(i)!);
      } else {
        generated.push({
          id: `ch-${Date.now()}-${i}`,
          channelNo: i,
          channelName: `CH-${i < 10 ? `0${i}` : i} (รอระบุชื่อกล้อง)`,
          cameraIp: `192.168.20.${100 + i}`,
          resolution: DEFAULT_MAIN_STREAM.resolution,
          fps: DEFAULT_MAIN_STREAM.fps,
          recordingMode: '24/7 Continuous',
          mainStream: { ...DEFAULT_MAIN_STREAM },
          subStream: { ...DEFAULT_SUB_STREAM },
          status: 'Not Used',
          notes: '',
        });
      }
    }

    persistChannels(generated, true);
    setConfirmAutoFill(false);
    showNotice('success', `เติมช่องสัญญาณครบ 1–${total} ช่องเรียบร้อยแล้ว`);
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) return;

    const startCh =
      channels.length > 0 ? Math.max(...channels.map((c) => c.channelNo)) + 1 : 1;

    const added: RecorderChannelDetail[] = lines.map((line, idx) => {
      const parts = line.split(/[,;\t]/).map((p) => p.trim());
      const res = parts[2] || DEFAULT_MAIN_STREAM.resolution;
      const fpsVal = Number(parts[3]) || DEFAULT_MAIN_STREAM.fps;
      const bwVal = Number(parts[4]) || DEFAULT_MAIN_STREAM.bandwidthKbps;
      const compVal = parts[5] || DEFAULT_MAIN_STREAM.compression;
      const audioVal = /^(มี|yes|true|1|on)$/i.test(parts[6] || '');

      return {
        id: `ch-${Date.now()}-${idx}`,
        channelNo: startCh + idx,
        channelName: parts[0] || `CAM-CH${startCh + idx}`,
        cameraIp: parts[1] || '',
        resolution: res,
        fps: fpsVal,
        recordingMode: '24/7 Continuous',
        mainStream: {
          resolution: res,
          fps: fpsVal,
          bandwidthKbps: bwVal,
          compression: compVal,
          audioRecording: audioVal,
        },
        subStream: { ...DEFAULT_SUB_STREAM },
        status: 'Connected',
        notes: '',
      };
    });

    persistChannels([...channels, ...added], true);
    setBulkText('');
    setIsBulkOpen(false);
    showNotice('success', `เพิ่มกล้องแบบกลุ่มสำเร็จ ${added.length} รายการ`);
  };

  const handleExportCSV = () => {
    const headers = [
      'เครื่องบันทึก',
      'ช่องสัญญาณ',
      'ชื่อกล้อง',
      'IP Address กล้อง',
      'Protocol ที่บันทึก',
      'Port สัญญาณ',
      'รูปแบบการบันทึก',
      'Main Stream - ขนาดภาพ',
      'Main Stream - FPS',
      'Main Stream - แบนด์วิดท์ (Kbps)',
      'Main Stream - การบีบอัด',
      'Main Stream - การบันทึกเสียง',
      'Sub Stream - ขนาดภาพ',
      'Sub Stream - FPS',
      'Sub Stream - แบนด์วิดท์ (Kbps)',
      'Sub Stream - การบีบอัด',
      'Sub Stream - การบันทึกเสียง',
      'สถานะเชื่อมต่อ',
      'หมายเหตุ',
    ];

    const rows = filteredChannels.map((ch) => {
      const main = getMainStream(ch);
      const sub = getSubStream(ch);
      return [
        recorder.recorderName,
        formatChannelCode(ch.channelNo),
        getCameraOnlyName(ch.channelName),
        ch.cameraIp || '-',
        ch.protocol || '-',
        ch.signalPort || '-',
        ch.recordingMode || '24/7 Continuous',
        main.resolution,
        main.fps,
        main.bandwidthKbps,
        main.compression,
        formatAudioLabel(main.audioRecording),
        sub.resolution,
        sub.fps,
        sub.bandwidthKbps,
        sub.compression,
        formatAudioLabel(sub.audioRecording),
        ch.status || 'Connected',
        ch.notes || '',
      ];
    });

    StorageService.exportTableToCSV(
      `Recorder_${recorder.recorderName}_Camera_Settings`,
      headers,
      rows
    );
  };

  const currentMain = getMainStream(form);
  const currentSub = getSubStream(form);

  return (
    <div className="space-y-4">
      {/* Header & Summary */}
      {!compactHeader && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-heading font-semibold text-slate-900">
                ตารางการตั้งค่ากล้อง — {recorder.recorderName}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                {recorder.ipAddress}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
              <span>{recorder.brand} {recorder.model}</span>
              <span aria-hidden="true">·</span>
              <span>{channels.length} / {recorder.totalChannels} ช่อง</span>
              <span aria-hidden="true">·</span>
              <span>แบนด์วิดท์รวม {bandwidthSummary.totalMbps} Mbps</span>
              <span aria-hidden="true">·</span>
              <span>บันทึกเสียง {bandwidthSummary.audioCount} ช่อง</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSyncFromCctv}
              className="px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="ดึงข้อมูลกล้องจากตาราง CCTV มาใส่อัตโนมัติ"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>ซิงค์จากตาราง CCTV</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPdfModalOpen(true)}
              className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์รายงานกล้อง (PDF)</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มการตั้งค่ากล้อง</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Action Toolbar for Modal Usage */}
      {compactHeader && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 tabular-nums">
            <span className="font-semibold text-slate-900">{recorder.recorderName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{recorder.ipAddress}</span>
            <span aria-hidden="true">·</span>
            <span>Main+Sub {bandwidthSummary.totalMbps} Mbps</span>
            <span aria-hidden="true">·</span>
            <span>มีเสียง {bandwidthSummary.audioCount} กล้อง</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSyncFromCctv}
              className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>ซิงค์ CCTV</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPdfModalOpen(true)}
              className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มกล้อง</span>
            </button>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-lg text-xs flex items-center justify-between gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-900 cursor-pointer"
            aria-label="ปิดข้อความแจ้งเตือน"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter & Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาช่องสัญญาณ, ชื่อกล้อง, IP, ความละเอียด, Codec..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-[11px]">
            {(
              [
                { value: 'ALL', label: 'ทั้งหมด' },
                { value: 'Connected', label: 'เชื่อมต่อ' },
                { value: 'Disconnected', label: 'ขัดข้อง' },
                { value: 'Not Used', label: 'ช่องว่าง' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === opt.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsBulkOpen((v) => !v)}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>วางแบบกลุ่ม</span>
          </button>

          {confirmAutoFill ? (
            <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-amber-50 border border-amber-200 rounded-lg text-xs">
              <span className="text-amber-800 whitespace-nowrap">เติม 1–{recorder.totalChannels}?</span>
              <button
                type="button"
                onClick={handleAutoGenerateChannels}
                className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded font-medium cursor-pointer"
              >
                ยืนยัน
              </button>
              <button
                type="button"
                onClick={() => setConfirmAutoFill(false)}
                className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                ยกเลิก
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                channels.length > 0 ? setConfirmAutoFill(true) : handleAutoGenerateChannels()
              }
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ListPlus className="w-3.5 h-3.5" />
              <span>เติมช่อง 1–{recorder.totalChannels}</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Paste Collapsible Form */}
      {isBulkOpen && (
        <form
          onSubmit={handleBulkSubmit}
          className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs"
        >
          <div className="font-semibold text-slate-900">
            เพิ่มกล้องหลายรายการพร้อมกัน (คัดลอกจาก Excel หรือข้อความคั่นด้วยเครื่องหมายจุลภาค)
          </div>
          <p className="text-[11px] text-slate-500">
            รูปแบบต่อบรรทัด:{' '}
            <span className="font-mono text-slate-700">
              ชื่อกล้อง, IP, ขนาดภาพ Main, FPS, แบนด์วิดท์(Kbps), การบีบอัด, เสียง(มี/ไม่มี)
            </span>
          </p>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={`CAM-01 ทางเข้าหลัก, 192.168.20.101, 4K (3840x2160), 25, 6144, H.265+, มี\nCAM-02 ทางเดินชั้น 1, 192.168.20.102, 5MP (2560x1920), 20, 4096, H.265, ไม่มี`}
            className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsBulkOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              นำเข้าข้อมูล
            </button>
          </div>
        </form>
      )}

      {/* Main Camera Stream Table (No Camera Photos) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-100 text-[11px] font-semibold">
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 border-r border-slate-700 whitespace-nowrap align-middle"
                >
                  ช่อง
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 border-r border-slate-700 min-w-[130px] whitespace-nowrap align-middle"
                >
                  ชื่อกล้อง
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 border-r border-slate-700 whitespace-nowrap align-middle"
                >
                  IP Address
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-2.5 border-r border-slate-700 text-center whitespace-nowrap align-middle"
                >
                  Protocol / Port
                </th>
                <th
                  colSpan={5}
                  className="py-2 px-3 border-b border-r border-slate-700 text-center bg-blue-900/90 text-blue-50"
                >
                  Main Stream (สตรีมหลัก)
                </th>
                <th
                  colSpan={5}
                  className="py-2 px-3 border-b border-r border-slate-700 text-center bg-indigo-900/90 text-indigo-50"
                >
                  Sub Stream (สตรีมรอง)
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 border-r border-slate-700 text-center whitespace-nowrap align-middle"
                >
                  สถานะ
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 text-center whitespace-nowrap align-middle"
                >
                  จัดการ
                </th>
              </tr>
              <tr className="text-[10.5px] font-medium">
                {/* Main Stream sub-headers */}
                <th className="py-1.5 px-2.5 bg-blue-50 text-blue-900 border-b border-r border-slate-200 whitespace-nowrap">
                  ขนาดภาพ
                </th>
                <th className="py-1.5 px-2 bg-blue-50 text-blue-900 border-b border-r border-slate-200 text-right whitespace-nowrap">
                  FPS
                </th>
                <th className="py-1.5 px-2.5 bg-blue-50 text-blue-900 border-b border-r border-slate-200 text-right whitespace-nowrap">
                  แบนด์วิดท์
                </th>
                <th className="py-1.5 px-2 bg-blue-50 text-blue-900 border-b border-r border-slate-200 text-center whitespace-nowrap">
                  การบีบอัด
                </th>
                <th className="py-1.5 px-2 bg-blue-50 text-blue-900 border-b border-r border-slate-300 text-center whitespace-nowrap">
                  บันทึกเสียง
                </th>
                {/* Sub Stream sub-headers */}
                <th className="py-1.5 px-2.5 bg-indigo-50 text-indigo-900 border-b border-r border-slate-200 whitespace-nowrap">
                  ขนาดภาพ
                </th>
                <th className="py-1.5 px-2 bg-indigo-50 text-indigo-900 border-b border-r border-slate-200 text-right whitespace-nowrap">
                  FPS
                </th>
                <th className="py-1.5 px-2.5 bg-indigo-50 text-indigo-900 border-b border-r border-slate-200 text-right whitespace-nowrap">
                  แบนด์วิดท์
                </th>
                <th className="py-1.5 px-2 bg-indigo-50 text-indigo-900 border-b border-r border-slate-200 text-center whitespace-nowrap">
                  การบีบอัด
                </th>
                <th className="py-1.5 px-2 bg-indigo-50 text-indigo-900 border-b border-r border-slate-300 text-center whitespace-nowrap">
                  บันทึกเสียง
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredChannels.length === 0 ? (
                <tr>
                  <td colSpan={16} className="py-10 px-4 text-center text-slate-400">
                    <Video className="w-7 h-7 mx-auto mb-2 opacity-40" />
                    <div className="text-xs font-medium text-slate-600">
                      ยังไม่มีข้อมูลการตั้งค่ากล้องในเครื่องบันทึกนี้
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      กดเพิ่มการตั้งค่ากล้องใหม่ หรือซิงค์ข้อมูลจากตาราง CCTV ได้ทันที
                    </p>
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleOpenAdd}
                        className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>เพิ่มกล้องแรก</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSyncFromCctv}
                        className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>ซิงค์จากตาราง CCTV</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredChannels.map((ch) => {
                  const main = getMainStream(ch);
                  const sub = getSubStream(ch);
                  const rowKey = getChannelKey(ch);
                  const chStatus = ch.status || 'Connected';
                  return (
                    <tr key={rowKey} className="hover:bg-slate-50/90 transition-colors align-middle">
                      <td className="py-2.5 px-3 border-r border-slate-100 font-mono font-semibold text-blue-800 whitespace-nowrap tabular-nums">
                        {formatChannelCode(ch.channelNo)}
                      </td>

                      <td className="py-2.5 px-3 border-r border-slate-100 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {getCameraOnlyName(ch.channelName)}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 border-r border-slate-100 whitespace-nowrap">
                        <div className="text-[11px] font-mono text-slate-800 tabular-nums">
                          {ch.cameraIp || '-'}
                        </div>
                        {ch.recordingMode ? (
                          <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                            {ch.recordingMode}
                          </div>
                        ) : null}
                      </td>

                      <td className="py-2.5 px-2.5 border-r border-slate-100 text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center gap-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10.5px] font-semibold text-slate-800">
                            {ch.protocol || '-'}
                          </span>
                          <span className="text-[10.5px] font-mono text-slate-500 tabular-nums">
                            {ch.signalPort ? `Port: ${ch.signalPort}` : '-'}
                          </span>
                        </div>
                      </td>

                      {/* Main Stream cells */}
                      <td className="py-2.5 px-2.5 border-r border-slate-100 text-[11px] text-slate-800 whitespace-nowrap tabular-nums">
                        {main.resolution}
                      </td>
                      <td className="py-2.5 px-2 border-r border-slate-100 text-right font-mono text-[11px] text-slate-800 tabular-nums whitespace-nowrap">
                        {main.fps}
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-100 text-right font-mono text-[11px] text-slate-900 font-medium tabular-nums whitespace-nowrap">
                        {formatBandwidthShort(main.bandwidthKbps)}
                      </td>
                      <td className="py-2.5 px-2 border-r border-slate-100 text-center font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        {main.compression}
                      </td>
                      <td className="py-2.5 px-2 border-r border-slate-200 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleAudioInline(ch, 'mainStream')}
                          title="คลิกเพื่อสลับสถานะการบันทึกเสียง Main Stream"
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                            main.audioRecording
                              ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {main.audioRecording ? (
                            <Mic className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <MicOff className="w-3 h-3 text-slate-400" />
                          )}
                          <span>{main.audioRecording ? 'มี' : 'ไม่มี'}</span>
                        </button>
                      </td>

                      {/* Sub Stream cells */}
                      <td className="py-2.5 px-2.5 border-r border-slate-100 text-[11px] text-slate-700 whitespace-nowrap tabular-nums">
                        {sub.resolution}
                      </td>
                      <td className="py-2.5 px-2 border-r border-slate-100 text-right font-mono text-[11px] text-slate-700 tabular-nums whitespace-nowrap">
                        {sub.fps}
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-100 text-right font-mono text-[11px] text-slate-800 tabular-nums whitespace-nowrap">
                        {formatBandwidthShort(sub.bandwidthKbps)}
                      </td>
                      <td className="py-2.5 px-2 border-r border-slate-100 text-center font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {sub.compression}
                      </td>
                      <td className="py-2.5 px-2 border-r border-slate-200 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleAudioInline(ch, 'subStream')}
                          title="คลิกเพื่อสลับสถานะการบันทึกเสียง Sub Stream"
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                            sub.audioRecording
                              ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {sub.audioRecording ? (
                            <Mic className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <MicOff className="w-3 h-3 text-slate-400" />
                          )}
                          <span>{sub.audioRecording ? 'มี' : 'ไม่มี'}</span>
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-2.5 border-r border-slate-100 text-center whitespace-nowrap text-[11px] font-medium">
                        <span
                          className={
                            chStatus === 'Connected'
                              ? 'text-emerald-700'
                              : chStatus === 'Disconnected'
                              ? 'text-rose-700'
                              : 'text-slate-400'
                          }
                        >
                          {chStatus === 'Connected'
                            ? 'เชื่อมต่อปกติ'
                            : chStatus === 'Disconnected'
                            ? 'ขัดข้อง'
                            : 'ว่าง'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        {confirmDeleteKey === rowKey ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteChannel(ch)}
                              className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10.5px] font-medium cursor-pointer"
                            >
                              ลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900 text-[10.5px] cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(ch)}
                              className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                              title="แก้ไขการตั้งค่ากล้อง"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(rowKey)}
                              className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                              title="ลบช่องสัญญาณนี้"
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
            {filteredChannels.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 text-[11px] font-medium text-slate-700 tabular-nums">
                  <td colSpan={6} className="py-2 px-3 border-r border-slate-200">
                    สรุปรวม {filteredChannels.length} กล้อง (Main + Sub)
                  </td>
                  <td className="py-2 px-2.5 border-r border-slate-200 text-right font-mono font-semibold text-blue-800 whitespace-nowrap">
                    {(bandwidthSummary.mainKbps / 1024).toFixed(2)} Mbps
                  </td>
                  <td colSpan={4} className="py-2 px-2.5 border-r border-slate-200 text-right text-slate-500">
                    Sub รวม
                  </td>
                  <td className="py-2 px-2.5 border-r border-slate-200 text-right font-mono font-semibold text-indigo-800 whitespace-nowrap">
                    {(bandwidthSummary.subKbps / 1024).toFixed(2)} Mbps
                  </td>
                  <td colSpan={4} className="py-2 px-3 text-slate-600">
                    แบนด์วิดท์รวมใช้งานจริง{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {bandwidthSummary.totalMbps} Mbps
                    </span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    เปิดบันทึกเสียง {bandwidthSummary.audioCount} ช่อง
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Add / Edit Camera Settings Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={
          editingChannel
            ? `แก้ไขการตั้งค่ากล้อง ${formatChannelCode(editingChannel.channelNo)}`
            : 'เพิ่มการตั้งค่ากล้องในเครื่องบันทึก'
        }
        subtitle={`เครื่องบันทึก: ${recorder.recorderName} (${recorder.ipAddress}) — ตั้งค่า Main Stream, Sub Stream และการบันทึกเสียง`}
        maxWidth="4xl"
      >
        <form onSubmit={handleSubmitForm} className="space-y-5 text-slate-800">
          {formError && (
            <div className="px-3 py-2 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Basic Camera Info */}
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ช่องที่ (CH) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={256}
                required
                value={form.channelNo}
                onChange={(e) => setForm({ ...form, channelNo: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อกล้อง <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น CAM-01"
                value={form.channelName}
                onChange={(e) => {
                  setForm({ ...form, channelName: e.target.value });
                  if (formError) setFormError(null);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                IP Address กล้อง
              </label>
              <input
                type="text"
                placeholder="เช่น 192.168.20.101"
                value={form.cameraIp || ''}
                onChange={(e) => setForm({ ...form, cameraIp: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Protocol & Signal Port (Selectable + Add/Delete) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">
                    Protocol ที่บันทึก
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowManageProtocols((prev) => !prev);
                      setProtocolError('');
                    }}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                  >
                    {showManageProtocols ? 'ปิดการจัดการ' : 'เพิ่ม / ลบ'}
                  </button>
                </div>
                <select
                  value={form.protocol || ''}
                  onChange={(e) => setForm({ ...form, protocol: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="">-- ไม่ระบุ --</option>
                  {form.protocol && !protocolOptions.includes(form.protocol) && (
                    <option value={form.protocol}>{form.protocol}</option>
                  )}
                  {protocolOptions.map((proto) => (
                    <option key={proto} value={proto}>
                      {proto}
                    </option>
                  ))}
                </select>
              </div>

              {showManageProtocols && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                      จัดการรายการ Protocol ({protocolOptions.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleResetProtocols}
                      className="text-[10.5px] font-semibold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
                    >
                      คืนค่าเริ่มต้น
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="เช่น ONVIF, Uniview, Hanwha..."
                      value={newProtocolName}
                      onChange={(e) => {
                        setNewProtocolName(e.target.value);
                        if (protocolError) setProtocolError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddProtocol();
                        }
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddProtocol}
                      className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>เพิ่ม</span>
                    </button>
                  </div>

                  {protocolError && (
                    <p className="text-[11px] font-semibold text-rose-600">{protocolError}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {protocolOptions.map((proto) => (
                      <span
                        key={proto}
                        className={`inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md border text-[11px] font-mono font-semibold ${
                          form.protocol === proto
                            ? 'bg-blue-50 border-blue-300 text-blue-800'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, protocol: proto })}
                          className="cursor-pointer hover:underline"
                        >
                          {proto}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProtocol(proto)}
                          disabled={protocolOptions.length <= 1}
                          className="p-0.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded disabled:opacity-30 cursor-pointer"
                          title={`ลบ ${proto}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">
                    Port สัญญาณ
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowManagePorts((prev) => !prev);
                      setPortError('');
                    }}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                  >
                    {showManagePorts ? 'ปิดการจัดการ' : 'เพิ่ม / ลบ'}
                  </button>
                </div>
                <select
                  value={form.signalPort || ''}
                  onChange={(e) => setForm({ ...form, signalPort: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="">-- ไม่ระบุ --</option>
                  {form.signalPort && !signalPortOptions.includes(form.signalPort) && (
                    <option value={form.signalPort}>{form.signalPort}</option>
                  )}
                  {signalPortOptions.map((port) => (
                    <option key={port} value={port}>
                      {port}
                    </option>
                  ))}
                </select>
              </div>

              {showManagePorts && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                      จัดการรายการ Port สัญญาณ ({signalPortOptions.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleResetSignalPorts}
                      className="text-[10.5px] font-semibold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
                    >
                      คืนค่าเริ่มต้น
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="เช่น 8000, 37777, 80, 443..."
                      value={newPortValue}
                      onChange={(e) => {
                        setNewPortValue(e.target.value);
                        if (portError) setPortError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSignalPort();
                        }
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddSignalPort}
                      className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>เพิ่ม</span>
                    </button>
                  </div>

                  {portError && (
                    <p className="text-[11px] font-semibold text-rose-600">{portError}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {signalPortOptions.map((port) => (
                      <span
                        key={port}
                        className={`inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md border text-[11px] font-mono font-semibold ${
                          form.signalPort === port
                            ? 'bg-blue-50 border-blue-300 text-blue-800'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, signalPort: port })}
                          className="cursor-pointer hover:underline"
                        >
                          {port}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSignalPort(port)}
                          disabled={signalPortOptions.length <= 1}
                          className="p-0.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded disabled:opacity-30 cursor-pointer"
                          title={`ลบ Port ${port}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รูปแบบการบันทึก
              </label>
              <select
                value={form.recordingMode || '24/7 Continuous'}
                onChange={(e) => setForm({ ...form, recordingMode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                {RECORDING_MODE_OPTIONS.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                สถานะการเชื่อมต่อ
              </label>
              <select
                value={form.status || 'Connected'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as RecorderChannelDetail['status'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                <option value="Connected">เชื่อมต่อปกติ (Connected)</option>
                <option value="Disconnected">ขัดข้อง (Disconnected)</option>
                <option value="Not Used">ช่องว่าง (Not Used)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                หมายเหตุ
              </label>
              <input
                type="text"
                placeholder="เช่น ภาพคมชัด IR ปกติ"
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Main Stream & Sub Stream Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Main Stream */}
            <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <span className="text-xs font-semibold text-blue-900">
                  Main Stream (สตรีมหลัก)
                </span>
                <span className="text-[11px] font-mono text-blue-700 tabular-nums">
                  {currentMain.bandwidthKbps.toLocaleString()} Kbps
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    ขนาดภาพ (Resolution)
                  </label>
                  <select
                    value={currentMain.resolution}
                    onChange={(e) =>
                      updateStreamField('mainStream', 'resolution', e.target.value)
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
                  >
                    {!MAIN_RESOLUTION_OPTIONS.includes(currentMain.resolution) && (
                      <option value={currentMain.resolution}>{currentMain.resolution}</option>
                    )}
                    {MAIN_RESOLUTION_OPTIONS.map((res) => (
                      <option key={res} value={res}>
                        {res}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    เฟรมเรต (FPS)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={currentMain.fps}
                    onChange={(e) =>
                      updateStreamField('mainStream', 'fps', Number(e.target.value))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    แบนด์วิดท์ (Kbps)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={64}
                    value={currentMain.bandwidthKbps}
                    onChange={(e) =>
                      updateStreamField('mainStream', 'bandwidthKbps', Number(e.target.value))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    การบีบอัด (Compression)
                  </label>
                  <select
                    value={currentMain.compression}
                    onChange={(e) =>
                      updateStreamField('mainStream', 'compression', e.target.value)
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
                  >
                    {COMPRESSION_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    การบันทึกเสียง
                  </label>
                  <select
                    value={currentMain.audioRecording ? 'yes' : 'no'}
                    onChange={(e) =>
                      updateStreamField(
                        'mainStream',
                        'audioRecording',
                        e.target.value === 'yes'
                      )
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="yes">มีบันทึกเสียง</option>
                    <option value="no">ไม่มี</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sub Stream */}
            <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                <span className="text-xs font-semibold text-indigo-900">
                  Sub Stream (สตรีมรอง)
                </span>
                <span className="text-[11px] font-mono text-indigo-700 tabular-nums">
                  {currentSub.bandwidthKbps.toLocaleString()} Kbps
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    ขนาดภาพ (Resolution)
                  </label>
                  <select
                    value={currentSub.resolution}
                    onChange={(e) =>
                      updateStreamField('subStream', 'resolution', e.target.value)
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden cursor-pointer"
                  >
                    {!SUB_RESOLUTION_OPTIONS.includes(currentSub.resolution) && (
                      <option value={currentSub.resolution}>{currentSub.resolution}</option>
                    )}
                    {SUB_RESOLUTION_OPTIONS.map((res) => (
                      <option key={res} value={res}>
                        {res}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    เฟรมเรต (FPS)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={currentSub.fps}
                    onChange={(e) =>
                      updateStreamField('subStream', 'fps', Number(e.target.value))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    แบนด์วิดท์ (Kbps)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={64}
                    value={currentSub.bandwidthKbps}
                    onChange={(e) =>
                      updateStreamField('subStream', 'bandwidthKbps', Number(e.target.value))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    การบีบอัด (Compression)
                  </label>
                  <select
                    value={currentSub.compression}
                    onChange={(e) =>
                      updateStreamField('subStream', 'compression', e.target.value)
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-hidden cursor-pointer"
                  >
                    {COMPRESSION_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    การบันทึกเสียง
                  </label>
                  <select
                    value={currentSub.audioRecording ? 'yes' : 'no'}
                    onChange={(e) =>
                      updateStreamField(
                        'subStream',
                        'audioRecording',
                        e.target.value === 'yes'
                      )
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="yes">มีบันทึกเสียง</option>
                    <option value="no">ไม่มี</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              {editingChannel ? 'บันทึกการแก้ไขกล้อง' : 'เพิ่มการตั้งค่ากล้อง'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Standalone Camera Config PDF Export */}
      <TablePdfExportModal<RecorderChannelDetail>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title={`ตารางการตั้งค่ากล้อง (Main / Sub Stream) — ${recorder.recorderName}`}
        subtitle={`เครื่องบันทึก: ${recorder.brand} ${recorder.model} · IP: ${recorder.ipAddress}:${recorder.webPort} · ตำแหน่ง: ${recorder.location} · แบนด์วิดท์รวม: ${bandwidthSummary.totalMbps} Mbps`}
        projectId={projectId}
        data={filteredChannels}
        summaryStats={{
          total: filteredChannels.length,
          passed: filteredChannels.filter((c) => (c.status || 'Connected') === 'Connected').length,
          pending: filteredChannels.filter((c) => c.status === 'Not Used').length,
          failed: filteredChannels.filter((c) => c.status === 'Disconnected').length,
        }}
        columns={[
          {
            header: 'ช่อง',
            accessor: (ch) => formatChannelCode(ch.channelNo),
            className: 'font-mono font-bold text-blue-900 whitespace-nowrap',
          },
          {
            header: 'ชื่อกล้อง',
            accessor: (ch) => getCameraOnlyName(ch.channelName),
            className: 'font-bold text-slate-900 whitespace-nowrap',
          },
          {
            header: 'IP Address',
            accessor: (ch) => (
              <div className="text-[10px]">
                <div className="font-mono font-semibold text-slate-800">{ch.cameraIp || '-'}</div>
                {ch.recordingMode ? (
                  <div className="text-slate-500">{ch.recordingMode}</div>
                ) : null}
              </div>
            ),
          },
          {
            header: 'Protocol / Port',
            accessor: (ch) => (
              <div className="text-[10px] font-mono text-center">
                <div className="font-bold text-slate-900">{ch.protocol || '-'}</div>
                <div className="text-slate-600">{ch.signalPort ? `Port: ${ch.signalPort}` : '-'}</div>
              </div>
            ),
          },
          {
            header: 'Main Stream (ขนาดภาพ / FPS / แบนด์วิดท์ / การบีบอัด / เสียง)',
            accessor: (ch) => {
              const m = getMainStream(ch);
              return (
                <div className="text-[10px] leading-snug tabular-nums">
                  <div className="font-semibold text-slate-900">{m.resolution}</div>
                  <div>
                    {m.fps} FPS · {formatBandwidthShort(m.bandwidthKbps)} · {m.compression} · เสียง:{' '}
                    <span className={m.audioRecording ? 'font-bold text-emerald-800' : 'text-slate-600'}>
                      {formatAudioLabel(m.audioRecording)}
                    </span>
                  </div>
                </div>
              );
            },
          },
          {
            header: 'Sub Stream (ขนาดภาพ / FPS / แบนด์วิดท์ / การบีบอัด / เสียง)',
            accessor: (ch) => {
              const s = getSubStream(ch);
              return (
                <div className="text-[10px] leading-snug tabular-nums">
                  <div className="font-semibold text-slate-900">{s.resolution}</div>
                  <div>
                    {s.fps} FPS · {formatBandwidthShort(s.bandwidthKbps)} · {s.compression} · เสียง:{' '}
                    <span className={s.audioRecording ? 'font-bold text-emerald-800' : 'text-slate-600'}>
                      {formatAudioLabel(s.audioRecording)}
                    </span>
                  </div>
                </div>
              );
            },
          },
          {
            header: 'สถานะ / หมายเหตุ',
            accessor: (ch) => (
              <div className="text-[10px]">
                <div className="font-bold">{ch.status || 'Connected'}</div>
                {ch.notes ? <div className="text-slate-600">{ch.notes}</div> : null}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
};

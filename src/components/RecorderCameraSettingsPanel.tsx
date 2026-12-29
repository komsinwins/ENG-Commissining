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
  LayoutTemplate,
  Sparkles,
  Check,
  Copy,
  Zap,
} from 'lucide-react';
import {
  RecorderConfig,
  RecorderChannelDetail,
  RecorderStreamConfig,
  RecorderCameraTemplate,
  CctvConfig,
} from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';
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
import {
  DEFAULT_RECORDER_CAMERA_TEMPLATES,
  loadRecorderCameraTemplates,
  saveRecorderCameraTemplates,
} from '../utils/recorderCameraTemplates';
import {
  RECORDER_CAMERA_REPORT_FIELD_OPTIONS,
  RecorderCameraReportFieldKey,
  RecorderCameraReportFields,
  ALL_RECORDER_CAMERA_REPORT_FIELDS,
  DEFAULT_RECORDER_CAMERA_REPORT_FIELDS,
  MAIN_ONLY_RECORDER_CAMERA_REPORT_FIELDS,
  loadRecorderCameraReportFields,
  saveRecorderCameraReportFields,
  countSelectedRecorderCameraReportFields,
} from '../utils/recorderCameraReportFields';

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

  // PDF export & selectable report fields
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [reportFields, setReportFields] = useState<RecorderCameraReportFields>(
    loadRecorderCameraReportFields
  );
  const [showReportFieldPanel, setShowReportFieldPanel] = useState(false);

  const updateReportFields = (next: RecorderCameraReportFields) => {
    setReportFields(next);
    saveRecorderCameraReportFields(next);
  };

  const toggleReportField = (key: RecorderCameraReportFieldKey) => {
    updateReportFields({ ...reportFields, [key]: !reportFields[key] });
  };

  // Row selection for batch template apply
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());

  // Selectable CCTV Sync Modal
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [syncSourceCctvs, setSyncSourceCctvs] = useState<CctvConfig[]>([]);
  const [syncFilterMode, setSyncFilterMode] = useState<'MATCHING' | 'ALL'>('MATCHING');
  const [syncSearch, setSyncSearch] = useState('');
  const [syncSelectedIds, setSyncSelectedIds] = useState<Set<string>>(() => new Set());
  const [syncChannelMode, setSyncChannelMode] = useState<'FROM_CCTV' | 'APPEND'>('FROM_CCTV');
  const [syncStartChannel, setSyncStartChannel] = useState<number>(1);
  const [syncTemplateId, setSyncTemplateId] = useState<string>('');

  // Templates Manager & Batch Apply
  const [templates, setTemplates] = useState<RecorderCameraTemplate[]>(loadRecorderCameraTemplates);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [templateForm, setTemplateForm] = useState<RecorderCameraTemplate>(() => ({
    id: '',
    name: '',
    description: '',
    protocol: 'ONVIF',
    signalPort: '8000',
    recordingMode: '24/7 Continuous',
    mainStream: { ...DEFAULT_MAIN_STREAM },
    subStream: { ...DEFAULT_SUB_STREAM },
  }));
  const [templateError, setTemplateError] = useState<string>('');
  const [confirmDeleteTemplateId, setConfirmDeleteTemplateId] = useState<string | null>(null);
  const [batchTemplateId, setBatchTemplateId] = useState<string>(() => {
    const list = loadRecorderCameraTemplates();
    return list[0]?.id || '';
  });
  const [applyScope, setApplyScope] = useState({
    connection: true,
    recordingMode: true,
    mainStream: true,
    subStream: true,
  });

  // Quick Inline Edit state (global toggle + per-row toggle + buffered text drafts)
  const [isQuickEditAll, setIsQuickEditAll] = useState(false);
  const [quickEditRowKeys, setQuickEditRowKeys] = useState<Set<string>>(() => new Set());
  const [quickDrafts, setQuickDrafts] = useState<Record<string, RecorderChannelDetail>>({});

  // Copy settings to multiple other CHs modal state
  const [copySourceKey, setCopySourceKey] = useState<string | null>(null);
  const [copyTargetKeys, setCopyTargetKeys] = useState<Set<string>>(() => new Set());
  const [copySearch, setCopySearch] = useState('');
  const [copyRangeStart, setCopyRangeStart] = useState<string>('');
  const [copyRangeEnd, setCopyRangeEnd] = useState<string>('');
  const [copyScope, setCopyScope] = useState({
    connection: true,
    recordingMode: true,
    mainStream: true,
    subStream: true,
    status: false,
    notes: false,
  });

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
  }, [recorder.channelDetails]);

  useEffect(() => {
    setConfirmDeleteKey(null);
    setConfirmAutoFill(false);
    setSelectedKeys(new Set());
    setIsQuickEditAll(false);
    setQuickEditRowKeys(new Set());
    setQuickDrafts({});
    setCopySourceKey(null);
  }, [recorder.id]);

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
    const base = quickDrafts[key] || ch;
    const stream = streamKey === 'mainStream' ? getMainStream(base) : getSubStream(base);
    const updatedRow = normalizeChannelForSave({
      ...base,
      [streamKey]: {
        ...stream,
        audioRecording: !stream.audioRecording,
      },
    });
    const updated = channels.map((item) =>
      getChannelKey(item) === key ? updatedRow : item
    );
    setQuickDrafts((prev) => {
      if (!(key in prev)) return prev;
      const nextMap = { ...prev };
      delete nextMap[key];
      return nextMap;
    });
    persistChannels(updated, false);
  };

  const handleDeleteChannel = (ch: RecorderChannelDetail) => {
    const key = getChannelKey(ch);
    const next = channels.filter((item) => getChannelKey(item) !== key);
    persistChannels(next, true);
    setConfirmDeleteKey(null);
    setSelectedKeys((prev) => {
      if (!prev.has(key)) return prev;
      const nextSet = new Set(prev);
      nextSet.delete(key);
      return nextSet;
    });
    setQuickEditRowKeys((prev) => {
      if (!prev.has(key)) return prev;
      const nextSet = new Set(prev);
      nextSet.delete(key);
      return nextSet;
    });
    setQuickDrafts((prev) => {
      if (!(key in prev)) return prev;
      const nextMap = { ...prev };
      delete nextMap[key];
      return nextMap;
    });
    showNotice('success', `ลบช่องสัญญาณ ${formatChannelCode(ch.channelNo)} แล้ว`);
  };

  // Quick inline edit helpers
  const isRowQuickEditing = (rowKey: string) =>
    isQuickEditAll || quickEditRowKeys.has(rowKey);

  const getEffectiveChannel = (ch: RecorderChannelDetail): RecorderChannelDetail => {
    const key = getChannelKey(ch);
    return quickDrafts[key] || ch;
  };

  const setQuickDraftField = (
    ch: RecorderChannelDetail,
    updater: (base: RecorderChannelDetail) => RecorderChannelDetail
  ) => {
    const key = getChannelKey(ch);
    setQuickDrafts((prev) => {
      const base = prev[key] || ch;
      return {
        ...prev,
        [key]: updater(base),
      };
    });
  };

  const normalizeChannelForSave = (draft: RecorderChannelDetail): RecorderChannelDetail => {
    const main = getMainStream(draft);
    const sub = getSubStream(draft);
    const cleanMain: RecorderStreamConfig = {
      ...main,
      fps: Math.max(1, Math.min(60, Math.round(Number(main.fps) || 25))),
      bandwidthKbps: Math.max(0, Math.round(Number(main.bandwidthKbps) || 0)),
      audioRecording: Boolean(main.audioRecording),
    };
    const cleanSub: RecorderStreamConfig = {
      ...sub,
      fps: Math.max(1, Math.min(60, Math.round(Number(sub.fps) || 15))),
      bandwidthKbps: Math.max(0, Math.round(Number(sub.bandwidthKbps) || 0)),
      audioRecording: Boolean(sub.audioRecording),
    };
    return {
      ...draft,
      channelName: draft.channelName.trim() || formatChannelCode(draft.channelNo),
      cameraIp: (draft.cameraIp || '').trim(),
      protocol: (draft.protocol || '').trim(),
      signalPort: (draft.signalPort || '').trim(),
      recordingMode: draft.recordingMode || '24/7 Continuous',
      resolution: cleanMain.resolution,
      fps: cleanMain.fps,
      mainStream: cleanMain,
      subStream: cleanSub,
      status: draft.status || 'Connected',
      notes: (draft.notes || '').trim(),
    };
  };

  const commitQuickDraft = (rowKey: string, overrideChannel?: RecorderChannelDetail) => {
    const draft = overrideChannel || quickDrafts[rowKey];
    if (!draft) return;
    const normalized = normalizeChannelForSave(draft);
    const next = channels.map((item) =>
      getChannelKey(item) === rowKey ? normalized : item
    );
    setQuickDrafts((prev) => {
      if (!(rowKey in prev)) return prev;
      const nextMap = { ...prev };
      delete nextMap[rowKey];
      return nextMap;
    });
    persistChannels(next, false);
  };

  const commitAllQuickDrafts = (flushDurable = true) => {
    const draftKeys = Object.keys(quickDrafts);
    if (draftKeys.length === 0) return;
    const next = channels.map((item) => {
      const k = getChannelKey(item);
      return quickDrafts[k] ? normalizeChannelForSave(quickDrafts[k]) : item;
    });
    setQuickDrafts({});
    persistChannels(next, flushDurable);
  };

  const updateQuickFieldImmediate = (
    ch: RecorderChannelDetail,
    updater: (base: RecorderChannelDetail) => RecorderChannelDetail
  ) => {
    const key = getChannelKey(ch);
    const base = quickDrafts[key] || ch;
    const updated = normalizeChannelForSave(updater(base));
    commitQuickDraft(key, updated);
  };

  const toggleRowQuickEdit = (ch: RecorderChannelDetail) => {
    const key = getChannelKey(ch);
    if (quickEditRowKeys.has(key)) {
      commitQuickDraft(key);
      void StorageService.flushAllToDurableStorage();
      setQuickEditRowKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    } else {
      setQuickEditRowKeys((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
    }
  };

  const handleToggleQuickEditAll = () => {
    if (isQuickEditAll) {
      commitAllQuickDrafts(true);
      setIsQuickEditAll(false);
      setQuickEditRowKeys(new Set());
      showNotice('success', 'บันทึกข้อมูลจากโหมดแก้ไขด่วนเรียบร้อยแล้ว');
    } else {
      setIsQuickEditAll(true);
    }
  };

  // Copy to multiple other CHs helpers
  const copySourceChannel = useMemo(() => {
    if (!copySourceKey) return null;
    const raw = channels.find((c) => getChannelKey(c) === copySourceKey);
    if (!raw) return null;
    return quickDrafts[copySourceKey] ? normalizeChannelForSave(quickDrafts[copySourceKey]) : raw;
  }, [copySourceKey, channels, quickDrafts]);

  const copyCandidateChannels = useMemo(() => {
    if (!copySourceKey) return [];
    const q = copySearch.toLowerCase().trim();
    return channels.filter((ch) => {
      if (getChannelKey(ch) === copySourceKey) return false;
      if (!q) return true;
      return (
        String(ch.channelNo).includes(q) ||
        formatChannelCode(ch.channelNo).toLowerCase().includes(q) ||
        getCameraOnlyName(ch.channelName).toLowerCase().includes(q) ||
        (ch.cameraIp || '').toLowerCase().includes(q)
      );
    });
  }, [channels, copySourceKey, copySearch]);

  const handleOpenCopyModal = (ch: RecorderChannelDetail) => {
    const key = getChannelKey(ch);
    if (quickDrafts[key]) {
      commitQuickDraft(key);
    }
    setCopySourceKey(key);
    setCopyTargetKeys(new Set());
    setCopySearch('');
    const otherNos = channels
      .filter((c) => getChannelKey(c) !== key)
      .map((c) => c.channelNo)
      .sort((a, b) => a - b);
    setCopyRangeStart(otherNos.length > 0 ? String(otherNos[0]) : '');
    setCopyRangeEnd(otherNos.length > 0 ? String(otherNos[otherNos.length - 1]) : '');
    setCopyScope({
      connection: true,
      recordingMode: true,
      mainStream: true,
      subStream: true,
      status: false,
      notes: false,
    });
  };

  const toggleCopyTargetKey = (key: string) => {
    setCopyTargetKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSelectCopyRange = () => {
    const start = Math.max(1, Number(copyRangeStart) || 0);
    const end = Math.max(start, Number(copyRangeEnd) || start);
    if (!copySourceKey || !start) return;
    const next = new Set(copyTargetKeys);
    let matched = 0;
    channels.forEach((ch) => {
      const k = getChannelKey(ch);
      if (k === copySourceKey) return;
      if (ch.channelNo >= start && ch.channelNo <= end) {
        next.add(k);
        matched += 1;
      }
    });
    setCopyTargetKeys(next);
    if (matched === 0) {
      showNotice('error', `ไม่พบช่องสัญญาณในช่วง CH-${start} ถึง CH-${end}`);
    }
  };

  const handleConfirmCopyToChannels = () => {
    if (!copySourceChannel) return;
    if (copyTargetKeys.size === 0) {
      showNotice('error', 'กรุณาเลือกช่องกล้องปลายทางอย่างน้อย 1 ช่อง');
      return;
    }
    if (
      !copyScope.connection &&
      !copyScope.recordingMode &&
      !copyScope.mainStream &&
      !copyScope.subStream &&
      !copyScope.status &&
      !copyScope.notes
    ) {
      showNotice('error', 'กรุณาเลือกหัวข้อที่ต้องการคัดลอกอย่างน้อย 1 หัวข้อ');
      return;
    }

    const srcMain = getMainStream(copySourceChannel);
    const srcSub = getSubStream(copySourceChannel);
    const copiedCodes: string[] = [];

    const nextChannels = channels.map((ch) => {
      const key = getChannelKey(ch);
      if (!copyTargetKeys.has(key)) return ch;
      copiedCodes.push(formatChannelCode(ch.channelNo));
      const base = quickDrafts[key] || ch;
      const nextMain = copyScope.mainStream ? { ...srcMain } : getMainStream(base);
      const nextSub = copyScope.subStream ? { ...srcSub } : getSubStream(base);

      return normalizeChannelForSave({
        ...base,
        ...(copyScope.connection
          ? {
              protocol: copySourceChannel.protocol ?? '',
              signalPort: copySourceChannel.signalPort ?? '',
            }
          : {}),
        ...(copyScope.recordingMode
          ? {
              recordingMode: copySourceChannel.recordingMode || '24/7 Continuous',
            }
          : {}),
        mainStream: nextMain,
        subStream: nextSub,
        ...(copyScope.status
          ? {
              status: copySourceChannel.status || 'Connected',
            }
          : {}),
        ...(copyScope.notes
          ? {
              notes: copySourceChannel.notes || '',
            }
          : {}),
      });
    });

    setQuickDrafts((prev) => {
      const nextMap = { ...prev };
      copyTargetKeys.forEach((k) => {
        delete nextMap[k];
      });
      return nextMap;
    });

    persistChannels(nextChannels, true);
    const srcLabel = formatChannelCode(copySourceChannel.channelNo);
    const previewCodes =
      copiedCodes.length <= 5
        ? copiedCodes.join(', ')
        : `${copiedCodes.slice(0, 5).join(', ')} และอีก ${copiedCodes.length - 5} ช่อง`;
    setCopySourceKey(null);
    showNotice(
      'success',
      `คัดลอกการตั้งค่าจาก ${srcLabel} ไปยัง ${copiedCodes.length} ช่อง (${previewCodes}) เรียบร้อยแล้ว`
    );
  };

  // Row selection helpers
  const allFilteredKeysSelected =
    filteredChannels.length > 0 &&
    filteredChannels.every((ch) => selectedKeys.has(getChannelKey(ch)));
  const someFilteredKeysSelected =
    filteredChannels.some((ch) => selectedKeys.has(getChannelKey(ch))) &&
    !allFilteredKeysSelected;

  const toggleSelectChannelRow = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAllChannels = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allFilteredKeysSelected) {
        filteredChannels.forEach((ch) => next.delete(getChannelKey(ch)));
      } else {
        filteredChannels.forEach((ch) => next.add(getChannelKey(ch)));
      }
      return next;
    });
  };

  // Template helpers
  const updateTemplates = (next: RecorderCameraTemplate[]) => {
    setTemplates(next);
    saveRecorderCameraTemplates(next);
    if (!next.some((t) => t.id === batchTemplateId)) {
      setBatchTemplateId(next[0]?.id || '');
    }
    if (syncTemplateId && !next.some((t) => t.id === syncTemplateId)) {
      setSyncTemplateId('');
    }
  };

  const handleOpenTemplateManager = () => {
    setEditingTemplateId(null);
    setTemplateForm({
      id: '',
      name: '',
      description: '',
      protocol: protocolOptions[0] || 'ONVIF',
      signalPort: signalPortOptions[0] || '8000',
      recordingMode: '24/7 Continuous',
      mainStream: { ...DEFAULT_MAIN_STREAM },
      subStream: { ...DEFAULT_SUB_STREAM },
    });
    setTemplateError('');
    setConfirmDeleteTemplateId(null);
    setIsTemplateModalOpen(true);
  };

  const handleEditTemplate = (tpl: RecorderCameraTemplate) => {
    setEditingTemplateId(tpl.id);
    setTemplateForm({
      ...tpl,
      protocol: tpl.protocol || '',
      signalPort: tpl.signalPort || '',
      recordingMode: tpl.recordingMode || '24/7 Continuous',
      mainStream: { ...tpl.mainStream },
      subStream: { ...tpl.subStream },
    });
    setTemplateError('');
    setConfirmDeleteTemplateId(null);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = templateForm.name.trim();
    if (!trimmedName) {
      setTemplateError('กรุณาระบุชื่อ Template');
      return;
    }
    const payload: RecorderCameraTemplate = {
      id: editingTemplateId || `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      description: (templateForm.description || '').trim(),
      protocol: (templateForm.protocol || '').trim(),
      signalPort: (templateForm.signalPort || '').trim(),
      recordingMode: templateForm.recordingMode || '24/7 Continuous',
      mainStream: {
        ...templateForm.mainStream,
        fps: Math.max(1, Math.round(Number(templateForm.mainStream.fps) || 25)),
        bandwidthKbps: Math.max(0, Math.round(Number(templateForm.mainStream.bandwidthKbps) || 0)),
        audioRecording: Boolean(templateForm.mainStream.audioRecording),
      },
      subStream: {
        ...templateForm.subStream,
        fps: Math.max(1, Math.round(Number(templateForm.subStream.fps) || 15)),
        bandwidthKbps: Math.max(0, Math.round(Number(templateForm.subStream.bandwidthKbps) || 0)),
        audioRecording: Boolean(templateForm.subStream.audioRecording),
      },
    };

    const next = editingTemplateId
      ? templates.map((t) => (t.id === editingTemplateId ? payload : t))
      : [...templates, payload];
    updateTemplates(next);
    setBatchTemplateId(payload.id);
    setEditingTemplateId(null);
    setTemplateForm({
      id: '',
      name: '',
      description: '',
      protocol: protocolOptions[0] || 'ONVIF',
      signalPort: signalPortOptions[0] || '8000',
      recordingMode: '24/7 Continuous',
      mainStream: { ...DEFAULT_MAIN_STREAM },
      subStream: { ...DEFAULT_SUB_STREAM },
    });
    setTemplateError('');
    showNotice('success', `บันทึก Template "${payload.name}" เรียบร้อยแล้ว`);
  };

  const handleDeleteTemplate = (tplId: string) => {
    const next = templates.filter((t) => t.id !== tplId);
    updateTemplates(next);
    setConfirmDeleteTemplateId(null);
    if (editingTemplateId === tplId) {
      setEditingTemplateId(null);
    }
  };

  const handleResetTemplates = () => {
    const defaults = DEFAULT_RECORDER_CAMERA_TEMPLATES.map((t) => ({
      ...t,
      mainStream: { ...t.mainStream },
      subStream: { ...t.subStream },
    }));
    updateTemplates(defaults);
    setBatchTemplateId(defaults[0]?.id || '');
    setConfirmDeleteTemplateId(null);
    setEditingTemplateId(null);
  };

  const applyTemplateToChannelObj = (
    ch: RecorderChannelDetail,
    tpl: RecorderCameraTemplate,
    scope: typeof applyScope
  ): RecorderChannelDetail => {
    const nextMain = scope.mainStream ? { ...tpl.mainStream } : getMainStream(ch);
    const nextSub = scope.subStream ? { ...tpl.subStream } : getSubStream(ch);
    return {
      ...ch,
      ...(scope.connection
        ? {
            protocol: tpl.protocol ?? ch.protocol,
            signalPort: tpl.signalPort ?? ch.signalPort,
          }
        : {}),
      ...(scope.recordingMode
        ? {
            recordingMode: tpl.recordingMode || ch.recordingMode || '24/7 Continuous',
          }
        : {}),
      mainStream: nextMain,
      subStream: nextSub,
      resolution: nextMain.resolution,
      fps: nextMain.fps,
    };
  };

  const handleApplyTemplateToSelected = (templateIdToApply?: string) => {
    const targetId = templateIdToApply || batchTemplateId;
    const tpl = templates.find((t) => t.id === targetId);
    if (!tpl) {
      showNotice('error', 'กรุณาเลือก Template ที่ต้องการนำไปใช้');
      return;
    }
    if (selectedKeys.size === 0) {
      showNotice('error', 'กรุณาติ๊กเลือกกล้องในตารางอย่างน้อย 1 ตัวก่อนใช้ Template');
      return;
    }
    if (!applyScope.connection && !applyScope.recordingMode && !applyScope.mainStream && !applyScope.subStream) {
      showNotice('error', 'กรุณาเลือกหัวข้อการตั้งค่าที่จะนำ Template ไปใช้อย่างน้อย 1 หัวข้อ');
      return;
    }

    let updatedCount = 0;
    const nextChannels = channels.map((ch) => {
      if (!selectedKeys.has(getChannelKey(ch))) return ch;
      updatedCount += 1;
      return applyTemplateToChannelObj(ch, tpl, applyScope);
    });

    persistChannels(nextChannels, true);
    showNotice('success', `ใช้ Template "${tpl.name}" กับกล้อง ${updatedCount} ตัวเรียบร้อยแล้ว`);
  };

  const handleApplyTemplateToForm = (tplId: string) => {
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    setForm((prev) => applyTemplateToChannelObj(prev, tpl, {
      connection: true,
      recordingMode: true,
      mainStream: true,
      subStream: true,
    }));
  };

  // Selectable CCTV Sync helpers
  const findExistingChannelForCctv = (cam: CctvConfig): RecorderChannelDetail | undefined => {
    const camIp = (cam.ipAddress || '').trim().toLowerCase();
    const camName = (cam.cameraId || '').trim().toLowerCase();
    return channels.find(
      (ch) =>
        (camIp && (ch.cameraIp || '').trim().toLowerCase() === camIp) ||
        (camName && getCameraOnlyName(ch.channelName).trim().toLowerCase() === camName)
    );
  };

  const handleSyncFromCctv = () => {
    const cctvList: CctvConfig[] = StorageService.getCctvs(projectId);
    if (cctvList.length === 0) {
      showNotice('error', 'ไม่พบข้อมูลกล้องในเมนู "ตั้งค่ากล้อง CCTV" ของโครงการนี้');
      return;
    }
    setSyncSourceCctvs(cctvList);
    const hasMatching = cctvList.some(
      (c) =>
        !c.nvrName ||
        c.nvrName.toLowerCase().trim() === recorder.recorderName.toLowerCase().trim()
    );
    const initialFilter: 'MATCHING' | 'ALL' = hasMatching ? 'MATCHING' : 'ALL';
    setSyncFilterMode(initialFilter);
    setSyncSearch('');

    const visibleDefault =
      initialFilter === 'MATCHING'
        ? cctvList.filter(
            (c) =>
              !c.nvrName ||
              c.nvrName.toLowerCase().trim() === recorder.recorderName.toLowerCase().trim()
          )
        : cctvList;
    setSyncSelectedIds(new Set(visibleDefault.map((c) => c.id)));

    const maxCh = channels.reduce((acc, ch) => Math.max(acc, ch.channelNo), 0);
    setSyncStartChannel(maxCh + 1);
    setSyncChannelMode('FROM_CCTV');
    setSyncTemplateId('');
    setIsSyncModalOpen(true);
  };

  const syncVisibleCctvs = useMemo(() => {
    const base =
      syncFilterMode === 'MATCHING'
        ? syncSourceCctvs.filter(
            (c) =>
              !c.nvrName ||
              c.nvrName.toLowerCase().trim() === recorder.recorderName.toLowerCase().trim()
          )
        : syncSourceCctvs;
    const q = syncSearch.toLowerCase().trim();
    if (!q) return base;
    return base.filter(
      (c) =>
        c.cameraId.toLowerCase().includes(q) ||
        (c.ipAddress || '').toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q) ||
        (c.brand || '').toLowerCase().includes(q) ||
        (c.model || '').toLowerCase().includes(q) ||
        (c.serialNumber || '').toLowerCase().includes(q)
    );
  }, [syncSourceCctvs, syncFilterMode, syncSearch, recorder.recorderName]);

  const toggleSyncCctvId = (id: string) => {
    setSyncSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmSyncFromCctv = () => {
    const chosen = syncSourceCctvs.filter((c) => syncSelectedIds.has(c.id));
    if (chosen.length === 0) {
      showNotice('error', 'กรุณาเลือกกล้องที่ต้องการซิงค์อย่างน้อย 1 ตัว');
      return;
    }

    const selectedTpl = syncTemplateId
      ? templates.find((t) => t.id === syncTemplateId)
      : undefined;

    const map = new Map<number, RecorderChannelDetail>();
    channels.forEach((ch) => map.set(ch.channelNo, { ...ch }));

    let syncedCount = 0;
    chosen.forEach((cam, idx) => {
      const chNo =
        syncChannelMode === 'APPEND'
          ? Math.max(1, syncStartChannel) + idx
          : cam.nvrChannel || Math.max(1, syncStartChannel) + idx;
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

      let payload: RecorderChannelDetail = {
        id: existing?.id || `ch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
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
      };

      if (selectedTpl) {
        payload = applyTemplateToChannelObj(payload, selectedTpl, {
          connection: true,
          recordingMode: true,
          mainStream: true,
          subStream: true,
        });
      }

      map.set(chNo, payload);
      syncedCount += 1;
    });

    persistChannels(Array.from(map.values()), true);
    setIsSyncModalOpen(false);
    showNotice(
      'success',
      selectedTpl
        ? `ซิงค์กล้องสำเร็จ ${syncedCount} ช่อง พร้อมใช้ Template "${selectedTpl.name}"`
        : `ซิงค์ข้อมูลกล้องสำเร็จ ${syncedCount} ช่อง`
    );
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
              onClick={handleOpenTemplateManager}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="จัดการ Template สำหรับตั้งค่ากล้องหลายตัวพร้อมกัน"
            >
              <LayoutTemplate className="w-3.5 h-3.5 text-indigo-600" />
              <span>Template กล้อง ({templates.length})</span>
            </button>

            <button
              type="button"
              onClick={handleSyncFromCctv}
              className="px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="เลือกกล้องจากตาราง CCTV เพื่อนำเข้ามายังเครื่องบันทึกนี้"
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
              onClick={handleOpenTemplateManager}
              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Template ({templates.length})</span>
            </button>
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowReportFieldPanel((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-semibold border rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              showReportFieldPanel
                ? 'bg-purple-600 hover:bg-purple-700 text-white border-purple-700'
                : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-200'
            }`}
            title="เลือกหัวข้อข้อมูลที่จะนำไปแสดงในรายงานพิมพ์และ PDF"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              เลือกรายการแสดงรายงาน ({countSelectedRecorderCameraReportFields(reportFields)}/
              {RECORDER_CAMERA_REPORT_FIELD_OPTIONS.length})
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleQuickEditAll}
            className={`px-2.5 py-1.5 text-xs font-semibold border rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isQuickEditAll
                ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
            }`}
            title="เปิด/ปิดช่องแก้ไขด่วนในตารางทุกแถวพร้อมกัน"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{isQuickEditAll ? 'เสร็จสิ้นแก้ไขด่วน' : 'โหมดแก้ไขด่วน'}</span>
          </button>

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

      {/* Collapsible Report Field Selector Panel */}
      {showReportFieldPanel && (
        <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2.5 text-xs text-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-purple-950">
              เลือกข้อมูลที่จะแสดงในรายงานตารางตั้งค่ากล้อง ({countSelectedRecorderCameraReportFields(reportFields)}/
              {RECORDER_CAMERA_REPORT_FIELD_OPTIONS.length}) — ซิงค์กับหน้าพิมพ์รายงานรวมอัตโนมัติ
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateReportFields({ ...ALL_RECORDER_CAMERA_REPORT_FIELDS })}
                className="px-2.5 py-1 bg-white hover:bg-purple-100 text-purple-800 border border-purple-300 rounded-md text-[11px] font-semibold cursor-pointer"
              >
                เลือกทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => updateReportFields({ ...MAIN_ONLY_RECORDER_CAMERA_REPORT_FIELDS })}
                className="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-800 border border-blue-300 rounded-md text-[11px] font-semibold cursor-pointer"
              >
                เฉพาะ Main Stream
              </button>
              <button
                type="button"
                onClick={() => updateReportFields({ ...DEFAULT_RECORDER_CAMERA_REPORT_FIELDS })}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md text-[11px] font-semibold cursor-pointer"
              >
                ค่าเริ่มต้น
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            {(
              [
                { group: 'basic', label: 'ข้อมูลพื้นฐาน', active: 'bg-purple-100 border-purple-400 text-purple-900', accent: 'accent-purple-600' },
                { group: 'main', label: 'Main Stream', active: 'bg-blue-100 border-blue-400 text-blue-900', accent: 'accent-blue-600' },
                { group: 'sub', label: 'Sub Stream', active: 'bg-indigo-100 border-indigo-400 text-indigo-900', accent: 'accent-indigo-600' },
                { group: 'other', label: 'สถานะ & หมายเหตุ', active: 'bg-emerald-100 border-emerald-400 text-emerald-900', accent: 'accent-emerald-600' },
              ] as const
            ).map((grp) => (
              <div
                key={grp.group}
                className="flex flex-wrap items-center gap-1.5 bg-white/80 border border-purple-100 rounded-lg px-2.5 py-1.5"
              >
                <span className="text-[11px] font-bold text-slate-600 mr-1 whitespace-nowrap">
                  {grp.label}:
                </span>
                {RECORDER_CAMERA_REPORT_FIELD_OPTIONS.filter((o) => o.group === grp.group).map(
                  (opt) => (
                    <label
                      key={opt.key}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] cursor-pointer select-none transition-colors ${
                        reportFields[opt.key]
                          ? grp.active
                          : 'bg-white border-slate-200 text-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={reportFields[opt.key]}
                        onChange={() => toggleReportField(opt.key)}
                        className={`rounded ${grp.accent} cursor-pointer`}
                      />
                      <span>{opt.label}</span>
                    </label>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      )}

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

      {/* Active Quick Edit Mode Banner */}
      {(isQuickEditAll || quickEditRowKeys.size > 0) && (
        <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>โหมดแก้ไขด่วนเปิดอยู่</strong>
              {isQuickEditAll
                ? ' (ทุกช่อง)'
                : ` (${quickEditRowKeys.size} ช่อง)`}{' '}
              — แก้ไขค่าในแต่ละช่องได้ทันที ระบบบันทึกอัตโนมัติเมื่อเลือกค่าหรือคลิกออกจากช่อง (และกดไอคอนคัดลอกเพื่อ Copy ไปยัง CH อื่นได้)
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              commitAllQuickDrafts(true);
              setIsQuickEditAll(false);
              setQuickEditRowKeys(new Set());
              showNotice('success', 'บันทึกค่าที่แก้ไขด่วนทั้งหมดเรียบร้อยแล้ว');
            }}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>บันทึก & ปิดโหมดแก้ไขด่วน</span>
          </button>
        </div>
      )}

      {/* Batch Apply Template Bar (when cameras selected) */}
      {selectedKeys.size > 0 && (
        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-bold text-indigo-900">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>เลือกกล้องไว้ {selectedKeys.size} ตัว — ใช้ Template ตั้งค่าพร้อมกัน</span>
              <button
                type="button"
                onClick={() => setSelectedKeys(new Set())}
                className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                ล้างการเลือก
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-indigo-900">
              <span className="font-semibold">หัวข้อที่จะนำไปใช้:</span>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyScope.connection}
                  onChange={(e) => setApplyScope((p) => ({ ...p, connection: e.target.checked }))}
                  className="rounded accent-indigo-600"
                />
                <span>Protocol / Port</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyScope.recordingMode}
                  onChange={(e) => setApplyScope((p) => ({ ...p, recordingMode: e.target.checked }))}
                  className="rounded accent-indigo-600"
                />
                <span>รูปแบบการบันทึก</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyScope.mainStream}
                  onChange={(e) => setApplyScope((p) => ({ ...p, mainStream: e.target.checked }))}
                  className="rounded accent-indigo-600"
                />
                <span>Main Stream</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyScope.subStream}
                  onChange={(e) => setApplyScope((p) => ({ ...p, subStream: e.target.checked }))}
                  className="rounded accent-indigo-600"
                />
                <span>Sub Stream</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={batchTemplateId}
              onChange={(e) => setBatchTemplateId(e.target.value)}
              className="px-3 py-1.5 bg-white border border-indigo-300 rounded-lg text-xs font-medium text-slate-800 cursor-pointer min-w-[200px]"
            >
              {templates.length === 0 ? (
                <option value="">ยังไม่มี Template</option>
              ) : (
                templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))
              )}
            </select>
            <button
              type="button"
              onClick={() => handleApplyTemplateToSelected()}
              disabled={templates.length === 0}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 text-white rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>ใช้ Template ({selectedKeys.size} ตัว)</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Camera Stream Table (No Camera Photos) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-100 text-[11px] font-semibold">
                <th
                  rowSpan={2}
                  className="py-2.5 px-2.5 border-r border-slate-700 text-center w-9 align-middle"
                >
                  <input
                    type="checkbox"
                    checked={allFilteredKeysSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someFilteredKeysSelected;
                    }}
                    onChange={toggleSelectAllChannels}
                    disabled={filteredChannels.length === 0}
                    title="เลือกกล้องทั้งหมดที่แสดงเพื่อใช้ Template พร้อมกัน"
                    className="rounded accent-indigo-500 cursor-pointer disabled:opacity-40"
                  />
                </th>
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
                  <td colSpan={17} className="py-10 px-4 text-center text-slate-400">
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
                  const rowKey = getChannelKey(ch);
                  const isQuickEditing = isRowQuickEditing(rowKey);
                  const effectiveCh = isQuickEditing ? getEffectiveChannel(ch) : ch;
                  const main = getMainStream(effectiveCh);
                  const sub = getSubStream(effectiveCh);
                  const isRowSelected = selectedKeys.has(rowKey);
                  const chStatus = effectiveCh.status || 'Connected';
                  const hasPendingDraft = Boolean(quickDrafts[rowKey]);

                  return (
                    <tr
                      key={rowKey}
                      className={`transition-colors align-middle ${
                        isQuickEditing
                          ? 'bg-amber-50/40'
                          : isRowSelected
                          ? 'bg-indigo-50/70 hover:bg-indigo-50'
                          : 'hover:bg-slate-50/90'
                      }`}
                    >
                      <td className="py-2 px-2.5 border-r border-slate-100 text-center">
                        <input
                          type="checkbox"
                          checked={isRowSelected}
                          onChange={() => toggleSelectChannelRow(rowKey)}
                          title={`เลือก ${formatChannelCode(ch.channelNo)} เพื่อใช้ Template พร้อมกัน`}
                          className="rounded accent-indigo-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-2 px-2.5 border-r border-slate-100 font-mono font-semibold text-blue-800 whitespace-nowrap tabular-nums">
                        {formatChannelCode(ch.channelNo)}
                      </td>

                      {/* Camera Name */}
                      <td className={`border-r border-slate-100 whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[140px]' : 'py-2.5 px-3'}`}>
                        {isQuickEditing ? (
                          <input
                            type="text"
                            value={effectiveCh.channelName}
                            onChange={(e) =>
                              setQuickDraftField(ch, (base) => ({
                                ...base,
                                channelName: e.target.value,
                              }))
                            }
                            onBlur={() => commitQuickDraft(rowKey)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.currentTarget.blur();
                              }
                            }}
                            placeholder="ชื่อกล้อง"
                            className="w-full min-w-[120px] px-2 py-1 text-[11px] font-semibold bg-white border border-amber-300 rounded focus:outline-hidden focus:ring-2 focus:ring-amber-400"
                          />
                        ) : (
                          <div className="font-semibold text-slate-900">
                            {getCameraOnlyName(ch.channelName)}
                          </div>
                        )}
                      </td>

                      {/* IP Address & Recording Mode */}
                      <td className={`border-r border-slate-100 whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[145px]' : 'py-2.5 px-3'}`}>
                        {isQuickEditing ? (
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={effectiveCh.cameraIp || ''}
                              onChange={(e) =>
                                setQuickDraftField(ch, (base) => ({
                                  ...base,
                                  cameraIp: e.target.value,
                                }))
                              }
                              onBlur={() => commitQuickDraft(rowKey)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur();
                              }}
                              placeholder="192.168.x.x"
                              className="w-full min-w-[120px] px-2 py-1 text-[11px] font-mono bg-white border border-amber-300 rounded focus:outline-hidden focus:ring-2 focus:ring-amber-400"
                            />
                            <select
                              value={effectiveCh.recordingMode || '24/7 Continuous'}
                              onChange={(e) =>
                                updateQuickFieldImmediate(ch, (base) => ({
                                  ...base,
                                  recordingMode: e.target.value,
                                }))
                              }
                              className="w-full px-1.5 py-0.5 text-[10px] bg-white border border-slate-300 rounded text-slate-700 cursor-pointer"
                            >
                              {effectiveCh.recordingMode &&
                                !RECORDING_MODE_OPTIONS.includes(effectiveCh.recordingMode) && (
                                  <option value={effectiveCh.recordingMode}>
                                    {effectiveCh.recordingMode}
                                  </option>
                                )}
                              {RECORDING_MODE_OPTIONS.map((mode) => (
                                <option key={mode} value={mode}>
                                  {mode}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <>
                            <div className="text-[11px] font-mono text-slate-800 tabular-nums">
                              {ch.cameraIp || '-'}
                            </div>
                            {ch.recordingMode ? (
                              <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                                {ch.recordingMode}
                              </div>
                            ) : null}
                          </>
                        )}
                      </td>

                      {/* Protocol / Signal Port */}
                      <td className={`border-r border-slate-100 text-center whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[115px]' : 'py-2.5 px-2.5'}`}>
                        {isQuickEditing ? (
                          <div className="space-y-1">
                            <select
                              value={effectiveCh.protocol || ''}
                              onChange={(e) =>
                                updateQuickFieldImmediate(ch, (base) => ({
                                  ...base,
                                  protocol: e.target.value,
                                }))
                              }
                              className="w-full px-1.5 py-0.5 text-[10.5px] font-mono font-semibold bg-white border border-slate-300 rounded cursor-pointer"
                            >
                              <option value="">-</option>
                              {effectiveCh.protocol &&
                                !protocolOptions.includes(effectiveCh.protocol) && (
                                  <option value={effectiveCh.protocol}>
                                    {effectiveCh.protocol}
                                  </option>
                                )}
                              {protocolOptions.map((proto) => (
                                <option key={proto} value={proto}>
                                  {proto}
                                </option>
                              ))}
                            </select>
                            <select
                              value={effectiveCh.signalPort || ''}
                              onChange={(e) =>
                                updateQuickFieldImmediate(ch, (base) => ({
                                  ...base,
                                  signalPort: e.target.value,
                                }))
                              }
                              className="w-full px-1.5 py-0.5 text-[10.5px] font-mono bg-white border border-slate-300 rounded cursor-pointer"
                            >
                              <option value="">-</option>
                              {effectiveCh.signalPort &&
                                !signalPortOptions.includes(effectiveCh.signalPort) && (
                                  <option value={effectiveCh.signalPort}>
                                    {effectiveCh.signalPort}
                                  </option>
                                )}
                              {signalPortOptions.map((port) => (
                                <option key={port} value={port}>
                                  Port: {port}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-center gap-0.5">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10.5px] font-semibold text-slate-800">
                              {ch.protocol || '-'}
                            </span>
                            <span className="text-[10.5px] font-mono text-slate-500 tabular-nums">
                              {ch.signalPort ? `Port: ${ch.signalPort}` : '-'}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Main Stream cells */}
                      <td className={`border-r border-slate-100 text-[11px] text-slate-800 whitespace-nowrap tabular-nums ${isQuickEditing ? 'p-1.5 min-w-[140px]' : 'py-2.5 px-2.5'}`}>
                        {isQuickEditing ? (
                          <select
                            value={main.resolution}
                            onChange={(e) =>
                              updateQuickFieldImmediate(ch, (base) => ({
                                ...base,
                                resolution: e.target.value,
                                mainStream: { ...getMainStream(base), resolution: e.target.value },
                              }))
                            }
                            className="w-full px-1.5 py-1 text-[10.5px] bg-white border border-blue-300 rounded cursor-pointer"
                          >
                            {!MAIN_RESOLUTION_OPTIONS.includes(main.resolution) && (
                              <option value={main.resolution}>{main.resolution}</option>
                            )}
                            {MAIN_RESOLUTION_OPTIONS.map((res) => (
                              <option key={res} value={res}>
                                {res}
                              </option>
                            ))}
                          </select>
                        ) : (
                          main.resolution
                        )}
                      </td>
                      <td className={`border-r border-slate-100 text-right font-mono text-[11px] text-slate-800 tabular-nums whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[60px]' : 'py-2.5 px-2'}`}>
                        {isQuickEditing ? (
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={main.fps}
                            onChange={(e) =>
                              setQuickDraftField(ch, (base) => ({
                                ...base,
                                mainStream: {
                                  ...getMainStream(base),
                                  fps: Number(e.target.value),
                                },
                              }))
                            }
                            onBlur={() => commitQuickDraft(rowKey)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-14 px-1.5 py-1 text-right text-[11px] font-mono bg-white border border-blue-300 rounded"
                          />
                        ) : (
                          main.fps
                        )}
                      </td>
                      <td className={`border-r border-slate-100 text-right font-mono text-[11px] text-slate-900 font-medium tabular-nums whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[82px]' : 'py-2.5 px-2.5'}`}>
                        {isQuickEditing ? (
                          <div className="flex items-center justify-end gap-0.5">
                            <input
                              type="number"
                              min={0}
                              step={64}
                              value={main.bandwidthKbps}
                              onChange={(e) =>
                                setQuickDraftField(ch, (base) => ({
                                  ...base,
                                  mainStream: {
                                    ...getMainStream(base),
                                    bandwidthKbps: Number(e.target.value),
                                  },
                                }))
                              }
                              onBlur={() => commitQuickDraft(rowKey)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur();
                              }}
                              title="แบนด์วิดท์ Main Stream (Kbps)"
                              className="w-16 px-1.5 py-1 text-right text-[11px] font-mono bg-white border border-blue-300 rounded"
                            />
                          </div>
                        ) : (
                          formatBandwidthShort(main.bandwidthKbps)
                        )}
                      </td>
                      <td className={`border-r border-slate-100 text-center font-mono text-[11px] text-slate-700 whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[82px]' : 'py-2.5 px-2'}`}>
                        {isQuickEditing ? (
                          <select
                            value={main.compression}
                            onChange={(e) =>
                              updateQuickFieldImmediate(ch, (base) => ({
                                ...base,
                                mainStream: {
                                  ...getMainStream(base),
                                  compression: e.target.value,
                                },
                              }))
                            }
                            className="w-full px-1 py-1 text-[10.5px] font-mono bg-white border border-blue-300 rounded cursor-pointer"
                          >
                            {!COMPRESSION_OPTIONS.includes(main.compression) && (
                              <option value={main.compression}>{main.compression}</option>
                            )}
                            {COMPRESSION_OPTIONS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        ) : (
                          main.compression
                        )}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleAudioInline(effectiveCh, 'mainStream')}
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
                      <td className={`border-r border-slate-100 text-[11px] text-slate-700 whitespace-nowrap tabular-nums ${isQuickEditing ? 'p-1.5 min-w-[130px]' : 'py-2.5 px-2.5'}`}>
                        {isQuickEditing ? (
                          <select
                            value={sub.resolution}
                            onChange={(e) =>
                              updateQuickFieldImmediate(ch, (base) => ({
                                ...base,
                                subStream: { ...getSubStream(base), resolution: e.target.value },
                              }))
                            }
                            className="w-full px-1.5 py-1 text-[10.5px] bg-white border border-indigo-300 rounded cursor-pointer"
                          >
                            {!SUB_RESOLUTION_OPTIONS.includes(sub.resolution) && (
                              <option value={sub.resolution}>{sub.resolution}</option>
                            )}
                            {SUB_RESOLUTION_OPTIONS.map((res) => (
                              <option key={res} value={res}>
                                {res}
                              </option>
                            ))}
                          </select>
                        ) : (
                          sub.resolution
                        )}
                      </td>
                      <td className={`border-r border-slate-100 text-right font-mono text-[11px] text-slate-700 tabular-nums whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[60px]' : 'py-2.5 px-2'}`}>
                        {isQuickEditing ? (
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={sub.fps}
                            onChange={(e) =>
                              setQuickDraftField(ch, (base) => ({
                                ...base,
                                subStream: {
                                  ...getSubStream(base),
                                  fps: Number(e.target.value),
                                },
                              }))
                            }
                            onBlur={() => commitQuickDraft(rowKey)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-14 px-1.5 py-1 text-right text-[11px] font-mono bg-white border border-indigo-300 rounded"
                          />
                        ) : (
                          sub.fps
                        )}
                      </td>
                      <td className={`border-r border-slate-100 text-right font-mono text-[11px] text-slate-800 tabular-nums whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[82px]' : 'py-2.5 px-2.5'}`}>
                        {isQuickEditing ? (
                          <input
                            type="number"
                            min={0}
                            step={64}
                            value={sub.bandwidthKbps}
                            onChange={(e) =>
                              setQuickDraftField(ch, (base) => ({
                                ...base,
                                subStream: {
                                  ...getSubStream(base),
                                  bandwidthKbps: Number(e.target.value),
                                },
                              }))
                            }
                            onBlur={() => commitQuickDraft(rowKey)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            title="แบนด์วิดท์ Sub Stream (Kbps)"
                            className="w-16 px-1.5 py-1 text-right text-[11px] font-mono bg-white border border-indigo-300 rounded"
                          />
                        ) : (
                          formatBandwidthShort(sub.bandwidthKbps)
                        )}
                      </td>
                      <td className={`border-r border-slate-100 text-center font-mono text-[11px] text-slate-600 whitespace-nowrap ${isQuickEditing ? 'p-1.5 min-w-[82px]' : 'py-2.5 px-2'}`}>
                        {isQuickEditing ? (
                          <select
                            value={sub.compression}
                            onChange={(e) =>
                              updateQuickFieldImmediate(ch, (base) => ({
                                ...base,
                                subStream: {
                                  ...getSubStream(base),
                                  compression: e.target.value,
                                },
                              }))
                            }
                            className="w-full px-1 py-1 text-[10.5px] font-mono bg-white border border-indigo-300 rounded cursor-pointer"
                          >
                            {!COMPRESSION_OPTIONS.includes(sub.compression) && (
                              <option value={sub.compression}>{sub.compression}</option>
                            )}
                            {COMPRESSION_OPTIONS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        ) : (
                          sub.compression
                        )}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleAudioInline(effectiveCh, 'subStream')}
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
                      <td className={`border-r border-slate-100 text-center whitespace-nowrap text-[11px] font-medium ${isQuickEditing ? 'p-1.5 min-w-[105px]' : 'py-2.5 px-2.5'}`}>
                        {isQuickEditing ? (
                          <select
                            value={chStatus}
                            onChange={(e) =>
                              updateQuickFieldImmediate(ch, (base) => ({
                                ...base,
                                status: e.target.value as RecorderChannelDetail['status'],
                              }))
                            }
                            className="w-full px-1.5 py-1 text-[10.5px] bg-white border border-slate-300 rounded cursor-pointer"
                          >
                            <option value="Connected">เชื่อมต่อปกติ</option>
                            <option value="Disconnected">ขัดข้อง</option>
                            <option value="Not Used">ว่าง</option>
                          </select>
                        ) : (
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
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-2 px-2.5 text-center whitespace-nowrap">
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
                          <div className="inline-flex items-center gap-0.5">
                            {!isQuickEditAll && (
                              <button
                                type="button"
                                onClick={() => toggleRowQuickEdit(ch)}
                                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                  quickEditRowKeys.has(rowKey)
                                    ? 'bg-amber-500 text-white hover:bg-amber-600'
                                    : 'text-slate-500 hover:text-amber-700 hover:bg-amber-50'
                                }`}
                                title={
                                  quickEditRowKeys.has(rowKey)
                                    ? hasPendingDraft
                                      ? 'บันทึกและปิดแก้ไขด่วนช่องนี้'
                                      : 'ปิดแก้ไขด่วนช่องนี้'
                                    : 'แก้ไขด่วนช่องนี้ในตาราง'
                                }
                              >
                                {quickEditRowKeys.has(rowKey) ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Zap className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenCopyModal(ch)}
                              className="p-1.5 text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                              title={`คัดลอกการตั้งค่าจาก ${formatChannelCode(ch.channelNo)} ไปยัง CH อื่น`}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(effectiveCh)}
                              className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                              title="แก้ไขการตั้งค่ากล้อง (หน้าต่างเต็ม)"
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
                  <td colSpan={7} className="py-2 px-3 border-r border-slate-200">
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

          {/* Quick Load from Template */}
          {templates.length > 0 && (
            <div className="p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-900">
                <LayoutTemplate className="w-3.5 h-3.5 text-indigo-600" />
                <span>ดึงค่าจาก Template (Protocol / Port / Recording / Main & Sub Stream):</span>
              </div>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    handleApplyTemplateToForm(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="px-2.5 py-1 bg-white border border-indigo-300 rounded-md text-xs text-slate-800 cursor-pointer"
              >
                <option value="">-- เลือก Template เพื่อเติมค่าอัตโนมัติ --</option>
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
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

      {/* Selectable CCTV Sync Modal */}
      <Modal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        title={`เลือกกล้องที่จะซิงค์จากตาราง CCTV — ${recorder.recorderName}`}
        subtitle="ติ๊กเลือกเฉพาะกล้องที่ต้องการนำเข้ามายังเครื่องบันทึกนี้ พร้อมเลือกกำหนดหมายเลขช่องและ Template ได้ทันที"
        maxWidth="4xl"
      >
        <div className="space-y-4 text-xs text-slate-800">
          {/* Filters & Quick Selection */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setSyncFilterMode('MATCHING')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  syncFilterMode === 'MATCHING'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                เฉพาะเครื่อง {recorder.recorderName}
              </button>
              <button
                type="button"
                onClick={() => setSyncFilterMode('ALL')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  syncFilterMode === 'ALL'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                กล้องทั้งหมดในโครงการ ({syncSourceCctvs.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = new Set(syncSelectedIds);
                  syncVisibleCctvs.forEach((c) => next.add(c.id));
                  setSyncSelectedIds(next);
                }}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-semibold cursor-pointer"
              >
                เลือกทั้งหมดที่แสดง
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = new Set<string>();
                  syncVisibleCctvs.forEach((c) => {
                    if (!findExistingChannelForCctv(c)) next.add(c.id);
                  });
                  setSyncSelectedIds(next);
                }}
                className="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 rounded-md font-semibold cursor-pointer"
              >
                เฉพาะที่ยังไม่เคยซิงค์
              </button>
              <button
                type="button"
                onClick={() => setSyncSelectedIds(new Set())}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-md font-semibold cursor-pointer"
              >
                ล้างการเลือก
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={syncSearch}
              onChange={(e) => setSyncSearch(e.target.value)}
              placeholder="ค้นหาชื่อกล้อง, IP, จุดติดตั้ง, ยี่ห้อ, รุ่น, S/N..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          {/* Camera Checklist */}
          <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-slate-100">
            {syncVisibleCctvs.length === 0 ? (
              <div className="p-6 text-center text-slate-400">
                ไม่พบกล้องที่ตรงกับเงื่อนไข — ลองสลับไปดู “กล้องทั้งหมดในโครงการ”
              </div>
            ) : (
              syncVisibleCctvs.map((cam) => {
                const checked = syncSelectedIds.has(cam.id);
                const existing = findExistingChannelForCctv(cam);
                return (
                  <label
                    key={cam.id}
                    className={`flex items-start gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                      checked ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSyncCctvId(cam.id)}
                      className="mt-0.5 rounded accent-emerald-600 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{cam.cameraId}</span>
                        <span className="font-mono text-blue-700">{cam.ipAddress}</span>
                        <span className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-semibold text-slate-600">
                          {cam.nvrName || '-'} · CH{cam.nvrChannel}
                        </span>
                        {existing && (
                          <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-semibold">
                            มีอยู่แล้วที่ {formatChannelCode(existing.channelNo)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {[cam.cameraType, cam.resolution, cam.location ? `จุดติดตั้ง: ${cam.location}` : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          {/* Channel Numbering & Optional Template */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="space-y-2">
              <div className="font-bold text-slate-800">การกำหนดหมายเลขช่อง (Channel)</div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="syncChannelMode"
                  checked={syncChannelMode === 'FROM_CCTV'}
                  onChange={() => setSyncChannelMode('FROM_CCTV')}
                  className="accent-emerald-600"
                />
                <span>ใช้หมายเลขช่องตามตาราง CCTV (ทับช่องเดิมหากตรงกัน)</span>
              </label>
              <label className="flex flex-wrap items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="syncChannelMode"
                  checked={syncChannelMode === 'APPEND'}
                  onChange={() => setSyncChannelMode('APPEND')}
                  className="accent-emerald-600"
                />
                <span>รันช่องใหม่ต่อเนื่องเริ่มตั้งแต่ CH</span>
                <input
                  type="number"
                  min={1}
                  max={256}
                  disabled={syncChannelMode !== 'APPEND'}
                  value={syncStartChannel}
                  onChange={(e) => setSyncStartChannel(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 px-2 py-0.5 bg-white border border-slate-300 rounded font-mono text-xs disabled:bg-slate-100"
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <LayoutTemplate className="w-3.5 h-3.5 text-indigo-600" />
                <span>ใช้ Template ตั้งค่ากล้องพร้อมตอนซิงค์ (ไม่บังคับ)</span>
              </div>
              <select
                value={syncTemplateId}
                onChange={(e) => setSyncTemplateId(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs cursor-pointer"
              >
                <option value="">-- ไม่ใช้ Template (ใช้ค่าเดิม / ค่าจากตาราง CCTV) --</option>
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({tpl.protocol || '-'}:{tpl.signalPort || '-'} · {tpl.mainStream.resolution})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-600">
              เลือกทั้งหมด <strong className="font-mono text-emerald-700">{syncSelectedIds.size}</strong> กล้อง
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSyncModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmSyncFromCctv}
                disabled={syncSelectedIds.size === 0}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>ซิงค์กล้องที่เลือก ({syncSelectedIds.size} ตัว)</span>
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Camera Templates Manager Modal */}
      <Modal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        title="จัดการ Template การตั้งค่ากล้อง"
        subtitle="สร้าง แก้ไข หรือลบ Template เพื่อนำไปตั้งค่า Protocol, Port, รูปแบบบันทึก และ Main/Sub Stream กับกล้องหลายตัวพร้อมกัน"
        maxWidth="4xl"
      >
        <div className="space-y-5 text-xs text-slate-800">
          {/* Saved Templates List */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900">
                รายการ Template ที่บันทึกไว้ ({templates.length})
              </span>
              <button
                type="button"
                onClick={handleResetTemplates}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
              >
                คืนค่า Template เริ่มต้น
              </button>
            </div>

            {templates.length === 0 ? (
              <div className="p-4 text-center text-slate-400 border border-dashed border-slate-300 rounded-xl">
                ยังไม่มี Template — สร้าง Template ใหม่ด้านล่างได้เลย
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className={`p-3 rounded-xl border transition-colors ${
                      editingTemplateId === tpl.id
                        ? 'bg-indigo-50/70 border-indigo-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{tpl.name}</div>
                        {tpl.description && (
                          <div className="text-[10.5px] text-slate-500 truncate">{tpl.description}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditTemplate(tpl)}
                          className="p-1 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded cursor-pointer"
                          title="แก้ไข Template"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteTemplateId === tpl.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteTemplate(tpl.id)}
                              className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              ลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTemplateId(null)}
                              className="px-1 py-0.5 text-slate-500 text-[10px] cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTemplateId(tpl.id)}
                            className="p-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                            title="ลบ Template"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1 text-[10.5px] font-mono text-slate-600">
                      <div>
                        <span className="font-bold text-slate-700">{tpl.protocol || '-'}</span>
                        {tpl.signalPort ? ` : ${tpl.signalPort}` : ''} · {tpl.recordingMode || '24/7 Continuous'}
                      </div>
                      <div className="text-blue-800">
                        Main: {tpl.mainStream.resolution} · {tpl.mainStream.fps}FPS · {tpl.mainStream.bandwidthKbps}Kbps · {tpl.mainStream.compression}
                      </div>
                      <div className="text-indigo-800">
                        Sub: {tpl.subStream.resolution} · {tpl.subStream.fps}FPS · {tpl.subStream.bandwidthKbps}Kbps · {tpl.subStream.compression}
                      </div>
                    </div>

                    {selectedKeys.size > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          handleApplyTemplateToSelected(tpl.id);
                          setIsTemplateModalOpen(false);
                        }}
                        className="mt-2 w-full py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        นำไปใช้กับกล้องที่เลือก ({selectedKeys.size} ตัว)
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Create / Edit Template Form */}
          <form
            onSubmit={handleSaveTemplate}
            className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">
                {editingTemplateId ? 'แก้ไข Template' : 'สร้าง Template ใหม่'}
              </span>
              {editingTemplateId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTemplateId(null);
                    setTemplateForm({
                      id: '',
                      name: '',
                      description: '',
                      protocol: protocolOptions[0] || 'ONVIF',
                      signalPort: signalPortOptions[0] || '8000',
                      recordingMode: '24/7 Continuous',
                      mainStream: { ...DEFAULT_MAIN_STREAM },
                      subStream: { ...DEFAULT_SUB_STREAM },
                    });
                  }}
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  สลับเป็นสร้างใหม่
                </button>
              )}
            </div>

            {templateError && (
              <div className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-semibold">
                {templateError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  ชื่อ Template <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น กล้อง Dome 4K ภายนอก"
                  value={templateForm.name}
                  onChange={(e) => {
                    setTemplateForm((p) => ({ ...p, name: e.target.value }));
                    if (templateError) setTemplateError('');
                  }}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  คำอธิบายสั้น (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  placeholder="เช่น ใช้สำหรับกล้อง Hikvision รอบอาคาร"
                  value={templateForm.description || ''}
                  onChange={(e) => setTemplateForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Protocol</label>
                <select
                  value={templateForm.protocol || ''}
                  onChange={(e) => setTemplateForm((p) => ({ ...p, protocol: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono cursor-pointer"
                >
                  <option value="">-- ไม่ระบุ --</option>
                  {protocolOptions.map((proto) => (
                    <option key={proto} value={proto}>
                      {proto}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Port สัญญาณ</label>
                <select
                  value={templateForm.signalPort || ''}
                  onChange={(e) => setTemplateForm((p) => ({ ...p, signalPort: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono cursor-pointer"
                >
                  <option value="">-- ไม่ระบุ --</option>
                  {signalPortOptions.map((port) => (
                    <option key={port} value={port}>
                      {port}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">รูปแบบการบันทึก</label>
                <select
                  value={templateForm.recordingMode || '24/7 Continuous'}
                  onChange={(e) => setTemplateForm((p) => ({ ...p, recordingMode: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg cursor-pointer"
                >
                  {RECORDING_MODE_OPTIONS.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Main Stream */}
              <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-lg space-y-2">
                <div className="font-bold text-blue-900">Main Stream</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">ขนาดภาพ</label>
                    <select
                      value={templateForm.mainStream.resolution}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          mainStream: { ...p.mainStream, resolution: e.target.value },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                    >
                      {MAIN_RESOLUTION_OPTIONS.map((res) => (
                        <option key={res} value={res}>{res}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">FPS</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={templateForm.mainStream.fps}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          mainStream: { ...p.mainStream, fps: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">Kbps</label>
                    <input
                      type="number"
                      min={0}
                      step={64}
                      value={templateForm.mainStream.bandwidthKbps}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          mainStream: { ...p.mainStream, bandwidthKbps: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">การบีบอัด</label>
                    <select
                      value={templateForm.mainStream.compression}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          mainStream: { ...p.mainStream, compression: e.target.value },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px]"
                    >
                      {COMPRESSION_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">บันทึกเสียง</label>
                    <select
                      value={templateForm.mainStream.audioRecording ? 'yes' : 'no'}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          mainStream: { ...p.mainStream, audioRecording: e.target.value === 'yes' },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                    >
                      <option value="no">ไม่มี</option>
                      <option value="yes">มีบันทึกเสียง</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Sub Stream */}
              <div className="p-3 bg-indigo-50/50 border border-indigo-200 rounded-lg space-y-2">
                <div className="font-bold text-indigo-900">Sub Stream</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">ขนาดภาพ</label>
                    <select
                      value={templateForm.subStream.resolution}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          subStream: { ...p.subStream, resolution: e.target.value },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                    >
                      {SUB_RESOLUTION_OPTIONS.map((res) => (
                        <option key={res} value={res}>{res}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">FPS</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={templateForm.subStream.fps}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          subStream: { ...p.subStream, fps: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">Kbps</label>
                    <input
                      type="number"
                      min={0}
                      step={64}
                      value={templateForm.subStream.bandwidthKbps}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          subStream: { ...p.subStream, bandwidthKbps: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">การบีบอัด</label>
                    <select
                      value={templateForm.subStream.compression}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          subStream: { ...p.subStream, compression: e.target.value },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px]"
                    >
                      {COMPRESSION_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-medium text-slate-700 mb-0.5">บันทึกเสียง</label>
                    <select
                      value={templateForm.subStream.audioRecording ? 'yes' : 'no'}
                      onChange={(e) =>
                        setTemplateForm((p) => ({
                          ...p,
                          subStream: { ...p.subStream, audioRecording: e.target.value === 'yes' },
                        }))
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                    >
                      <option value="no">ไม่มี</option>
                      <option value="yes">มีบันทึกเสียง</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsTemplateModalOpen(false)}
                className="px-4 py-1.5 text-slate-600 hover:bg-slate-200 rounded-lg font-medium cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>{editingTemplateId ? 'อัปเดต Template' : 'บันทึก Template ใหม่'}</span>
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Copy Settings to Multiple Other Channels Modal */}
      <Modal
        isOpen={Boolean(copySourceChannel)}
        onClose={() => setCopySourceKey(null)}
        title={
          copySourceChannel
            ? `คัดลอกการตั้งค่าจาก ${formatChannelCode(copySourceChannel.channelNo)} (${getCameraOnlyName(copySourceChannel.channelName)})`
            : 'คัดลอกการตั้งค่าไปยัง CH อื่น'
        }
        subtitle="เลือกหัวข้อการตั้งค่าและช่องสัญญาณ (CH) ปลายทางที่ต้องการนำไปวางพร้อมกัน — ระบบจะไม่ทับหมายเลขช่อง ชื่อกล้อง และ IP Address"
        maxWidth="3xl"
      >
        {copySourceChannel && (() => {
          const srcMain = getMainStream(copySourceChannel);
          const srcSub = getSubStream(copySourceChannel);
          const allCandidatesSelected =
            copyCandidateChannels.length > 0 &&
            copyCandidateChannels.every((c) => copyTargetKeys.has(getChannelKey(c)));
          return (
            <div className="space-y-4 text-xs text-slate-800">
              {/* Source Channel Summary */}
              <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-indigo-900">
                    <Copy className="w-3.5 h-3.5 text-indigo-600" />
                    <span>ค่าต้นทางจาก {formatChannelCode(copySourceChannel.channelNo)}</span>
                    <span className="font-mono text-indigo-700">
                      {copySourceChannel.cameraIp || '-'}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-indigo-800">
                    {copySourceChannel.protocol || '-'}
                    {copySourceChannel.signalPort ? ` : Port ${copySourceChannel.signalPort}` : ''} ·{' '}
                    {copySourceChannel.recordingMode || '24/7 Continuous'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono">
                  <div className="px-2 py-1 bg-white/80 border border-blue-100 rounded text-blue-900">
                    <strong>Main:</strong> {srcMain.resolution} · {srcMain.fps} FPS ·{' '}
                    {formatBandwidthShort(srcMain.bandwidthKbps)} · {srcMain.compression} · เสียง:{' '}
                    {formatAudioLabel(srcMain.audioRecording)}
                  </div>
                  <div className="px-2 py-1 bg-white/80 border border-indigo-100 rounded text-indigo-900">
                    <strong>Sub:</strong> {srcSub.resolution} · {srcSub.fps} FPS ·{' '}
                    {formatBandwidthShort(srcSub.bandwidthKbps)} · {srcSub.compression} · เสียง:{' '}
                    {formatAudioLabel(srcSub.audioRecording)}
                  </div>
                </div>
              </div>

              {/* Scope Checkboxes */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="font-bold text-slate-800">เลือกหัวข้อที่จะคัดลอก:</div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyScope.connection}
                      onChange={(e) => setCopyScope((p) => ({ ...p, connection: e.target.checked }))}
                      className="rounded accent-indigo-600"
                    />
                    <span>Protocol / Port</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyScope.recordingMode}
                      onChange={(e) => setCopyScope((p) => ({ ...p, recordingMode: e.target.checked }))}
                      className="rounded accent-indigo-600"
                    />
                    <span>รูปแบบการบันทึก</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyScope.mainStream}
                      onChange={(e) => setCopyScope((p) => ({ ...p, mainStream: e.target.checked }))}
                      className="rounded accent-indigo-600"
                    />
                    <span>Main Stream</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyScope.subStream}
                      onChange={(e) => setCopyScope((p) => ({ ...p, subStream: e.target.checked }))}
                      className="rounded accent-indigo-600"
                    />
                    <span>Sub Stream</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyScope.status}
                      onChange={(e) => setCopyScope((p) => ({ ...p, status: e.target.checked }))}
                      className="rounded accent-indigo-600"
                    />
                    <span>สถานะเชื่อมต่อ</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyScope.notes}
                      onChange={(e) => setCopyScope((p) => ({ ...p, notes: e.target.checked }))}
                      className="rounded accent-indigo-600"
                    />
                    <span>หมายเหตุ</span>
                  </label>
                </div>
              </div>

              {/* Search, Range & Quick Select */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2 text-slate-400" />
                  <input
                    type="text"
                    value={copySearch}
                    onChange={(e) => setCopySearch(e.target.value)}
                    placeholder="ค้นหา CH, ชื่อกล้อง, IP..."
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px]">
                    <span className="text-slate-600 font-medium">ช่วง CH</span>
                    <input
                      type="number"
                      min={1}
                      value={copyRangeStart}
                      onChange={(e) => setCopyRangeStart(e.target.value)}
                      className="w-12 px-1 py-0.5 bg-white border border-slate-300 rounded font-mono text-center"
                    />
                    <span className="text-slate-400">–</span>
                    <input
                      type="number"
                      min={1}
                      value={copyRangeEnd}
                      onChange={(e) => setCopyRangeEnd(e.target.value)}
                      className="w-12 px-1 py-0.5 bg-white border border-slate-300 rounded font-mono text-center"
                    />
                    <button
                      type="button"
                      onClick={handleSelectCopyRange}
                      className="px-2 py-0.5 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded font-semibold cursor-pointer"
                    >
                      เลือกช่วง
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = new Set(copyTargetKeys);
                      if (allCandidatesSelected) {
                        copyCandidateChannels.forEach((c) => next.delete(getChannelKey(c)));
                      } else {
                        copyCandidateChannels.forEach((c) => next.add(getChannelKey(c)));
                      }
                      setCopyTargetKeys(next);
                    }}
                    className="px-2.5 py-1.5 bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-lg font-semibold cursor-pointer"
                  >
                    {allCandidatesSelected ? 'ยกเลิกที่แสดง' : 'เลือกทั้งหมด'}
                  </button>

                  {copyTargetKeys.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setCopyTargetKeys(new Set())}
                      className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg font-medium cursor-pointer"
                    >
                      ล้าง
                    </button>
                  )}
                </div>
              </div>

              {/* Target Channels Checklist */}
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-slate-100">
                {copyCandidateChannels.length === 0 ? (
                  <div className="p-6 text-center text-slate-400">
                    {channels.length <= 1
                      ? 'ยังไม่มีช่องกล้องอื่นในเครื่องบันทึกนี้สำหรับคัดลอก'
                      : 'ไม่พบช่องกล้องที่ตรงกับคำค้นหา'}
                  </div>
                ) : (
                  copyCandidateChannels.map((target) => {
                    const tKey = getChannelKey(target);
                    const checked = copyTargetKeys.has(tKey);
                    const tMain = getMainStream(target);
                    return (
                      <label
                        key={tKey}
                        className={`flex items-center gap-3 px-3.5 py-2 cursor-pointer transition-colors ${
                          checked ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCopyTargetKey(tKey)}
                          className="rounded accent-indigo-600 cursor-pointer"
                        />
                        <span className="font-mono font-bold text-blue-800 w-12 shrink-0">
                          {formatChannelCode(target.channelNo)}
                        </span>
                        <span className="font-semibold text-slate-900 min-w-[110px] truncate">
                          {getCameraOnlyName(target.channelName)}
                        </span>
                        <span className="font-mono text-[11px] text-slate-600 shrink-0">
                          {target.cameraIp || '-'}
                        </span>
                        <span className="ml-auto text-[10.5px] font-mono text-slate-400 truncate hidden sm:inline">
                          {target.protocol || '-'}:{target.signalPort || '-'} · {tMain.resolution} · {tMain.fps}FPS
                        </span>
                      </label>
                    );
                  })
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <span className="text-xs font-semibold text-slate-600">
                  เลือกปลายทาง{' '}
                  <strong className="font-mono text-indigo-700">{copyTargetKeys.size}</strong> ช่อง
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCopySourceKey(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCopyToChannels}
                    disabled={copyTargetKeys.size === 0}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>คัดลอกไปยัง {copyTargetKeys.size} ช่องที่เลือก</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Standalone Camera Config PDF Export */}
      {(() => {
        const rf = reportFields;
        const pdfColumns: ColumnDef<RecorderChannelDetail>[] = [];
        if (rf.channelNo) {
          pdfColumns.push({
            header: 'ช่อง',
            accessor: (ch) => formatChannelCode(ch.channelNo),
            className: 'font-mono font-bold text-blue-900 whitespace-nowrap',
          });
        }
        if (rf.channelName) {
          pdfColumns.push({
            header: 'ชื่อกล้อง',
            accessor: (ch) => getCameraOnlyName(ch.channelName),
            className: 'font-bold text-slate-900 whitespace-nowrap',
          });
        }
        if (rf.cameraIp || rf.recordingMode) {
          pdfColumns.push({
            header:
              rf.cameraIp && rf.recordingMode
                ? 'IP Address / บันทึก'
                : rf.cameraIp
                ? 'IP Address'
                : 'รูปแบบการบันทึก',
            accessor: (ch) => (
              <div className="text-[10px]">
                {rf.cameraIp && (
                  <div className="font-mono font-semibold text-slate-800">
                    {ch.cameraIp || '-'}
                  </div>
                )}
                {rf.recordingMode && (
                  <div className="text-slate-500">{ch.recordingMode || '-'}</div>
                )}
              </div>
            ),
          });
        }
        if (rf.protocol || rf.signalPort) {
          pdfColumns.push({
            header:
              rf.protocol && rf.signalPort
                ? 'Protocol / Port'
                : rf.protocol
                ? 'Protocol'
                : 'Port สัญญาณ',
            accessor: (ch) => (
              <div className="text-[10px] font-mono text-center">
                {rf.protocol && (
                  <div className="font-bold text-slate-900">{ch.protocol || '-'}</div>
                )}
                {rf.signalPort && (
                  <div className="text-slate-600">
                    {ch.signalPort ? (rf.protocol ? `Port: ${ch.signalPort}` : ch.signalPort) : '-'}
                  </div>
                )}
              </div>
            ),
          });
        }
        if (
          rf.mainResolution ||
          rf.mainFps ||
          rf.mainBandwidth ||
          rf.mainCompression ||
          rf.mainAudio
        ) {
          const mainHeaderParts = [
            rf.mainResolution ? 'ขนาดภาพ' : '',
            rf.mainFps ? 'FPS' : '',
            rf.mainBandwidth ? 'แบนด์วิดท์' : '',
            rf.mainCompression ? 'การบีบอัด' : '',
            rf.mainAudio ? 'เสียง' : '',
          ].filter(Boolean);
          pdfColumns.push({
            header: `Main Stream (${mainHeaderParts.join(' / ')})`,
            accessor: (ch) => {
              const m = getMainStream(ch);
              const detailParts: React.ReactNode[] = [];
              if (rf.mainFps) detailParts.push(<span key="fps">{m.fps} FPS</span>);
              if (rf.mainBandwidth)
                detailParts.push(<span key="bw">{formatBandwidthShort(m.bandwidthKbps)}</span>);
              if (rf.mainCompression)
                detailParts.push(<span key="cmp">{m.compression}</span>);
              if (rf.mainAudio) {
                detailParts.push(
                  <span key="aud">
                    เสียง:{' '}
                    <span
                      className={
                        m.audioRecording ? 'font-bold text-emerald-800' : 'text-slate-600'
                      }
                    >
                      {formatAudioLabel(m.audioRecording)}
                    </span>
                  </span>
                );
              }
              return (
                <div className="text-[10px] leading-snug tabular-nums">
                  {rf.mainResolution && (
                    <div className="font-semibold text-slate-900">{m.resolution}</div>
                  )}
                  {detailParts.length > 0 && (
                    <div className="flex flex-wrap gap-x-1">
                      {detailParts.map((part, i) => (
                        <React.Fragment key={i}>
                          {i > 0 && <span className="text-slate-400">·</span>}
                          {part}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              );
            },
          });
        }
        if (
          rf.subResolution ||
          rf.subFps ||
          rf.subBandwidth ||
          rf.subCompression ||
          rf.subAudio
        ) {
          const subHeaderParts = [
            rf.subResolution ? 'ขนาดภาพ' : '',
            rf.subFps ? 'FPS' : '',
            rf.subBandwidth ? 'แบนด์วิดท์' : '',
            rf.subCompression ? 'การบีบอัด' : '',
            rf.subAudio ? 'เสียง' : '',
          ].filter(Boolean);
          pdfColumns.push({
            header: `Sub Stream (${subHeaderParts.join(' / ')})`,
            accessor: (ch) => {
              const s = getSubStream(ch);
              const detailParts: React.ReactNode[] = [];
              if (rf.subFps) detailParts.push(<span key="fps">{s.fps} FPS</span>);
              if (rf.subBandwidth)
                detailParts.push(<span key="bw">{formatBandwidthShort(s.bandwidthKbps)}</span>);
              if (rf.subCompression)
                detailParts.push(<span key="cmp">{s.compression}</span>);
              if (rf.subAudio) {
                detailParts.push(
                  <span key="aud">
                    เสียง:{' '}
                    <span
                      className={
                        s.audioRecording ? 'font-bold text-emerald-800' : 'text-slate-600'
                      }
                    >
                      {formatAudioLabel(s.audioRecording)}
                    </span>
                  </span>
                );
              }
              return (
                <div className="text-[10px] leading-snug tabular-nums">
                  {rf.subResolution && (
                    <div className="font-semibold text-slate-900">{s.resolution}</div>
                  )}
                  {detailParts.length > 0 && (
                    <div className="flex flex-wrap gap-x-1">
                      {detailParts.map((part, i) => (
                        <React.Fragment key={i}>
                          {i > 0 && <span className="text-slate-400">·</span>}
                          {part}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              );
            },
          });
        }
        if (rf.status || rf.notes) {
          pdfColumns.push({
            header:
              rf.status && rf.notes
                ? 'สถานะ / หมายเหตุ'
                : rf.status
                ? 'สถานะ'
                : 'หมายเหตุ',
            accessor: (ch) => (
              <div className="text-[10px]">
                {rf.status && <div className="font-bold">{ch.status || 'Connected'}</div>}
                {rf.notes && <div className="text-slate-600">{ch.notes || '-'}</div>}
              </div>
            ),
          });
        }

        const pdfFieldSelector = (
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900">
                เลือกข้อมูลที่จะแสดงในรายงาน PDF ({countSelectedRecorderCameraReportFields(rf)}/
                {RECORDER_CAMERA_REPORT_FIELD_OPTIONS.length}):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateReportFields({ ...ALL_RECORDER_CAMERA_REPORT_FIELDS })}
                  className="px-2 py-0.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded text-[11px] font-semibold cursor-pointer"
                >
                  เลือกทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={() => updateReportFields({ ...MAIN_ONLY_RECORDER_CAMERA_REPORT_FIELDS })}
                  className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded text-[11px] font-semibold cursor-pointer"
                >
                  เฉพาะ Main Stream
                </button>
                <button
                  type="button"
                  onClick={() => updateReportFields({ ...DEFAULT_RECORDER_CAMERA_REPORT_FIELDS })}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded text-[11px] font-semibold cursor-pointer"
                >
                  ค่าเริ่มต้น
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {RECORDER_CAMERA_REPORT_FIELD_OPTIONS.map((opt) => (
                <label
                  key={opt.key}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] cursor-pointer select-none ${
                    rf[opt.key]
                      ? opt.group === 'main'
                        ? 'bg-blue-50 border-blue-300 text-blue-900'
                        : opt.group === 'sub'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                        : opt.group === 'other'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-purple-50 border-purple-300 text-purple-900'
                      : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={rf[opt.key]}
                    onChange={() => toggleReportField(opt.key)}
                    className="rounded accent-purple-600 cursor-pointer"
                  />
                  <span>
                    {opt.group === 'main'
                      ? `Main: ${opt.label}`
                      : opt.group === 'sub'
                      ? `Sub: ${opt.label}`
                      : opt.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        );

        return (
          <TablePdfExportModal<RecorderChannelDetail>
            isOpen={isPdfModalOpen}
            onClose={() => setIsPdfModalOpen(false)}
            title={`ตารางการตั้งค่ากล้อง (Main / Sub Stream) — ${recorder.recorderName}`}
            subtitle={`เครื่องบันทึก: ${recorder.brand} ${recorder.model} · IP: ${recorder.ipAddress}:${recorder.webPort} · User: ${recorder.username || '-'} · Pass: ${recorder.password || '-'} · ตำแหน่ง: ${recorder.location} · แบนด์วิดท์รวม: ${bandwidthSummary.totalMbps} Mbps`}
            projectId={projectId}
            data={filteredChannels}
            toolbarExtra={pdfFieldSelector}
            summaryStats={{
              total: filteredChannels.length,
              passed: filteredChannels.filter((c) => (c.status || 'Connected') === 'Connected').length,
              pending: filteredChannels.filter((c) => c.status === 'Not Used').length,
              failed: filteredChannels.filter((c) => c.status === 'Disconnected').length,
            }}
            columns={pdfColumns}
          />
        );
      })()}
    </div>
  );
};

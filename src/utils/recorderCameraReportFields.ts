export type RecorderCameraReportFieldKey =
  | 'channelNo'
  | 'channelName'
  | 'cameraIp'
  | 'recordingMode'
  | 'protocol'
  | 'signalPort'
  | 'mainResolution'
  | 'mainFps'
  | 'mainBandwidth'
  | 'mainCompression'
  | 'mainAudio'
  | 'subResolution'
  | 'subFps'
  | 'subBandwidth'
  | 'subCompression'
  | 'subAudio'
  | 'status'
  | 'notes';

export type RecorderCameraReportFields = Record<RecorderCameraReportFieldKey, boolean>;

export interface RecorderCameraReportFieldOption {
  key: RecorderCameraReportFieldKey;
  label: string;
  group: 'basic' | 'main' | 'sub' | 'other';
}

export const RECORDER_CAMERA_REPORT_FIELD_OPTIONS: RecorderCameraReportFieldOption[] = [
  { key: 'channelNo', label: 'ช่อง (CH)', group: 'basic' },
  { key: 'channelName', label: 'ชื่อกล้อง', group: 'basic' },
  { key: 'cameraIp', label: 'IP Address', group: 'basic' },
  { key: 'recordingMode', label: 'รูปแบบการบันทึก', group: 'basic' },
  { key: 'protocol', label: 'Protocol', group: 'basic' },
  { key: 'signalPort', label: 'Port สัญญาณ', group: 'basic' },
  { key: 'mainResolution', label: 'ขนาดภาพ', group: 'main' },
  { key: 'mainFps', label: 'FPS', group: 'main' },
  { key: 'mainBandwidth', label: 'แบนด์วิดท์', group: 'main' },
  { key: 'mainCompression', label: 'การบีบอัด', group: 'main' },
  { key: 'mainAudio', label: 'บันทึกเสียง', group: 'main' },
  { key: 'subResolution', label: 'ขนาดภาพ', group: 'sub' },
  { key: 'subFps', label: 'FPS', group: 'sub' },
  { key: 'subBandwidth', label: 'แบนด์วิดท์', group: 'sub' },
  { key: 'subCompression', label: 'การบีบอัด', group: 'sub' },
  { key: 'subAudio', label: 'บันทึกเสียง', group: 'sub' },
  { key: 'status', label: 'สถานะเชื่อมต่อ', group: 'other' },
  { key: 'notes', label: 'หมายเหตุ', group: 'other' },
];

export const DEFAULT_RECORDER_CAMERA_REPORT_FIELDS: RecorderCameraReportFields = {
  channelNo: true,
  channelName: true,
  cameraIp: true,
  recordingMode: true,
  protocol: true,
  signalPort: true,
  mainResolution: true,
  mainFps: true,
  mainBandwidth: true,
  mainCompression: true,
  mainAudio: true,
  subResolution: true,
  subFps: true,
  subBandwidth: true,
  subCompression: true,
  subAudio: true,
  status: true,
  notes: false,
};

export const ALL_RECORDER_CAMERA_REPORT_FIELDS: RecorderCameraReportFields = {
  channelNo: true,
  channelName: true,
  cameraIp: true,
  recordingMode: true,
  protocol: true,
  signalPort: true,
  mainResolution: true,
  mainFps: true,
  mainBandwidth: true,
  mainCompression: true,
  mainAudio: true,
  subResolution: true,
  subFps: true,
  subBandwidth: true,
  subCompression: true,
  subAudio: true,
  status: true,
  notes: true,
};

export const MAIN_ONLY_RECORDER_CAMERA_REPORT_FIELDS: RecorderCameraReportFields = {
  channelNo: true,
  channelName: true,
  cameraIp: true,
  recordingMode: true,
  protocol: true,
  signalPort: true,
  mainResolution: true,
  mainFps: true,
  mainBandwidth: true,
  mainCompression: true,
  mainAudio: true,
  subResolution: false,
  subFps: false,
  subBandwidth: false,
  subCompression: false,
  subAudio: false,
  status: true,
  notes: false,
};

const STORAGE_KEY = 'commissioning_recorder_camera_report_fields_v1';

export function loadRecorderCameraReportFields(): RecorderCameraReportFields {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDER_CAMERA_REPORT_FIELDS };
    const parsed = JSON.parse(raw) as Partial<RecorderCameraReportFields>;
    return {
      ...DEFAULT_RECORDER_CAMERA_REPORT_FIELDS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_RECORDER_CAMERA_REPORT_FIELDS };
  }
}

export function saveRecorderCameraReportFields(fields: RecorderCameraReportFields): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fields));
  } catch {
    // Ignore storage quota errors
  }
}

export function countSelectedRecorderCameraReportFields(fields: RecorderCameraReportFields): number {
  return RECORDER_CAMERA_REPORT_FIELD_OPTIONS.filter((opt) => fields[opt.key]).length;
}

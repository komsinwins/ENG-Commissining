export type CctvReportFieldKey =
  | 'cameraId'
  | 'brand'
  | 'model'
  | 'serialNumber'
  | 'cameraDetails'
  | 'location'
  | 'ipAddress'
  | 'subnetMask'
  | 'gateway'
  | 'macAddress'
  | 'firmware'
  | 'ports'
  | 'resolution'
  | 'nvr'
  | 'credentials'
  | 'status'
  | 'notes'
  | 'installationImage'
  | 'viewAngleImage';

export type CctvReportFields = Record<CctvReportFieldKey, boolean>;

export interface CctvReportFieldOption {
  key: CctvReportFieldKey;
  label: string;
  group: 'table' | 'photo';
}

export const CCTV_REPORT_FIELD_OPTIONS: CctvReportFieldOption[] = [
  { key: 'cameraId', label: 'ชื่อกล้อง / ประเภทกล้อง', group: 'table' },
  { key: 'brand', label: 'ยี่ห้อ', group: 'table' },
  { key: 'model', label: 'รุ่น', group: 'table' },
  { key: 'serialNumber', label: 'ซีเรียลนัมเบอร์', group: 'table' },
  { key: 'cameraDetails', label: 'รายละเอียดกล้อง', group: 'table' },
  { key: 'location', label: 'จุดติดตั้ง', group: 'table' },
  { key: 'ipAddress', label: 'IP Address', group: 'table' },
  { key: 'subnetMask', label: 'Subnet Mask', group: 'table' },
  { key: 'gateway', label: 'Gateway', group: 'table' },
  { key: 'macAddress', label: 'MAC Address', group: 'table' },
  { key: 'firmware', label: 'Firmware', group: 'table' },
  { key: 'ports', label: 'HTTP / RTSP Port', group: 'table' },
  { key: 'resolution', label: 'ความละเอียด', group: 'table' },
  { key: 'nvr', label: 'NVR / Channel', group: 'table' },
  { key: 'credentials', label: 'Username / Password', group: 'table' },
  { key: 'status', label: 'สถานะ', group: 'table' },
  { key: 'notes', label: 'หมายเหตุ', group: 'table' },
  { key: 'installationImage', label: 'ภาพจุดติดตั้ง', group: 'photo' },
  { key: 'viewAngleImage', label: 'ภาพมุมภาพ', group: 'photo' },
];

export const DEFAULT_CCTV_REPORT_FIELDS: CctvReportFields = {
  cameraId: true,
  brand: true,
  model: true,
  serialNumber: true,
  cameraDetails: true,
  location: true,
  ipAddress: true,
  subnetMask: true,
  gateway: true,
  macAddress: true,
  firmware: true,
  ports: false,
  resolution: true,
  nvr: false,
  credentials: false,
  status: true,
  notes: false,
  installationImage: true,
  viewAngleImage: true,
};

export const ALL_CCTV_REPORT_FIELDS: CctvReportFields = {
  cameraId: true,
  brand: true,
  model: true,
  serialNumber: true,
  cameraDetails: true,
  location: true,
  ipAddress: true,
  subnetMask: true,
  gateway: true,
  macAddress: true,
  firmware: true,
  ports: true,
  resolution: true,
  nvr: true,
  credentials: true,
  status: true,
  notes: true,
  installationImage: true,
  viewAngleImage: true,
};

const STORAGE_KEY = 'commissioning_cctv_report_fields_v1';

export function loadCctvReportFields(): CctvReportFields {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CCTV_REPORT_FIELDS };
    const parsed = JSON.parse(raw) as Partial<CctvReportFields>;
    return {
      ...DEFAULT_CCTV_REPORT_FIELDS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_CCTV_REPORT_FIELDS };
  }
}

export function saveCctvReportFields(fields: CctvReportFields): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fields));
  } catch {
    // Ignore storage quota errors
  }
}

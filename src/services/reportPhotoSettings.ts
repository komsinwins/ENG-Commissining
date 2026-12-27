import { Equipment } from '../types';

export type EquipmentPhotoFieldKey =
  | 'itemNumber'
  | 'serialNumber'
  | 'assetNumber'
  | 'deviceType'
  | 'brand'
  | 'model'
  | 'installationArea'
  | 'location'
  | 'details'
  | 'systemType';

export type EquipmentPhotoFieldsConfig = Record<EquipmentPhotoFieldKey, boolean>;

export interface EquipmentPhotoReportConfig {
  showBeforePhoto: boolean;
  showAfterPhoto: boolean;
  fields: EquipmentPhotoFieldsConfig;
}

export interface EquipmentPhotoFieldOption {
  key: EquipmentPhotoFieldKey;
  label: string;
  shortLabel: string;
  hint?: string;
}

export const EQUIPMENT_PHOTO_FIELD_OPTIONS: EquipmentPhotoFieldOption[] = [
  { key: 'itemNumber', label: 'ลำดับที่ (#)', shortLabel: 'ลำดับ #' },
  { key: 'serialNumber', label: 'ซีเรียลนัมเบอร์ (S/N)', shortLabel: 'ซีเรียล (S/N)' },
  {
    key: 'assetNumber',
    label: 'หมายเลขครุภัณฑ์',
    shortLabel: 'เลขครุภัณฑ์',
    hint: 'แสดงเมื่อมีข้อมูล',
  },
  { key: 'deviceType', label: 'ประเภทอุปกรณ์', shortLabel: 'ประเภทอุปกรณ์' },
  { key: 'brand', label: 'ยี่ห้ออุปกรณ์', shortLabel: 'ยี่ห้อ' },
  { key: 'model', label: 'รุ่นอุปกรณ์ (Model)', shortLabel: 'รุ่น' },
  { key: 'installationArea', label: 'พื้นที่ติดตั้ง', shortLabel: 'พื้นที่ติดตั้ง' },
  { key: 'location', label: 'ตำแหน่งจุดติดตั้ง', shortLabel: 'จุดติดตั้ง' },
  { key: 'details', label: 'รายละเอียดอุปกรณ์', shortLabel: 'รายละเอียด' },
  { key: 'systemType', label: 'หมวดหมู่ระบบ', shortLabel: 'ระบบ' },
];

export const DEFAULT_EQUIPMENT_PHOTO_FIELDS: EquipmentPhotoFieldsConfig = {
  itemNumber: true,
  serialNumber: true,
  assetNumber: true,
  deviceType: false,
  brand: false,
  model: false,
  installationArea: false,
  location: false,
  details: false,
  systemType: false,
};

export const DEFAULT_EQUIPMENT_PHOTO_REPORT_CONFIG: EquipmentPhotoReportConfig = {
  showBeforePhoto: true,
  showAfterPhoto: true,
  fields: { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS },
};

const PHOTO_REPORT_CONFIG_STORAGE_KEY = 'commissioning_equipment_photo_report_config';

export function loadEquipmentPhotoReportConfig(): EquipmentPhotoReportConfig {
  try {
    const raw = localStorage.getItem(PHOTO_REPORT_CONFIG_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_EQUIPMENT_PHOTO_REPORT_CONFIG,
        fields: { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<EquipmentPhotoReportConfig>;
    return {
      showBeforePhoto:
        typeof parsed.showBeforePhoto === 'boolean'
          ? parsed.showBeforePhoto
          : DEFAULT_EQUIPMENT_PHOTO_REPORT_CONFIG.showBeforePhoto,
      showAfterPhoto:
        typeof parsed.showAfterPhoto === 'boolean'
          ? parsed.showAfterPhoto
          : DEFAULT_EQUIPMENT_PHOTO_REPORT_CONFIG.showAfterPhoto,
      fields: {
        ...DEFAULT_EQUIPMENT_PHOTO_FIELDS,
        ...(parsed.fields || {}),
      },
    };
  } catch {
    return {
      ...DEFAULT_EQUIPMENT_PHOTO_REPORT_CONFIG,
      fields: { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS },
    };
  }
}

export function saveEquipmentPhotoReportConfig(config: EquipmentPhotoReportConfig): void {
  try {
    localStorage.setItem(PHOTO_REPORT_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function countSelectedPhotoFields(fields: EquipmentPhotoFieldsConfig): number {
  return EQUIPMENT_PHOTO_FIELD_OPTIONS.filter((opt) => fields[opt.key]).length;
}

export function hasSelectedEquipmentPhoto(
  item: Equipment,
  config: EquipmentPhotoReportConfig
): boolean {
  const hasBefore = config.showBeforePhoto && Boolean(item.beforeImage);
  const hasAfter = config.showAfterPhoto && Boolean(item.afterImage);
  return hasBefore || hasAfter;
}

export function getPhotoReportSectionTitle(
  showBeforePhoto: boolean,
  showAfterPhoto: boolean
): string {
  if (showBeforePhoto && showAfterPhoto) {
    return 'ภาคผนวก: ภาพถ่ายอุปกรณ์ก่อนติดตั้ง และ หลังติดตั้ง (EQUIPMENT PHOTO EVIDENCE)';
  }
  if (showBeforePhoto) {
    return 'ภาคผนวก: ภาพถ่ายอุปกรณ์ก่อนติดตั้ง (PRE-INSTALLATION PHOTO EVIDENCE)';
  }
  if (showAfterPhoto) {
    return 'ภาคผนวก: ภาพถ่ายอุปกรณ์หลังติดตั้ง (POST-INSTALLATION PHOTO EVIDENCE)';
  }
  return 'ภาคผนวก: ภาพถ่ายอุปกรณ์ (EQUIPMENT PHOTO EVIDENCE)';
}

export function getPhotoReportSummaryLabel(
  showPhotos: boolean,
  config: EquipmentPhotoReportConfig
): string {
  if (!showPhotos || (!config.showBeforePhoto && !config.showAfterPhoto)) {
    return 'ไม่แสดง';
  }
  if (config.showBeforePhoto && config.showAfterPhoto) {
    return 'ก่อน + หลัง';
  }
  if (config.showBeforePhoto) {
    return 'เฉพาะก่อนติดตั้ง';
  }
  return 'เฉพาะหลังติดตั้ง';
}

export function getEquipmentDisplayDetails(item: Equipment): string {
  const text = item.details !== undefined ? item.details : item.notes || '';
  return text.trim();
}

export const DEFAULT_CCTV_CAMERA_TYPES: string[] = [
  'Dome',
  'Bullet',
  'PTZ',
  'Turret',
  'Fisheye',
  'Thermal',
  'Speed Dome',
  'Other',
];

const STORAGE_KEY = 'commissioning_cctv_camera_types_v1';

export function loadCctvCameraTypes(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_CCTV_CAMERA_TYPES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_CCTV_CAMERA_TYPES];
    const cleaned = parsed
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item.length > 0);
    return cleaned.length > 0 ? Array.from(new Set(cleaned)) : [...DEFAULT_CCTV_CAMERA_TYPES];
  } catch {
    return [...DEFAULT_CCTV_CAMERA_TYPES];
  }
}

export function saveCctvCameraTypes(types: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(types));
  } catch {
    // Ignore storage quota errors
  }
}

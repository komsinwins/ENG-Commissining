import { RecorderCameraTemplate } from '../types';

const STORAGE_KEY = 'commissioning_recorder_camera_templates_v1';

export const DEFAULT_RECORDER_CAMERA_TEMPLATES: RecorderCameraTemplate[] = [
  {
    id: 'tpl-4k-h265p',
    name: '4K / 8MP H.265+ (มาตรฐาน)',
    description: 'สำหรับกล้อง 4K ทั่วไป ภาพคมชัดสูง ประหยัดพื้นที่จัดเก็บ',
    protocol: 'ONVIF',
    signalPort: '8000',
    recordingMode: '24/7 Continuous',
    mainStream: {
      resolution: '4K (3840x2160)',
      fps: 25,
      bandwidthKbps: 6144,
      compression: 'H.265+',
      audioRecording: false,
    },
    subStream: {
      resolution: 'D1 (704x576)',
      fps: 15,
      bandwidthKbps: 512,
      compression: 'H.265',
      audioRecording: false,
    },
  },
  {
    id: 'tpl-5mp-motion',
    name: '5MP H.265+ (Motion / ประหยัดแบนด์วิดท์)',
    description: 'สำหรับโถงทางเดินและจุดภายในอาคาร',
    protocol: 'ONVIF',
    signalPort: '8000',
    recordingMode: 'Motion Detection',
    mainStream: {
      resolution: '5MP (2560x1920)',
      fps: 20,
      bandwidthKbps: 4096,
      compression: 'H.265+',
      audioRecording: false,
    },
    subStream: {
      resolution: '640x480 (VGA)',
      fps: 15,
      bandwidthKbps: 384,
      compression: 'H.265',
      audioRecording: false,
    },
  },
  {
    id: 'tpl-1080p-dahua',
    name: '1080p Full HD (Dahua Port 37777)',
    description: 'ตั้งค่ามาตรฐานสำหรับกล้อง 2MP / Dahua',
    protocol: 'Dahua',
    signalPort: '37777',
    recordingMode: '24/7 Continuous',
    mainStream: {
      resolution: '1080p (1920x1080)',
      fps: 25,
      bandwidthKbps: 2048,
      compression: 'H.265',
      audioRecording: false,
    },
    subStream: {
      resolution: 'D1 (704x576)',
      fps: 15,
      bandwidthKbps: 384,
      compression: 'H.264',
      audioRecording: false,
    },
  },
];

export function loadRecorderCameraTemplates(): RecorderCameraTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_RECORDER_CAMERA_TEMPLATES.map((t) => ({
      ...t,
      mainStream: { ...t.mainStream },
      subStream: { ...t.subStream },
    }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_RECORDER_CAMERA_TEMPLATES.map((t) => ({
        ...t,
        mainStream: { ...t.mainStream },
        subStream: { ...t.subStream },
      }));
    }
    return parsed;
  } catch {
    return DEFAULT_RECORDER_CAMERA_TEMPLATES.map((t) => ({
      ...t,
      mainStream: { ...t.mainStream },
      subStream: { ...t.subStream },
    }));
  }
}

export function saveRecorderCameraTemplates(templates: RecorderCameraTemplate[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  } catch {
    // Ignore storage quota errors
  }
}

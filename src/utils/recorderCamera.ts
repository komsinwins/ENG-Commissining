import { RecorderChannelDetail, RecorderStreamConfig } from '../types';

export const MAIN_RESOLUTION_OPTIONS = [
  '8MP / 4K (3840x2160)',
  '4K (3840x2160)',
  '6MP (3072x2048)',
  '5MP (2560x1920)',
  '4MP (2560x1440)',
  '3MP (2304x1296)',
  '1080p (1920x1080)',
  '720p (1280x720)',
];

export const SUB_RESOLUTION_OPTIONS = [
  '720p (1280x720)',
  '640x480 (VGA)',
  'D1 (704x576)',
  'D1 (704x480)',
  '640x360',
  'CIF (352x288)',
  '320x240 (QVGA)',
];

export const COMPRESSION_OPTIONS = ['H.265+', 'H.265', 'H.264+', 'H.264', 'MJPEG'];

export const DEFAULT_RECORDER_PROTOCOLS: string[] = [
  'ONVIF',
  'Hikvision',
  'Dahua',
  'RTSP',
  'Private',
  'GB28181',
];

export const DEFAULT_RECORDER_SIGNAL_PORTS: string[] = [
  '8000',
  '37777',
  '80',
  '554',
  '8080',
  '9000',
];

const PROTOCOL_STORAGE_KEY = 'commissioning_recorder_protocols_v1';
const SIGNAL_PORT_STORAGE_KEY = 'commissioning_recorder_signal_ports_v1';

function loadStringList(storageKey: string, defaults: string[]): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [...defaults];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...defaults];
    const cleaned = parsed
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item.length > 0);
    return cleaned.length > 0 ? Array.from(new Set(cleaned)) : [...defaults];
  } catch {
    return [...defaults];
  }
}

export function loadRecorderProtocols(): string[] {
  return loadStringList(PROTOCOL_STORAGE_KEY, DEFAULT_RECORDER_PROTOCOLS);
}

export function saveRecorderProtocols(list: string[]): void {
  try {
    localStorage.setItem(PROTOCOL_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRecorderSignalPorts(): string[] {
  return loadStringList(SIGNAL_PORT_STORAGE_KEY, DEFAULT_RECORDER_SIGNAL_PORTS);
}

export function saveRecorderSignalPorts(list: string[]): void {
  try {
    localStorage.setItem(SIGNAL_PORT_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCameraOnlyName(channelName?: string): string {
  const raw = (channelName || '').trim();
  if (!raw) return '-';
  if (raw.includes(' - ')) {
    const head = raw.split(' - ')[0].trim();
    if (head) return head;
  }
  const camCodeMatch = raw.match(/^(CAM-[A-Z0-9_-]+)\s+/i);
  if (camCodeMatch) return camCodeMatch[1];
  return raw;
}

export const DEFAULT_MAIN_STREAM: RecorderStreamConfig = {
  resolution: '4K (3840x2160)',
  fps: 25,
  bandwidthKbps: 4096,
  compression: 'H.265+',
  audioRecording: false,
};

export const DEFAULT_SUB_STREAM: RecorderStreamConfig = {
  resolution: 'D1 (704x576)',
  fps: 15,
  bandwidthKbps: 512,
  compression: 'H.265',
  audioRecording: false,
};

export function getMainStream(ch: RecorderChannelDetail): RecorderStreamConfig {
  return {
    resolution: ch.mainStream?.resolution || ch.resolution || DEFAULT_MAIN_STREAM.resolution,
    fps:
      typeof ch.mainStream?.fps === 'number' && !Number.isNaN(ch.mainStream.fps)
        ? ch.mainStream.fps
        : typeof ch.fps === 'number' && !Number.isNaN(ch.fps)
        ? ch.fps
        : DEFAULT_MAIN_STREAM.fps,
    bandwidthKbps:
      typeof ch.mainStream?.bandwidthKbps === 'number' && !Number.isNaN(ch.mainStream.bandwidthKbps)
        ? ch.mainStream.bandwidthKbps
        : DEFAULT_MAIN_STREAM.bandwidthKbps,
    compression: ch.mainStream?.compression || DEFAULT_MAIN_STREAM.compression,
    audioRecording: Boolean(ch.mainStream?.audioRecording),
  };
}

export function getSubStream(ch: RecorderChannelDetail): RecorderStreamConfig {
  return {
    resolution: ch.subStream?.resolution || DEFAULT_SUB_STREAM.resolution,
    fps:
      typeof ch.subStream?.fps === 'number' && !Number.isNaN(ch.subStream.fps)
        ? ch.subStream.fps
        : DEFAULT_SUB_STREAM.fps,
    bandwidthKbps:
      typeof ch.subStream?.bandwidthKbps === 'number' && !Number.isNaN(ch.subStream.bandwidthKbps)
        ? ch.subStream.bandwidthKbps
        : DEFAULT_SUB_STREAM.bandwidthKbps,
    compression: ch.subStream?.compression || DEFAULT_SUB_STREAM.compression,
    audioRecording: Boolean(ch.subStream?.audioRecording),
  };
}

export function formatChannelCode(channelNo: number): string {
  return `CH-${channelNo < 10 ? `0${channelNo}` : channelNo}`;
}

export function formatBandwidth(kbps: number): string {
  if (!kbps || kbps <= 0) return '-';
  if (kbps >= 1024) {
    const mbps = kbps / 1024;
    return `${kbps.toLocaleString()} Kbps (${mbps.toFixed(mbps % 1 === 0 ? 0 : 1)} Mbps)`;
  }
  return `${kbps.toLocaleString()} Kbps`;
}

export function formatBandwidthShort(kbps: number): string {
  if (!kbps || kbps <= 0) return '-';
  return `${kbps.toLocaleString()} Kbps`;
}

export function formatAudioLabel(audioRecording: boolean): string {
  return audioRecording ? 'มีบันทึกเสียง' : 'ไม่มี';
}

export function calculateRecorderBandwidth(channels: RecorderChannelDetail[] = []): {
  mainKbps: number;
  subKbps: number;
  totalKbps: number;
  totalMbps: number;
  audioCount: number;
  photosCount: number;
} {
  let mainKbps = 0;
  let subKbps = 0;
  let audioCount = 0;
  let photosCount = 0;

  for (const ch of channels) {
    const main = getMainStream(ch);
    const sub = getSubStream(ch);
    if (ch.status !== 'Not Used') {
      mainKbps += Math.max(0, Number(main.bandwidthKbps) || 0);
      subKbps += Math.max(0, Number(sub.bandwidthKbps) || 0);
    }
    if (main.audioRecording || sub.audioRecording) {
      audioCount += 1;
    }
    if (ch.installationImage) photosCount += 1;
    if (ch.viewAngleImage) photosCount += 1;
  }

  const totalKbps = mainKbps + subKbps;
  return {
    mainKbps,
    subKbps,
    totalKbps,
    totalMbps: Number((totalKbps / 1024).toFixed(2)),
    audioCount,
    photosCount,
  };
}

export function compressCameraPhotoFile(
  file: File,
  onDone: (dataUrl: string) => void
): void {
  const reader = new FileReader();
  reader.onload = (event) => {
    const rawDataUrl = typeof event.target?.result === 'string' ? event.target.result : '';
    if (!rawDataUrl) return;
    const img = new Image();
    img.onload = () => {
      try {
        const MAX_WIDTH = 1280;
        const MAX_HEIGHT = 720;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else if (height > MAX_HEIGHT) {
          width = Math.round((width * MAX_HEIGHT) / height);
          height = MAX_HEIGHT;
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onDone(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          onDone(rawDataUrl);
        }
      } catch {
        onDone(rawDataUrl);
      }
    };
    img.onerror = () => {
      onDone(rawDataUrl);
    };
    img.src = rawDataUrl;
  };
  reader.readAsDataURL(file);
}

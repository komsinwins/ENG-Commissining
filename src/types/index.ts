export type SystemType =
  | 'CCTV'
  | 'Access Control'
  | 'Fire Alarm'
  | 'Network'
  | 'Public Address'
  | 'Conference'
  | 'Management'
  | 'Other';

export type CommissionStatus = 'Pending' | 'In Progress' | 'Passed' | 'Failed';

export const AVAILABLE_INSTALLED_SYSTEMS = [
  'CCTV',
  'Access Control',
  'Fire Alarm',
  'Network Infrastructure',
  'Public Address / Sound',
  'Conference System',
  'BMS / Automation',
] as const;

export interface Project {
  id: string;
  projectName: string;         // 1. ชื่อโครงการ
  installedSystems: string[];  // 2. ระบบที่ติดตั้ง (เช่น CCTV, Access Control, Fire Alarm, Network)
  projectManager: string;      // 3. ชื่อผู้ดำเนินงานโครงการ
  inspectorName: string;       // 4. ชื่อผู้ตรวจสอบและตั้งค่าระบบ
  clientName: string;          // ชื่อบริษัทลูกค้า (ข้อมูลเสริม)
  installationSite: string;    // สถานที่ติดตั้ง (ข้อมูลเสริม)
  projectCode: string;         // รหัสโครงการ
  createdDate: string;
  updatedDate: string;
  engineerName: string;        // ซิงค์กับชื่อผู้ตรวจสอบและตั้งค่าระบบเพื่อรองรับรายงานพิมพ์
  commissioningDate: string;   // วันที่คอมมิสชันนิ่ง
  status: 'Draft' | 'In Progress' | 'Commissioned' | 'Approved';
  notes?: string;
}

// 0. Serial Number Pool Item (คลังซีเรียลนัมเบอร์เตรียมพร้อมใช้งาน)
export type SerialStatus = 'Available' | 'Assigned' | 'Defective' | 'Reserved';

export interface SerialNumberItem {
  id: string;
  projectId: string;
  serialNumber: string;         // ซีเรียลนัมเบอร์
  brand?: string;               // ยี่ห้อ
  model?: string;               // รุ่น
  systemType?: SystemType;      // ระบบ
  status: SerialStatus;         // สถานะซีเรียล
  assignedToEquipmentId?: string; // ID ของอุปกรณ์ที่ผูกไว้
  assignedToDeviceName?: string;  // ชื่อ/ประเภทอุปกรณ์
  notes?: string;
  createdDate?: string;
}

// Default selectable options for Equipment Type & Brand (editable: add/delete)
export const DEFAULT_EQUIPMENT_TYPES: string[] = [
  'กล้องวงจรปิด IP Camera 4K Dome',
  'กล้องวงจรปิด IP Camera Bullet AI',
  'กล้องวงจรปิด PTZ Speed Dome',
  'เครื่องบันทึกภาพ NVR 64-Channel',
  'เครื่องบันทึกภาพ NVR 32-Channel',
  'ตู้ควบคุม Access Control 4-Door',
  'เครื่องสแกนใบหน้าและบัตร Face Recognition',
  'ชุดกลอนแม่เหล็กไฟฟ้า EM Lock',
  'ตู้ควบคุมแจ้งเหตุเพลิงไหม้ Main Fire Alarm Panel',
  'อุปกรณ์ตรวจจับควัน Smoke Detector',
  'L3 Core Switch 24-Port SFP+',
  'PoE+ Switch 24-Port Managed Layer 2',
  'Wireless Access Point (Wi-Fi 6)',
  'เครื่องสำรองไฟ UPS',
  'ตู้ Rack 19 นิ้ว',
];

export const DEFAULT_EQUIPMENT_BRANDS: string[] = [
  'Hikvision',
  'Dahua',
  'Axis',
  'Bosch',
  'Honeywell',
  'ZKTeco',
  'Notifier',
  'Cisco',
  'Aruba',
  'Ruijie',
  'Ubiquiti',
  'TP-Link',
  'APC',
  'Link',
];

export interface EquipmentCatalogOptions {
  deviceTypes: string[];
  brands: string[];
}

// Default selectable options for Project Operator & Inspector (editable: add/delete)
export const DEFAULT_PROJECT_MANAGERS: string[] = [
  'คุณกิตติพงษ์ รุ่งเรือง (ผู้ดำเนินงานโครงการ)',
  'คุณปิยะนุช วัฒนากูล (ผู้ดำเนินงานโครงการ)',
  'คุณธนพล ศรีสวัสดิ์ (ผู้ดำเนินงานโครงการ)',
  'คุณนภาลัย ใจดี (ผู้ดำเนินงานโครงการ)',
];

export const DEFAULT_INSPECTORS: string[] = [
  'วิศวกรสมชาย สายฟ้า (Senior System Engineer)',
  'วิศวกรชัยวัฒน์ มั่นคง (Lead Commissioning)',
  'วิศวกรณัฐวุฒิ เจริญผล (System Commissioning)',
  'วิศวกรปรมินทร์ พงษ์สุวรรณ (Network & CCTV Engineer)',
];

export interface ProjectPersonnelCatalog {
  projectManagers: string[];
  inspectors: string[];
}

// 1. Equipment Table (ตารางรายการอุปกรณ์สินค้าในโครงการ)
export interface Equipment {
  id: string;
  projectId: string;
  systemType: SystemType;
  deviceType: string;        // 1. ประเภทอุปกรณ์ (เลือก/เพิ่ม/ลบตัวเลือกได้)
  brand: string;             // 2. ยี่ห้ออุปกรณ์ (เลือก/เพิ่ม/ลบตัวเลือกได้)
  model: string;             // 3. รุ่นอุปกรณ์
  details?: string;          // 4. รายละเอียดอุปกรณ์
  serialNumber: string;      // 5. หมายเลขซีเรียลนัมเบอร์
  beforeImage?: string;      // 6. รูปอุปกรณ์ก่อนการติดตั้ง
  afterImage?: string;       // 7. รูปอุปกรณ์หลังการติดตั้ง
  assetNumber?: string;      // 8. หมายเลขครุภัณฑ์ (เลือกแสดง/ไม่แสดงได้)
  installationArea?: string; // พื้นที่ติดตั้ง (อาคาร / ชั้น / โซน / ห้อง)
  location: string;          // ตำแหน่งจุดติดตั้งของอุปกรณ์
  status: CommissionStatus;  // สถานะคอมมิสชันนิ่ง
  notes?: string;            // หมายเหตุเพิ่มเติม
  sortOrder?: number;        // ลำดับการแสดงผลในตารางและรายงาน
}

// 2. IP & VLAN Allocation Table (ตารางกำหนด ช่วง IP Address , VLAN ของแต่ละระบบ)
export interface VlanIpRange {
  id: string;
  projectId: string;
  systemType: SystemType;
  vlanId: string;            // หมายเลข VLAN (e.g. VLAN 10)
  vlanName: string;          // ชื่อ VLAN
  networkSubnet: string;     // Network IP / CIDR (e.g. 192.168.10.0/24)
  ipRangeStart: string;      // IP เริ่มต้น
  ipRangeEnd: string;        // IP สิ้นสุด
  gateway: string;           // Gateway IP
  subnetMask: string;        // Subnet Mask
  purpose: string;           // วัตถุประสงค์ / รายละเอียด
}

// 3. IP Setting Table (ตารางการตั้งค่า IP address)
export interface IpSetting {
  id: string;
  projectId: string;
  deviceName: string;        // ชื่ออุปกรณ์ / Hostname
  systemType: SystemType;    // ระบบ
  macAddress: string;        // หมายเลข MAC Address
  ipAddress: string;         // IP Address
  subnetMask: string;        // Subnet Mask
  gateway: string;           // Gateway
  dnsPrimary: string;        // DNS 1
  dnsSecondary?: string;     // DNS 2
  vlanId?: string;           // VLAN
  switchPort?: string;       // Switch Port / Patch Panel
  status: 'Online' | 'Offline' | 'Pending';
  notes?: string;
}

// 4. CCTV Camera Config Table (ตารางการตั้งค่ากล้อง CCTV)
export interface CctvConfig {
  id: string;
  projectId: string;
  equipmentId?: string;      // อ้างอิง ID อุปกรณ์สินค้าในโครงการ
  cameraId: string;          // ชื่อกล้อง (e.g. CAM-01)
  brand?: string;            // ยี่ห้อกล้อง
  model?: string;            // รุ่นกล้อง
  serialNumber?: string;     // ซีเรียลนัมเบอร์ (S/N)
  cameraDetails?: string;    // (Deprecated) รายละเอียดกล้อง (ยี่ห้อ/รุ่น/เลนส์/IR/สเปก)
  location: string;          // ตำแหน่งติดตั้ง
  cameraType: string;
  ipAddress: string;         // IP Address
  subnetMask?: string;       // Subnet Mask
  gateway?: string;          // Gateway
  macAddress?: string;       // MAC Address
  firmware?: string;         // Firmware Version
  httpPort: number;          // HTTP Port (80)
  rtspPort: number;          // RTSP Port (554)
  resolution: string;        // ความละเอียด (4K, 5MP, 1080p)
  fps?: number;              // (Deprecated) Frame Rate (FPS)
  encoding?: 'H.265+' | 'H.265' | 'H.264+' | 'H.264' | 'MJPEG'; // (Deprecated) รูปแบบการบีบอัด
  bitrateType?: 'CBR' | 'VBR'; // (Deprecated)
  bitrateKbps?: number;      // (Deprecated) Bitrate (Kbps)
  recordingMode?: 'Continuous' | 'Motion Detection' | 'AI Event / Line Crossing' | 'Schedule'; // (Deprecated)
  nvrName: string;           // เครื่องบันทึกที่เชื่อมต่อ
  nvrChannel: number;        // ช่องสัญญาณ (Channel No.)
  streamUrl?: string;        // RTSP Stream URL
  username: string;          // Username
  password: string;          // Password
  installationImage?: string; // ภาพจุดติดตั้งกล้อง
  viewAngleImage?: string;    // ภาพมุมภาพที่ได้จากกล้อง
  commissionStatus: CommissionStatus;
  notes?: string;
}

// 5. Recorder Config Table (ตารางการตั้งค่าเครื่องบันทึก NVR/DVR)
export type VideoCompressionType = 'H.265+' | 'H.265' | 'H.264+' | 'H.264' | 'MJPEG' | string;

export interface RecorderStreamConfig {
  resolution: string;             // ขนาดภาพ / ความละเอียด (e.g. 4K (3840x2160), D1 (704x576))
  fps: number;                    // เฟรมเรต (FPS)
  bandwidthKbps: number;          // แบนด์วิดท์ (Kbps)
  compression: VideoCompressionType; // การบีบอัด (H.265+, H.265, H.264+, H.264, MJPEG)
  audioRecording: boolean;        // การบันทึกเสียง (true = มี, false = ไม่มี)
}

export interface RecorderChannelDetail {
  id?: string;
  channelNo: number;          // หมายเลขช่องสัญญาณ (e.g. 1, 2, 3...)
  channelName: string;        // ชื่อช่องสัญญาณ/ตำแหน่งกล้อง (e.g. CAM-01 ประตูทางเข้าหลัก)
  cameraIp?: string;          // IP Address ของกล้อง
  protocol?: string;          // Protocol ที่บันทึก (e.g. ONVIF, Hikvision, Dahua, RTSP)
  signalPort?: string;        // Port สัญญาณ (e.g. 8000, 37777, 80, 554)
  resolution?: string;        // ความละเอียด (ซิงค์กับ Main Stream เพื่อรองรับข้อมูลเดิม)
  recordingMode?: '24/7 Continuous' | 'Motion Detection' | 'AI Event' | 'Disabled' | string; // รูปแบบการบันทึก
  fps?: number;               // เฟรมเรต (FPS) (ซิงค์กับ Main Stream เพื่อรองรับข้อมูลเดิม)
  mainStream?: RecorderStreamConfig; // การตั้งค่า Main Stream
  subStream?: RecorderStreamConfig;  // การตั้งค่า Sub Stream
  installationImage?: string; // ภาพจุดติดตั้งกล้อง
  viewAngleImage?: string;    // ภาพมุมภาพที่ได้จากกล้อง
  status?: 'Connected' | 'Disconnected' | 'Not Used'; // สถานะการเชื่อมต่อ
  notes?: string;             // หมายเหตุ
}

export interface RecorderCameraTemplate {
  id: string;
  name: string;
  description?: string;
  protocol?: string;
  signalPort?: string;
  recordingMode?: string;
  mainStream: RecorderStreamConfig;
  subStream: RecorderStreamConfig;
}

export interface RecorderConfig {
  id: string;
  projectId: string;
  recorderName: string;      // ชื่อเครื่องบันทึก
  location: string;          // ห้องเซิร์ฟเวอร์ / ตู้ Rack
  brand: string;             // ยี่ห้อ
  model: string;             // รุ่น
  ipAddress: string;         // IP Address
  subnetMask?: string;       // Subnet Mask
  gateway?: string;          // Gateway
  webPort: number;           // Web Port
  rtspPort: number;          // RTSP/Server Port
  totalChannels: number;     // จำนวนช่องทั้งหมด
  usedChannels: number;      // จำนวนช่องที่ใช้งาน
  hddInfo: string;           // รายละเอียด HDD (e.g. 4 x 8TB)
  totalHddCapacity?: string; // ความจุ HDD รวม (e.g. 32 TB)
  raidType: 'RAID 0' | 'RAID 1' | 'RAID 5' | 'RAID 6' | 'RAID 10' | 'Single / JBOD' | 'N/A';
  retentionDaysGoal: number; // เป้าหมายระยะเวลาเก็บบันทึก (วัน)
  firmwareVersion: string;   // เวอร์ชันเฟิร์มแวร์
  configBackedUp: boolean;   // สำรองไฟล์คอนฟิกเรียบร้อยแล้ว
  username: string;          // Username
  password: string;          // Password
  commissionStatus: CommissionStatus;
  notes?: string;
  installationImage?: string; // ภาพจุดติดตั้งเครื่องบันทึก
  locationImage?: string;     // ภาพตำแหน่งเครื่องบันทึก
  channelDetails?: RecorderChannelDetail[]; // รายละเอียดแต่ละช่องสัญญาณ
}

// 6. Access Control Config Table (ตารางการตั้งค่าระบบ Access Control)
export interface AccessControlConfig {
  id: string;
  projectId: string;
  controllerName: string;    // ชื่อ Controller
  controllerLocation: string;// ตำแหน่งติดตั้ง Controller
  controllerIp: string;      // IP Address ของ Controller
  doorName: string;          // ชื่อประตู / ตำแหน่ง
  doorNumber: string;        // หมายเลขประตู / Port
  readerType: 'Card Reader' | 'Fingerprint' | 'Face Recognition' | 'Keypad Pin' | 'Multi-Factor / QR'; // ประเภทหัวอ่าน
  lockType: 'EM Lock (Magnetic)' | 'Electric Strike' | 'Drop Bolt' | 'Turnstile / Gate' | 'Motorized Lock'; // ประเภทกลอนประตู
  doorContactSensor: 'Normal Open' | 'Normal Closed' | 'None'; // สถานะ เซนเซอร์ประตู
  exitButtonType: 'Touchless Sensor' | 'Push Button' | 'Break Glass Emergency' | 'Motion Sensor'; // ปุ่มทางออก
  fireAlarmInterlock: boolean; // เชื่อมโยงระบบแจ้งเหตุเพลิงไหม้ (Fire Override)
  timezoneSchedule: string;  // ช่วงเวลาอนุญาต (Time Zone / Schedule)
  commissionStatus: CommissionStatus;
  notes?: string;
}

// 7. Fire Alarm Config Table (ตารางการตั้งค่าและคอมมิสชันนิ่งระบบแจ้งเหตุเพลิงไหม้)
export interface FireAlarmConfig {
  id: string;
  projectId: string;
  panelName: string;         // ชื่อตู้ควบคุม / FACP
  panelLocation: string;     // ตำแหน่งตู้ควบคุม (e.g. ห้อง Control Room ชั้น 1)
  zone: string;              // Zone (e.g. Zone 01, Zone 02)
  loopAddress: string;       // Loop / Address (e.g. Loop 1 / Addr 012)
  deviceType: 'Smoke Detector' | 'Heat Detector' | 'Manual Pull Station' | 'Horn Strobe / Sounder' | 'Control Module (Interlock)' | 'Monitor Module' | 'Duct Smoke Detector' | 'Beam Detector' | 'Other'; // ประเภทอุปกรณ์
  location: string;          // ตำแหน่งติดตั้งอุปกรณ์
  testResult: 'Normal / Non-Alarm' | 'Smoke Activated' | 'Heat Activated' | 'Manual Activated' | 'Fault / Trouble' | 'Interlock Triggered'; // ผลการทดสอบ
  interlockFunction?: string;// ฟังก์ชันเชื่อมโยง (e.g. ปลดล็อกประตู Access Control / สั่ง Lift Recall)
  commissionStatus: CommissionStatus;
  testedBy?: string;         // ผู้ทำการทดสอบ
  testedDate?: string;       // วันที่ทดสอบ
  notes?: string;
}

// 4.1 CCTV Handover Documentation Table (เอกสารส่งมอบงานระบบ CCTV)
export interface CctvHandoverItem {
  id: string;
  projectId: string;
  cameraId: string;          // รหัสกล้อง (e.g. CAM-01)
  cameraName: string;        // ชื่อกล้อง / คำอธิบายจุด
  location: string;          // ตำแหน่งติดตั้ง (e.g. โถงลิฟต์ ชั้น 1)
  modelBrand?: string;       // ยี่ห้อ / รุ่นกล้อง
  ipAddress?: string;        // IP Address
  installationImage?: string;// ภาพจุดติดตั้งกล้อง (อัตราส่วน 16:9)
  viewAngleImage?: string;   // ภาพมุมภาพที่ได้ (อัตราส่วน 16:9)
  details?: string;          // รายละเอียดการติดตั้ง / มุมภาพ / ระยะโฟกัส / แสง
  handoverStatus: CommissionStatus; // สถานะการส่งมอบงาน
  inspectedBy?: string;      // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;   // วันที่ตรวจรับ
  notes?: string;
}

// 6.1 Access Control Handover Documentation Table (เอกสารส่งมอบงานระบบ Access Control พร้อมรูปถ่าย 6 รูป)
export interface AccessControlHandoverItem {
  id: string;
  projectId: string;
  doorNumber: string;         // หมายเลขประตู (e.g. DOOR-01)
  doorName: string;           // ชื่อประตู / ตำแหน่ง
  location: string;           // ตำแหน่งติดตั้ง (e.g. โถงลิฟต์ ชั้น 1)
  controllerInfo?: string;    // รายละเอียด Controller / IP Address
  readerType?: string;        // ประเภทหัวอ่าน (Card, Face, Fingerprint)
  lockType?: string;          // ประเภทกลอนประตู (EM Lock, Drop Bolt, Gate)
  
  // 6 รูปถ่ายอุปกรณ์ประจำประตู (16:9)
  readerImage?: string;       // รูปที่ 1: หัวอ่าน / สแกนใบหน้า (Reader / Face Scan)
  lockImage?: string;         // รูปที่ 2: กลอนประตู (EM Lock / Drop Bolt)
  exitButtonImage?: string;   // รูปที่ 3: ปุ่มกดทางออก (Exit Switch / Touchless)
  controllerImage?: string;   // รูปที่ 4: ตู้ Controller & Power Supply
  doorOverviewImage?: string; // รูปที่ 5: สภาพรวมประตู & วงกบ (Door Frame Overview)
  wiringImage?: string;       // รูปที่ 6: งานเดินสาย & ท่อร้อยสาย (Wiring & Conduit)

  // Legacy fallback image properties
  installationImage?: string; // (Legacy/Slot 1) ภาพถ่ายจุดติดตั้งประตูและหัวอ่าน Reader
  lockControllerImage?: string;// (Legacy/Slot 2) ภาพถ่ายชุดกลอนประตู & ปุ่มกดทางออก
  images?: string[];          // Array of up to 6 base64 image strings

  details?: string;          // รายละเอียดผลการทดสอบ / การใช้งาน
  handoverStatus: CommissionStatus; // สถานะการส่งมอบงาน
  inspectedBy?: string;      // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;   // วันที่ตรวจรับ
  notes?: string;
}

export type SwitchPortType = 'RJ45' | 'SFP' | 'SFP+' | 'SFP COMBO';
export type SwitchPoeType = 'POE .AF' | 'POE .AT' | 'Non POE';
export type SwitchPortVlanMode = 'ACCESS' | 'TRUNK';
export type SwitchPortStatus = 'ON' | 'OFF';

export const SWITCH_PORT_TYPES: SwitchPortType[] = ['RJ45', 'SFP', 'SFP+', 'SFP COMBO'];
export const SWITCH_POE_TYPES: SwitchPoeType[] = ['POE .AF', 'POE .AT', 'Non POE'];
export const SWITCH_VLAN_MODES: SwitchPortVlanMode[] = ['ACCESS', 'TRUNK'];
export const SWITCH_PORT_STATUSES: SwitchPortStatus[] = ['ON', 'OFF'];
export const SWITCH_PORT_COUNT_PRESETS: number[] = [5, 8, 10, 12, 16, 24, 26, 28, 48, 52];

export interface NetworkSwitchPort {
  id?: string;
  portNumber: string;              // 1. หมายเลขช่องสัญญาณ (e.g. "Port 1", "Port 24", "SFP 1")
  portType?: SwitchPortType;       // 2. ประเภทช่องสัญญาณ: RJ45 | SFP | SFP+ | SFP COMBO
  poeType?: SwitchPoeType;         // 3. ประเภท POE: POE .AF | POE .AT | Non POE
  connectedDevice: string;         // 4. รายการอุปกรณ์ที่เชื่อมต่อ
  vid?: string;                    // 5. หมายเลข VID (e.g. "10", "20", "1,10,20,30")
  vlanMode?: SwitchPortVlanMode;   // 6. สถานะ Port VLAN: ACCESS | TRUNK
  portStatus?: SwitchPortStatus;   // 7. สถานะช่องสัญญาณ: ON | OFF
  // Legacy optional fields kept for backwards compatibility
  vlanId?: string;
  poeStatus?: string;
  speedStatus?: string;
  notes?: string;
}

// 8. Network Switch Config & Handover Table (ตารางการตั้งค่าและส่งมอบงาน Network Switch)
export interface NetworkSwitchItem {
  id: string;
  projectId: string;
  switchName: string;         // ชื่อ Switch (e.g. SW-FL01-CORE, SW-FL02-POE)
  brand: string;              // ยี่ห้อ (e.g. Cisco, Aruba, Ruijie, Ubiquiti, D-Link)
  model: string;              // รุ่น (e.g. CBS350-24P-4G, XS1930-12HP)
  serialNumber: string;       // ซีเรียลนัมเบอร์ (S/N)
  ipAddress: string;          // IP Address บริหารจัดการ
  location: string;           // ตำแหน่งติดตั้ง / ตู้ Rack (e.g. Server Room Rack A U12)
  description?: string;       // Description / รายละเอียดอุปกรณ์
  totalPorts?: number;        // จำนวน Port ทั้งหมด (e.g. 8, 16, 24, 48)
  ports?: NetworkSwitchPort[];// รายละเอียดการเชื่อมต่ออุปกรณ์แต่ละ Port
  installationImage?: string; // ภาพถ่ายจุดติดตั้ง/ตำแหน่ง Switch ในตู้ Rack (16:9)
  rackImage?: string;         // ภาพถ่ายการเดินสาย Patch Panel & สภาพตู้ Rack (16:9)
  handoverStatus: CommissionStatus; // สถานะการส่งมอบงาน
  inspectedBy?: string;       // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;    // วันที่ตรวจรับ
  notes?: string;
}

// 7.1 Fire Alarm Handover Documentation Table (เอกสารส่งมอบงานระบบแจ้งเหตุเพลิงไหม้)
export interface FireAlarmHandoverItem {
  id: string;
  projectId: string;
  deviceCode: string;         // รหัสอุปกรณ์ / Zone-Addr (เช่น FA-Z01-012)
  panelName: string;          // ชื่อตู้ควบคุม FACP
  zone: string;               // Zone (เช่น Zone 01)
  loopAddress: string;        // Loop / Address
  deviceType: string;         // ประเภทอุปกรณ์ (Smoke Detector, Pull Station ฯลฯ)
  location: string;           // ตำแหน่งติดตั้ง
  testResult?: string;        // ผลการทดสอบ (Smoke Activated, Interlock Triggered ฯลฯ)
  installationImage?: string; // ภาพถ่ายจุดติดตั้งอุปกรณ์ (16:9)
  testProofImage?: string;    // ภาพถ่ายผลทดสอบ / หน้าจอตู้ FACP (16:9)
  details?: string;           // รายละเอียดผลการตรวจรับ / Interlock
  handoverStatus: CommissionStatus;
  inspectedBy?: string;       // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;    // วันที่ตรวจรับ
  notes?: string;
}

// 8.1 Network & Switch Handover Documentation Table (เอกสารส่งมอบงานระบบโครงข่าย & Switch)
export interface NetworkHandoverItem {
  id: string;
  projectId: string;
  nodeCode: string;           // รหัสจุด / ชื่อ Switch (เช่น SW-FL01-CORE)
  deviceName: string;         // ชื่ออุปกรณ์ / ตู้ Rack
  brandModel?: string;        // ยี่ห้อ / รุ่น
  ipAddress?: string;         // IP Address บริหารจัดการ
  vlanSummary?: string;       // สรุป VLAN / Uplink
  location: string;           // ตำแหน่งติดตั้ง / ตู้ Rack
  installationImage?: string; // ภาพถ่ายการติดตั้งอุปกรณ์ในตู้ Rack (16:9)
  cablingImage?: string;      // ภาพถ่ายการเดินสาย Patch Panel & สายสัญญาณ (16:9)
  details?: string;           // รายละเอียดผลการทดสอบ Link / PoE / Throughput
  handoverStatus: CommissionStatus;
  inspectedBy?: string;       // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;    // วันที่ตรวจรับ
  notes?: string;
}

// 9. Project Document Repository / Vault (ที่เก็บข้อมูลรวบรวมเอกสารโครงการ PDF, Word, Excel)
export type DocumentFileType = 'PDF' | 'Word' | 'Excel';

export type DocumentCategory =
  | 'Contract & TOR'          // สัญญาจ้าง / TOR / ขอบเขตงาน
  | 'Shop Drawing & Diagram'  // แบบติดตั้ง / ผังระบบเครือข่าย
  | 'BOQ & Equipment List'    // บัญชีรายการวัสดุอุปกรณ์ / BOQ
  | 'Test & Commissioning'    // เอกสารผลทดสอบ / FAT / SAT
  | 'Manual & Datasheet'      // คู่มือการใช้งาน / Datasheet
  | 'Handover & Certificate'  // เอกสารส่งมอบงาน / ใบรับรอง
  | 'Other';                  // เอกสารอื่นๆ

export interface ProjectDocument {
  id: string;
  projectId: string;
  documentCode: string;       // รหัสเอกสาร (เช่น DOC-2026-001)
  title: string;              // ชื่อเอกสารโครงการ
  fileType: DocumentFileType; // ประเภทไฟล์: 'PDF' | 'Word' | 'Excel'
  category: DocumentCategory; // หมวดหมู่เอกสาร
  fileName: string;           // ชื่อไฟล์ต้นฉบับ (เช่น Project_BOQ_2026.xlsx)
  fileSize: string;           // ขนาดไฟล์ (เช่น 1.45 MB)
  fileDataUrl?: string;       // ข้อมูลไฟล์ Base64 หรือ Data URL สำหรับดาวน์โหลด/เปิดดู
  version: string;            // เวอร์ชันเอกสาร (เช่น Rev.01, V1.0)
  uploadedBy: string;         // ผู้อัปโหลด / ผู้จัดทำ
  uploadedDate: string;       // วันที่อัปโหลด
  systemType?: SystemType | 'All Systems'; // ระบบที่เกี่ยวข้อง
  notes?: string;             // หมายเหตุ / รายละเอียดเอกสาร
}

// 10. Public Address (PA) Config Table (ตารางการตั้งค่าระบบเสียงตามสาย / ประกาศฉุกเฉิน)
export interface PublicAddressConfig {
  id: string;
  projectId: string;
  zoneCode: string;            // รหัสโซน / อุปกรณ์ (เช่น PA-Z01, PA-AMP-01)
  zoneName: string;            // ชื่อโซนพื้นที่ประกาศ (เช่น ชั้น 1 ล็อบบี้หลัก)
  deviceType: string;          // ประเภทอุปกรณ์ (Main Controller, Amplifier, Ceiling Speaker, Paging Mic ฯลฯ)
  brandModel: string;          // ยี่ห้อ / รุ่น (เช่น TOA VX-3000, Bosch Praesensa)
  amplifierChannel: string;    // ตู้แอมป์ / ช่องสัญญาณ (เช่น AMP-01 / CH-1)
  lineVoltage: string;         // ระบบสายสัญญาณ (100V Line, 70V Line, 8 Ohm, IP/Dante)
  speakerCount: number;        // จำนวนลำโพงในโซน
  wattageTap: string;          // กำลังขับ / Tap รวม (เช่น 6W x 10 ตัว = 60W)
  impedanceLoad: string;       // ค่าความต้านทานสาย / Line Check (เช่น 166 Ω Normal)
  splLevel: string;            // ระดับความดังเสียง dB(A) (เช่น 78 dB(A))
  fireAlarmInterlock: string;  // การเชื่อมต่อ Fire Alarm Emergency (Tested OK / Connected / Not Required)
  location: string;            // ตำแหน่งติดตั้ง
  ipAddress?: string;          // IP Address (ถ้าเป็นระบบ IP PA / Matrix)
  commissionStatus: CommissionStatus;
  testedBy?: string;           // ผู้ทดสอบ
  testedDate?: string;         // วันที่ทดสอบ
  notes?: string;
}

// 10.1 Public Address (PA) Handover Documentation Table (เอกสารส่งมอบงานระบบเสียงตามสาย)
export interface PublicAddressHandoverItem {
  id: string;
  projectId: string;
  zoneCode: string;            // รหัสโซน / อุปกรณ์
  zoneName: string;            // ชื่อโซนพื้นที่ประกาศ
  deviceType: string;          // ประเภทอุปกรณ์
  brandModel?: string;         // ยี่ห้อ / รุ่น
  speakerCount?: number;       // จำนวนลำโพง
  splLevel?: string;           // ระดับความดังเสียง dB(A)
  fireAlarmInterlock?: string; // ผลทดสอบเชื่อมต่อ Fire Alarm
  location: string;            // ตำแหน่งติดตั้ง
  installationImage?: string;  // ภาพถ่ายการติดตั้งอุปกรณ์/ตู้ Rack PA (16:9)
  testProofImage?: string;     // ภาพถ่ายผลวัดระดับเสียง dB / หน้าจอควบคุม (16:9)
  details?: string;            // รายละเอียดผลการตรวจรับระบบเสียง
  handoverStatus: CommissionStatus;
  inspectedBy?: string;        // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;     // วันที่ตรวจรับ
  notes?: string;
}

// 11. Conference System Config Table (ตารางการตั้งค่าระบบชุดประชุม)
export interface ConferenceConfig {
  id: string;
  projectId: string;
  unitCode: string;            // รหัสชุดอุปกรณ์ (เช่น CONF-CCU-01, CONF-CH-01, CONF-DL-01)
  roomName: string;            // ชื่อห้องประชุม (เช่น ห้องประชุมใหญ่ชั้น 5)
  deviceType: string;          // ประเภทอุปกรณ์ (CCU, Chairman Unit, Delegate Unit, DSP Mixer, Auto-Tracking Camera ฯลฯ)
  brandModel: string;          // ยี่ห้อ / รุ่น (เช่น Bosch DICENTIS, Shure MXCW, TOA TS-D1000)
  seatNumber: string;          // ตำแหน่งที่นั่ง / จุดติดตั้ง (เช่น โต๊ะประธาน, ที่นั่ง 01, ตู้ Rack AV)
  connectionType: string;      // การเชื่อมต่อ (Wired Cat6, Wireless 5GHz, Dante/IP, XLR/Analog)
  ipOrChannel: string;         // IP Address / ช่องสัญญาณ RF / ID อุปกรณ์
  micMode: string;             // โหมดไมค์ (Open, Override, FIFO, Voice Activated, N/A)
  audioTestResult: string;     // ผลทดสอบเสียง / Feedback / AEC
  cameraTracking: string;      // การเชื่อมโยงกล้อง Auto-Tracking (Synced Preset / Not Required / Pending)
  commissionStatus: CommissionStatus;
  testedBy?: string;           // ผู้ทดสอบ
  testedDate?: string;         // วันที่ทดสอบ
  notes?: string;
}

// 11.1 Conference System Handover Documentation Table (เอกสารส่งมอบงานระบบชุดประชุม)
export interface ConferenceHandoverItem {
  id: string;
  projectId: string;
  unitCode: string;            // รหัสชุดอุปกรณ์
  roomName: string;            // ชื่อห้องประชุม
  deviceType: string;          // ประเภทอุปกรณ์
  brandModel?: string;         // ยี่ห้อ / รุ่น
  seatNumber?: string;         // ตำแหน่งที่นั่ง / จุดติดตั้ง
  connectionType?: string;     // การเชื่อมต่อ
  audioTestResult?: string;    // ผลทดสอบเสียง / Feedback
  installationImage?: string;  // ภาพถ่ายชุดประชุมและห้องประชุมหลังติดตั้ง (16:9)
  testProofImage?: string;     // ภาพถ่ายหน้าจอควบคุม / ตู้ Rack AV / ทดสอบเสียง (16:9)
  details?: string;            // รายละเอียดการตรวจรับระบบชุดประชุม
  handoverStatus: CommissionStatus;
  inspectedBy?: string;        // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;     // วันที่ตรวจรับ
  notes?: string;
}

// 12. Wireless Access Point (AP) Config Table (ตารางการตั้งค่าอุปกรณ์ Access Point / Wi-Fi)
export interface AccessPointSsidEntry {
  id: string;
  ssidName: string;            // ชื่อ Wi-Fi SSID (เช่น CORP-WIFI)
  password: string;            // รหัสผ่าน Wi-Fi (Password / Passphrase)
  vlanId?: string;             // VLAN ประจำ SSID (เช่น VLAN 30)
}

export interface AccessPointConfig {
  id: string;
  projectId: string;
  apCode?: string;             // (Legacy optional) ยกเลิกการใช้รหัส AP ใช้ชื่ออุปกรณ์ Hostname แทน
  apName: string;              // ชื่ออุปกรณ์ / Hostname * (เช่น AP-LOBBY-MAIN-01)
  brandModel: string;          // ยี่ห้อ / รุ่น (เช่น Aruba AP-635, Ruijie RG-RAP2260)
  serialNumber: string;        // หมายเลขซีเรียลนัมเบอร์ (S/N)
  macAddress: string;          // MAC Address
  ipAddress: string;           // IP Address บริหารจัดการ
  vlanManagement: string;      // VLAN Mgmt / SSID VLAN (เช่น VLAN 10 / 30,35)
  ssidList: string;            // สรุปชื่อ Wi-Fi SSID (สำหรับค้นหา/รองรับข้อมูลเดิม)
  ssids?: AccessPointSsidEntry[]; // รายการ Wi-Fi SSID หลายชื่อพร้อม Password
  frequencyBand: string;       // มาตรฐาน / ย่านความถี่ (Wi-Fi 6, Wi-Fi 6E, Wi-Fi 7)
  channelPower: string;        // ช่องสัญญาณ & กำลังส่ง (เช่น CH 1 / CH 36 · Auto Tx)
  connectedSwitchPort: string; // เชื่อมต่อ Switch / Port (เช่น SW-FL01-POE / Port 12)
  poeType: string;             // แหล่งจ่ายไฟ POE (POE .AT, POE .AF, POE++ .bt, DC Adapter)
  signalTestResult: string;    // ผลวัดสัญญาณ RSSI / Speedtest (เช่น -52 dBm · 480 Mbps)
  showSignalInReport?: boolean; // เลือกแสดงหรือไม่แสดงผลวัดสัญญาณในรายงาน (default: true)
  location: string;            // ตำแหน่งติดตั้ง
  commissionStatus: CommissionStatus;
  testedBy?: string;           // ผู้ทดสอบ
  testedDate?: string;         // วันที่ทดสอบ
  notes?: string;
}

// 12.1 Wireless Access Point Handover Table (ตารางส่งมอบงานอุปกรณ์ Access Point)
export interface AccessPointHandoverItem {
  id: string;
  projectId: string;
  apCode?: string;             // (Legacy optional)
  apName: string;              // ชื่ออุปกรณ์ / Hostname *
  brandModel?: string;         // ยี่ห้อ / รุ่น
  macAddress?: string;         // MAC Address
  ipAddress?: string;          // IP Address
  ssidList?: string;           // สรุปชื่อ SSID
  ssids?: AccessPointSsidEntry[]; // รายการ Wi-Fi SSID พร้อม Password
  signalTestResult?: string;   // ผลวัดสัญญาณ / Speedtest
  showSignalInReport?: boolean; // เลือกแสดงหรือไม่แสดงผลวัดสัญญาณในรายงาน (default: true)
  location: string;            // ตำแหน่งติดตั้ง
  installationImage?: string;  // ภาพถ่ายจุดติดตั้ง AP (16:9)
  testProofImage?: string;     // ภาพถ่ายผลทดสอบ Speedtest / Heatmap / Controller (16:9)
  details?: string;            // รายละเอียดการตรวจรับระบบ Wi-Fi / Roaming
  handoverStatus: CommissionStatus;
  inspectedBy?: string;        // ผู้ตรวจรับ / วิศวกร
  inspectionDate?: string;     // วันที่ตรวจรับ
  notes?: string;
}

export type TabType = 
  | 'dashboard'
  | 'pending_tests'
  | 'equipment'
  | 'vlan'
  | 'ip'
  | 'cctv'
  | 'cctv_handover'
  | 'recorder'
  | 'access_control'
  | 'access_control_handover'
  | 'fire_alarm'
  | 'fire_alarm_handover'
  | 'network_switch'
  | 'network_handover'
  | 'access_point'
  | 'access_point_handover'
  | 'public_address'
  | 'public_address_handover'
  | 'conference'
  | 'conference_handover'
  | 'documents'
  | 'report';


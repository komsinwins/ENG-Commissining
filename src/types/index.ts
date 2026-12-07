export type SystemType = 'CCTV' | 'Access Control' | 'Fire Alarm' | 'Network' | 'Management' | 'Other';

export type CommissionStatus = 'Pending' | 'In Progress' | 'Passed' | 'Failed';

export interface Project {
  id: string;
  projectName: string;        // ชื่อโครงการ
  clientName: string;         // ชื่อบริษัทลูกค้า
  installationSite: string;   // สถานที่ติดตั้ง
  projectCode: string;        // รหัสโครงการ
  createdDate: string;
  updatedDate: string;
  engineerName: string;       // วิศวกรผู้ทดสอบ
  commissioningDate: string;  // วันที่คอมมิสชันนิ่ง
  status: 'Draft' | 'In Progress' | 'Commissioned' | 'Approved';
  notes?: string;
  clickDoProjectId?: string;   // รหัสอ้างอิงโครงการจากแอป Click Do
  clickDoCustomerId?: string;  // รหัสอ้างอิงลูกค้าจากแอป Click Do
  clickDoProjectCode?: string; // รหัสโค้ดโครงการ Click Do (เช่น CD-PRJ-2026-HTA)
  clickDoSyncDate?: string;    // วันที่ซิงค์ข้อมูลกับแอป Click Do
}

// Click Do App Database Models
export interface ClickDoCustomer {
  id: string;                  // รหัสระบุตัวตน (เช่น CD-CUST-001)
  customerCode: string;        // รหัสลูกค้า (เช่น CUST-2026-001)
  customerName: string;        // ชื่อบริษัท/หน่วยงานลูกค้า
  taxId: string;               // เลขประจำตัวผู้เสียภาษี
  contactPerson: string;       // ผู้ติดต่อประสานงาน
  phone: string;               // เบอร์โทรศัพท์
  email: string;               // อีเมล
  address: string;             // ที่อยู่สำนักงาน
  industry: string;            // ประเภทธุรกิจ/อุตสาหกรรม
  activeProjectsCount: number; // จำนวนโครงการใน Click Do
  notes?: string;
}

export interface ClickDoProject {
  id: string;                  // รหัสระบุโครงการใน Click Do (เช่น CD-PRJ-001)
  projectCode: string;         // รหัสโครงการ Click Do (เช่น CD-PRJ-2026-HTA)
  projectName: string;         // ชื่อโครงการ
  customerId: string;          // รหัสลูกค้า Click Do
  customerName: string;        // ชื่อลูกค้าเจ้าของโครงการ
  siteLocation: string;        // สถานที่ติดตั้ง / ไซต์งาน
  projectManager: string;      // วิศวกร / ผู้จัดการโครงการ (Click Do PM)
  contactPhone: string;        // เบอร์โทรติดต่อไซต์งาน
  startDate: string;           // วันที่เริ่มโครงการ
  targetCommissioningDate: string; // วันที่เป้าหมายคอมมิสชันนิ่ง
  status: 'Planning' | 'In Progress' | 'Ready for Commissioning' | 'Commissioned' | 'Closed';
  contractNumber: string;      // เลขที่สัญญา / ใบสั่งจ้าง
  budget: string;              // งบประมาณโครงการ
  scopes: string[];            // ขอบเขตระบบงาน (CCTV, Access Control, Fire Alarm, Network ฯลฯ)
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

// 1. Equipment Table (ตารางรายการอุปกรณ์ในโครงการ)
export interface Equipment {
  id: string;
  projectId: string;
  systemType: SystemType;
  deviceType: string;        // 1. ประเภทอุปกรณ์
  brand: string;             // 2. ยี่ห้อ
  model: string;             // 3. รุ่น
  serialNumber: string;      // 4. หมายเลขซีเรียลนัมเบอร์
  assetNumber?: string;      // 5. หมายเลขครุภัณฑ์ (ถ้ามี)
  location: string;          // 6. จุดติดตั้งของอุปกรณ์
  status: CommissionStatus;  // สถานะคอมมิสชันนิ่ง
  beforeImage?: string;      // 7.1 ช่องอุปกรณ์ก่อนติดตั้ง
  afterImage?: string;       // 7.2 ช่องอุปกรณ์หลังติดตั้ง
  notes?: string;            // 8. ช่องหมายเหตุ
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
  cameraId: string;          // รหัสกล้อง (e.g. CAM-01)
  location: string;          // ตำแหน่งติดตั้ง
  cameraType: 'Dome' | 'Bullet' | 'PTZ' | 'Turret' | 'Fisheye' | 'Thermal' | 'Speed Dome' | 'Other';
  ipAddress: string;         // IP Address
  httpPort: number;          // HTTP Port (80)
  rtspPort: number;          // RTSP Port (554)
  resolution: string;        // ความละเอียด (4K, 5MP, 1080p)
  fps: number;               // Frame Rate (FPS)
  encoding: 'H.265+' | 'H.265' | 'H.264+' | 'H.264' | 'MJPEG'; // รูปแบบการบีบอัด
  bitrateType: 'CBR' | 'VBR';
  bitrateKbps: number;       // Bitrate (Kbps)
  recordingMode: 'Continuous' | 'Motion Detection' | 'AI Event / Line Crossing' | 'Schedule';
  nvrName: string;           // เครื่องบันทึกที่เชื่อมต่อ
  nvrChannel: number;        // ช่องสัญญาณ (Channel No.)
  streamUrl?: string;        // RTSP Stream URL
  username: string;          // Username
  password: string;          // Password
  commissionStatus: CommissionStatus;
  notes?: string;
}

// 5. Recorder Config Table (ตารางการตั้งค่าเครื่องบันทึก NVR/DVR)
export interface RecorderChannelDetail {
  id?: string;
  channelNo: number;          // หมายเลขช่องสัญญาณ (e.g. 1, 2, 3...)
  channelName: string;        // ชื่อช่องสัญญาณ/ตำแหน่งกล้อง (e.g. CAM-01 ประตูทางเข้าหลัก)
  cameraIp?: string;          // IP Address ของกล้อง
  resolution?: string;        // ความละเอียด (e.g. 4K, 5MP, 1080p, 2MP)
  recordingMode?: '24/7 Continuous' | 'Motion Detection' | 'AI Event' | 'Disabled' | string; // รูปแบบการบันทึก
  fps?: number;               // เฟรมเรต (FPS)
  status?: 'Connected' | 'Disconnected' | 'Not Used'; // สถานะการเชื่อมต่อ
  notes?: string;             // หมายเหตุ
}

export interface RecorderConfig {
  id: string;
  projectId: string;
  recorderName: string;      // ชื่อเครื่องบันทึก
  location: string;          // ห้องเซิร์ฟเวอร์ / ตู้ Rack
  brand: string;             // ยี่ห้อ
  model: string;             // รุ่น
  ipAddress: string;         // IP Address
  webPort: number;           // Web Port
  rtspPort: number;          // RTSP/Server Port
  totalChannels: number;     // จำนวนช่องทั้งหมด
  usedChannels: number;      // จำนวนช่องที่ใช้งาน
  hddInfo: string;           // รายละเอียด HDD (e.g. 4 x 8TB)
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

export interface NetworkSwitchPort {
  id?: string;
  portNumber: string;         // หมายเลข Port (e.g. "Port 1", "Port 24", "SFP+ 1")
  connectedDevice: string;    // รายละเอียดอุปกรณ์ที่เชื่อมต่อ (e.g. CCTV-FL1-01, AP-Office-01, Uplink Core)
  vlanId?: string;            // VLAN ID / Name (e.g. "VLAN 10 (CCTV)", "VLAN 20 (Wi-Fi)")
  poeStatus?: string;         // สถานะ PoE (e.g. "PoE+ 15.4W", "PoE++ 30W", "Non-PoE", "Off")
  speedStatus?: string;       // Speed / Link Status (e.g. "1Gbps Full", "10Gbps SFP+", "Down")
  notes?: string;             // หมายเหตุ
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

export type TabType = 
  | 'dashboard'
  | 'equipment'
  | 'vlan'
  | 'ip'
  | 'cctv'
  | 'cctv_handover'
  | 'recorder'
  | 'access_control'
  | 'access_control_handover'
  | 'fire_alarm'
  | 'network_switch'
  | 'documents'
  | 'report';


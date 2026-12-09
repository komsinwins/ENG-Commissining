import React from 'react';
import { ArrowRight, Cpu, Camera, ShieldCheck, Globe } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Project,
  Equipment,
  VlanIpRange,
  IpSetting,
  CctvConfig,
  RecorderConfig,
  AccessControlConfig,
  FireAlarmConfig,
  TabType,
} from '../types';

interface DashboardViewProps {
  activeProject?: Project;
  equipmentList: Equipment[];
  vlanList: VlanIpRange[];
  ipSettingList: IpSetting[];
  cctvList: CctvConfig[];
  recorderList: RecorderConfig[];
  accessControlList: AccessControlConfig[];
  fireAlarmList?: FireAlarmConfig[];
  documentCount?: number;
  onNavigateTab: (tab: TabType) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  equipmentList,
  vlanList,
  ipSettingList,
  cctvList,
  recorderList,
  accessControlList,
  fireAlarmList = [],
  documentCount = 0,
  onNavigateTab,
}) => {
  // System Breakdown
  const systemCounts = {
    CCTV: equipmentList.filter((e) => e.systemType === 'CCTV').length,
    'Access Control': equipmentList.filter((e) => e.systemType === 'Access Control').length,
    'Fire Alarm': equipmentList.filter((e) => e.systemType === 'Fire Alarm').length,
    Network: equipmentList.filter((e) => e.systemType === 'Network').length,
    Other: equipmentList.filter(
      (e) => e.systemType === 'Other' || e.systemType === 'Management'
    ).length,
  };

  const systemPieData = [
    { name: 'CCTV', value: systemCounts.CCTV, color: '#0d9488' },
    { name: 'Access Control', value: systemCounts['Access Control'], color: '#f59e0b' },
    { name: 'Fire Alarm', value: systemCounts['Fire Alarm'], color: '#f43f5e' },
    { name: 'Network', value: systemCounts.Network, color: '#2563eb' },
    { name: 'Other', value: systemCounts.Other, color: '#8b5cf6' },
  ].filter((d) => d.value > 0);

  // Status Breakdown
  const passedCount = equipmentList.filter((e) => e.status === 'Passed').length;
  const inProgressCount = equipmentList.filter((e) => e.status === 'In Progress').length;
  const pendingCount = equipmentList.filter((e) => e.status === 'Pending').length;
  const failedCount = equipmentList.filter((e) => e.status === 'Failed').length;
  const totalEquipment = equipmentList.length;
  const passPercentage =
    totalEquipment > 0 ? Math.round((passedCount / totalEquipment) * 100) : 0;

  const statusPieData = [
    { name: 'ผ่านทดสอบ', value: passedCount, color: '#10b981' },
    { name: 'กำลังทดสอบ', value: inProgressCount, color: '#f59e0b' },
    { name: 'รอดำเนินการ', value: pendingCount, color: '#94a3b8' },
    { name: 'ไม่ผ่าน', value: failedCount, color: '#f43f5e' },
  ].filter((d) => d.value > 0);

  const cctvPassed = cctvList.filter((c) => c.commissionStatus === 'Passed').length;
  const accPassed = accessControlList.filter((a) => a.commissionStatus === 'Passed').length;
  const faPassed = fireAlarmList.filter((f) => f.commissionStatus === 'Passed').length;
  const onlineIpCount = ipSettingList.filter((i) => i.status === 'Online').length;

  const moduleGroups: {
    title: string;
    accentColor: string;
    hoverBg: string;
    items: { tab: TabType; name: string; countText: string; desc: string }[];
  }[] = [
    {
      title: 'ทะเบียนอุปกรณ์ & คลังเอกสาร',
      accentColor: 'text-blue-700',
      hoverBg: 'hover:bg-blue-50/60',
      items: [
        {
          tab: 'equipment',
          name: 'ตารางอุปกรณ์สินค้าในโครงการ',
          countText: `${equipmentList.length} รายการ`,
          desc: 'ประเภท ยี่ห้อ รุ่น รายละเอียด ซีเรียล ตำแหน่งติดตั้ง รูปก่อน-หลัง และรายงาน A4',
        },
        {
          tab: 'documents',
          name: 'คลังเอกสารโครงการ',
          countText: `${documentCount} ไฟล์`,
          desc: 'จัดเก็บไฟล์เอกสารโครงการแยกเป็น PDF, Word และ Excel',
        },
      ],
    },
    {
      title: 'ระบบโครงข่าย & IP Address',
      accentColor: 'text-indigo-700',
      hoverBg: 'hover:bg-indigo-50/60',
      items: [
        {
          tab: 'vlan',
          name: 'ช่วง IP & VLAN Subnet',
          countText: `${vlanList.length} VLANs`,
          desc: 'กำหนดช่วง Subnet, Gateway และ Subnet Mask แต่ละระบบ',
        },
        {
          tab: 'ip',
          name: 'ตารางตั้งค่า IP Address',
          countText: `${ipSettingList.length} Hosts`,
          desc: 'รายการ MAC Address, IP Address และสถานะการเชื่อมต่อ',
        },
        {
          tab: 'network_switch',
          name: 'สวิตช์เครือข่าย Switch',
          countText: 'Port Mapping',
          desc: 'ตรวจสอบพอร์ต PoE, VLAN และภาพถ่ายตู้ Rack',
        },
      ],
    },
    {
      title: 'ระบบกล้องวงจรปิด CCTV',
      accentColor: 'text-teal-700',
      hoverBg: 'hover:bg-teal-50/60',
      items: [
        {
          tab: 'cctv',
          name: 'ตั้งค่ากล้อง CCTV',
          countText: `${cctvList.length} กล้อง`,
          desc: 'ความละเอียด FPS การบีบอัดภาพ และช่องบันทึก NVR',
        },
        {
          tab: 'cctv_handover',
          name: 'ตรวจรับมอบ CCTV (16:9)',
          countText: 'ส่งมอบงาน',
          desc: 'บันทึกภาพมุมกล้องและตำแหน่งติดตั้งเพื่อส่งมอบงาน',
        },
        {
          tab: 'recorder',
          name: 'เครื่องบันทึก NVR / DVR',
          countText: `${recorderList.length} เครื่อง`,
          desc: 'ความจุ HDD, RAID และระยะเวลาการบันทึกย้อนหลัง',
        },
      ],
    },
    {
      title: 'ความปลอดภัย & แจ้งเหตุเพลิงไหม้',
      accentColor: 'text-amber-700',
      hoverBg: 'hover:bg-amber-50/60',
      items: [
        {
          tab: 'access_control',
          name: 'ระบบ Access Control',
          countText: `${accessControlList.length} ประตู`,
          desc: 'หัวอ่าน กลอนไฟฟ้า และการทำงานร่วมกับ Fire Alarm Interlock',
        },
        {
          tab: 'access_control_handover',
          name: 'ตรวจรับมอบ Access Control',
          countText: 'ส่งมอบงาน',
          desc: 'เช็คลิสต์และภาพถ่ายรับมอบงานระบบควบคุมประตู',
        },
        {
          tab: 'fire_alarm',
          name: 'ระบบแจ้งเหตุเพลิงไหม้ Fire Alarm',
          countText: `${fireAlarmList.length} จุด`,
          desc: 'ตู้ควบคุม FACP อุปกรณ์ตรวจจับควัน-ความร้อน และผลทดสอบ',
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4-Column Vibrant Color-Coded KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('equipment')}
          className="bg-white border border-blue-100/90 hover:border-blue-300 rounded-2xl overflow-hidden text-left transition-all hover:shadow-[0_10px_24px_-12px_rgba(37,99,235,0.2)] cursor-pointer"
        >
          <div className="h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">อุปกรณ์รวมในโครงการ</div>
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-heading font-semibold text-blue-700 font-mono tabular-nums">
                {totalEquipment}
              </span>
              <span className="text-xs font-semibold text-emerald-600 tabular-nums">
                ผ่าน {passPercentage}%
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('cctv')}
          className="bg-white border border-teal-100/90 hover:border-teal-300 rounded-2xl overflow-hidden text-left transition-all hover:shadow-[0_10px_24px_-12px_rgba(13,148,136,0.2)] cursor-pointer"
        >
          <div className="h-1 bg-gradient-to-r from-teal-500 to-emerald-500" />
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">กล้อง CCTV ผ่านทดสอบ</div>
              <span className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-heading font-semibold text-teal-700 font-mono tabular-nums">
                {cctvPassed}
                <span className="text-lg text-slate-300 font-normal">/{cctvList.length}</span>
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                NVR {recorderList.length} เครื่อง
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('access_control')}
          className="bg-white border border-amber-100/90 hover:border-amber-300 rounded-2xl overflow-hidden text-left transition-all hover:shadow-[0_10px_24px_-12px_rgba(245,158,11,0.2)] cursor-pointer"
        >
          <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">Access Control / Fire Alarm</div>
              <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-heading font-semibold text-amber-600 font-mono tabular-nums">
                {accPassed}
                <span className="text-lg text-slate-300 font-normal">
                  /{accessControlList.length}
                </span>
              </span>
              <span className="text-xs text-rose-600 font-medium tabular-nums">
                Fire {faPassed}/{fireAlarmList.length}
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('ip')}
          className="bg-white border border-violet-100/90 hover:border-violet-300 rounded-2xl overflow-hidden text-left transition-all hover:shadow-[0_10px_24px_-12px_rgba(124,58,237,0.2)] cursor-pointer"
        >
          <div className="h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">IP Online / เอกสารโครงการ</div>
              <span className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-heading font-semibold text-violet-700 font-mono tabular-nums">
                {onlineIpCount}
                <span className="text-lg text-slate-300 font-normal">/{ipSettingList.length}</span>
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                เอกสาร {documentCount} ไฟล์
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-blue-100/90 rounded-2xl p-6 shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)]">
          <div className="flex items-start justify-between pb-4 mb-4 border-b border-blue-50">
            <div>
              <h3 className="text-sm font-heading font-semibold text-slate-900">
                สัดส่วนอุปกรณ์แยกตามระบบงาน
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                จำนวนอุปกรณ์ที่ลงทะเบียนไว้ในโครงการนี้
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('equipment')}
              className="text-xs font-medium text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>ดูทะเบียนอุปกรณ์</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-60 w-full">
            {systemPieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                ยังไม่มีข้อมูลอุปกรณ์ในโครงการนี้
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={systemPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {systemPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} รายการ`, 'จำนวน']} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white border border-blue-100/90 rounded-2xl p-6 shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)]">
          <div className="flex items-start justify-between pb-4 mb-4 border-b border-blue-50">
            <div>
              <h3 className="text-sm font-heading font-semibold text-slate-900">
                สถานะผลการทดสอบคอมมิสชันนิ่ง
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                สัดส่วนอุปกรณ์ที่ผ่านการทดสอบและรอตรวจสอบ
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-600 tabular-nums">
              {passPercentage}% ผ่านทดสอบ
            </span>
          </div>

          <div className="h-60 w-full">
            {statusPieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                ยังไม่มีผลการทดสอบในโครงการนี้
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} รายการ`, 'จำนวน']} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* System Modules Directory */}
      <div className="bg-white border border-blue-100/90 rounded-2xl p-6 sm:p-7 shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)]">
        <div className="pb-5 mb-6 border-b border-blue-50">
          <h3 className="text-base font-heading font-semibold text-slate-900">
            หมวดหมู่การตั้งค่าและตรวจสอบระบบ
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            เลือกหมวดหมู่เพื่อบันทึกข้อมูลอุปกรณ์ ตั้งค่าพารามิเตอร์ หรือจัดเก็บเอกสารส่งมอบงาน
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-7">
          {moduleGroups.map((group) => (
            <div key={group.title} className="space-y-2">
              <h4 className={`text-xs font-semibold pb-2 border-b border-slate-100 ${group.accentColor}`}>
                {group.title}
              </h4>
              <div className="divide-y divide-slate-100/80">
                {group.items.map((item) => (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => onNavigateTab(item.tab)}
                    className={`group w-full py-3.5 text-left ${group.hoverBg} px-3 -mx-3 rounded-xl transition-colors flex items-start justify-between gap-4 cursor-pointer`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {item.desc}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                      <span className="text-xs font-mono text-slate-500 whitespace-nowrap tabular-nums">
                        {item.countText}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

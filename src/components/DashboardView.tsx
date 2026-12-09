import React from 'react';
import { ArrowRight } from 'lucide-react';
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
    { name: 'CCTV', value: systemCounts.CCTV, color: '#1d4ed8' },
    { name: 'Access Control', value: systemCounts['Access Control'], color: '#d97706' },
    { name: 'Fire Alarm', value: systemCounts['Fire Alarm'], color: '#dc2626' },
    { name: 'Network', value: systemCounts.Network, color: '#0f766e' },
    { name: 'Other', value: systemCounts.Other, color: '#64748b' },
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
    { name: 'ผ่านทดสอบ (Passed)', value: passedCount, color: '#16a34a' },
    { name: 'กำลังทดสอบ (In Progress)', value: inProgressCount, color: '#d97706' },
    { name: 'รอดำเนินการ (Pending)', value: pendingCount, color: '#94a3b8' },
    { name: 'ไม่ผ่าน (Failed)', value: failedCount, color: '#dc2626' },
  ].filter((d) => d.value > 0);

  const cctvPassed = cctvList.filter((c) => c.commissionStatus === 'Passed').length;
  const accPassed = accessControlList.filter((a) => a.commissionStatus === 'Passed').length;
  const faPassed = fireAlarmList.filter((f) => f.commissionStatus === 'Passed').length;
  const onlineIpCount = ipSettingList.filter((i) => i.status === 'Online').length;

  const moduleGroups: {
    title: string;
    items: { tab: TabType; name: string; countText: string; desc: string }[];
  }[] = [
    {
      title: 'ทะเบียนอุปกรณ์ & คลังเอกสาร',
      items: [
        {
          tab: 'equipment',
          name: '1. ตารางอุปกรณ์สินค้าในโครงการ',
          countText: `${equipmentList.length} รายการ`,
          desc: 'ประเภท/ยี่ห้อ (เพิ่ม-ลบตัวเลือกได้) รุ่น รายละเอียด ซีเรียล รูปก่อน-หลัง และรายงาน A4 แนวตั้ง',
        },
        {
          tab: 'documents',
          name: '9. คลังเอกสารโครงการ',
          countText: `${documentCount} ไฟล์`,
          desc: 'จัดเก็บไฟล์เอกสารโครงการแยกเป็น PDF, Word และ Excel',
        },
      ],
    },
    {
      title: 'ระบบโครงข่าย & IP Address',
      items: [
        {
          tab: 'vlan',
          name: '2. ช่วง IP & VLAN Subnet',
          countText: `${vlanList.length} VLANs`,
          desc: 'กำหนดช่วง Subnet, Gateway และ Subnet Mask แต่ละระบบ',
        },
        {
          tab: 'ip',
          name: '3. ตารางตั้งค่า IP Address',
          countText: `${ipSettingList.length} Hosts`,
          desc: 'รายการ MAC Address, IP Address และสถานะการเชื่อมต่อ',
        },
        {
          tab: 'network_switch',
          name: '8. สวิตช์เครือข่าย Switch',
          countText: 'Port Mapping',
          desc: 'ตรวจสอบพอร์ต PoE, VLAN และภาพถ่ายตู้ Rack',
        },
      ],
    },
    {
      title: 'ระบบกล้องวงจรปิด CCTV',
      items: [
        {
          tab: 'cctv',
          name: '4. ตั้งค่ากล้อง CCTV',
          countText: `${cctvList.length} กล้อง`,
          desc: 'ความละเอียด FPS การบีบอัดภาพ และช่องบันทึก NVR',
        },
        {
          tab: 'cctv_handover',
          name: '4.1 ตรวจรับมอบ CCTV (16:9)',
          countText: 'เอกสารส่งมอบ',
          desc: 'บันทึกภาพมุมกล้องและตำแหน่งติดตั้งเพื่อส่งมอบงาน',
        },
        {
          tab: 'recorder',
          name: '5. เครื่องบันทึก NVR / DVR',
          countText: `${recorderList.length} เครื่อง`,
          desc: 'ความจุ HDD, RAID และระยะเวลาการบันทึกย้อนหลัง',
        },
      ],
    },
    {
      title: 'ระบบความปลอดภัย & แจ้งเหตุเพลิงไหม้',
      items: [
        {
          tab: 'access_control',
          name: '6. ระบบ Access Control',
          countText: `${accessControlList.length} ประตู`,
          desc: 'หัวอ่าน กลอนไฟฟ้า และการทำงานร่วมกับ Fire Alarm Interlock',
        },
        {
          tab: 'access_control_handover',
          name: '6.1 ตรวจรับมอบ Access Control',
          countText: 'เอกสารส่งมอบ',
          desc: 'เช็คลิสต์และภาพถ่ายรับมอบงานระบบควบคุมประตู',
        },
        {
          tab: 'fire_alarm',
          name: '7. ระบบแจ้งเหตุเพลิงไหม้ Fire Alarm',
          countText: `${fireAlarmList.length} จุด`,
          desc: 'ตู้ควบคุม FACP อุปกรณ์ตรวจจับควัน-ความร้อน และผลทดสอบ',
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Summary Strip (Flat single-elevation) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('equipment')}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 text-left transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500">อุปกรณ์รวมในโครงการ</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-heading font-bold text-slate-900 font-mono tabular-nums">
              {totalEquipment}
            </span>
            <span className="text-xs font-medium text-emerald-700 tabular-nums">
              ผ่าน {passPercentage}%
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('cctv')}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 text-left transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500">กล้อง CCTV ผ่านทดสอบ</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-heading font-bold text-slate-900 font-mono tabular-nums">
              {cctvPassed} / {cctvList.length}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              NVR {recorderList.length} เครื่อง
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('access_control')}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 text-left transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500">Access Control / Fire Alarm</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-heading font-bold text-slate-900 font-mono tabular-nums">
              {accPassed}/{accessControlList.length}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              Fire Alarm {faPassed}/{fireAlarmList.length}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('ip')}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 text-left transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500">IP Online / เอกสารโครงการ</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-heading font-bold text-slate-900 font-mono tabular-nums">
              {onlineIpCount}/{ipSettingList.length}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              เอกสาร {documentCount} ไฟล์
            </span>
          </div>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-heading font-semibold text-slate-900">
                สัดส่วนอุปกรณ์แยกตามระบบงาน
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                จำนวนรายการอุปกรณ์ที่ลงทะเบียนไว้ในโครงการนี้
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('equipment')}
              className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              ดูทะเบียนอุปกรณ์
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
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {systemPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} รายการ`, 'จำนวน']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-heading font-semibold text-slate-900">
                สถานะผลการทดสอบคอมมิสชันนิ่ง
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                สัดส่วนอุปกรณ์ที่ผ่านการทดสอบและรอตรวจสอบ
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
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
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} รายการ`, 'จำนวน']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* System Modules Index */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="pb-4 mb-5 border-b border-slate-100">
          <h3 className="text-base font-heading font-semibold text-slate-900">
            หมวดหมู่การตั้งค่าและตรวจสอบระบบ
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            เลือกหัวข้อที่ต้องการเพื่อบันทึกข้อมูลอุปกรณ์ ตั้งค่าพารามิเตอร์ หรือจัดเก็บเอกสารส่งมอบงาน
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {moduleGroups.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-500 pb-1.5 border-b border-slate-100">
                {group.title}
              </h4>
              <div className="divide-y divide-slate-100">
                {group.items.map((item) => (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => onNavigateTab(item.tab)}
                    className="w-full py-3 text-left hover:bg-slate-50 px-2.5 -mx-2.5 rounded-lg transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                    </div>
                    <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0 tabular-nums mt-0.5">
                      {item.countText}
                    </span>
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

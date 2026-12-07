import React, { useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Flame,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Radio,
  BellRing,
  Workflow,
  Calendar,
  UserCheck,
  Printer,
} from 'lucide-react';
import { FireAlarmConfig, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface FireAlarmConfigTableProps {
  projectId: string;
  fireAlarmList: FireAlarmConfig[];
  onRefresh: () => void;
}

export const FireAlarmConfigTable: React.FC<FireAlarmConfigTableProps> = ({
  projectId,
  fireAlarmList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FireAlarmConfig | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  const [form, setForm] = useState<Partial<FireAlarmConfig>>({
    panelName: 'FACP-MAIN-01 (Notifier NFS-320)',
    panelLocation: 'ห้องควบคุมอาคาร (Control Room) ชั้น 1',
    zone: 'Zone 01',
    loopAddress: 'Loop 1 / Addr 001',
    deviceType: 'Smoke Detector',
    location: '',
    testResult: 'Smoke Activated',
    interlockFunction: '',
    commissionStatus: 'Passed',
    testedBy: 'วิศวกรสมชาย สายฟ้า',
    testedDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const filteredItems = fireAlarmList.filter((item) => {
    const matchSearch =
      item.panelName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.zone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.loopAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.deviceType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.interlockFunction && item.interlockFunction.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.notes && item.notes.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchStatus = selectedStatus === 'ALL' || item.commissionStatus === selectedStatus;
    const matchType = selectedType === 'ALL' || item.deviceType === selectedType;

    return matchSearch && matchStatus && matchType;
  });

  // Calculate quick stats
  const totalCount = fireAlarmList.length;
  const passedCount = fireAlarmList.filter((i) => i.commissionStatus === 'Passed').length;
  const inProgressCount = fireAlarmList.filter((i) => i.commissionStatus === 'In Progress').length;
  const interlockCount = fireAlarmList.filter((i) => i.deviceType === 'Control Module (Interlock)' || (i.interlockFunction && i.interlockFunction.length > 0)).length;

  const handleOpenAdd = () => {
    setEditingItem(null);
    const nextAddr = fireAlarmList.length + 1;
    const addrStr = nextAddr < 10 ? `00${nextAddr}` : nextAddr < 100 ? `0${nextAddr}` : `${nextAddr}`;
    setForm({
      panelName: 'FACP-MAIN-01 (Notifier NFS-320)',
      panelLocation: 'ห้องควบคุมอาคาร (Control Room) ชั้น 1',
      zone: `Zone 0${(nextAddr % 3) + 1}`,
      loopAddress: `Loop 1 / Addr ${addrStr}`,
      deviceType: 'Smoke Detector',
      location: `โถงทางเดิน ชั้น ${(nextAddr % 5) + 1}`,
      testResult: 'Smoke Activated',
      interlockFunction: '',
      commissionStatus: 'Passed',
      testedBy: 'วิศวกรสมชาย สายฟ้า',
      testedDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: FireAlarmConfig) => {
    setEditingItem(item);
    setForm(item);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.panelName || !form.deviceType || !form.loopAddress) return;

    const newItem: FireAlarmConfig = {
      id: editingItem ? editingItem.id : `fa-${Date.now()}`,
      projectId,
      panelName: form.panelName || '',
      panelLocation: form.panelLocation || '',
      zone: form.zone || 'Zone 01',
      loopAddress: form.loopAddress || '',
      deviceType: (form.deviceType as FireAlarmConfig['deviceType']) || 'Smoke Detector',
      location: form.location || '',
      testResult: (form.testResult as FireAlarmConfig['testResult']) || 'Smoke Activated',
      interlockFunction: form.interlockFunction || '',
      commissionStatus: (form.commissionStatus as CommissionStatus) || 'Passed',
      testedBy: form.testedBy || '',
      testedDate: form.testedDate || new Date().toISOString().split('T')[0],
      notes: form.notes || '',
    };

    StorageService.saveFireAlarm(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('คุณต้องการลบข้อมูลอุปกรณ์ Fire Alarm นี้หรือไม่?')) {
      StorageService.deleteFireAlarm(id);
      onRefresh();
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'ชื่อตู้ควบคุม (Panel Name)',
      'ตำแหน่งตู้ควบคุม',
      'Zone',
      'Loop / Address',
      'ประเภทอุปกรณ์ (Device Type)',
      'ตำแหน่งติดตั้งอุปกรณ์',
      'ผลการทดสอบ (Test Result)',
      'ฟังก์ชันเชื่อมโยง (Interlock)',
      'สถานะคอมมิสชันนิ่ง',
      'ผู้ทดสอบ',
      'วันที่ทดสอบ',
      'หมายเหตุ',
    ];

    const rows = filteredItems.map((item) => [
      item.panelName,
      item.panelLocation,
      item.zone,
      item.loopAddress,
      item.deviceType,
      item.location,
      item.testResult,
      item.interlockFunction || '',
      item.commissionStatus,
      item.testedBy || '',
      item.testedDate || '',
      item.notes || '',
    ]);

    StorageService.exportTableToCSV('fire_alarm_commissioning_data', headers, rows);
  };

  const statusBadge = (status: CommissionStatus) => {
    switch (status) {
      case 'Passed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Passed
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> In Progress
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3.5 h-3.5 text-red-600" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
            Pending
          </span>
        );
    }
  };

  const getDeviceIcon = (type: FireAlarmConfig['deviceType']) => {
    switch (type) {
      case 'Smoke Detector':
      case 'Duct Smoke Detector':
      case 'Beam Detector':
        return <Radio className="w-4 h-4 text-rose-500 shrink-0" />;
      case 'Heat Detector':
        return <Flame className="w-4 h-4 text-amber-500 shrink-0" />;
      case 'Manual Pull Station':
        return <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />;
      case 'Horn Strobe / Sounder':
        return <BellRing className="w-4 h-4 text-orange-500 shrink-0" />;
      case 'Control Module (Interlock)':
        return <Workflow className="w-4 h-4 text-purple-600 shrink-0" />;
      default:
        return <Flame className="w-4 h-4 text-rose-600 shrink-0" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Engineering Summary Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold geo-badge text-slate-400 block">อุปกรณ์ทั้งหมด</span>
            <div className="text-xl font-heading font-black text-slate-900 font-mono mt-0.5">
              {totalCount} <span className="text-xs font-normal text-slate-500 font-sans">จุด</span>
            </div>
          </div>
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
            <Flame className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold geo-badge text-slate-400 block">ผ่านการคอมมิสชันนิ่ง</span>
            <div className="text-xl font-heading font-black text-emerald-600 font-mono mt-0.5">
              {passedCount} / {totalCount}
            </div>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold geo-badge text-slate-400 block">กำลังทดสอบ (In Progress)</span>
            <div className="text-xl font-heading font-black text-amber-600 font-mono mt-0.5">
              {inProgressCount} <span className="text-xs font-normal text-slate-500 font-sans">จุด</span>
            </div>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold geo-badge text-slate-400 block">ฟังก์ชัน Interlock</span>
            <div className="text-xl font-heading font-black text-purple-600 font-mono mt-0.5">
              {interlockCount} <span className="text-xs font-normal text-slate-500 font-sans">คำสั่ง</span>
            </div>
          </div>
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl border border-purple-100">
            <Workflow className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหา Zone, Address, ประเภทอุปกรณ์, ตำแหน่ง, Interlock..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">ประเภทอุปกรณ์ทั้งหมด (All Devices)</option>
            <option value="Smoke Detector">Smoke Detector (ตรวจจับควัน)</option>
            <option value="Heat Detector">Heat Detector (ตรวจจับความร้อน)</option>
            <option value="Manual Pull Station">Manual Pull Station (แจ้งด้วยมือ)</option>
            <option value="Horn Strobe / Sounder">Horn Strobe (เสียงและแสงไฟ)</option>
            <option value="Control Module (Interlock)">Control Module (สั่งงานตัดไฟ/Interlock)</option>
            <option value="Monitor Module">Monitor Module (รับสัญญาณภายนอก)</option>
            <option value="Duct Smoke Detector">Duct Smoke Detector (ในท่อลม)</option>
            <option value="Beam Detector">Beam Detector (ลำแสง)</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">ทุกสถานะ (All Status)</option>
            <option value="Passed">Passed (ผ่าน)</option>
            <option value="In Progress">In Progress (กำลังทดสอบ)</option>
            <option value="Pending">Pending (รอดำเนินการ)</option>
            <option value="Failed">Failed (ไม่ผ่าน)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 border border-slate-200"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 border border-rose-200 shadow-2xs"
            title="ส่งออกตาราง Fire Alarm เป็น PDF"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs border border-rose-400/30"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มอุปกรณ์ Fire Alarm</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-200 font-bold uppercase tracking-wider text-[11px] bg-geometric-lines">
                <th className="py-3 px-4">Loop / Address & Zone</th>
                <th className="py-3 px-4">ประเภทอุปกรณ์ (Device Type)</th>
                <th className="py-3 px-4">ตำแหน่งติดตั้ง (Location)</th>
                <th className="py-3 px-4">ตู้ควบคุม (FACP Panel)</th>
                <th className="py-3 px-4">ผลการทดสอบ (Test Result)</th>
                <th className="py-3 px-4">ฟังก์ชันเชื่อมโยง (Interlock)</th>
                <th className="py-3 px-4">ผู้ทดสอบ / วันที่</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    <Flame className="w-8 h-8 mx-auto mb-2 opacity-30 text-rose-500" />
                    ยังไม่มีข้อมูลตั้งค่าอุปกรณ์ระบบแจ้งเหตุเพลิงไหม้ (Fire Alarm) ในตารางนี้
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div className="font-mono text-xs text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md inline-block border border-rose-200/60 mb-0.5">
                        {item.loopAddress}
                      </div>
                      <div className="text-[10px] font-bold text-slate-500 uppercase">
                        {item.zone}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-semibold text-slate-800">
                      <div className="flex items-center gap-1.5">
                        {getDeviceIcon(item.deviceType)}
                        <span>{item.deviceType}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-medium text-slate-800">
                      {item.location || '-'}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{item.panelName}</div>
                      <div className="text-[10px] text-slate-400">{item.panelLocation}</div>
                    </td>

                    <td className="py-3 px-4 font-medium">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200 inline-block text-[11px]">
                        {item.testResult}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      {item.interlockFunction ? (
                        <div className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-1 rounded-md border border-purple-200/60 flex items-start gap-1">
                          <Workflow className="w-3.5 h-3.5 text-purple-600 mt-0.5 shrink-0" />
                          <span>{item.interlockFunction}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-mono">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-600">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                        <UserCheck className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{item.testedBy || '-'}</span>
                      </div>
                      {item.testedDate && (
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{item.testedDate}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">{statusBadge(item.commissionStatus)}</td>

                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                          title="แก้ไข"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="ลบ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingItem ? 'แก้ไขข้อมูลอุปกรณ์ Fire Alarm' : 'เพิ่มข้อมูลตั้งค่าอุปกรณ์ Fire Alarm'
        }
        subtitle="7. ตารางการตั้งค่าและคอมมิสชันนิ่งระบบแจ้งเหตุเพลิงไหม้ (FACP, Loop, Address, Interlock)"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่อตู้ควบคุม (FACP Panel) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น FACP-MAIN-01 (Notifier NFS-320)"
                value={form.panelName}
                onChange={(e) => setForm({ ...form, panelName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ตำแหน่งตู้ควบคุม FACP
              </label>
              <input
                type="text"
                placeholder="เช่น ห้องควบคุมอาคาร (Control Room) ชั้น 1"
                value={form.panelLocation}
                onChange={(e) => setForm({ ...form, panelLocation: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Zone <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น Zone 01"
                value={form.zone}
                onChange={(e) => setForm({ ...form, zone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Loop / Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น Loop 1 / Addr 005"
                value={form.loopAddress}
                onChange={(e) => setForm({ ...form, loopAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ประเภทอุปกรณ์ (Device Type) <span className="text-red-500">*</span>
              </label>
              <select
                value={form.deviceType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    deviceType: e.target.value as FireAlarmConfig['deviceType'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 cursor-pointer font-semibold"
              >
                <option value="Smoke Detector">Smoke Detector (ตรวจจับควัน)</option>
                <option value="Heat Detector">Heat Detector (ตรวจจับความร้อน)</option>
                <option value="Manual Pull Station">Manual Pull Station (คันโยกแจ้งเหตุ)</option>
                <option value="Horn Strobe / Sounder">Horn Strobe / Sounder (เสียง/แสงแฟลช)</option>
                <option value="Control Module (Interlock)">Control Module (โมดูลสั่งงาน Interlock)</option>
                <option value="Monitor Module">Monitor Module (โมดูลรับสัญญาณ)</option>
                <option value="Duct Smoke Detector">Duct Smoke Detector (ในท่อส่งลม)</option>
                <option value="Beam Detector">Beam Detector (ตรวจจับด้วยลำแสง)</option>
                <option value="Other">Other (อุปกรณ์อื่นๆ)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ตำแหน่งติดตั้งอุปกรณ์ (Location)
              </label>
              <input
                type="text"
                placeholder="เช่น โถงลิฟต์ ชั้น 1, ห้อง Server ชั้น 2"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ผลการทดสอบ (Test Result)
              </label>
              <select
                value={form.testResult}
                onChange={(e) =>
                  setForm({
                    ...form,
                    testResult: e.target.value as FireAlarmConfig['testResult'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 cursor-pointer"
              >
                <option value="Normal / Non-Alarm">Normal / Non-Alarm (สถานะปกติ)</option>
                <option value="Smoke Activated">Smoke Activated (ทดสอบพ่นควันแล้ว Alarm)</option>
                <option value="Heat Activated">Heat Activated (ทดสอบความร้อนแล้ว Alarm)</option>
                <option value="Manual Activated">Manual Activated (ทดสอบดึงคันโยกแล้ว Alarm)</option>
                <option value="Interlock Triggered">Interlock Triggered (สั่งงาน Relays/Interlock)</option>
                <option value="Fault / Trouble">Fault / Trouble (สายหลุด/อุปกรณ์ขัดข้อง)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ฟังก์ชันการเชื่อมโยงสั่งงาน (Interlock / Cause & Effect)
            </label>
            <input
              type="text"
              placeholder="เช่น สั่งปลดล็อกประตู Access Control / สั่ง Lift Recall ลงชั้น 1 / ปิดพัดลม AHU"
              value={form.interlockFunction}
              onChange={(e) => setForm({ ...form, interlockFunction: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 font-semibold text-purple-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                วิศวกรผู้ทำการทดสอบ
              </label>
              <input
                type="text"
                placeholder="เช่น วิศวกรสมชาย สายฟ้า"
                value={form.testedBy}
                onChange={(e) => setForm({ ...form, testedBy: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                วันที่ทดสอบ (Test Date)
              </label>
              <input
                type="date"
                value={form.testedDate}
                onChange={(e) => setForm({ ...form, testedDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานะการคอมมิสชันนิ่ง
              </label>
              <select
                value={form.commissionStatus}
                onChange={(e) =>
                  setForm({ ...form, commissionStatus: e.target.value as CommissionStatus })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 cursor-pointer font-bold"
              >
                <option value="Passed">Passed (ผ่านการทดสอบสมบูรณ์)</option>
                <option value="In Progress">In Progress (กำลังทดสอบสอบเทียบ)</option>
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="Failed">Failed (ไม่ผ่านการทดสอบ)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              placeholder="รายละเอียดการทดสอบ Response Time, สัญญาณรบกวน, การแก้ไขสายสัญญาณ"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg shadow-md border border-rose-400/30"
            >
              {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มอุปกรณ์ Fire Alarm'}
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<FireAlarmConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางทดสอบและคอมมิสชันนิ่งระบบแจ้งเหตุเพลิงไหม้ (Fire Alarm Testing Table)"
        subtitle="ตารางรายละเอียดโซน, Loop/Address, ประเภทอุปกรณ์, ผลการทดสอบ และฟังก์ชัน Interlock ตัดไฟฟ้า/ลิฟต์/พัดลม"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((i) => i.commissionStatus === 'Passed').length,
          pending: filteredItems.filter((i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress').length,
          failed: filteredItems.filter((i) => i.commissionStatus === 'Failed').length,
        }}
        columns={[
          { header: 'ตู้ FACP / Zone', accessor: (item) => `${item.panelName} (${item.zone})`, className: 'font-bold' },
          { header: 'Loop / Address', accessor: (item) => item.loopAddress, className: 'font-mono font-bold text-rose-900' },
          { header: 'ประเภทอุปกรณ์', accessor: (item) => item.deviceType },
          { header: 'ตำแหน่งติดตั้ง', accessor: (item) => item.location },
          { header: 'ผลการทดสอบ', accessor: (item) => item.testResult },
          { header: 'Interlock Function', accessor: (item) => item.interlockFunction || '-', className: 'font-mono text-[10px]' },
          { header: 'ผู้ทดสอบ / วันที่', accessor: (item) => `${item.testedBy} (${item.testedDate})` },
          { header: 'สถานะ', accessor: (item) => item.commissionStatus, className: 'font-bold' },
        ]}
      />
    </div>
  );
};

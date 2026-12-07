import React, { useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  DoorClosed,
  CheckCircle2,
  Clock,
  XCircle,
  Flame,
  ShieldAlert,
  KeyRound,
  Fingerprint,
  QrCode,
  Printer,
} from 'lucide-react';
import { AccessControlConfig, CommissionStatus } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface AccessControlConfigTableProps {
  projectId: string;
  accessControlList: AccessControlConfig[];
  onRefresh: () => void;
}

export const AccessControlConfigTable: React.FC<AccessControlConfigTableProps> = ({
  projectId,
  accessControlList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AccessControlConfig | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  const [form, setForm] = useState<Partial<AccessControlConfig>>({
    controllerName: 'ACC-CTRL-FL01',
    controllerLocation: 'ตู้ควบคุม Access Control ชั้น 1',
    controllerIp: '192.168.30.10',
    doorName: '',
    doorNumber: 'DOOR-01',
    readerType: 'Card Reader',
    lockType: 'EM Lock (Magnetic)',
    doorContactSensor: 'Normal Closed',
    exitButtonType: 'Touchless Sensor',
    fireAlarmInterlock: true,
    timezoneSchedule: '24/7 Access',
    commissionStatus: 'Passed',
    notes: '',
  });

  const filteredItems = accessControlList.filter((item) => {
    const matchSearch =
      item.controllerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.doorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.controllerIp.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.readerType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.lockType.toLowerCase().includes(searchTerm.toLowerCase());

    const matchStatus = selectedStatus === 'ALL' || item.commissionStatus === selectedStatus;

    return matchSearch && matchStatus;
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    const nextDoor = accessControlList.length + 1;
    setForm({
      controllerName: `ACC-CTRL-FL01`,
      controllerLocation: 'ตู้ควบคุม Access Control ชั้น 1',
      controllerIp: '192.168.30.10',
      doorName: `ประตูห้องทำงาน ${100 + nextDoor}`,
      doorNumber: `DOOR-${nextDoor < 10 ? '0' + nextDoor : nextDoor}`,
      readerType: 'Face Recognition',
      lockType: 'EM Lock (Magnetic)',
      doorContactSensor: 'Normal Closed',
      exitButtonType: 'Touchless Sensor',
      fireAlarmInterlock: true,
      timezoneSchedule: '24/7 Access',
      commissionStatus: 'Passed',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: AccessControlConfig) => {
    setEditingItem(item);
    setForm(item);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.controllerName || !form.doorName) return;

    const newItem: AccessControlConfig = {
      id: editingItem ? editingItem.id : `acc-${Date.now()}`,
      projectId,
      controllerName: form.controllerName || '',
      controllerLocation: form.controllerLocation || '',
      controllerIp: form.controllerIp || '',
      doorName: form.doorName || '',
      doorNumber: String(form.doorNumber || 'DOOR-01'),
      readerType: form.readerType || 'Card Reader',
      lockType: form.lockType || 'EM Lock (Magnetic)',
      doorContactSensor: form.doorContactSensor || 'Normal Closed',
      exitButtonType: form.exitButtonType || 'Touchless Sensor',
      fireAlarmInterlock: !!form.fireAlarmInterlock,
      timezoneSchedule: form.timezoneSchedule || '24/7 Access',
      commissionStatus: (form.commissionStatus as CommissionStatus) || 'Passed',
      notes: form.notes || '',
    };

    StorageService.saveAccessControl(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('คุณต้องการลบข้อมูลการตั้งค่าประตู Access Control นี้หรือไม่?')) {
      StorageService.deleteAccessControl(id);
      onRefresh();
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'ชื่อ Controller',
      'ตำแหน่ง Controller',
      'Controller IP',
      'ชื่อประตู / ตำแหน่ง',
      'หมายเลขประตู',
      'ประเภทหัวอ่าน (Reader Type)',
      'ประเภทกลอนประตู (Lock Type)',
      'Door Contact Sensor',
      'ปุ่มทางออก (Exit Button)',
      'Fire Alarm Interlock',
      'Timezone Schedule',
      'สถานะการคอมมิสชันนิ่ง',
      'หมายเหตุ',
    ];

    const rows = filteredItems.map((item) => [
      item.controllerName,
      item.controllerLocation,
      item.controllerIp,
      item.doorName,
      item.doorNumber,
      item.readerType,
      item.lockType,
      item.doorContactSensor,
      item.exitButtonType,
      item.fireAlarmInterlock ? 'เชื่อมต่อ (Override Unlock)' : 'ไม่ได้เชื่อมต่อ',
      item.timezoneSchedule,
      item.commissionStatus,
      item.notes || '',
    ]);

    StorageService.exportTableToCSV('access_control_configurations', headers, rows);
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

  return (
    <div className="space-y-4">
      {/* Top Filter & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหา Controller, ประตู, IP, Reader, Lock..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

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
            title="ส่งออกตาราง Access Control เป็น PDF"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มตั้งค่าประตู Access Control</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">ชื่อประตู / ตำแหน่ง</th>
                <th className="py-3 px-4">Controller / IP Address</th>
                <th className="py-3 px-4">ประเภทหัวอ่าน (Reader)</th>
                <th className="py-3 px-4">ประเภทกลอน (Lock)</th>
                <th className="py-3 px-4">ปุ่มทางออก / เซนเซอร์</th>
                <th className="py-3 px-4 text-center">Fire Interlock</th>
                <th className="py-3 px-4">ตารางเวลา (Schedule)</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    <DoorClosed className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    ยังไม่มีข้อมูลตั้งค่าระบบ Access Control ในตารางนี้
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                        <div>
                          <div>{item.doorName}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {item.doorNumber}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{item.controllerName}</div>
                      <div className="text-[10px] font-mono text-blue-700 font-bold">
                        {item.controllerIp}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200 inline-block my-0.5">
                        {item.readerType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-indigo-700">{item.lockType}</td>
                    <td className="py-3 px-4 text-slate-700">
                      <div>{item.exitButtonType}</div>
                      <div className="text-[10px] text-slate-400">Sensor: {item.doorContactSensor}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {item.fireAlarmInterlock ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                          <Flame className="w-3 h-3 text-red-600" /> Connected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                          N/A
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {item.timezoneSchedule}
                    </td>
                    <td className="py-3 px-4">{statusBadge(item.commissionStatus)}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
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
          editingItem ? 'แก้ไขการตั้งค่าประตู Access Control' : 'เพิ่มการตั้งค่าประตู Access Control'
        }
        subtitle="6. ตารางการตั้งค่าระบบ Access Control (Reader, Lock, Fire Alarm Interlock)"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่อ Controller <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น ACC-CTRL-FL01"
                value={form.controllerName}
                onChange={(e) => setForm({ ...form, controllerName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ตำแหน่งตู้ Controller
              </label>
              <input
                type="text"
                placeholder="เช่น ตู้ควบคุม Access Control ด้านข้างลิฟต์ ชั้น 1"
                value={form.controllerLocation}
                onChange={(e) => setForm({ ...form, controllerLocation: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Controller IP Address
              </label>
              <input
                type="text"
                placeholder="เช่น 192.168.30.10"
                value={form.controllerIp}
                onChange={(e) => setForm({ ...form, controllerIp: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่อประตู / ตำแหน่ง <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น ประตูทางเข้าโถงลิฟต์หลัก ชั้น 1"
                value={form.doorName}
                onChange={(e) => setForm({ ...form, doorName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                หมายเลขประตู / Port ID
              </label>
              <input
                type="text"
                placeholder="เช่น DOOR-01"
                value={form.doorNumber}
                onChange={(e) => setForm({ ...form, doorNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ประเภทหัวอ่าน (Reader Type)
              </label>
              <select
                value={form.readerType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    readerType: e.target.value as AccessControlConfig['readerType'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="Card Reader">Card Reader (บัตร Proximity/Mifare)</option>
                <option value="Fingerprint">Fingerprint (สแกนลายนิ้วมือ)</option>
                <option value="Face Recognition">Face Recognition (สแกนใบหน้า)</option>
                <option value="Keypad Pin">Keypad Pin (กดรหัส)</option>
                <option value="Multi-Factor / QR">Multi-Factor / QR Code</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ประเภทกลอนประตู (Lock Type)
              </label>
              <select
                value={form.lockType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lockType: e.target.value as AccessControlConfig['lockType'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="EM Lock (Magnetic)">EM Lock (กลอนแม่เหล็กไฟฟ้า)</option>
                <option value="Electric Strike">Electric Strike (กลอนไฟฟ้ากล่องลิ้น)</option>
                <option value="Drop Bolt">Drop Bolt (กลอนเดือยไฟฟ้า)</option>
                <option value="Turnstile / Gate">Turnstile / Flap Barrier (เครื่องกั้นทางเข้า)</option>
                <option value="Motorized Lock">Motorized Lock (กลอนกลมอเตอร์)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ปุ่มทางออก (Exit Button)
              </label>
              <select
                value={form.exitButtonType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    exitButtonType: e.target.value as AccessControlConfig['exitButtonType'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="Touchless Sensor">Touchless Sensor (ปุ่มไร้สัมผัส)</option>
                <option value="Push Button">Push Button (ปุ่มกดแบบกลไก)</option>
                <option value="Break Glass Emergency">Break Glass Emergency (กล่องกระจกฉุกเฉิน)</option>
                <option value="Motion Sensor">Motion Sensor (เซนเซอร์จับการเคลื่อนไหว)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานะเซนเซอร์ประตู (Door Contact)
              </label>
              <select
                value={form.doorContactSensor}
                onChange={(e) =>
                  setForm({
                    ...form,
                    doorContactSensor: e.target.value as AccessControlConfig['doorContactSensor'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="Normal Closed">Normal Closed (NC)</option>
                <option value="Normal Open">Normal Open (NO)</option>
                <option value="None">None (ไม่ใช้เซนเซอร์ประตู)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                กำหนดตารางเวลาเข้า-ออก (Time Zone Schedule)
              </label>
              <input
                type="text"
                placeholder="เช่น 24/7 Access, จันทร์-ศุกร์ 08:00-18:00"
                value={form.timezoneSchedule}
                onChange={(e) => setForm({ ...form, timezoneSchedule: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="Passed">Passed (ผ่านการทดสอบเปิด-ปิดประตู)</option>
                <option value="In Progress">In Progress (กำลังตั้งสิทธิ์ผู้ใช้)</option>
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="Failed">Failed (กลอนค้าง / สแกนไม่ผ่าน)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 bg-red-50/70 rounded-lg border border-red-200">
            <input
              type="checkbox"
              id="fireInterlockCheck"
              checked={form.fireAlarmInterlock}
              onChange={(e) => setForm({ ...form, fireAlarmInterlock: e.target.checked })}
              className="w-4 h-4 text-red-600 rounded-sm cursor-pointer"
            />
            <label htmlFor="fireInterlockCheck" className="text-xs font-bold text-red-900 cursor-pointer flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-red-600" />
              เชื่อมต่อสัญญาณ Fire Alarm Interlock (ปลดล็อกกลอนประตูอัตโนมัติเมื่อเกิดเพลิงไหม้)
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              placeholder="ผลการทดสอบ Fire Override หรือการปรับแต่งระยะเวลาปลดล็อก (Door Unlock Delay)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-md"
            >
              {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มตั้งค่าประตู'}
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<AccessControlConfig>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางการตั้งค่าระบบควบคุมการเข้า-ออก (Access Control Configuration Table)"
        subtitle="ตารางรายละเอียดตำแหน่งประตู, บอร์ด Controller, หัวอ่าน Reader, กลอนไฟฟ้า, และ Fire Alarm Interlock"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((i) => i.commissionStatus === 'Passed').length,
          pending: filteredItems.filter((i) => i.commissionStatus === 'Pending' || i.commissionStatus === 'In Progress').length,
          failed: filteredItems.filter((i) => i.commissionStatus === 'Failed').length,
        }}
        columns={[
          { header: 'ชื่อประตู / ตำแหน่ง', accessor: (item) => `${item.doorName} (${item.doorNumber})`, className: 'font-bold' },
          { header: 'Controller / IP Address', accessor: (item) => `${item.controllerName} (${item.controllerIp})`, className: 'font-mono' },
          { header: 'ประเภทหัวอ่าน Reader', accessor: (item) => item.readerType },
          { header: 'ประเภทกลอน Lock', accessor: (item) => item.lockType },
          { header: 'Door Sensor & Exit', accessor: (item) => `${item.doorContactSensor} / ${item.exitButtonType}` },
          {
            header: 'Fire Interlock',
            accessor: (item) => (
              <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${item.fireAlarmInterlock ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                {item.fireAlarmInterlock ? 'ปลดล็อกอัตโนมัติ (Active)' : 'ไม่มี'}
              </span>
            ),
          },
          { header: 'สถานะ', accessor: (item) => item.commissionStatus, className: 'font-bold' },
        ]}
      />
    </div>
  );
};

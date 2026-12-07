import React, { useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Globe,
  Wifi,
  WifiOff,
  CheckCircle2,
  Network,
  Printer,
} from 'lucide-react';
import { IpSetting, SystemType } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface IpSettingTableProps {
  projectId: string;
  ipSettingList: IpSetting[];
  onRefresh: () => void;
  onOpenBatchGenerator: () => void;
}

export const IpSettingTable: React.FC<IpSettingTableProps> = ({
  projectId,
  ipSettingList,
  onRefresh,
  onOpenBatchGenerator,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSystem, setSelectedSystem] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<IpSetting | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  const [form, setForm] = useState<Partial<IpSetting>>({
    deviceName: '',
    systemType: 'CCTV',
    macAddress: '',
    ipAddress: '',
    subnetMask: '255.255.255.0',
    gateway: '192.168.1.1',
    dnsPrimary: '8.8.8.8',
    dnsSecondary: '1.1.1.1',
    vlanId: 'VLAN 10',
    switchPort: '',
    status: 'Online',
    notes: '',
  });

  const filteredItems = ipSettingList.filter((item) => {
    const matchSearch =
      item.deviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.macAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.ipAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.gateway.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.switchPort && item.switchPort.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchSystem = selectedSystem === 'ALL' || item.systemType === selectedSystem;

    return matchSearch && matchSystem;
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      deviceName: '',
      systemType: 'CCTV',
      macAddress: '00:1A:2B:3C:4D:5E',
      ipAddress: '192.168.20.100',
      subnetMask: '255.255.255.0',
      gateway: '192.168.20.254',
      dnsPrimary: '8.8.8.8',
      dnsSecondary: '8.8.4.4',
      vlanId: 'VLAN 20',
      switchPort: '',
      status: 'Online',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: IpSetting) => {
    setEditingItem(item);
    setForm(item);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.deviceName || !form.ipAddress) return;

    const newItem: IpSetting = {
      id: editingItem ? editingItem.id : `ip-${Date.now()}`,
      projectId,
      deviceName: form.deviceName || '',
      systemType: (form.systemType as SystemType) || 'CCTV',
      macAddress: form.macAddress || '',
      ipAddress: form.ipAddress || '',
      subnetMask: form.subnetMask || '',
      gateway: form.gateway || '',
      dnsPrimary: form.dnsPrimary || '8.8.8.8',
      dnsSecondary: form.dnsSecondary || '',
      vlanId: form.vlanId || '',
      switchPort: form.switchPort || '',
      status: form.status || 'Online',
      notes: form.notes || '',
    };

    StorageService.saveIpSetting(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('คุณต้องการลบข้อมูลการตั้งค่า IP นี้หรือไม่?')) {
      StorageService.deleteIpSetting(id);
      onRefresh();
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'ชื่ออุปกรณ์ / Hostname',
      'ระบบ',
      'MAC Address',
      'IP Address',
      'Subnet Mask',
      'Default Gateway',
      'Primary DNS',
      'Secondary DNS',
      'VLAN ID',
      'Switch Port',
      'สถานะการเชื่อมต่อ',
    ];

    const rows = filteredItems.map((item) => [
      item.deviceName,
      item.systemType,
      item.macAddress,
      item.ipAddress,
      item.subnetMask,
      item.gateway,
      item.dnsPrimary,
      item.dnsSecondary || '',
      item.vlanId || '',
      item.switchPort || '',
      item.status,
    ]);

    StorageService.exportTableToCSV('ip_settings_list', headers, rows);
  };

  const toggleStatus = (item: IpSetting) => {
    const nextStatus = item.status === 'Online' ? 'Offline' : 'Online';
    StorageService.saveIpSetting({ ...item, status: nextStatus });
    onRefresh();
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
              placeholder="ค้นหา IP, MAC Address, ชื่ออุปกรณ์, Port..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={selectedSystem}
            onChange={(e) => setSelectedSystem(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">ทุกระบบ (All Systems)</option>
            <option value="CCTV">CCTV System</option>
            <option value="Access Control">Access Control System</option>
            <option value="Fire Alarm">Fire Alarm System</option>
            <option value="Network">Network Infrastructure</option>
            <option value="Other">อื่นๆ</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenBatchGenerator}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 border border-blue-200"
            title="สร้างรายการ IP และ MAC ต่อเนื่องอัตโนมัติ"
          >
            <Network className="w-3.5 h-3.5" />
            <span>สร้างช่วง IP อัตโนมัติ</span>
          </button>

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
            title="ส่งออกตารางตั้งค่า IP Address เป็น PDF"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มตั้งค่า IP ใหม่</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">อุปกรณ์ / Hostname</th>
                <th className="py-3 px-4">ระบบ</th>
                <th className="py-3 px-4">MAC Address</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Subnet Mask</th>
                <th className="py-3 px-4">Default Gateway</th>
                <th className="py-3 px-4">DNS (Primary / Sec)</th>
                <th className="py-3 px-4">VLAN / Port</th>
                <th className="py-3 px-4 text-center">การเชื่อมต่อ</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    <Globe className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    ยังไม่มีข้อมูลการตั้งค่า IP address ในตารางนี้
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{item.deviceName}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        {item.systemType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 bg-slate-50 px-2 py-1 rounded-md border border-slate-200 inline-block my-1">
                      {item.macAddress}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-700 text-sm">
                      {item.ipAddress}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{item.subnetMask}</td>
                    <td className="py-3 px-4 font-mono text-slate-800">{item.gateway}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">
                      <div>{item.dnsPrimary}</div>
                      {item.dnsSecondary && (
                        <div className="text-[10px] text-slate-400">{item.dnsSecondary}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      <span className="text-indigo-700 font-bold">{item.vlanId || '-'}</span>
                      {item.switchPort && (
                        <div className="text-[10px] text-slate-500">{item.switchPort}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => toggleStatus(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold cursor-pointer transition-transform active:scale-95 ${
                          item.status === 'Online'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-100 text-slate-600 border border-slate-300'
                        }`}
                        title="คลิกเพื่อสลับสถานะ Online/Offline"
                      >
                        {item.status === 'Online' ? (
                          <>
                            <Wifi className="w-3.5 h-3.5 text-emerald-600" /> Online
                          </>
                        ) : (
                          <>
                            <WifiOff className="w-3.5 h-3.5 text-slate-400" /> Offline
                          </>
                        )}
                      </button>
                    </td>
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
        title={editingItem ? 'แก้ไขการตั้งค่า IP Address' : 'เพิ่มการตั้งค่า IP Address'}
        subtitle="3. ตารางการตั้งค่า IP address (MAC, IP, Subnet, Gateway, DNS)"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่ออุปกรณ์ / Hostname <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น CAM-FL01-LOBBY, NVR-MAIN"
                value={form.deviceName}
                onChange={(e) => setForm({ ...form, deviceName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ประเภทระบบ</label>
              <select
                value={form.systemType}
                onChange={(e) => setForm({ ...form, systemType: e.target.value as SystemType })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="CCTV">CCTV System</option>
                <option value="Access Control">Access Control System</option>
                <option value="Fire Alarm">Fire Alarm System</option>
                <option value="Network">Network Infrastructure</option>
                <option value="Other">อื่นๆ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                หมายเลข MAC Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 00:1A:2B:3C:4D:5E"
                value={form.macAddress}
                onChange={(e) => setForm({ ...form, macAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                IP Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 192.168.20.101"
                value={form.ipAddress}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Subnet Mask <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 255.255.255.0"
                value={form.subnetMask}
                onChange={(e) => setForm({ ...form, subnetMask: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Default Gateway <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 192.168.20.254"
                value={form.gateway}
                onChange={(e) => setForm({ ...form, gateway: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Primary DNS <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 8.8.8.8"
                value={form.dnsPrimary}
                onChange={(e) => setForm({ ...form, dnsPrimary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Secondary DNS</label>
              <input
                type="text"
                placeholder="เช่น 1.1.1.1"
                value={form.dnsSecondary}
                onChange={(e) => setForm({ ...form, dnsSecondary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">VLAN ID</label>
              <input
                type="text"
                placeholder="เช่น VLAN 20"
                value={form.vlanId}
                onChange={(e) => setForm({ ...form, vlanId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Switch / Patch Panel Port
              </label>
              <input
                type="text"
                placeholder="เช่น SW-FL1 Port 12"
                value={form.switchPort}
                onChange={(e) => setForm({ ...form, switchPort: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                สถานะการเชื่อมต่อ
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'Online' | 'Offline' | 'Pending' })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="Online">Online (เชื่อมต่อสำเร็จ)</option>
                <option value="Offline">Offline (ขาดการติดต่อ)</option>
                <option value="Pending">Pending (รอดำเนินการ)</option>
              </select>
            </div>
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
              {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูล IP'}
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<IpSetting>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางการตั้งค่า IP Address และ MAC Address (IP Address Configuration Table)"
        subtitle="ตารางแผนผัง IP Address, MAC Address, Subnet Mask, Default Gateway, DNS และ Switch Port"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
          passed: filteredItems.filter((i) => i.status === 'Online').length,
          failed: filteredItems.filter((i) => i.status === 'Offline').length,
        }}
        columns={[
          { header: 'อุปกรณ์ / Hostname', accessor: (item) => item.deviceName, className: 'font-bold' },
          { header: 'ระบบ', accessor: (item) => item.systemType },
          { header: 'MAC Address', accessor: (item) => item.macAddress, className: 'font-mono text-[10px]' },
          { header: 'IP Address', accessor: (item) => item.ipAddress, className: 'font-mono font-bold text-blue-900' },
          { header: 'Subnet Mask', accessor: (item) => item.subnetMask, className: 'font-mono' },
          { header: 'Gateway', accessor: (item) => item.gateway, className: 'font-mono font-bold' },
          { header: 'VLAN / Port', accessor: (item) => `${item.vlanId} ${item.switchPort ? '(' + item.switchPort + ')' : ''}`, className: 'font-mono' },
          { header: 'สถานะ', accessor: (item) => item.status, className: 'font-bold' },
        ]}
      />
    </div>
  );
};

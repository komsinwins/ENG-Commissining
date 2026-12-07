import React, { useState } from 'react';
import { Plus, Search, Download, Edit2, Trash2, Network, ShieldCheck, Printer } from 'lucide-react';
import { VlanIpRange, SystemType } from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal } from './TablePdfExportModal';

interface VlanIpRangeTableProps {
  projectId: string;
  vlanList: VlanIpRange[];
  onRefresh: () => void;
}

export const VlanIpRangeTable: React.FC<VlanIpRangeTableProps> = ({
  projectId,
  vlanList,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VlanIpRange | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  const [form, setForm] = useState<Partial<VlanIpRange>>({
    systemType: 'CCTV',
    vlanId: 'VLAN 10',
    vlanName: '',
    networkSubnet: '192.168.10.0/24',
    ipRangeStart: '192.168.10.1',
    ipRangeEnd: '192.168.10.254',
    gateway: '192.168.10.254',
    subnetMask: '255.255.255.0',
    purpose: '',
  });

  const filteredItems = vlanList.filter(
    (item) =>
      item.vlanId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.vlanName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.networkSubnet.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.systemType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.purpose.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      systemType: 'CCTV',
      vlanId: `VLAN ${10 * (vlanList.length + 1)}`,
      vlanName: '',
      networkSubnet: `192.168.${10 * (vlanList.length + 1)}.0/24`,
      ipRangeStart: `192.168.${10 * (vlanList.length + 1)}.1`,
      ipRangeEnd: `192.168.${10 * (vlanList.length + 1)}.254`,
      gateway: `192.168.${10 * (vlanList.length + 1)}.254`,
      subnetMask: '255.255.255.0',
      purpose: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: VlanIpRange) => {
    setEditingItem(item);
    setForm(item);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.vlanId || !form.networkSubnet) return;

    const newItem: VlanIpRange = {
      id: editingItem ? editingItem.id : `vlan-${Date.now()}`,
      projectId,
      systemType: (form.systemType as SystemType) || 'CCTV',
      vlanId: form.vlanId || '',
      vlanName: form.vlanName || '',
      networkSubnet: form.networkSubnet || '',
      ipRangeStart: form.ipRangeStart || '',
      ipRangeEnd: form.ipRangeEnd || '',
      gateway: form.gateway || '',
      subnetMask: form.subnetMask || '',
      purpose: form.purpose || '',
    };

    StorageService.saveVlan(newItem);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('คุณต้องการลบข้อมูล VLAN นี้หรือไม่?')) {
      StorageService.deleteVlan(id);
      onRefresh();
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'VLAN ID',
      'ชื่อ VLAN',
      'ประเภทระบบ',
      'Network Subnet',
      'IP Range Start',
      'IP Range End',
      'Gateway',
      'Subnet Mask',
      'วัตถุประสงค์ / หมายเหตุ',
    ];

    const rows = filteredItems.map((item) => [
      item.vlanId,
      item.vlanName,
      item.systemType,
      item.networkSubnet,
      item.ipRangeStart,
      item.ipRangeEnd,
      item.gateway,
      item.subnetMask,
      item.purpose,
    ]);

    StorageService.exportTableToCSV('vlan_ip_range_config', headers, rows);
  };

  return (
    <div className="space-y-4">
      {/* Top Filter & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="ค้นหา VLAN ID, ชื่อ VLAN, IP Subnet..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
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
            title="ส่งออกตารางช่วง IP & VLAN เป็น PDF"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่ม VLAN / ช่วง IP ใหม่</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">VLAN ID</th>
                <th className="py-3 px-4">ชื่อ VLAN</th>
                <th className="py-3 px-4">ระบบ</th>
                <th className="py-3 px-4">Network Subnet</th>
                <th className="py-3 px-4">ช่วง IP Address (Start - End)</th>
                <th className="py-3 px-4">Gateway</th>
                <th className="py-3 px-4">Subnet Mask</th>
                <th className="py-3 px-4">วัตถุประสงค์การใช้งาน</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    <Network className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    ยังไม่มีข้อมูลกำหนดช่วง IP และ VLAN ในโครงการนี้
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">
                      <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 rounded-md">
                        {item.vlanId}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{item.vlanName || '-'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        {item.systemType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                      {item.networkSubnet}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-800">
                      <span className="bg-slate-100 text-slate-900 px-2 py-0.5 rounded-sm font-semibold border border-slate-200">
                        {item.ipRangeStart}
                      </span>{' '}
                      <span className="text-slate-400">ถึง</span>{' '}
                      <span className="bg-slate-100 text-slate-900 px-2 py-0.5 rounded-sm font-semibold border border-slate-200">
                        {item.ipRangeEnd}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {item.gateway}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{item.subnetMask}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">{item.purpose || '-'}</td>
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
        title={editingItem ? 'แก้ไขช่วง IP และ VLAN' : 'กำหนดช่วง IP และ VLAN ใหม่'}
        subtitle="2. ตารางกำหนด ช่วง IP Address, VLAN ของแต่ละระบบ"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                VLAN ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น VLAN 10"
                value={form.vlanId}
                onChange={(e) => setForm({ ...form, vlanId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อ VLAN</label>
              <input
                type="text"
                placeholder="เช่น CCTV Surveillance Network"
                value={form.vlanName}
                onChange={(e) => setForm({ ...form, vlanName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ระบบที่เกี่ยวข้อง <span className="text-red-500">*</span>
              </label>
              <select
                value={form.systemType}
                onChange={(e) => setForm({ ...form, systemType: e.target.value as SystemType })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="CCTV">CCTV System</option>
                <option value="Access Control">Access Control System</option>
                <option value="Fire Alarm">Fire Alarm System</option>
                <option value="Network">Network Infrastructure</option>
                <option value="Management">Management Network</option>
                <option value="Other">ประเภทอื่นๆ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Network Subnet / CIDR <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 192.168.10.0/24"
                value={form.networkSubnet}
                onChange={(e) => setForm({ ...form, networkSubnet: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">IP เริ่มต้น (Start)</label>
              <input
                type="text"
                placeholder="เช่น 192.168.10.1"
                value={form.ipRangeStart}
                onChange={(e) => setForm({ ...form, ipRangeStart: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">IP สิ้นสุด (End)</label>
              <input
                type="text"
                placeholder="เช่น 192.168.10.254"
                value={form.ipRangeEnd}
                onChange={(e) => setForm({ ...form, ipRangeEnd: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Default Gateway</label>
              <input
                type="text"
                placeholder="เช่น 192.168.10.254"
                value={form.gateway}
                onChange={(e) => setForm({ ...form, gateway: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              วัตถุประสงค์ / รายละเอียดการใช้งาน
            </label>
            <textarea
              rows={2}
              placeholder="เช่น สำหรับกล้อง IP Camera ชั้น 1-5"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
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
              {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มช่วง IP'}
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Export Modal */}
      <TablePdfExportModal<VlanIpRange>
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title="ตารางกำหนดช่วง IP Address และ VLAN (VLAN & IP Range Scheme)"
        subtitle="ผังการจัดสรรเครือข่าย Subnet, Gateway, Subnet Mask ของแต่ละระบบวิศวกรรม"
        projectId={projectId}
        data={filteredItems}
        summaryStats={{
          total: filteredItems.length,
        }}
        columns={[
          { header: 'VLAN ID', accessor: (item) => item.vlanId, className: 'font-mono font-bold text-blue-900' },
          { header: 'ชื่อ VLAN', accessor: (item) => item.vlanName || '-', className: 'font-bold' },
          { header: 'ระบบ', accessor: (item) => item.systemType },
          { header: 'Network Subnet', accessor: (item) => item.networkSubnet, className: 'font-mono' },
          { header: 'ช่วง IP (Start - End)', accessor: (item) => `${item.ipRangeStart} - ${item.ipRangeEnd}`, className: 'font-mono' },
          { header: 'Gateway', accessor: (item) => item.gateway, className: 'font-mono font-bold' },
          { header: 'Subnet Mask', accessor: (item) => item.subnetMask, className: 'font-mono' },
          { header: 'วัตถุประสงค์', accessor: (item) => item.purpose || '-' },
        ]}
      />
    </div>
  );
};

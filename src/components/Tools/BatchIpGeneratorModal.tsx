import React, { useState } from 'react';
import { Network, Zap } from 'lucide-react';
import { Modal } from '../Modal';
import { IpSetting, SystemType } from '../../types';
import { StorageService } from '../../services/storageService';

interface BatchIpGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onRefresh: () => void;
}

export const BatchIpGeneratorModal: React.FC<BatchIpGeneratorModalProps> = ({
  isOpen,
  onClose,
  projectId,
  onRefresh,
}) => {
  const [prefixName, setPrefixName] = useState('CAM-FL01-');
  const [systemType, setSystemType] = useState<SystemType>('CCTV');
  const [startIp, setStartIp] = useState('192.168.20.101');
  const [count, setCount] = useState(10);
  const [subnetMask, setSubnetMask] = useState('255.255.255.0');
  const [gateway, setGateway] = useState('192.168.20.254');
  const [dnsPrimary, setDnsPrimary] = useState('8.8.8.8');
  const [vlanId, setVlanId] = useState('VLAN 20');
  const [baseMacPrefix, setBaseMacPrefix] = useState('00:1A:2C:4D');

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = startIp.split('.');
    if (parts.length !== 4) {
      alert('รูปแบบ IP Address ไม่ถูกต้อง');
      return;
    }

    const baseIpPart = parts.slice(0, 3).join('.');
    let startOctet = parseInt(parts[3], 10);

    const macPrefix = baseMacPrefix.replace(/[^0-9A-Fa-f]/g, '');

    for (let i = 0; i < count; i++) {
      const currentOctet = startOctet + i;
      if (currentOctet > 254) break;

      const ipStr = `${baseIpPart}.${currentOctet}`;
      const numHex = (i + 1).toString(16).padStart(2, '0').toUpperCase();
      const numHex2 = (currentOctet).toString(16).padStart(2, '0').toUpperCase();
      const macStr = `${baseMacPrefix.slice(0, 11)}:${numHex}:${numHex2}`;

      const nameNum = i + 1 < 10 ? `0${i + 1}` : `${i + 1}`;
      const deviceName = `${prefixName}${nameNum}`;

      const newIpSetting: IpSetting = {
        id: `ip-auto-${Date.now()}-${i}`,
        projectId,
        deviceName,
        systemType,
        macAddress: macStr,
        ipAddress: ipStr,
        subnetMask,
        gateway,
        dnsPrimary,
        dnsSecondary: '8.8.4.4',
        vlanId,
        switchPort: `Port ${i + 1}`,
        status: 'Online',
        notes: 'สร้างอัตโนมัติด้วยระบบ Batch IP Generator',
      };

      StorageService.saveIpSetting(newIpSetting);
    }

    onRefresh();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="ระบบสร้างชุด IP Address และ MAC Address อัตโนมัติ"
      subtitle="ช่วยสร้างรายการอุปกรณ์ต่อเนื่องแบบรวดเร็ว เพิ่มเข้าสู่ตารางการตั้งค่า IP"
      maxWidth="xl"
    >
      <form onSubmit={handleGenerate} className="space-y-4 text-slate-800">
        <div className="p-3 bg-blue-50 text-blue-900 rounded-xl border border-blue-200 text-xs flex items-start gap-2.5">
          <Zap className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">ระบบช่วยลดเวลาตั้งค่า</div>
            <p className="text-[11px] text-blue-800 mt-0.5">
              จะสร้างชื่ออุปกรณ์, IP Address รันลำดับต่อเนื่อง, MAC Address
              และข้อมูลเน็ตเวิร์กที่เกี่ยวข้องเข้าสู่ตารางตั้งค่า IP ทันที
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              คำนำหน้าชื่ออุปกรณ์ (Name Prefix)
            </label>
            <input
              type="text"
              required
              value={prefixName}
              onChange={(e) => setPrefixName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">
              ตัวอย่างชื่อที่จะได้: {prefixName}01, {prefixName}02...
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ประเภทระบบ</label>
            <select
              value={systemType}
              onChange={(e) => setSystemType(e.target.value as SystemType)}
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
              IP Address เริ่มต้น (Start IP)
            </label>
            <input
              type="text"
              required
              value={startIp}
              onChange={(e) => setStartIp(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              จำนวนอุปกรณ์ที่ต้องการสร้าง
            </label>
            <input
              type="number"
              min={1}
              max={100}
              required
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Subnet Mask</label>
            <input
              type="text"
              required
              value={subnetMask}
              onChange={(e) => setSubnetMask(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Default Gateway</label>
            <input
              type="text"
              required
              value={gateway}
              onChange={(e) => setGateway(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Primary DNS</label>
            <input
              type="text"
              required
              value={dnsPrimary}
              onChange={(e) => setDnsPrimary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">VLAN ID</label>
            <input
              type="text"
              value={vlanId}
              onChange={(e) => setVlanId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              คำนำหน้า MAC Prefix
            </label>
            <input
              type="text"
              value={baseMacPrefix}
              onChange={(e) => setBaseMacPrefix(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-md flex items-center gap-1.5"
          >
            <Network className="w-4 h-4" />
            <span>สร้างช่วง IP {count} รายการ</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

import React, { useState } from 'react';
import { Calculator, HardDrive, ShieldCheck, Zap } from 'lucide-react';
import { Modal } from '../Modal';

interface CctvStorageCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CctvStorageCalculatorModal: React.FC<CctvStorageCalculatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [cameraCount, setCameraCount] = useState<number>(32);
  const [resolution, setResolution] = useState<string>('4K');
  const [fps, setFps] = useState<number>(25);
  const [encoding, setEncoding] = useState<string>('H.265+');
  const [bitrateKbps, setBitrateKbps] = useState<number>(4096);
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [raidType, setRaidType] = useState<string>('RAID 5');
  const [driveSizeTb, setDriveSizeTb] = useState<number>(10);

  // Bandwidth & Storage Calculations
  const totalBitrateMbps = (cameraCount * bitrateKbps) / 1000;
  // Gigabytes per day = (Mbps * 3600 sec * 24 hrs) / 8 bits
  const storagePerDayGb = (totalBitrateMbps * 86400) / 8 / 1024;
  const rawStorageNeededTb = (storagePerDayGb * retentionDays) / 1024;

  // RAID Overhead calculation
  let totalUsableStorageNeededTb = rawStorageNeededTb;
  let parityDrivesCount = 0;

  if (raidType === 'RAID 5') {
    parityDrivesCount = 1;
  } else if (raidType === 'RAID 6') {
    parityDrivesCount = 2;
  } else if (raidType === 'RAID 10') {
    totalUsableStorageNeededTb = rawStorageNeededTb * 2;
  }

  // Calculate required drive count
  const rawDrivesNeeded = Math.ceil(rawStorageNeededTb / driveSizeTb);
  const totalDrivesRecommended =
    raidType === 'RAID 10'
      ? rawDrivesNeeded * 2
      : Math.max(rawDrivesNeeded + parityDrivesCount, 2);

  const totalInstalledStorageTb = totalDrivesRecommended * driveSizeTb;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="เครื่องคิดเลขคำนวณ Bandwidth และ ความจุ HDD กล้อง CCTV"
      subtitle="เครื่องมือประมาณการขนาดฮาร์ดดิสก์และระยะเวลาเก็บบันทึกสำหรับงานคอมมิสชันนิ่ง"
      maxWidth="2xl"
    >
      <div className="space-y-6 text-slate-800">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              จำนวนกล้องทั้งหมด (กล้อง)
            </label>
            <input
              type="number"
              min={1}
              value={cameraCount}
              onChange={(e) => setCameraCount(Math.max(1, Number(e.target.value)))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ความละเอียดภาพ</label>
            <select
              value={resolution}
              onChange={(e) => {
                const res = e.target.value;
                setResolution(res);
                if (res === '4K') setBitrateKbps(4096);
                else if (res === '5MP') setBitrateKbps(3072);
                else setBitrateKbps(2048);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="4K">4K / 8MP (3840x2160)</option>
              <option value="5MP">5MP (2560x1920)</option>
              <option value="4MP">4MP (2560x1440)</option>
              <option value="1080p">1080p Full HD (1920x1080)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">การบีบอัดภาพ (Codec)</label>
            <select
              value={encoding}
              onChange={(e) => setEncoding(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="H.265+">H.265+ Smart Codec</option>
              <option value="H.265">H.265 Standard</option>
              <option value="H.264+">H.264+</option>
              <option value="H.264">H.264 Legacy</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Average Bitrate (Kbps)
            </label>
            <input
              type="number"
              step={256}
              value={bitrateKbps}
              onChange={(e) => setBitrateKbps(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              เป้าหมายเก็บบันทึก (จำนวนวัน)
            </label>
            <input
              type="number"
              min={1}
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono font-bold text-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">รูปแบบ RAID</label>
            <select
              value={raidType}
              onChange={(e) => setRaidType(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="RAID 5">RAID 5 (1 Parity Drive)</option>
              <option value="RAID 6">RAID 6 (2 Parity Drives)</option>
              <option value="RAID 10">RAID 10 (Mirroring)</option>
              <option value="Single / JBOD">Single / JBOD (No RAID)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ขนาดดิสก์ต่อลูก (Surveillance HDD)
            </label>
            <select
              value={driveSizeTb}
              onChange={(e) => setDriveSizeTb(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 cursor-pointer font-bold"
            >
              <option value={4}>4 TB Drive</option>
              <option value={6}>6 TB Drive</option>
              <option value={8}>8 TB Drive</option>
              <option value={10}>10 TB Drive</option>
              <option value={12}>12 TB Drive</option>
              <option value={16}>16 TB Drive</option>
              <option value={18}>18 TB Drive</option>
            </select>
          </div>
        </div>

        {/* Output Calculation Cards */}
        <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-inner space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" /> สรุปผลการคำนวณทางวิศวกรรม
            </span>
            <span className="text-xs text-blue-400 font-mono font-bold">
              {cameraCount} กล้อง @ {retentionDays} วัน
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <span className="text-[10px] text-slate-400 block uppercase">Network Bandwidth รวม</span>
              <span className="text-xl font-black text-amber-400 font-mono mt-1 block">
                {totalBitrateMbps.toFixed(1)} Mbps
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                (~{(totalBitrateMbps / 8).toFixed(1)} MB/s)
              </span>
            </div>

            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <span className="text-[10px] text-slate-400 block uppercase">
                ความจุบันทึกที่ใช้จริง ({retentionDays} วัน)
              </span>
              <span className="text-xl font-black text-emerald-400 font-mono mt-1 block">
                {rawStorageNeededTb.toFixed(1)} TB
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                ({storagePerDayGb.toFixed(0)} GB / วัน)
              </span>
            </div>

            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <span className="text-[10px] text-slate-400 block uppercase">
                ขนาด HDD รวม ({raidType})
              </span>
              <span className="text-xl font-black text-blue-400 font-mono mt-1 block">
                {totalInstalledStorageTb} TB
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {totalDrivesRecommended} x {driveSizeTb}TB drives
              </span>
            </div>
          </div>

          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700 text-xs text-slate-300 flex items-center gap-3">
            <HardDrive className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <span className="font-bold text-white block">
                ข้อแนะนำสำหรับจัดซื้อจัดจ้างเครื่องบันทึก:
              </span>
              <span>
                ควรใช้ฮาร์ดดิสก์ขนาด <strong className="text-amber-300">{driveSizeTb} TB</strong>{' '}
                จำนวน <strong className="text-amber-300">{totalDrivesRecommended} ลูก</strong>{' '}
                ต่อในรูปแบบ <strong>{raidType}</strong> เพื่อรองรับการเก็บบันทึก {retentionDays} วัน
                ได้อย่างปลอดภัย
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-md"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </Modal>
  );
};

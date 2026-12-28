import React from 'react';
import { Save } from 'lucide-react';
import { RecorderConfig } from '../types';
import { Modal } from './Modal';
import { RecorderCameraSettingsPanel } from './RecorderCameraSettingsPanel';

interface RecorderChannelManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  recorder: RecorderConfig | null;
  projectId: string;
  onRefresh: () => void;
}

export const RecorderChannelManagerModal: React.FC<RecorderChannelManagerModalProps> = ({
  isOpen,
  onClose,
  recorder,
  projectId,
  onRefresh,
}) => {
  if (!recorder) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`ตารางการตั้งค่ากล้องและช่องสัญญาณ — ${recorder.recorderName}`}
      subtitle={`ตั้งค่า Main Stream, Sub Stream (ขนาดภาพ, เฟรมเรท, แบนด์วิดท์, การบีบอัด, การบันทึกเสียง) และภาพจุดติดตั้ง/มุมภาพ · IP: ${recorder.ipAddress}`}
      maxWidth="6xl"
    >
      <div className="space-y-4">
        <RecorderCameraSettingsPanel
          key={recorder.id}
          recorder={recorder}
          projectId={projectId}
          onRefresh={onRefresh}
          compactHeader={true}
        />

        <div className="flex justify-end pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>เสร็จสิ้น / ปิดหน้าต่าง</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};

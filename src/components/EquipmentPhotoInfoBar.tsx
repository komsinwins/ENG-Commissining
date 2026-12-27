import React from 'react';
import { Equipment } from '../types';
import {
  EquipmentPhotoFieldsConfig,
  getEquipmentDisplayDetails,
} from '../services/reportPhotoSettings';

interface EquipmentPhotoInfoBarProps {
  item: Equipment;
  itemNumber: number;
  fields: EquipmentPhotoFieldsConfig;
  textSizeClass?: string;
}

export const EquipmentPhotoInfoBar: React.FC<EquipmentPhotoInfoBarProps> = ({
  item,
  itemNumber,
  fields,
  textSizeClass = 'text-[10px]',
}) => {
  const inlineParts: React.ReactNode[] = [];

  if (fields.itemNumber) {
    inlineParts.push(
      <span key="itemNumber" className="font-mono font-bold text-slate-900 tabular-nums">
        ลำดับที่ #{itemNumber}
      </span>
    );
  }

  if (fields.serialNumber) {
    inlineParts.push(
      <span key="serialNumber">
        <span className="font-semibold text-slate-600">ซีเรียลนัมเบอร์ (S/N): </span>
        <span className="font-mono font-bold text-slate-950 break-all">
          {item.serialNumber || '-'}
        </span>
      </span>
    );
  }

  if (fields.assetNumber && item.assetNumber?.trim()) {
    inlineParts.push(
      <span key="assetNumber">
        <span className="font-semibold text-indigo-700 print:text-slate-700">
          หมายเลขครุภัณฑ์:{' '}
        </span>
        <span className="font-mono font-bold text-indigo-950 print:text-slate-950 break-all">
          {item.assetNumber.trim()}
        </span>
      </span>
    );
  }

  if (fields.deviceType && item.deviceType?.trim()) {
    inlineParts.push(
      <span key="deviceType">
        <span className="font-semibold text-slate-600">ประเภท: </span>
        <span className="font-bold text-slate-950">{item.deviceType.trim()}</span>
      </span>
    );
  }

  if (fields.brand && item.brand?.trim()) {
    inlineParts.push(
      <span key="brand">
        <span className="font-semibold text-slate-600">ยี่ห้อ: </span>
        <span className="font-bold text-blue-900 print:text-slate-950">{item.brand.trim()}</span>
      </span>
    );
  }

  if (fields.model && item.model?.trim()) {
    inlineParts.push(
      <span key="model">
        <span className="font-semibold text-slate-600">รุ่น: </span>
        <span className="font-mono font-semibold text-slate-950 break-all">
          {item.model.trim()}
        </span>
      </span>
    );
  }

  if (fields.systemType && item.systemType?.trim()) {
    inlineParts.push(
      <span key="systemType">
        <span className="font-semibold text-slate-600">ระบบ: </span>
        <span className="font-semibold text-slate-900">{item.systemType}</span>
      </span>
    );
  }

  if (fields.installationArea && item.installationArea?.trim()) {
    inlineParts.push(
      <span key="installationArea">
        <span className="font-semibold text-teal-700 print:text-slate-600">พื้นที่ติดตั้ง: </span>
        <span className="font-semibold text-slate-900">{item.installationArea.trim()}</span>
      </span>
    );
  }

  if (fields.location && item.location?.trim()) {
    inlineParts.push(
      <span key="location">
        <span className="font-semibold text-slate-600">จุดติดตั้ง: </span>
        <span className="font-semibold text-slate-900">{item.location.trim()}</span>
      </span>
    );
  }

  const displayDetails = fields.details ? getEquipmentDisplayDetails(item) : '';

  if (inlineParts.length === 0 && !displayDetails) {
    return null;
  }

  return (
    <div
      className={`bg-slate-100 print:bg-slate-100 border-b border-slate-300 px-2.5 py-1 space-y-0.5 ${textSizeClass}`}
    >
      {inlineParts.length > 0 && (
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 leading-snug">
          {inlineParts.map((part, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && (
                <span className="text-slate-300 select-none" aria-hidden="true">
                  |
                </span>
              )}
              {part}
            </React.Fragment>
          ))}
        </div>
      )}

      {displayDetails && (
        <div className="text-[9.5px] text-slate-700 leading-snug break-words">
          <span className="font-semibold text-slate-600">รายละเอียด: </span>
          <span>{displayDetails}</span>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Printer,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutGrid,
  Table2,
  FileCheck2,
} from 'lucide-react';
import { Equipment, Project } from '../types';
import {
  ReportScaleControls,
  loadSavedReportFontScale,
  loadSavedReportImageScale,
} from './ReportScaleControls';

interface EquipmentA4ReportViewProps {
  project: Project;
  equipmentList: Equipment[];
  initialShowAssetNumber: boolean;
  initialShowPhotos?: boolean;
  onBack: () => void;
}

type ReportLayoutMode = 'photo_focus' | 'full_columns';
type ImageFitMode = 'contain' | 'cover';

export const EquipmentA4ReportView: React.FC<EquipmentA4ReportViewProps> = ({
  project,
  equipmentList,
  initialShowAssetNumber,
  initialShowPhotos = true,
  onBack,
}) => {
  const [showPhotos, setShowPhotos] = useState<boolean>(initialShowPhotos);
  const [itemsPerPage, setItemsPerPage] = useState<number>(initialShowPhotos ? 3 : 10);
  const [layoutMode, setLayoutMode] = useState<ReportLayoutMode>('photo_focus');
  const [imageFit, setImageFit] = useState<ImageFitMode>('contain');
  const [showAssetNumber, setShowAssetNumber] = useState<boolean>(initialShowAssetNumber);
  const [includeSignatures, setIncludeSignatures] = useState<boolean>(true);
  const [fontScale, setFontScale] = useState<number>(loadSavedReportFontScale);
  const [imageScale, setImageScale] = useState<number>(loadSavedReportImageScale);
  const [reportTitle, setReportTitle] = useState<string>(
    'รายงานรายการอุปกรณ์สินค้าในโครงการ (Project Equipment Inventory Report)'
  );

  const handleToggleShowPhotos = () => {
    setShowPhotos((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('commissioning_show_equipment_photos', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setItemsPerPage(next ? 3 : 10);
      return next;
    });
  };

  const todayThai = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Chunk equipment into exact A4 Portrait pages
  const pages = useMemo(() => {
    if (equipmentList.length === 0) {
      return [[] as Equipment[]];
    }
    const result: Equipment[][] = [];
    for (let i = 0; i < equipmentList.length; i += itemsPerPage) {
      result.push(equipmentList.slice(i, i + itemsPerPage));
    }
    return result;
  }, [equipmentList, itemsPerPage]);

  // Compute approximate live photo dimensions (W x H mm) for toolbar readout
  const imageDimensionHint = useMemo(() => {
    const baseHMap: Record<number, number> = { 1: 112, 2: 66, 3: 48, 4: 37, 5: 28, 6: 22 };
    const clampedCount = Math.min(6, Math.max(1, itemsPerPage));
    const baseH = baseHMap[clampedCount] ?? 48;
    const hMm = Math.round(Math.min(148, Math.max(16, (baseH * imageScale) / 100)));

    let wMm: number;
    if (layoutMode === 'photo_focus') {
      wMm = Math.round(Math.min(66, Math.max(34, (54 * imageScale) / 100)));
    } else if (showAssetNumber) {
      wMm = Math.round(Math.min(45, Math.max(22, (34.5 * imageScale) / 100)));
    } else {
      wMm = Math.round(Math.min(52, Math.max(24, (40 * imageScale) / 100)));
    }
    return `${wMm}×${hMm} มม.`;
  }, [itemsPerPage, imageScale, layoutMode, showAssetNumber]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-200 text-slate-900 print:bg-white">
      {/* Sticky Print Control Toolbar (Hidden on print) */}
      <div className="sticky top-0 z-40 bg-white border-b border-slate-300 shadow-xs print:hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Back & Title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>กลับไปตารางอุปกรณ์</span>
            </button>
            <div className="border-l border-slate-200 pl-3">
              <div className="text-sm font-heading font-bold text-slate-900">
                รายงานอุปกรณ์สินค้า (A4 แนวตั้ง)
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                ทั้งหมด {equipmentList.length} รายการ · แบ่งออกเป็น {pages.length} หน้า A4 แนวตั้ง (210 × 297 มม.)
              </div>
            </div>
          </div>

          {/* Right: Print CTA */}
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์ / บันทึกเป็น PDF (A4 แนวตั้ง)</span>
          </button>
        </div>

        {/* Report Formatting Options Bar */}
        <div className="bg-slate-50 border-t border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            {/* Items per A4 Page */}
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">จำนวนอุปกรณ์ / หน้า A4:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                {(showPhotos ? [1, 2, 3, 4, 5, 6] : [8, 10, 12, 15]).map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setItemsPerPage(count)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      itemsPerPage === count
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {count} {(showPhotos ? count === 3 : count === 10) ? '(แนะนำ)' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggle Photos Visibility in Report */}
            <button
              type="button"
              onClick={handleToggleShowPhotos}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                showPhotos
                  ? 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100/70'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {showPhotos ? (
                <Eye className="w-3.5 h-3.5 text-sky-600" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>รูปภาพอุปกรณ์: {showPhotos ? 'แสดง' : 'ไม่แสดง'}</span>
            </button>

            {/* Table Layout Mode */}
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">รูปแบบตาราง:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setLayoutMode('photo_focus')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    layoutMode === 'photo_focus'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{showPhotos ? 'ภาพขนาดใหญ่ชัดเจน' : 'สรุปรายละเอียด'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('full_columns')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    layoutMode === 'full_columns'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>แยกครบทุกคอลัมน์</span>
                </button>
              </div>
            </div>

            {/* Image Fit Mode (only when showing photos) */}
            {showPhotos && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600">การแสดงภาพ:</span>
                <select
                  value={imageFit}
                  onChange={(e) => setImageFit(e.target.value as ImageFitMode)}
                  className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <option value="contain">เห็นครบทั้งภาพ (Contain)</option>
                  <option value="cover">เต็มกรอบภาพ (Cover)</option>
                </select>
              </div>
            )}

            {/* Toggle Asset Number */}
            <button
              type="button"
              onClick={() => setShowAssetNumber(!showAssetNumber)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                showAssetNumber
                  ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {showAssetNumber ? (
                <Eye className="w-3.5 h-3.5 text-indigo-600" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>หมายเลขครุภัณฑ์: {showAssetNumber ? 'แสดง' : 'ซ่อน'}</span>
            </button>

            {/* Toggle Signatures */}
            <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={includeSignatures}
                onChange={(e) => setIncludeSignatures(e.target.checked)}
                className="rounded text-blue-700 focus:ring-blue-600"
              />
              <span>ช่องลงนามหน้าสุดท้าย</span>
            </label>
          </div>
        </div>

        {/* Font & Image Size Controls Bar */}
        <div className="bg-white border-t border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
            <ReportScaleControls
              fontScale={fontScale}
              onFontScaleChange={setFontScale}
              imageScale={imageScale}
              onImageScaleChange={setImageScale}
              showImageControl={showPhotos}
              imageDimensionHint={imageDimensionHint}
              variant="light"
            />
            {(fontScale > 115 || (showPhotos && imageScale > 110)) && (
              <span className="text-[11px] text-amber-700 font-medium">
                หากเนื้อหาสูงเกิน 1 หน้า A4 แนะนำลดจำนวนอุปกรณ์/หน้า
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Editable Report Heading Helper (Hidden on print) */}
      <div className="max-w-[210mm] mx-auto px-4 sm:px-0 pt-5 pb-2 print:hidden">
        <div className="bg-white border border-slate-300 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-slate-600 shrink-0">หัวข้อเอกสาร:</span>
          <input
            type="text"
            value={reportTitle}
            onChange={(e) => setReportTitle(e.target.value)}
            className="flex-1 min-w-[240px] px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900 focus:outline-hidden focus:border-blue-600"
          />
          <span className="text-[11px] text-slate-500">
            แนะนำ: ตั้งค่า Margins = None / Default ในหน้าต่างพิมพ์ และเลือก A4 แนวตั้ง
          </span>
        </div>
      </div>

      {/* A4 Portrait Pages Stack */}
      <div
        className="report-scalable py-4 pb-12 flex flex-col items-center gap-6 print:py-0 print:gap-0 print:block"
        data-font-scale={fontScale}
        data-img-scale={imageScale}
        data-items-per-page={Math.min(6, Math.max(1, itemsPerPage))}
      >
        {pages.map((pageItems, pageIndex) => {
          const isFirstPage = pageIndex === 0;
          const isLastPage = pageIndex === pages.length - 1;
          const startItemNumber = pageIndex * itemsPerPage;

          return (
            <section
              key={pageIndex}
              className="a4-portrait-sheet mx-auto bg-white shadow-md border border-slate-300 flex flex-col justify-between print:shadow-none print:border-none"
            >
              {/* Top Content Area */}
              <div className="flex-1 flex flex-col">
                {/* Page Header */}
                {isFirstPage ? (
                  <header className="mb-3">
                    <div className="flex items-start justify-between border-b-2 border-slate-900 pb-2.5 mb-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 text-slate-900 font-heading font-bold text-[15px] leading-tight">
                          <FileCheck2 className="w-4 h-4 text-blue-700 print:text-slate-900 shrink-0" />
                          <span>{reportTitle}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {showPhotos
                            ? 'เอกสารทะเบียนรายการอุปกรณ์สินค้าและภาพถ่ายประกอบก่อน–หลังการติดตั้ง (A4 Portrait)'
                            : 'เอกสารทะเบียนรายการอุปกรณ์สินค้าในโครงการ (แบบไม่แสดงรูปภาพ · A4 Portrait)'}
                        </p>
                      </div>
                      <div className="text-right text-[10px] shrink-0 pl-3">
                        <div className="font-mono font-bold text-slate-900 text-[11px]">
                          {project.projectCode}
                        </div>
                        <div className="text-slate-600 mt-0.5">วันที่ออกรายงาน: {todayThai}</div>
                        <div className="font-semibold text-slate-800 mt-0.5 tabular-nums">
                          รวม {equipmentList.length} รายการ ({pages.length} หน้า)
                        </div>
                      </div>
                    </div>

                    {/* 4 Core Project Info Fields */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-[10.5px]">
                      <div className="col-span-2 flex items-baseline gap-1.5 border-b border-slate-200 pb-1">
                        <span className="font-bold text-slate-600 shrink-0">ชื่อโครงการ:</span>
                        <span className="font-bold text-slate-950 text-[11.5px]">
                          {project.projectName}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-baseline gap-1.5">
                        <span className="font-bold text-slate-600 shrink-0">ระบบที่ติดตั้ง:</span>
                        <span className="font-medium text-slate-900">
                          {project.installedSystems && project.installedSystems.length > 0
                            ? project.installedSystems.join(' · ')
                            : '-'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-bold text-slate-600 shrink-0">ผู้ดำเนินงานโครงการ:</span>
                        <span className="font-medium text-slate-900">
                          {project.projectManager || '-'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-bold text-slate-600 shrink-0">
                          ผู้ตรวจสอบและตั้งค่าระบบ:
                        </span>
                        <span className="font-medium text-slate-900">
                          {project.inspectorName || project.engineerName || '-'}
                        </span>
                      </div>
                    </div>
                  </header>
                ) : (
                  <header className="mb-2.5 pb-1.5 border-b border-slate-900 flex items-center justify-between text-[10.5px]">
                    <div className="font-bold text-slate-900 truncate pr-4">
                      {reportTitle} — <span className="font-normal text-slate-700">{project.projectName}</span>
                    </div>
                    <div className="font-mono text-slate-600 shrink-0 tabular-nums">
                      {project.projectCode} · หน้า {pageIndex + 1}/{pages.length}
                    </div>
                  </header>
                )}

                {/* Equipment Table for this A4 Portrait Sheet */}
                {equipmentList.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-lg py-16 text-slate-400 text-xs">
                    <ImageIcon className="w-8 h-8 mb-2 opacity-40" />
                    <span>ยังไม่มีรายการอุปกรณ์สินค้าในโครงการนี้</span>
                  </div>
                ) : layoutMode === 'photo_focus' ? (
                  /* LAYOUT 1: Photo-Focused Clear Table (54mm wide crystal-clear product photos when enabled) */
                  <table className="w-full border-collapse border border-slate-400 text-[10px] table-fixed">
                    <thead>
                      <tr className="bg-slate-800 text-white print:bg-slate-200 print:text-slate-950 font-bold">
                        <th className="border border-slate-400 py-1.5 px-1 text-center w-[7mm]">
                          #
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-2 text-left ${
                            showPhotos ? 'rpt-a4-pf-info-col' : 'w-[92mm]'
                          }`}
                        >
                          1. ประเภท / 2. ยี่ห้อ / 3. รุ่น / 5. ซีเรียล
                          {showAssetNumber ? ' / 8. ครุภัณฑ์' : ''}
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-2 text-left ${
                            showPhotos ? 'rpt-a4-pf-detail-col' : 'w-[91mm]'
                          }`}
                        >
                          4. รายละเอียด / ตำแหน่งจุดติดตั้ง
                        </th>
                        {showPhotos && (
                          <>
                            <th className="border border-slate-400 py-1.5 px-1.5 text-center rpt-a4-pf-photo-col">
                              6. รูปอุปกรณ์ก่อนติดตั้ง
                            </th>
                            <th className="border border-slate-400 py-1.5 px-1.5 text-center rpt-a4-pf-photo-col">
                              7. รูปอุปกรณ์หลังติดตั้ง
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {pageItems.map((item, idx) => (
                        <tr
                          key={item.id}
                          className={`align-top ${
                            idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                          }`}
                        >
                          {/* # */}
                          <td className="border border-slate-400 py-1.5 px-1 text-center font-mono font-bold text-slate-700 tabular-nums">
                            {startItemNumber + idx + 1}
                          </td>

                          {/* 1.ประเภท / 2.ยี่ห้อ / 3.รุ่น / 5.S/N / 8.ครุภัณฑ์ */}
                          <td className="border border-slate-400 py-1.5 px-2 leading-snug break-words">
                            <div className="mb-1">
                              <span className="text-[8.5px] font-semibold text-slate-500 block">
                                1. ประเภทอุปกรณ์
                              </span>
                              <span className="font-bold text-slate-950 text-[10.5px]">
                                {item.deviceType || '-'}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 mb-1 pt-1 border-t border-slate-200">
                              <div>
                                <span className="text-[8.5px] text-slate-500 block">2. ยี่ห้อ</span>
                                <span className="font-bold text-blue-900 print:text-slate-950">
                                  {item.brand || '-'}
                                </span>
                              </div>
                              <div>
                                <span className="text-[8.5px] text-slate-500 block">3. รุ่น</span>
                                <span className="font-mono font-semibold text-slate-900">
                                  {item.model || '-'}
                                </span>
                              </div>
                            </div>
                            <div className="pt-1 border-t border-slate-200">
                              <span className="text-[8.5px] text-slate-500 block">
                                5. ซีเรียลนัมเบอร์ (S/N)
                              </span>
                              <span className="font-mono font-bold text-slate-950 text-[9.5px] break-all">
                                {item.serialNumber || '-'}
                              </span>
                            </div>
                            {showAssetNumber && (
                              <div className="pt-1 mt-1 border-t border-slate-200">
                                <span className="text-[8.5px] text-indigo-700 print:text-slate-600 block">
                                  8. หมายเลขครุภัณฑ์
                                </span>
                                <span className="font-mono font-semibold text-indigo-950 print:text-slate-900 text-[9.5px] break-all">
                                  {item.assetNumber || '-'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* 4. รายละเอียดอุปกรณ์ + ตำแหน่งจุดติดตั้ง */}
                          <td className="border border-slate-400 py-1.5 px-2 leading-relaxed text-slate-800 break-words">
                            <div className="mb-1.5">
                              <span className="text-[8.5px] font-semibold text-slate-500 block">
                                4. รายละเอียดอุปกรณ์
                              </span>
                              <div className="whitespace-pre-wrap text-[9.5px]">
                                {item.details !== undefined
                                  ? item.details || '-'
                                  : item.notes || '-'}
                              </div>
                            </div>
                            <div className="pt-1 border-t border-slate-200">
                              <span className="text-[8.5px] font-semibold text-slate-500 block">
                                ตำแหน่งจุดติดตั้ง
                              </span>
                              <span className="font-semibold text-slate-950 text-[9.5px]">
                                {item.location || '-'}
                              </span>
                            </div>
                          </td>

                          {showPhotos && (
                            <>
                              {/* 6. รูปก่อนติดตั้ง */}
                              <td className="border border-slate-400 p-1 text-center align-middle">
                                {item.beforeImage ? (
                                  <div className="w-full rpt-a4-photo-box bg-slate-100 border border-slate-300 rounded overflow-hidden flex items-center justify-center">
                                    <img
                                      src={item.beforeImage}
                                      alt={`ก่อนติดตั้ง ${item.deviceType}`}
                                      className={`w-full h-full ${
                                        imageFit === 'cover' ? 'object-cover' : 'object-contain'
                                      }`}
                                    />
                                  </div>
                                ) : (
                                  <div className="w-full rpt-a4-photo-box border border-dashed border-slate-300 rounded flex flex-col items-center justify-center text-slate-400 text-[9px]">
                                    <ImageIcon className="w-4 h-4 mb-0.5 opacity-40" />
                                    <span>ไม่มีภาพก่อนติดตั้ง</span>
                                  </div>
                                )}
                              </td>

                              {/* 7. รูปหลังติดตั้ง */}
                              <td className="border border-slate-400 p-1 text-center align-middle">
                                {item.afterImage ? (
                                  <div className="w-full rpt-a4-photo-box bg-slate-100 border border-slate-300 rounded overflow-hidden flex items-center justify-center">
                                    <img
                                      src={item.afterImage}
                                      alt={`หลังติดตั้ง ${item.deviceType}`}
                                      className={`w-full h-full ${
                                        imageFit === 'cover' ? 'object-cover' : 'object-contain'
                                      }`}
                                    />
                                  </div>
                                ) : (
                                  <div className="w-full rpt-a4-photo-box border border-dashed border-slate-300 rounded flex flex-col items-center justify-center text-slate-400 text-[9px]">
                                    <ImageIcon className="w-4 h-4 mb-0.5 opacity-40" />
                                    <span>ไม่มีภาพหลังติดตั้ง</span>
                                  </div>
                                )}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  /* LAYOUT 2: Full Individual Columns (All fields including ตำแหน่งจุดติดตั้ง) */
                  <table className="w-full border-collapse border border-slate-400 text-[8.5px] table-fixed">
                    <thead>
                      <tr className="bg-slate-800 text-white print:bg-slate-200 print:text-slate-950 font-bold">
                        <th className="border border-slate-400 py-1.5 px-0.5 text-center w-[6mm]">
                          #
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1 text-left ${
                            showPhotos ? '' : 'w-[28mm]'
                          }`}
                        >
                          1. ประเภท
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1 text-left ${
                            showPhotos ? '' : 'w-[18mm]'
                          }`}
                        >
                          2. ยี่ห้อ
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1 text-left ${
                            showPhotos ? '' : 'w-[22mm]'
                          }`}
                        >
                          3. รุ่น
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1 text-left ${
                            showPhotos
                              ? ''
                              : showAssetNumber
                                ? 'w-[42mm]'
                                : 'w-[54mm]'
                          }`}
                        >
                          4. รายละเอียด
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1 text-left ${
                            showPhotos ? '' : 'w-[25mm]'
                          }`}
                        >
                          5. ซีเรียล (S/N)
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1 text-left ${
                            showPhotos
                              ? ''
                              : showAssetNumber
                                ? 'w-[28mm]'
                                : 'w-[37mm]'
                          }`}
                        >
                          ตำแหน่งจุดติดตั้ง
                        </th>
                        {showPhotos && (
                          <>
                            <th
                              className={`border border-slate-400 py-1.5 px-1 text-center ${
                                showAssetNumber
                                  ? 'rpt-a4-fc-photo-col'
                                  : 'rpt-a4-fc-photo-col-noasset'
                              }`}
                            >
                              6. รูปก่อนติดตั้ง
                            </th>
                            <th
                              className={`border border-slate-400 py-1.5 px-1 text-center ${
                                showAssetNumber
                                  ? 'rpt-a4-fc-photo-col'
                                  : 'rpt-a4-fc-photo-col-noasset'
                              }`}
                            >
                              7. รูปหลังติดตั้ง
                            </th>
                          </>
                        )}
                        {showAssetNumber && (
                          <th
                            className={`border border-slate-400 py-1.5 px-1 text-left ${
                              showPhotos ? '' : 'w-[21mm]'
                            }`}
                          >
                            8. เลขครุภัณฑ์
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {pageItems.map((item, idx) => (
                        <tr
                          key={item.id}
                          className={`align-top ${
                            idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                          }`}
                        >
                          <td className="border border-slate-400 py-1.5 px-0.5 text-center font-mono font-bold tabular-nums">
                            {startItemNumber + idx + 1}
                          </td>
                          <td className="border border-slate-400 py-1.5 px-1 font-semibold text-slate-950 break-words">
                            {item.deviceType || '-'}
                          </td>
                          <td className="border border-slate-400 py-1.5 px-1 font-bold text-blue-900 print:text-slate-950 break-words">
                            {item.brand || '-'}
                          </td>
                          <td className="border border-slate-400 py-1.5 px-1 font-mono text-slate-900 break-all">
                            {item.model || '-'}
                          </td>
                          <td className="border border-slate-400 py-1.5 px-1 text-slate-800 leading-snug break-words whitespace-pre-wrap">
                            {item.details !== undefined
                              ? item.details || '-'
                              : item.notes || '-'}
                          </td>
                          <td className="border border-slate-400 py-1.5 px-1 font-mono font-bold text-slate-950 break-all">
                            {item.serialNumber || '-'}
                          </td>
                          <td className="border border-slate-400 py-1.5 px-1 text-slate-900 font-medium leading-snug break-words">
                            {item.location || '-'}
                          </td>
                          {showPhotos && (
                            <>
                              <td className="border border-slate-400 p-1 text-center align-middle">
                                {item.beforeImage ? (
                                  <div className="w-full rpt-a4-photo-box bg-slate-100 border border-slate-300 rounded overflow-hidden flex items-center justify-center">
                                    <img
                                      src={item.beforeImage}
                                      alt="ก่อนติดตั้ง"
                                      className={`w-full h-full ${
                                        imageFit === 'cover' ? 'object-cover' : 'object-contain'
                                      }`}
                                    />
                                  </div>
                                ) : (
                                  <span className="text-[8px] text-slate-400">-</span>
                                )}
                              </td>
                              <td className="border border-slate-400 p-1 text-center align-middle">
                                {item.afterImage ? (
                                  <div className="w-full rpt-a4-photo-box bg-slate-100 border border-slate-300 rounded overflow-hidden flex items-center justify-center">
                                    <img
                                      src={item.afterImage}
                                      alt="หลังติดตั้ง"
                                      className={`w-full h-full ${
                                        imageFit === 'cover' ? 'object-cover' : 'object-contain'
                                      }`}
                                    />
                                  </div>
                                ) : (
                                  <span className="text-[8px] text-slate-400">-</span>
                                )}
                              </td>
                            </>
                          )}
                          {showAssetNumber && (
                            <td className="border border-slate-400 py-1.5 px-1 font-mono text-indigo-950 print:text-slate-900 break-all">
                              {item.assetNumber || '-'}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Bottom Signatures (Last Page Only) & Page Number Footer */}
              <div className="mt-3 pt-2">
                {isLastPage && includeSignatures && (
                  <div className="border-t border-slate-400 pt-2.5 mb-2.5 grid grid-cols-3 gap-4 text-center text-[9.5px]">
                    <div>
                      <div className="border-b border-slate-400 h-7 mb-1 mx-4" />
                      <div className="font-bold text-slate-900">
                        ( {project.inspectorName || project.engineerName || '........................................'} )
                      </div>
                      <div className="text-slate-600">ผู้ตรวจสอบและตั้งค่าระบบ</div>
                      <div className="text-slate-400 text-[8.5px]">วันที่ ....... / ....... / ............</div>
                    </div>
                    <div>
                      <div className="border-b border-slate-400 h-7 mb-1 mx-4" />
                      <div className="font-bold text-slate-900">
                        ( {project.projectManager || '........................................'} )
                      </div>
                      <div className="text-slate-600">ผู้ดำเนินงานโครงการ</div>
                      <div className="text-slate-400 text-[8.5px]">วันที่ ....... / ....... / ............</div>
                    </div>
                    <div>
                      <div className="border-b border-slate-400 h-7 mb-1 mx-4" />
                      <div className="font-bold text-slate-900">
                        ( ........................................ )
                      </div>
                      <div className="text-slate-600">
                        ผู้ตรวจรับงาน / {project.clientName || 'ตัวแทนลูกค้า'}
                      </div>
                      <div className="text-slate-400 text-[8.5px]">วันที่ ....... / ....... / ............</div>
                    </div>
                  </div>
                )}

                <footer className="border-t border-slate-300 pt-1.5 flex items-center justify-between text-[9px] text-slate-500">
                  <span>
                    COMMISSIONING APP · {project.projectName} ({project.projectCode})
                  </span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    หน้า {pageIndex + 1} / {pages.length}
                  </span>
                </footer>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

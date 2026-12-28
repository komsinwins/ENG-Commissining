import React, { useState } from 'react';
import { Printer, ShieldCheck, Download, FileText, CheckCircle2, Clock, AlertTriangle, X } from 'lucide-react';
import { Project } from '../types';
import { StorageService } from '../services/storageService';
import {
  ReportScaleControls,
  loadSavedReportFontScale,
  loadSavedReportImageScale,
} from './ReportScaleControls';

export interface ColumnDef<T> {
  header: string;
  accessor: (item: T) => React.ReactNode | string;
  className?: string;
  headerClassName?: string;
}

interface TablePdfExportModalProps<T> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  projectId: string;
  columns: ColumnDef<T>[];
  data: T[];
  summaryStats?: {
    total: number;
    passed?: number;
    pending?: number;
    failed?: number;
  };
  toolbarExtra?: React.ReactNode;
  children?: React.ReactNode;
}

export function TablePdfExportModal<T extends { id?: string }>({
  isOpen,
  onClose,
  title,
  subtitle,
  projectId,
  columns,
  data,
  summaryStats,
  toolbarExtra,
  children,
}: TablePdfExportModalProps<T>) {
  const [includeSignatures, setIncludeSignatures] = useState(true);
  const [includeSummary, setIncludeSummary] = useState(true);
  const [paperOrientation, setPaperOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [customNotes] = useState('');
  const [fontScale, setFontScale] = useState<number>(loadSavedReportFontScale);
  const [imageScale, setImageScale] = useState<number>(loadSavedReportImageScale);

  if (!isOpen) return null;

  const project: Project | undefined = StorageService.getProjects().find((p) => p.id === projectId);

  const handlePrint = () => {
    window.print();
  };

  const todayStr = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto print:static print:block print:p-0 print:bg-white print:overflow-visible">
      {/* Modal Card */}
      <div className="bg-slate-100 border border-slate-300 rounded-2xl shadow-2xl w-full max-w-5xl my-auto overflow-hidden flex flex-col max-h-[92vh] text-slate-800 print:block print:max-w-none print:max-h-none print:overflow-visible print:border-none print:shadow-none print:rounded-none print:bg-white print:m-0">
        
        {/* Top Floating Control Bar (Hidden on print) */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800 print:hidden shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-600/30 border border-blue-500/40 rounded-xl text-blue-300">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                <span>ส่งออกฟอร์มรายงาน PDF</span>
                <span className="text-[10px] font-mono bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-500/30">
                  {data.length} รายการ
                </span>
              </h3>
              <p className="text-xs text-slate-400">{title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              type="button"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl transition-all shadow-md flex items-center gap-2 border border-emerald-500 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>พิมพ์ / บันทึกเป็น PDF (Print to PDF)</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Options Customizer Toolbar (Hidden on print) */}
        <div className="bg-white px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden shrink-0">
          <div className="flex flex-wrap items-center gap-4 text-slate-700 font-medium">
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900">
              <input
                type="checkbox"
                checked={includeSummary}
                onChange={(e) => setIncludeSummary(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span>แสดงแถบสรุปสถานะ (Summary)</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900">
              <input
                type="checkbox"
                checked={includeSignatures}
                onChange={(e) => setIncludeSignatures(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span>แสดงช่องลงนามรับรอง (Signatures)</span>
            </label>

            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
              <span className="text-slate-500 font-bold">วางแนวหน้ากระดาษ:</span>
              <button
                type="button"
                onClick={() => setPaperOrientation('landscape')}
                className={`px-2 py-0.5 rounded font-bold transition-all ${
                  paperOrientation === 'landscape'
                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                แนวนอน (Landscape)
              </button>
              <button
                type="button"
                onClick={() => setPaperOrientation('portrait')}
                className={`px-2 py-0.5 rounded font-bold transition-all ${
                  paperOrientation === 'portrait'
                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                แนวตั้ง (Portrait)
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-500">
            * กดปุ่ม <strong className="text-emerald-700">พิมพ์ / บันทึกเป็น PDF</strong> แล้วเลือกปลายทางเป็น <strong>"Save as PDF"</strong> ในเบราว์เซอร์
          </div>
        </div>

        {/* Font & Image Size Customizer Row (Hidden on print) */}
        <div className="bg-slate-50 px-5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden shrink-0">
          <ReportScaleControls
            fontScale={fontScale}
            onFontScaleChange={setFontScale}
            imageScale={imageScale}
            onImageScaleChange={setImageScale}
            showImageControl={true}
            variant="light"
          />
        </div>

        {/* Optional Custom Field Selector Toolbar (Hidden on print) */}
        {toolbarExtra && (
          <div className="bg-blue-50/60 px-5 py-2.5 border-b border-blue-200/80 print:hidden shrink-0">
            {toolbarExtra}
          </div>
        )}

        {/* Printable Paper Document Sheet Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-200 print:block print:p-0 print:bg-white print:overflow-visible print:m-0">
          <div
            className={`report-scalable print-doc-root mx-auto bg-white p-6 sm:p-10 shadow-lg border border-slate-300 rounded-xl print:shadow-none print:border-none print:p-0 print:rounded-none text-slate-900 font-sans ${
              paperOrientation === 'landscape' ? 'max-w-6xl print-doc-landscape' : 'max-w-4xl'
            }`}
            data-font-scale={fontScale}
            data-img-scale={imageScale}
          >
            {/* Standard Letterhead Header */}
            <div className="border-b-2 border-slate-900 pb-4 mb-4 print:pb-2.5 print:mb-2.5 flex justify-between items-start print-keep-with-next">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-lg tracking-tight">
                  <ShieldCheck className="w-6 h-6 text-blue-700 print:text-black" />
                  <span>COMMISSIONING ENGINEERING REPORT</span>
                </div>
                <h1 className="text-sm font-bold text-blue-900 print:text-black uppercase">
                  {title}
                </h1>
                {subtitle && <p className="text-xs text-slate-600">{subtitle}</p>}
              </div>

              <div className="text-right text-xs">
                <div className="font-mono font-bold text-slate-900">
                  {project?.projectCode || 'WSS-2026-001'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">วันที่ออกรายงาน: {todayStr}</div>
                <div className="inline-block mt-1 px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-bold border border-slate-300 text-[10px]">
                  รวมทั้งหมด {data.length} รายการ
                </div>
              </div>
            </div>

            {/* Project Details Banner */}
            {project && (
              <div className="bg-slate-50 p-3 print:p-2 rounded-lg border border-slate-200 mb-4 print:mb-2.5 text-xs grid grid-cols-2 sm:grid-cols-4 gap-3 print:gap-2 print:bg-slate-100 print:border-slate-300">
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">โครงการ:</span>
                  <span className="font-bold text-slate-900">{project.projectName}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">ลูกค้า/สถานที่:</span>
                  <span className="font-semibold text-slate-800">
                    {project.clientName || '-'} / {project.installationSite || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">วิศวกรผู้ทดสอบ:</span>
                  <span className="font-semibold text-slate-800">{project.engineerName || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">วันที่ทดสอบ:</span>
                  <span className="font-mono text-slate-800">
                    {project.commissioningDate || todayStr}
                  </span>
                </div>
              </div>
            )}

            {/* Executive Summary Cards (Optional) */}
            {includeSummary && summaryStats && (
              <div className="grid grid-cols-4 gap-3 print:gap-2 mb-4 text-xs print:mb-2.5">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-center">
                  <span className="text-slate-500 font-bold block text-[10px]">รายการทั้งหมด</span>
                  <span className="text-base font-extrabold text-slate-900 font-mono">
                    {summaryStats.total}
                  </span>
                </div>
                {summaryStats.passed !== undefined && (
                  <div className="bg-emerald-50 p-2.5 rounded-lg border border-emerald-200 text-center">
                    <span className="text-emerald-700 font-bold block text-[10px]">ผ่านการทดสอบ (Passed)</span>
                    <span className="text-base font-extrabold text-emerald-800 font-mono">
                      {summaryStats.passed}
                    </span>
                  </div>
                )}
                {summaryStats.pending !== undefined && (
                  <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-center">
                    <span className="text-amber-700 font-bold block text-[10px]">รอดำเนินการ (Pending)</span>
                    <span className="text-base font-extrabold text-amber-800 font-mono">
                      {summaryStats.pending}
                    </span>
                  </div>
                )}
                {summaryStats.failed !== undefined && (
                  <div className="bg-rose-50 p-2.5 rounded-lg border border-rose-200 text-center">
                    <span className="text-rose-700 font-bold block text-[10px]">ขัดข้อง/ไม่ผ่าน (Failed)</span>
                    <span className="text-base font-extrabold text-rose-800 font-mono">
                      {summaryStats.failed}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Table Document & Custom Children (Scalable Images Wrapper) */}
            <div className="rpt-modal-content">
              {(() => {
                const isDense = columns.length >= 10;
                const isMedium = columns.length >= 7;
                const tableTextClass = isDense
                  ? 'text-[9.5px] leading-[1.35]'
                  : isMedium
                  ? 'text-[10px] leading-[1.35]'
                  : 'text-[11px] leading-[1.4]';
                const cellPad = isDense
                  ? 'px-1.5 py-1.5'
                  : isMedium
                  ? 'px-2 py-1.5'
                  : 'px-2.5 py-2';
                return (
                  <div className="overflow-x-auto mb-6 print:mb-3 print:overflow-visible">
                    <table
                      className={`w-full text-left border-collapse border border-slate-300 ${tableTextClass} ${
                        columns.length >= 13
                          ? 'print-ultra-compact-table'
                          : columns.length >= 8
                          ? 'print-compact-table'
                          : ''
                      }`}
                    >
                      <thead>
                        <tr className="bg-slate-800 text-slate-100 font-bold border-b border-slate-300 align-middle leading-snug print:bg-slate-200 print:text-slate-900">
                          <th className={`${cellPad} border-r border-slate-300 text-center ${isDense ? 'w-7' : 'w-10'}`}>#</th>
                          {columns.map((col, i) => (
                            <th
                              key={i}
                              className={`${cellPad} border-r border-slate-300 ${col.headerClassName || ''}`}
                            >
                              {col.header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-800">
                        {data.length === 0 ? (
                          <tr>
                            <td colSpan={columns.length + 1} className="p-6 text-center text-slate-400">
                              ไม่พบข้อมูลตารางสำหรับพิมพ์รายงาน
                            </td>
                          </tr>
                        ) : (
                          data.map((item, rowIdx) => (
                            <tr
                              key={item.id || rowIdx}
                              className={`align-top break-inside-avoid ${
                                rowIdx % 2 === 1 ? 'bg-slate-50/70 print:bg-slate-50' : 'bg-white'
                              }`}
                            >
                              <td className={`${cellPad} border-r border-slate-200 text-center font-mono font-bold text-slate-500 text-[90%]`}>
                                {rowIdx + 1}
                              </td>
                              {columns.map((col, colIdx) => (
                                <td
                                  key={colIdx}
                                  className={`${cellPad} border-r border-slate-200 ${col.className || ''}`}
                                >
                                  {col.accessor(item)}
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* Additional Custom Children (e.g. Second Table) */}
              {children}
            </div>

            {/* Custom Notes / Remarks */}
            {customNotes && (
              <div className="mb-6 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <strong className="text-slate-800 block mb-0.5">หมายเหตุประกอบรายงาน:</strong>
                <p className="text-slate-600 whitespace-pre-wrap">{customNotes}</p>
              </div>
            )}

            {/* Official Signatures Block */}
            {includeSignatures && (
              <div className="pt-6 print:pt-3 border-t-2 border-slate-900 mt-8 print:mt-4 page-break-inside-avoid">
                <p className="text-[11px] font-bold text-slate-900 mb-6 print:mb-3 text-center uppercase tracking-wider">
                  ลงนามรับรองผลการตรวจรับตารางงาน (OFFICIAL SIGN-OFF ACKNOWLEDGEMENT)
                </p>

                <div className="grid grid-cols-3 gap-6 print:gap-4 text-center text-xs">
                  {/* Engineer */}
                  <div className="space-y-10 print:space-y-6">
                    <div className="border-b border-slate-400 pb-1 text-slate-400 font-mono text-[10px]">
                      ( ลงชื่อวิศวกรผู้ทดสอบ )
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">
                        ( {project?.engineerName || '..........................................................'} )
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">วิศวกรคอมมิสชันนิ่งระบบ (Testing Engineer)</div>
                      <div className="text-[10px] text-slate-400 mt-1">วันที่ ......... / ......... / .............</div>
                    </div>
                  </div>

                  {/* Client */}
                  <div className="space-y-10 print:space-y-6">
                    <div className="border-b border-slate-400 pb-1 text-slate-400 font-mono text-[10px]">
                      ( ลงชื่อผู้ตรวจรับงาน )
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">
                        ( .......................................................... )
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        ตัวแทนลูกค้า / {project?.clientName || 'เจ้าของโครงการ'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">วันที่ ......... / ......... / .............</div>
                    </div>
                  </div>

                  {/* Project Operator */}
                  <div className="space-y-10 print:space-y-6">
                    <div className="border-b border-slate-400 pb-1 text-slate-400 font-mono text-[10px]">
                      ( ลงชื่อผู้ดำเนินงานโครงการ )
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">
                        ( .......................................................... )
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">ผู้ดำเนินงานโครงการ</div>
                      <div className="text-[10px] text-slate-400 mt-1">วันที่ ......... / ......... / .............</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Page Branding */}
            <div className="mt-8 print:mt-3 pt-3 print:pt-2 border-t border-slate-200 text-[10px] text-slate-400 flex items-center justify-between">
              <span>Commissioning System Pro — Official Engineering Document</span>
              <span>หน้า 1 จาก 1</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

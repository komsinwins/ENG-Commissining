import React, { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  File,
  Plus,
  Search,
  Download,
  Upload,
  Edit2,
  Trash2,
  Eye,
  FolderOpen,
  Calendar,
  User,
  CheckCircle2,
  X,
  Printer,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  Project,
  ProjectDocument,
  DocumentFileType,
  DocumentCategory,
  SystemType,
} from '../types';
import { StorageService } from '../services/storageService';
import { Modal } from './Modal';
import { TablePdfExportModal, ColumnDef } from './TablePdfExportModal';

interface ProjectDocumentVaultProps {
  projectId: string;
  project?: Project;
  documentList: ProjectDocument[];
  onRefresh: () => void;
  onOpenPrintReport?: () => void;
}

const CATEGORY_OPTIONS: { value: DocumentCategory; label: string }[] = [
  { value: 'Contract & TOR', label: 'สัญญาจ้าง / TOR / ขอบเขตงาน (Contract & TOR)' },
  { value: 'Shop Drawing & Diagram', label: 'แบบติดตั้ง / ผังระบบเครือข่าย (Shop Drawing & Diagram)' },
  { value: 'BOQ & Equipment List', label: 'บัญชีวัสดุอุปกรณ์ / BOQ (BOQ & Equipment List)' },
  { value: 'Test & Commissioning', label: 'เอกสารผลทดสอบ / FAT / SAT (Test & Commissioning)' },
  { value: 'Manual & Datasheet', label: 'คู่มือการใช้งาน / Datasheet (Manual & Datasheet)' },
  { value: 'Handover & Certificate', label: 'เอกสารส่งมอบงาน / ใบรับรอง (Handover & Certificate)' },
  { value: 'Other', label: 'เอกสารอื่นๆ (Other)' },
];

export const ProjectDocumentVault: React.FC<ProjectDocumentVaultProps> = ({
  projectId,
  project,
  documentList,
  onRefresh,
  onOpenPrintReport,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFileType, setSelectedFileType] = useState<'ALL' | DocumentFileType>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<ProjectDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ProjectDocument | null>(null);
  const [isPdfExportOpen, setIsPdfExportOpen] = useState(false);

  const generateDocCode = () =>
    `DOC-${new Date().getFullYear()}-${String(documentList.length + 1).padStart(3, '0')}`;

  const [form, setForm] = useState<Partial<ProjectDocument>>({
    documentCode: generateDocCode(),
    title: '',
    fileType: 'PDF',
    category: 'Test & Commissioning',
    fileName: '',
    fileSize: '',
    fileDataUrl: '',
    version: 'Rev.01',
    uploadedBy: project?.engineerName || 'วิศวกรโครงการ',
    uploadedDate: new Date().toISOString().split('T')[0],
    systemType: 'All Systems',
    notes: '',
  });

  // Counts by file type
  const pdfCount = documentList.filter((d) => d.fileType === 'PDF').length;
  const wordCount = documentList.filter((d) => d.fileType === 'Word').length;
  const excelCount = documentList.filter((d) => d.fileType === 'Excel').length;

  const filteredDocs = documentList.filter((doc) => {
    const query = searchTerm.toLowerCase();
    const matchSearch =
      doc.title.toLowerCase().includes(query) ||
      doc.documentCode.toLowerCase().includes(query) ||
      doc.fileName.toLowerCase().includes(query) ||
      doc.category.toLowerCase().includes(query) ||
      doc.uploadedBy.toLowerCase().includes(query) ||
      (doc.notes && doc.notes.toLowerCase().includes(query));

    const matchType = selectedFileType === 'ALL' || doc.fileType === selectedFileType;
    const matchCat = selectedCategory === 'ALL' || doc.category === selectedCategory;

    return matchSearch && matchType && matchCat;
  });

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 KB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const detectFileTypeFromExtension = (filename: string): DocumentFileType => {
    const lower = filename.toLowerCase();
    if (lower.endsWith('.pdf')) return 'PDF';
    if (lower.endsWith('.doc') || lower.endsWith('.docx') || lower.endsWith('.rtf')) return 'Word';
    if (lower.endsWith('.xls') || lower.endsWith('.xlsx') || lower.endsWith('.csv')) return 'Excel';
    return 'PDF';
  };

  const handleOpenAdd = (defaultType: DocumentFileType = 'PDF') => {
    setEditingDoc(null);
    setForm({
      documentCode: generateDocCode(),
      title: '',
      fileType: defaultType,
      category: 'Test & Commissioning',
      fileName: '',
      fileSize: '',
      fileDataUrl: '',
      version: 'Rev.01',
      uploadedBy: project?.engineerName || 'วิศวกรประจำโครงการ',
      uploadedDate: new Date().toISOString().split('T')[0],
      systemType: 'All Systems',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (doc: ProjectDocument) => {
    setEditingDoc(doc);
    setForm({ ...doc });
    setIsModalOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const detectedType = detectFileTypeFromExtension(file.name);
    const sizeStr = formatBytes(file.size);
    const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setForm((prev) => ({
        ...prev,
        fileName: file.name,
        fileSize: sizeStr,
        fileType: detectedType,
        title: prev.title?.trim() ? prev.title : baseTitle,
        // Store base64 data if <= 3.5MB so localStorage remains responsive
        fileDataUrl: file.size <= 3.5 * 1024 * 1024 ? dataUrl : '',
      }));
    };
    reader.readAsDataURL(file);
  };

  // Direct quick upload from top dropzone
  const handleQuickMultiFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    (Array.from(files) as File[]).forEach((file: File, idx: number) => {
      const detectedType = detectFileTypeFromExtension(file.name);
      const sizeStr = formatBytes(file.size);
      const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        const newDoc: ProjectDocument = {
          id: `doc-${Date.now()}-${idx}`,
          projectId,
          documentCode: `DOC-${new Date().getFullYear()}-${String(documentList.length + idx + 1).padStart(3, '0')}`,
          title: baseTitle,
          fileType: detectedType,
          category:
            detectedType === 'Excel'
              ? 'BOQ & Equipment List'
              : detectedType === 'Word'
              ? 'Manual & Datasheet'
              : 'Test & Commissioning',
          fileName: file.name,
          fileSize: sizeStr,
          fileDataUrl: file.size <= 3.5 * 1024 * 1024 ? dataUrl : '',
          version: 'Rev.01',
          uploadedBy: project?.engineerName || 'วิศวกรประจำโครงการ',
          uploadedDate: new Date().toISOString().split('T')[0],
          systemType: 'All Systems',
          notes: `อัปโหลดไฟล์ ${detectedType} (${file.name}) เข้าคลังเอกสารโครงการ`,
        };
        StorageService.saveProjectDocument(newDoc);
        onRefresh();
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title?.trim()) return;

    const extMap: Record<DocumentFileType, string> = {
      PDF: '.pdf',
      Word: '.docx',
      Excel: '.xlsx',
    };
    const chosenType = (form.fileType as DocumentFileType) || 'PDF';
    const defaultFileName =
      form.fileName?.trim() ||
      `${form.title.trim().replace(/\s+/g, '_')}${extMap[chosenType]}`;

    const newDoc: ProjectDocument = {
      id: editingDoc ? editingDoc.id : `doc-${Date.now()}`,
      projectId,
      documentCode: form.documentCode || generateDocCode(),
      title: form.title.trim(),
      fileType: chosenType,
      category: (form.category as DocumentCategory) || 'Test & Commissioning',
      fileName: defaultFileName,
      fileSize: form.fileSize || '512 KB',
      fileDataUrl: form.fileDataUrl || '',
      version: form.version || 'Rev.01',
      uploadedBy: form.uploadedBy || 'วิศวกรประจำโครงการ',
      uploadedDate: form.uploadedDate || new Date().toISOString().split('T')[0],
      systemType: (form.systemType as SystemType | 'All Systems') || 'All Systems',
      notes: form.notes || '',
    };

    StorageService.saveProjectDocument(newDoc);
    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (doc: ProjectDocument) => {
    if (confirm(`คุณต้องการลบเอกสาร "${doc.title}" (${doc.fileName}) ออกจากที่เก็บเอกสารโครงการหรือไม่?`)) {
      StorageService.deleteProjectDocument(doc.id);
      onRefresh();
    }
  };

  // Generate or download the actual PDF / Word (.doc) / Excel (.csv/.xls) file
  const handleDownloadDocument = (doc: ProjectDocument) => {
    // 1. If actual fileDataUrl was uploaded by user, download it directly
    if (doc.fileDataUrl) {
      const link = document.createElement('a');
      link.href = doc.fileDataUrl;
      link.download = doc.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const eqList = StorageService.getEquipment(projectId);
    const vlanList = StorageService.getVlans(projectId);
    const ipList = StorageService.getIpSettings(projectId);

    // 2. If Excel file -> generate comprehensive Excel-compatible CSV/XLS with UTF-8 BOM
    if (doc.fileType === 'Excel') {
      const headers = [
        'ลำดับ',
        '1. ประเภทอุปกรณ์',
        'ระบบ',
        '2. ยี่ห้อ',
        '3. รุ่น',
        '4. หมายเลขซีเรียลนัมเบอร์',
        '5. หมายเลขครุภัณฑ์',
        '6. จุดติดตั้งของอุปกรณ์',
        'สถานะทดสอบ',
        '8. หมายเหตุ',
      ];
      const rows = eqList.map((e, i) => [
        i + 1,
        e.deviceType,
        e.systemType,
        e.brand,
        e.model,
        e.serialNumber,
        e.assetNumber || '-',
        e.location,
        e.status,
        e.notes || '-',
      ]);

      const csvContent =
        '\uFEFF' +
        `"เอกสารโครงการ: ${doc.title} (${doc.documentCode})"\n` +
        `"โครงการ: ${project?.projectName || '-'} | ลูกค้า: ${project?.clientName || '-'}"\n` +
        `"เวอร์ชัน: ${doc.version} | วันที่: ${doc.uploadedDate} | ผู้จัดทำ: ${doc.uploadedBy}"\n\n` +
        [
          headers.map((h) => `"${h}"`).join(','),
          ...rows.map((row) =>
            row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
          ),
        ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const downloadName = doc.fileName.endsWith('.csv')
        ? doc.fileName
        : `${doc.fileName.replace(/\.[^/.]+$/, '')}.csv`;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // 3. If Word file -> generate rich MS Word compatible HTML document (.doc)
    if (doc.fileType === 'Word') {
      const wordHtml = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>${doc.title}</title>
        <style>
          body { font-family: 'Sarabun', 'TH Sarabun New', Tahoma, sans-serif; color: #1e293b; line-height: 1.5; }
          h1 { color: #1e3a8a; border-bottom: 2px solid #1e3a8a; padding-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
          th, td { border: 1px solid #94a3b8; padding: 6px 8px; text-align: left; }
          th { background-color: #e2e8f0; font-weight: bold; }
        </style>
        </head>
        <body>
          <h1>${doc.title}</h1>
          <p><strong>รหัสเอกสาร:</strong> ${doc.documentCode} | <strong>หมวดหมู่:</strong> ${doc.category} | <strong>เวอร์ชัน:</strong> ${doc.version}</p>
          <p><strong>ชื่อโครงการ:</strong> ${project?.projectName || '-'} (${project?.projectCode || '-'})</p>
          <p><strong>บริษัทลูกค้า:</strong> ${project?.clientName || '-'} | <strong>สถานที่ติดตั้ง:</strong> ${project?.installationSite || '-'}</p>
          <p><strong>ผู้จัดทำ / วิศวกร:</strong> ${doc.uploadedBy} | <strong>วันที่:</strong> ${doc.uploadedDate}</p>
          <hr/>
          <h3>รายละเอียดและหมายเหตุเอกสาร</h3>
          <p>${doc.notes || 'เอกสารประกอบการดำเนินงานและส่งมอบระบบวิศวกรรมประจำโครงการ'}</p>
          <h3>สรุปรายการอุปกรณ์ในโครงการ (${eqList.length} รายการ)</h3>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>1. ประเภทอุปกรณ์</th>
                <th>2. ยี่ห้อ</th>
                <th>3. รุ่น</th>
                <th>4. ซีเรียลนัมเบอร์</th>
                <th>5. หมายเลขครุภัณฑ์</th>
                <th>6. จุดติดตั้ง</th>
                <th>สถานะ</th>
                <th>8. หมายเหตุ</th>
              </tr>
            </thead>
            <tbody>
              ${eqList
                .map(
                  (e, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td>${e.deviceType} (${e.systemType})</td>
                  <td>${e.brand}</td>
                  <td>${e.model}</td>
                  <td>${e.serialNumber}</td>
                  <td>${e.assetNumber || '-'}</td>
                  <td>${e.location}</td>
                  <td>${e.status}</td>
                  <td>${e.notes || '-'}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
          <h3>สรุปผังเครือข่าย VLAN (${vlanList.length} VLANs / ${ipList.length} IPs)</h3>
          <table>
            <thead>
              <tr>
                <th>VLAN ID</th>
                <th>ชื่อ VLAN</th>
                <th>ระบบ</th>
                <th>Subnet</th>
                <th>Gateway</th>
              </tr>
            </thead>
            <tbody>
              ${vlanList
                .map(
                  (v) => `
                <tr>
                  <td>${v.vlanId}</td>
                  <td>${v.vlanName}</td>
                  <td>${v.systemType}</td>
                  <td>${v.networkSubnet}</td>
                  <td>${v.gateway}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </body>
        </html>
      `;
      const blob = new Blob(['\uFEFF', wordHtml], {
        type: 'application/msword;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${doc.fileName.replace(/\.[^/.]+$/, '')}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // 4. If PDF file -> open preview modal or trigger print PDF
    setPreviewDoc(doc);
  };

  // Auto-generate Project Snapshot into Vault as PDF, Word, or Excel
  const handleGenerateProjectDoc = (type: DocumentFileType) => {
    const dateStr = new Date().toISOString().split('T')[0];
    const code = `DOC-${new Date().getFullYear()}-${String(documentList.length + 1).padStart(3, '0')}`;
    const pCode = project?.projectCode || 'PRJ';

    const templates: Record<
      DocumentFileType,
      { title: string; cat: DocumentCategory; fileName: string; size: string; notes: string }
    > = {
      PDF: {
        title: `รายงานสรุปผลการทดสอบและส่งมอบงานคอมมิสชันนิ่ง (${project?.projectName || 'โครงการ'})`,
        cat: 'Handover & Certificate',
        fileName: `Commissioning_Handover_Report_${pCode}_${dateStr}.pdf`,
        size: '1.85 MB',
        notes: 'ไฟล์รายงาน PDF สรุปผลการตรวจสอบอุปกรณ์ทุกหมวดหมู่ พร้อมรูปถ่ายก่อนและหลังติดตั้ง',
      },
      Word: {
        title: `เอกสารคู่มือและรายงานการตรวจรับระบบวิศวกรรม (${project?.projectName || 'โครงการ'})`,
        cat: 'Manual & Datasheet',
        fileName: `Engineering_Commissioning_Manual_${pCode}_${dateStr}.docx`,
        size: '1.15 MB',
        notes: 'ไฟล์เอกสาร Word (.doc/.docx) สำหรับแก้ไขเพิ่มเติมและพิมพ์ใบตรวจรับมอบงาน',
      },
      Excel: {
        title: `ตารางบัญชีรายการอุปกรณ์ ซีเรียลนัมเบอร์ ครุภัณฑ์ และ IP (${project?.projectName || 'โครงการ'})`,
        cat: 'BOQ & Equipment List',
        fileName: `Equipment_Serial_Asset_Inventory_${pCode}_${dateStr}.xlsx`,
        size: '540 KB',
        notes: 'ไฟล์ตาราง Excel รวบรวมข้อมูลอุปกรณ์ ยี่ห้อ รุ่น Serial Number หมายเลขครุภัณฑ์ และจุดติดตั้งครบชุด',
      },
    };

    const tpl = templates[type];
    const newDoc: ProjectDocument = {
      id: `doc-${Date.now()}`,
      projectId,
      documentCode: code,
      title: tpl.title,
      fileType: type,
      category: tpl.cat,
      fileName: tpl.fileName,
      fileSize: tpl.size,
      version: 'Rev.01',
      uploadedBy: project?.engineerName || 'วิศวกรประจำโครงการ',
      uploadedDate: dateStr,
      systemType: 'All Systems',
      notes: tpl.notes,
    };

    StorageService.saveProjectDocument(newDoc);
    onRefresh();
  };

  const renderFileTypeBadge = (type: DocumentFileType) => {
    switch (type) {
      case 'PDF':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            ไฟล์ PDF
          </span>
        );
      case 'Word':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs">
            <File className="w-3.5 h-3.5 text-blue-600" />
            ไฟล์ Word
          </span>
        );
      case 'Excel':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            ไฟล์ Excel
          </span>
        );
    }
  };

  const pdfExportColumns: ColumnDef<ProjectDocument>[] = [
    { header: 'รหัสเอกสาร', accessor: (d) => d.documentCode, className: 'font-mono font-bold' },
    { header: 'ประเภทไฟล์', accessor: (d) => d.fileType, className: 'font-bold' },
    { header: 'ชื่อเอกสารโครงการ', accessor: (d) => d.title, className: 'font-semibold' },
    { header: 'หมวดหมู่', accessor: (d) => d.category },
    { header: 'ชื่อไฟล์ต้นฉบับ', accessor: (d) => d.fileName, className: 'font-mono text-[10px]' },
    { header: 'ขนาด / เวอร์ชัน', accessor: (d) => `${d.fileSize} (${d.version})`, className: 'font-mono' },
    { header: 'ผู้จัดทำ / วันที่', accessor: (d) => `${d.uploadedBy} (${d.uploadedDate})` },
    { header: 'หมายเหตุ', accessor: (d) => d.notes || '-' },
  ];

  return (
    <div className="space-y-5">
      {/* Top Document Vault Overview Cards (PDF, Word, Excel) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-200/80">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-heading font-bold text-slate-800 flex items-center gap-2">
                คลังจัดเก็บและรวบรวมเอกสารโครงการ (Project Document Repository)
                <span className="px-2.5 py-0.5 text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full font-mono">
                  {documentList.length} ไฟล์
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ศูนย์รวมการจัดเก็บไฟล์เอกสารโครงการแยกตามรูปแบบ <strong>ไฟล์ PDF (.pdf)</strong>,{' '}
                <strong>ไฟล์ Word (.doc, .docx)</strong> และ <strong>ไฟล์ Excel (.xls, .xlsx, .csv)</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-file direct upload button */}
            <label className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 shadow-xs cursor-pointer">
              <Upload className="w-4 h-4 text-teal-300" />
              <span>อัปโหลดไฟล์ PDF / Word / Excel ด่วน</span>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
                onChange={handleQuickMultiFileUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => handleOpenAdd('PDF')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มเอกสารเข้าโครงการ</span>
            </button>
          </div>
        </div>

        {/* 3 File Format Cards: PDF, Word, Excel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: PDF Files */}
          <div
            onClick={() => setSelectedFileType(selectedFileType === 'PDF' ? 'ALL' : 'PDF')}
            className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
              selectedFileType === 'PDF'
                ? 'bg-rose-50/90 border-rose-400 ring-2 ring-rose-500/20 shadow-xs'
                : 'bg-rose-50/40 border-rose-200/80 hover:bg-rose-50/70'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-600 text-white rounded-xl shadow-xs">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-rose-900 block">
                    1. ที่เก็บไฟล์ PDF (.pdf)
                  </span>
                  <span className="text-[11px] text-rose-700">
                    แบบติดตั้ง, TOR, คู่มือ, รายงานส่งมอบ PDF
                  </span>
                </div>
              </div>
              <span className="text-2xl font-heading font-black text-rose-700 font-mono">
                {pdfCount}
              </span>
            </div>

            <div className="mt-3 pt-2.5 border-t border-rose-200/70 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenAdd('PDF');
                }}
                className="px-2.5 py-1 bg-white hover:bg-rose-100 text-rose-700 text-[11px] font-bold rounded-lg border border-rose-200 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มไฟล์ PDF
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGenerateProjectDoc('PDF');
                }}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                title="สร้างไฟล์ PDF รายงานโครงการเก็บเข้าคลังอัตโนมัติ"
              >
                <Sparkles className="w-3 h-3" /> สร้างรายงาน PDF เก็บไว้
              </button>
            </div>
          </div>

          {/* Card 2: Word Files */}
          <div
            onClick={() => setSelectedFileType(selectedFileType === 'Word' ? 'ALL' : 'Word')}
            className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
              selectedFileType === 'Word'
                ? 'bg-blue-50/90 border-blue-400 ring-2 ring-blue-500/20 shadow-xs'
                : 'bg-blue-50/40 border-blue-200/80 hover:bg-blue-50/70'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-xs">
                  <File className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-blue-900 block">
                    2. ที่เก็บไฟล์ Word (.doc, .docx)
                  </span>
                  <span className="text-[11px] text-blue-700">
                    สัญญาจ้าง, คู่มือปฏิบัติงาน, เอกสารตรวจรับ SAT
                  </span>
                </div>
              </div>
              <span className="text-2xl font-heading font-black text-blue-700 font-mono">
                {wordCount}
              </span>
            </div>

            <div className="mt-3 pt-2.5 border-t border-blue-200/70 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenAdd('Word');
                }}
                className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-700 text-[11px] font-bold rounded-lg border border-blue-200 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มไฟล์ Word
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGenerateProjectDoc('Word');
                }}
                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                title="สร้างไฟล์ Word จากข้อมูลโครงการเก็บเข้าคลังอัตโนมัติ"
              >
                <Sparkles className="w-3 h-3" /> สร้างเอกสาร Word เก็บไว้
              </button>
            </div>
          </div>

          {/* Card 3: Excel Files */}
          <div
            onClick={() => setSelectedFileType(selectedFileType === 'Excel' ? 'ALL' : 'Excel')}
            className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
              selectedFileType === 'Excel'
                ? 'bg-emerald-50/90 border-emerald-400 ring-2 ring-emerald-500/20 shadow-xs'
                : 'bg-emerald-50/40 border-emerald-200/80 hover:bg-emerald-50/70'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-emerald-900 block">
                    3. ที่เก็บไฟล์ Excel (.xls, .xlsx, .csv)
                  </span>
                  <span className="text-[11px] text-emerald-700">
                    บัญชีอุปกรณ์ BOQ, ตาราง S/N, เลขครุภัณฑ์, ผัง IP
                  </span>
                </div>
              </div>
              <span className="text-2xl font-heading font-black text-emerald-700 font-mono">
                {excelCount}
              </span>
            </div>

            <div className="mt-3 pt-2.5 border-t border-emerald-200/70 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenAdd('Excel');
                }}
                className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold rounded-lg border border-emerald-200 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มไฟล์ Excel
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGenerateProjectDoc('Excel');
                }}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                title="สร้างไฟล์ตาราง Excel รายการอุปกรณ์ในโครงการเก็บเข้าคลังอัตโนมัติ"
              >
                <Sparkles className="w-3 h-3" /> สร้างตาราง Excel เก็บไว้
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาชื่อเอกสาร, รหัสเอกสาร, ชื่อไฟล์ (.pdf, .docx, .xlsx), ผู้จัดทำ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* File Type Filter Pills */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setSelectedFileType('ALL')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                selectedFileType === 'ALL'
                  ? 'bg-slate-800 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ทั้งหมด ({documentList.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedFileType('PDF')}
              className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
                selectedFileType === 'PDF'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              <span>PDF ({pdfCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedFileType('Word')}
              className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
                selectedFileType === 'Word'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-blue-700 hover:bg-blue-50'
              }`}
            >
              <span>Word ({wordCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedFileType('Excel')}
              className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
                selectedFileType === 'Excel'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <span>Excel ({excelCount})</span>
            </button>
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">ทุกหมวดหมู่เอกสาร</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const headers = [
                'รหัสเอกสาร',
                'ประเภทไฟล์ (PDF/Word/Excel)',
                'ชื่อเอกสารโครงการ',
                'หมวดหมู่เอกสาร',
                'ชื่อไฟล์',
                'ขนาดไฟล์',
                'เวอร์ชัน',
                'ระบบที่เกี่ยวข้อง',
                'ผู้อัปโหลด',
                'วันที่อัปโหลด',
                'หมายเหตุ',
              ];
              const rows = filteredDocs.map((d) => [
                d.documentCode,
                d.fileType,
                d.title,
                d.category,
                d.fileName,
                d.fileSize,
                d.version,
                d.systemType || 'All Systems',
                d.uploadedBy,
                d.uploadedDate,
                d.notes || '',
              ]);
              StorageService.exportTableToCSV('project_documents_index', headers, rows);
            }}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 border border-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>ส่งออกสารบัญ CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPdfExportOpen(true)}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 border border-rose-200 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>พิมพ์สารบัญ PDF</span>
          </button>
        </div>
      </div>

      {/* Document Repository Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-slate-200 font-bold tracking-wider text-[11px]">
                <th className="py-3 px-3 border-r border-slate-700/60 text-center w-10">#</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">รหัสเอกสาร</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">ประเภทไฟล์</th>
                <th className="py-3 px-4 border-r border-slate-700/60">ชื่อเอกสารโครงการ & ชื่อไฟล์</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">หมวดหมู่ / ระบบ</th>
                <th className="py-3 px-3 border-r border-slate-700/60 text-center">เวอร์ชัน / ขนาด</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">ผู้จัดทำ / วันที่</th>
                <th className="py-3 px-3.5 border-r border-slate-700/60">หมายเหตุ</th>
                <th className="py-3 px-3.5 text-center">ดาวน์โหลด / จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    <FolderOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-slate-600">ไม่พบรายการเอกสารในหมวดหมู่นี้</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      คลิกปุ่ม &ldquo;เพิ่มเอกสารเข้าโครงการ&rdquo; หรือ &ldquo;อัปโหลดไฟล์ PDF / Word / Excel ด่วน&rdquo; ด้านบนเพื่อรวบรวมไฟล์
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc, index) => (
                  <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-semibold text-slate-400 text-center">
                      {index + 1}
                    </td>

                    <td className="py-3 px-3.5 font-mono font-bold text-slate-800">
                      <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                        {doc.documentCode}
                      </span>
                    </td>

                    <td className="py-3 px-3.5">{renderFileTypeBadge(doc.fileType)}</td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-bold text-slate-900 leading-snug">{doc.title}</div>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-slate-500 truncate">
                        <span>📎 {doc.fileName}</span>
                        {doc.fileDataUrl && (
                          <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[9px] font-sans font-semibold">
                            แนบไฟล์จริงแล้ว
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-slate-800">{doc.category}</div>
                      <span className="inline-block mt-0.5 px-2 py-0.2 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        {doc.systemType || 'All Systems'}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center font-mono">
                      <div className="font-bold text-indigo-700">{doc.version}</div>
                      <div className="text-[10px] text-slate-400">{doc.fileSize}</div>
                    </td>

                    <td className="py-3 px-3.5">
                      <div className="font-medium text-slate-800 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{doc.uploadedBy}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{doc.uploadedDate}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3.5 max-w-[180px]">
                      <span className="text-slate-600 block break-words">{doc.notes || '-'}</span>
                    </td>

                    <td className="py-3 px-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadDocument(doc)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-2xs ${
                            doc.fileType === 'PDF'
                              ? 'bg-rose-600 hover:bg-rose-500 text-white'
                              : doc.fileType === 'Word'
                              ? 'bg-blue-600 hover:bg-blue-500 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                          title={`ดาวน์โหลดหรือเปิดไฟล์ ${doc.fileType} (${doc.fileName})`}
                        >
                          <Download className="w-3 h-3" />
                          <span>{doc.fileType}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                          title="ดูรายละเอียดเอกสาร"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(doc)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                          title="แก้ไขข้อมูลเอกสาร"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(doc)}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          title="ลบเอกสาร"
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

      {/* Preview Document Modal */}
      {previewDoc && (
        <Modal
          isOpen={!!previewDoc}
          onClose={() => setPreviewDoc(null)}
          title={`รายละเอียดเอกสาร: ${previewDoc.title}`}
          subtitle={`รหัสเอกสาร: ${previewDoc.documentCode} | ประเภทไฟล์: ${previewDoc.fileType} | ชื่อไฟล์: ${previewDoc.fileName}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {renderFileTypeBadge(previewDoc.fileType)}
                <div>
                  <div className="font-bold text-slate-900 text-sm">{previewDoc.fileName}</div>
                  <div className="text-slate-500 font-mono">
                    ขนาดไฟล์: {previewDoc.fileSize} • เวอร์ชัน: {previewDoc.version} • หมวดหมู่: {previewDoc.category}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {previewDoc.fileType === 'PDF' && onOpenPrintReport && !previewDoc.fileDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewDoc(null);
                      onOpenPrintReport();
                    }}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Printer className="w-4 h-4" />
                    <span>เปิดหน้าพิมพ์รายงาน PDF โครงการ</span>
                  </button>
                )}

                {(previewDoc.fileDataUrl || previewDoc.fileType !== 'PDF') && (
                  <button
                    type="button"
                    onClick={() => handleDownloadDocument(previewDoc)}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Download className="w-4 h-4" />
                    <span>ดาวน์โหลดไฟล์ {previewDoc.fileType}</span>
                  </button>
                )}
              </div>
            </div>

            {previewDoc.fileDataUrl && previewDoc.fileType === 'PDF' && (
              <div className="border border-slate-300 rounded-xl overflow-hidden h-96 bg-slate-100">
                <iframe
                  src={previewDoc.fileDataUrl}
                  title={previewDoc.title}
                  className="w-full h-full"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[11px]">ระบบที่เกี่ยวข้อง:</span>
                <span className="font-bold text-slate-800">{previewDoc.systemType || 'All Systems'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">ผู้จัดทำ / ผู้อัปโหลด:</span>
                <span className="font-bold text-slate-800">{previewDoc.uploadedBy}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">วันที่บันทึกเอกสาร:</span>
                <span className="font-mono font-semibold text-slate-800">{previewDoc.uploadedDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">สถานะไฟล์ในระบบ:</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  พร้อมดาวน์โหลดและใช้งาน
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-700 block mb-1">รายละเอียด / หมายเหตุเอกสาร:</span>
              <p className="text-slate-600 leading-relaxed">{previewDoc.notes || 'ไม่มีหมายเหตุเพิ่มเติม'}</p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const doc = previewDoc;
                  setPreviewDoc(null);
                  handleOpenEdit(doc);
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg cursor-pointer"
              >
                แก้ไขข้อมูลเอกสาร
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add / Edit Document Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDoc ? 'แก้ไขข้อมูลเอกสารโครงการ' : 'เพิ่มเอกสารใหม่เข้าที่เก็บข้อมูลโครงการ'}
        subtitle="รองรับการจัดเก็บเอกสารโครงการเป็นไฟล์ PDF (.pdf), ไฟล์ Word (.doc, .docx) และไฟล์ Excel (.xls, .xlsx, .csv)"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          {/* Select File Type: PDF, Word, Excel */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              เลือกรูปแบบไฟล์เอกสารที่ต้องการจัดเก็บ <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(['PDF', 'Word', 'Excel'] as DocumentFileType[]).map((type) => {
                const isSelected = form.fileType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm({ ...form, fileType: type })}
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isSelected
                        ? type === 'PDF'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : type === 'Word'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {type === 'PDF' && <FileText className="w-4 h-4" />}
                    {type === 'Word' && <File className="w-4 h-4" />}
                    {type === 'Excel' && <FileSpreadsheet className="w-4 h-4" />}
                    <span>ไฟล์ {type}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* File Upload Dropzone */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              แนบไฟล์เอกสารจากเครื่องคอมพิวเตอร์ (PDF, Word, Excel)
            </label>
            {form.fileName ? (
              <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2.5 truncate">
                  {renderFileTypeBadge((form.fileType as DocumentFileType) || 'PDF')}
                  <div className="truncate">
                    <div className="text-xs font-bold text-slate-800 truncate">{form.fileName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">ขนาด: {form.fileSize || 'พร้อมจัดเก็บ'}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, fileName: '', fileSize: '', fileDataUrl: '' })}
                  className="p-1 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                  title="นำไฟล์ออก"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center py-5 px-4 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl cursor-pointer bg-white hover:bg-blue-50/30 transition-colors text-center">
                <Upload className="w-6 h-6 text-blue-500 mb-1.5" />
                <span className="text-xs font-bold text-slate-700">
                  คลิกเพื่อเลือกไฟล์ PDF (.pdf), Word (.doc, .docx) หรือ Excel (.xls, .xlsx, .csv)
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  ระบบจะตรวจจับชนิดไฟล์และชื่อเอกสารให้อัตโนมัติ
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Document Title & Document Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ชื่อเอกสารโครงการ <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="เช่น บัญชีรายการอุปกรณ์ BOQ, แบบติดตั้งกล้อง CCTV ชั้น 1-5"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รหัสเอกสาร (Doc Code)
              </label>
              <input
                type="text"
                value={form.documentCode}
                onChange={(e) => setForm({ ...form, documentCode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Category & System */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                หมวดหมู่เอกสาร
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as DocumentCategory })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ระบบที่เกี่ยวข้อง
              </label>
              <select
                value={form.systemType}
                onChange={(e) =>
                  setForm({ ...form, systemType: e.target.value as SystemType | 'All Systems' })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                <option value="All Systems">ทุกระบบในโครงการ (All Systems)</option>
                <option value="CCTV">CCTV System</option>
                <option value="Access Control">Access Control System</option>
                <option value="Fire Alarm">Fire Alarm System</option>
                <option value="Network">Network Infrastructure</option>
                <option value="Other">อื่นๆ</option>
              </select>
            </div>
          </div>

          {/* File Name, Version, Uploaded By, Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                เวอร์ชันเอกสาร
              </label>
              <input
                type="text"
                placeholder="เช่น Rev.01, V1.0"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ผู้จัดทำ / ผู้อัปโหลด
              </label>
              <input
                type="text"
                placeholder="ชื่อวิศวกรผู้จัดทำ"
                value={form.uploadedBy}
                onChange={(e) => setForm({ ...form, uploadedBy: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                วันที่จัดเก็บ
              </label>
              <input
                type="date"
                value={form.uploadedDate}
                onChange={(e) => setForm({ ...form, uploadedDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              หมายเหตุ / รายละเอียดเอกสาร
            </label>
            <textarea
              rows={2}
              placeholder="ระบุรายละเอียดของไฟล์เอกสาร เช่น ฉบับอนุมัติโดยลูกค้า, ตารางสรุปเลขครุภัณฑ์..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm cursor-pointer"
            >
              {editingDoc ? 'บันทึกการแก้ไข' : 'บันทึกเอกสารเข้าโครงการ'}
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Index Export Modal */}
      <TablePdfExportModal<ProjectDocument>
        isOpen={isPdfExportOpen}
        onClose={() => setIsPdfExportOpen(false)}
        title="สารบัญคลังเอกสารโครงการ (Project Document Repository Index)"
        subtitle={`รวบรวมไฟล์ PDF (${pdfCount}), ไฟล์ Word (${wordCount}) และไฟล์ Excel (${excelCount}) ประจำโครงการ`}
        projectId={projectId}
        data={filteredDocs}
        columns={pdfExportColumns}
      />
    </div>
  );
};

import React, { useState, useMemo, useEffect } from 'react';
import {
  Printer,
  ArrowLeft,
  ShieldCheck,
  Cpu,
  Network,
  Globe,
  Camera,
  Server,
  KeyRound,
  Flame,
  Image as ImageIcon,
  CheckSquare,
  Square,
  SlidersHorizontal,
  FileText,
  MapPin,
} from 'lucide-react';
import {
  Project,
  Equipment,
  VlanIpRange,
  IpSetting,
  CctvConfig,
  CctvHandoverItem,
  RecorderConfig,
  AccessControlConfig,
  AccessControlHandoverItem,
  FireAlarmConfig,
  NetworkSwitchItem,
} from '../types';
import { StorageService } from '../services/storageService';
import {
  EquipmentPhotoFieldKey,
  EquipmentPhotoReportConfig,
  EQUIPMENT_PHOTO_FIELD_OPTIONS,
  DEFAULT_EQUIPMENT_PHOTO_FIELDS,
  loadEquipmentPhotoReportConfig,
  saveEquipmentPhotoReportConfig,
  hasSelectedEquipmentPhoto,
  getPhotoReportSectionTitle,
  countSelectedPhotoFields,
} from '../services/reportPhotoSettings';
import { EquipmentPhotoInfoBar } from './EquipmentPhotoInfoBar';
import {
  ReportScaleControls,
  loadSavedReportFontScale,
  loadSavedReportImageScale,
} from './ReportScaleControls';
import {
  extractLocationOptions,
  filterEquipmentByLocation,
  groupEquipmentByLocation,
  groupItemsByLocation,
  getLocationLabel,
} from '../utils/equipmentLocation';
import {
  getMainStream,
  getSubStream,
  formatChannelCode,
  formatBandwidthShort,
  formatAudioLabel,
  calculateRecorderBandwidth,
  getCameraOnlyName,
} from '../utils/recorderCamera';
import {
  CCTV_REPORT_FIELD_OPTIONS,
  CctvReportFieldKey,
  CctvReportFields,
  ALL_CCTV_REPORT_FIELDS,
  DEFAULT_CCTV_REPORT_FIELDS,
  loadCctvReportFields,
  saveCctvReportFields,
} from '../utils/cctvReportFields';
import {
  RECORDER_CAMERA_REPORT_FIELD_OPTIONS,
  RecorderCameraReportFieldKey,
  RecorderCameraReportFields,
  ALL_RECORDER_CAMERA_REPORT_FIELDS,
  DEFAULT_RECORDER_CAMERA_REPORT_FIELDS,
  MAIN_ONLY_RECORDER_CAMERA_REPORT_FIELDS,
  loadRecorderCameraReportFields,
  saveRecorderCameraReportFields,
  countSelectedRecorderCameraReportFields,
} from '../utils/recorderCameraReportFields';

interface PrintReportViewProps {
  project: Project;
  equipmentList: Equipment[];
  vlanList: VlanIpRange[];
  ipSettingList: IpSetting[];
  cctvList: CctvConfig[];
  recorderList: RecorderConfig[];
  accessControlList: AccessControlConfig[];
  accessControlHandoverList?: AccessControlHandoverItem[];
  fireAlarmList?: FireAlarmConfig[];
  networkSwitchList?: NetworkSwitchItem[];
  onBack: () => void;
}

export const PrintReportView: React.FC<PrintReportViewProps> = ({
  project,
  equipmentList,
  vlanList,
  ipSettingList,
  cctvList,
  recorderList,
  accessControlList,
  accessControlHandoverList,
  fireAlarmList = [],
  networkSwitchList,
  onBack,
}) => {
  const initialShowPhotos = (() => {
    try {
      const saved = localStorage.getItem('commissioning_show_equipment_photos');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  })();

  const [selectedTables, setSelectedTables] = useState({
    equipment: true,
    vlan: true,
    ipSettings: true,
    cctv: true,
    recorders: true,
    accessControl: true,
    accessControlHandover: true,
    fireAlarm: true,
    networkSwitch: true,
    photosAnnex: initialShowPhotos,
  });

  const [photoReportConfig, setPhotoReportConfig] = useState<EquipmentPhotoReportConfig>(
    loadEquipmentPhotoReportConfig
  );
  const [includeSignatures, setIncludeSignatures] = useState(true);
  const [includeSummary, setIncludeSummary] = useState(true);
  const [onlyItemsWithPhotos, setOnlyItemsWithPhotos] = useState(false);
  const [showAssetNumber, setShowAssetNumber] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('commissioning_show_asset_number');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [fontScale, setFontScale] = useState<number>(loadSavedReportFontScale);
  const [imageScale, setImageScale] = useState<number>(loadSavedReportImageScale);
  const [paperOrientation, setPaperOrientation] = useState<'portrait' | 'landscape'>(() => {
    try {
      const saved = localStorage.getItem('commissioning_print_orientation_v1');
      return saved === 'landscape' ? 'landscape' : 'portrait';
    } catch {
      return 'portrait';
    }
  });
  const [isFilterOpen, setIsFilterOpen] = useState(true);
  const [selectedEquipmentLocation, setSelectedEquipmentLocation] = useState<string>('ALL');
  const [groupEquipmentByLoc, setGroupEquipmentByLoc] = useState<boolean>(false);
  const [showRecorderCameraPhotos, setShowRecorderCameraPhotos] = useState<boolean>(true);
  const [cctvReportFields, setCctvReportFields] = useState<CctvReportFields>(loadCctvReportFields);
  const [recorderCameraReportFields, setRecorderCameraReportFields] =
    useState<RecorderCameraReportFields>(loadRecorderCameraReportFields);

  const updateCctvReportFields = (next: CctvReportFields) => {
    setCctvReportFields(next);
    saveCctvReportFields(next);
  };

  const toggleCctvReportField = (key: CctvReportFieldKey) => {
    updateCctvReportFields({ ...cctvReportFields, [key]: !cctvReportFields[key] });
  };

  const updateRecorderCameraReportFields = (next: RecorderCameraReportFields) => {
    setRecorderCameraReportFields(next);
    saveRecorderCameraReportFields(next);
  };

  const toggleRecorderCameraReportField = (key: RecorderCameraReportFieldKey) => {
    updateRecorderCameraReportFields({
      ...recorderCameraReportFields,
      [key]: !recorderCameraReportFields[key],
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const setShowPhotosSection = (next: boolean) => {
    if (next && !photoReportConfig.showBeforePhoto && !photoReportConfig.showAfterPhoto) {
      const restored: EquipmentPhotoReportConfig = {
        ...photoReportConfig,
        showBeforePhoto: true,
        showAfterPhoto: true,
      };
      setPhotoReportConfig(restored);
      saveEquipmentPhotoReportConfig(restored);
    }
    setSelectedTables((prev) => ({ ...prev, photosAnnex: next }));
    try {
      localStorage.setItem('commissioning_show_equipment_photos', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleTogglePhotoSide = (side: 'showBeforePhoto' | 'showAfterPhoto') => {
    const next: EquipmentPhotoReportConfig = {
      ...photoReportConfig,
      [side]: !photoReportConfig[side],
    };
    setPhotoReportConfig(next);
    saveEquipmentPhotoReportConfig(next);
    const anyOn = next.showBeforePhoto || next.showAfterPhoto;
    setSelectedTables((prev) => ({ ...prev, photosAnnex: anyOn }));
    try {
      localStorage.setItem('commissioning_show_equipment_photos', JSON.stringify(anyOn));
    } catch {
      // ignore
    }
  };

  const handleTogglePhotoField = (fieldKey: EquipmentPhotoFieldKey) => {
    const next: EquipmentPhotoReportConfig = {
      ...photoReportConfig,
      fields: {
        ...photoReportConfig.fields,
        [fieldKey]: !photoReportConfig.fields[fieldKey],
      },
    };
    setPhotoReportConfig(next);
    saveEquipmentPhotoReportConfig(next);
  };

  const handleSetAllPhotoFields = (enabled: boolean) => {
    const nextFields = EQUIPMENT_PHOTO_FIELD_OPTIONS.reduce(
      (acc, opt) => ({ ...acc, [opt.key]: enabled }),
      { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS }
    );
    const next: EquipmentPhotoReportConfig = { ...photoReportConfig, fields: nextFields };
    setPhotoReportConfig(next);
    saveEquipmentPhotoReportConfig(next);
  };

  const handleResetDefaultPhotoFields = () => {
    const next: EquipmentPhotoReportConfig = {
      ...photoReportConfig,
      fields: { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS },
    };
    setPhotoReportConfig(next);
    saveEquipmentPhotoReportConfig(next);
  };

  const toggleTable = (key: keyof typeof selectedTables) => {
    if (key === 'photosAnnex') {
      setShowPhotosSection(!selectedTables.photosAnnex);
      return;
    }
    setSelectedTables((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectAllTables = () => {
    setSelectedTables({
      equipment: true,
      vlan: true,
      ipSettings: true,
      cctv: true,
      recorders: true,
      accessControl: true,
      accessControlHandover: true,
      fireAlarm: true,
      networkSwitch: true,
      photosAnnex: true,
    });
    try {
      localStorage.setItem('commissioning_show_equipment_photos', JSON.stringify(true));
    } catch {
      // ignore
    }
  };

  const deselectAllTables = () => {
    setSelectedTables({
      equipment: false,
      vlan: false,
      ipSettings: false,
      cctv: false,
      recorders: false,
      accessControl: false,
      accessControlHandover: false,
      fireAlarm: false,
      networkSwitch: false,
      photosAnnex: false,
    });
    try {
      localStorage.setItem('commissioning_show_equipment_photos', JSON.stringify(false));
    } catch {
      // ignore
    }
  };

  const equipmentLocationOptions = useMemo(
    () => extractLocationOptions(equipmentList),
    [equipmentList]
  );

  useEffect(() => {
    if (
      selectedEquipmentLocation !== 'ALL' &&
      !equipmentLocationOptions.some((opt) => opt.key === selectedEquipmentLocation)
    ) {
      setSelectedEquipmentLocation('ALL');
    }
  }, [selectedEquipmentLocation, equipmentLocationOptions]);

  const activeEquipmentList = useMemo<Equipment[]>(() => {
    if (selectedEquipmentLocation !== 'ALL') {
      return filterEquipmentByLocation<Equipment>(equipmentList, selectedEquipmentLocation);
    }
    if (groupEquipmentByLoc) {
      return groupEquipmentByLocation<Equipment>(equipmentList).flatMap((g) => g.items);
    }
    return equipmentList;
  }, [equipmentList, selectedEquipmentLocation, groupEquipmentByLoc]);

  const activeEquipmentLocationLabel =
    selectedEquipmentLocation !== 'ALL' ? getLocationLabel(selectedEquipmentLocation) : null;

  const activeTableCount = Object.values(selectedTables).filter(Boolean).length;

  const passedCount = activeEquipmentList.filter((e) => e.status === 'Passed').length;
  const totalCount = activeEquipmentList.length;
  const passPercent = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  const effectiveShowPhotosAnnex =
    selectedTables.photosAnnex &&
    (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto);

  const equipmentPhotosCount = activeEquipmentList.filter((e) =>
    hasSelectedEquipmentPhoto(e, photoReportConfig)
  ).length;

  const photoAnnexSectionTitle = getPhotoReportSectionTitle(
    photoReportConfig.showBeforePhoto,
    photoReportConfig.showAfterPhoto
  );

  // Track dynamic section numbering for the report
  let sectionCounter = 1;

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8 text-slate-900 print:min-h-0 print:p-0 print:bg-white print:text-black">
      {/* Top Control Bar & Table Selector (Hidden when printing) */}
      <div className="max-w-5xl mx-auto mb-6 print:hidden space-y-3">
        {/* Header Action Bar */}
        <div className="bg-slate-950 text-white p-4 rounded-2xl shadow-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-200 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับสู่หน้าหลัก</span>
          </button>

          <div className="text-center">
            <div className="text-xs font-extrabold text-blue-400 flex items-center justify-center gap-1.5">
              <FileText className="w-4 h-4" />
              <span>SYSTEM COMMISSIONING & ACCEPTANCE REPORT</span>
            </div>
            <div className="text-xs text-slate-400">{project.projectName}</div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                isFilterOpen
                  ? 'bg-blue-600/30 border-blue-500/50 text-blue-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>เลือกตาราง ({activeTableCount}/8)</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold transition-all shadow-md flex items-center gap-2 border border-emerald-500 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>สั่งพิมพ์รายงาน (Print / Save PDF)</span>
            </button>
          </div>
        </div>

        {/* Always-Accessible Font & Image Size Control Bar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 text-white shadow-md flex flex-wrap items-center justify-between gap-3">
          <ReportScaleControls
            fontScale={fontScale}
            onFontScaleChange={setFontScale}
            imageScale={imageScale}
            onImageScaleChange={setImageScale}
            showImageControl={true}
            variant="dark"
          />
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setPaperOrientation('portrait');
                  try {
                    localStorage.setItem('commissioning_print_orientation_v1', 'portrait');
                  } catch {
                    // ignore
                  }
                }}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  paperOrientation === 'portrait'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                แนวตั้ง (A4)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaperOrientation('landscape');
                  try {
                    localStorage.setItem('commissioning_print_orientation_v1', 'landscape');
                  } catch {
                    // ignore
                  }
                }}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  paperOrientation === 'landscape'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                แนวนอน (A4)
              </button>
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              เลือกแนวนอนสำหรับตารางคอลัมน์กว้าง (เช่น CCTV / NVR)
            </span>
          </div>
        </div>

        {/* Interactive Table Selection Panel */}
        {isFilterOpen && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white shadow-xl animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold text-slate-100">
                  เลือกหมวดหมู่ตารางที่จะให้แสดงในรายงานส่งมอบ
                </span>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-mono border border-blue-500/30">
                  เลือกอยู่ {activeTableCount} จาก 8 ตาราง
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllTables}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-blue-300 text-[11px] font-bold rounded-lg border border-slate-700 transition-colors cursor-pointer"
                >
                  เลือกทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={deselectAllTables}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-[11px] font-bold rounded-lg border border-slate-700 transition-colors cursor-pointer"
                >
                  ยกเลิกทั้งหมด
                </button>
              </div>
            </div>

            {/* Grid of Table Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {/* 1. Equipment */}
              <button
                type="button"
                onClick={() => toggleTable('equipment')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.equipment
                    ? 'bg-blue-950/70 border-blue-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.equipment ? (
                    <CheckSquare className="w-4 h-4 text-blue-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <Cpu className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span className="font-semibold truncate">1. รายการอุปกรณ์</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1 tabular-nums">
                  {activeEquipmentList.length}
                </span>
              </button>

              {/* 2. VLAN */}
              <button
                type="button"
                onClick={() => toggleTable('vlan')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.vlan
                    ? 'bg-indigo-950/70 border-indigo-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.vlan ? (
                    <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <Network className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="font-semibold truncate">2. ช่วง IP & VLAN</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {vlanList.length}
                </span>
              </button>

              {/* 3. IP Settings */}
              <button
                type="button"
                onClick={() => toggleTable('ipSettings')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.ipSettings
                    ? 'bg-emerald-950/70 border-emerald-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.ipSettings ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="font-semibold truncate">3. ตั้งค่า IP & MAC</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {ipSettingList.length}
                </span>
              </button>

              {/* 4. CCTV */}
              <button
                type="button"
                onClick={() => toggleTable('cctv')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.cctv
                    ? 'bg-sky-950/70 border-sky-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.cctv ? (
                    <CheckSquare className="w-4 h-4 text-sky-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="font-semibold truncate">4. กล้อง CCTV</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {cctvList.length}
                </span>
              </button>

              {/* 5. Recorders */}
              <button
                type="button"
                onClick={() => toggleTable('recorders')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.recorders
                    ? 'bg-purple-950/70 border-purple-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.recorders ? (
                    <CheckSquare className="w-4 h-4 text-purple-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <Server className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="font-semibold truncate">5. เครื่องบันทึก</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {recorderList.length}
                </span>
              </button>

              {/* 6. Access Control */}
              <button
                type="button"
                onClick={() => toggleTable('accessControl')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.accessControl
                    ? 'bg-amber-950/70 border-amber-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.accessControl ? (
                    <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="font-semibold truncate">6. Access Control</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {accessControlList.length}
                </span>
              </button>

              {/* 6.1 Access Control Handover */}
              <button
                type="button"
                onClick={() => toggleTable('accessControlHandover')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.accessControlHandover
                    ? 'bg-amber-950/70 border-amber-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.accessControlHandover ? (
                    <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="font-semibold truncate">6.1 ส่งมอบ Access</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {(accessControlHandoverList || StorageService.getAccessControlHandovers(project.id)).length}
                </span>
              </button>

              {/* 7. Fire Alarm */}
              <button
                type="button"
                onClick={() => toggleTable('fireAlarm')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.fireAlarm
                    ? 'bg-rose-950/70 border-rose-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.fireAlarm ? (
                    <CheckSquare className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="font-semibold truncate">7. Fire Alarm</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {fireAlarmList.length}
                </span>
              </button>

              {/* 8. Network Switch */}
              <button
                type="button"
                onClick={() => toggleTable('networkSwitch')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.networkSwitch
                    ? 'bg-cyan-950/70 border-cyan-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.networkSwitch ? (
                    <CheckSquare className="w-4 h-4 text-cyan-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <Network className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="font-semibold truncate">8. Network Switch</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {(networkSwitchList || StorageService.getNetworkSwitches(project.id)).length}
                </span>
              </button>

              {/* 8. Photo Evidence Annex */}
              <button
                type="button"
                onClick={() => toggleTable('photosAnnex')}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  selectedTables.photosAnnex
                    ? 'bg-teal-950/70 border-teal-500/60 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {selectedTables.photosAnnex ? (
                    <CheckSquare className="w-4 h-4 text-teal-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <ImageIcon className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span className="font-semibold truncate">8. รูปถ่ายก่อน/หลัง</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 ml-1">
                  {equipmentPhotosCount}
                </span>
              </button>
            </div>

            {/* Secondary Options */}
            <div className="flex flex-wrap items-center gap-6 mt-3 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input
                  type="checkbox"
                  checked={includeSummary}
                  onChange={(e) => setIncludeSummary(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>แสดงกล่องสรุปข้อมูลโครงการ (Project Summary Banner)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input
                  type="checkbox"
                  checked={includeSignatures}
                  onChange={(e) => setIncludeSignatures(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>แสดงบล็อกลงนามรับรอง (Commissioning Sign-Off)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input
                  type="checkbox"
                  checked={showAssetNumber}
                  onChange={(e) => {
                    setShowAssetNumber(e.target.checked);
                    try {
                      localStorage.setItem('commissioning_show_asset_number', JSON.stringify(e.target.checked));
                    } catch {
                      // ignore
                    }
                  }}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span>แสดงคอลัมน์หมายเลขครุภัณฑ์ (Asset Number)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input
                  type="checkbox"
                  checked={selectedTables.photosAnnex}
                  onChange={(e) => setShowPhotosSection(e.target.checked)}
                  className="rounded text-sky-500 focus:ring-sky-500"
                />
                <span>แสดงหน้าแยก 6. รูปก่อนติดตั้ง และ 7. รูปหลังติดตั้ง (อ้างอิง S/N และเลขครุภัณฑ์)</span>
              </label>

              {selectedTables.photosAnnex && (
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input
                    type="checkbox"
                    checked={onlyItemsWithPhotos}
                    onChange={(e) => setOnlyItemsWithPhotos(e.target.checked)}
                    className="rounded text-teal-500 focus:ring-teal-500"
                  />
                  <span>แสดงหน้ารูปเฉพาะอุปกรณ์ที่มีภาพถ่าย ({equipmentPhotosCount})</span>
                </label>
              )}

              {selectedTables.recorders && (
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input
                    type="checkbox"
                    checked={showRecorderCameraPhotos}
                    onChange={(e) => setShowRecorderCameraPhotos(e.target.checked)}
                    className="rounded text-purple-500 focus:ring-purple-500"
                  />
                  <span>แสดงภาพจุดติดตั้งและตำแหน่งเครื่องบันทึก</span>
                </label>
              )}
            </div>

            {/* CCTV Report Field Selector */}
            {selectedTables.cctv && (
              <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2 text-xs text-slate-300">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-200">
                    <Camera className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>เลือกข้อมูลกล้อง CCTV ที่ต้องการแสดงในรายงาน:</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateCctvReportFields({ ...ALL_CCTV_REPORT_FIELDS })}
                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      เลือกทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCctvReportFields({ ...DEFAULT_CCTV_REPORT_FIELDS })}
                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      ค่าเริ่มต้น
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CCTV_REPORT_FIELD_OPTIONS.map((opt) => (
                    <label
                      key={opt.key}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] cursor-pointer select-none transition-colors ${
                        cctvReportFields[opt.key]
                          ? opt.group === 'photo'
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                            : 'bg-cyan-950/60 border-cyan-500/50 text-cyan-200'
                          : 'bg-slate-950/60 border-slate-800 text-slate-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={cctvReportFields[opt.key]}
                        onChange={() => toggleCctvReportField(opt.key)}
                        className="rounded accent-cyan-500 cursor-pointer"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Recorder Camera Settings Report Field Selector */}
            {selectedTables.recorders &&
              recorderList.some((r) => r.channelDetails && r.channelDetails.length > 0) && (
                <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2 text-xs text-slate-300">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-slate-200">
                      <Server className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span>
                        เลือกข้อมูลตารางตั้งค่ากล้อง (ในเครื่องบันทึก NVR/DVR) ที่ต้องการแสดงในรายงาน (
                        {countSelectedRecorderCameraReportFields(recorderCameraReportFields)}/
                        {RECORDER_CAMERA_REPORT_FIELD_OPTIONS.length}):
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateRecorderCameraReportFields({ ...ALL_RECORDER_CAMERA_REPORT_FIELDS })
                        }
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        เลือกทั้งหมด
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateRecorderCameraReportFields({
                            ...MAIN_ONLY_RECORDER_CAMERA_REPORT_FIELDS,
                          })
                        }
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        เฉพาะ Main Stream
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateRecorderCameraReportFields({
                            ...DEFAULT_RECORDER_CAMERA_REPORT_FIELDS,
                          })
                        }
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        ค่าเริ่มต้น
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                    {(
                      [
                        {
                          group: 'basic',
                          label: 'ข้อมูลพื้นฐาน',
                          activeClass: 'bg-purple-950/60 border-purple-500/50 text-purple-200',
                          accent: 'accent-purple-500',
                        },
                        {
                          group: 'main',
                          label: 'Main Stream',
                          activeClass: 'bg-blue-950/60 border-blue-500/50 text-blue-200',
                          accent: 'accent-blue-500',
                        },
                        {
                          group: 'sub',
                          label: 'Sub Stream',
                          activeClass: 'bg-indigo-950/60 border-indigo-500/50 text-indigo-200',
                          accent: 'accent-indigo-500',
                        },
                        {
                          group: 'other',
                          label: 'สถานะ & หมายเหตุ',
                          activeClass: 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200',
                          accent: 'accent-emerald-500',
                        },
                      ] as const
                    ).map((grp) => (
                      <div
                        key={grp.group}
                        className="flex flex-wrap items-center gap-1.5 bg-slate-950/40 border border-slate-800/80 rounded-lg px-2.5 py-1.5"
                      >
                        <span className="text-[10.5px] font-bold text-slate-400 mr-1 whitespace-nowrap">
                          {grp.label}:
                        </span>
                        {RECORDER_CAMERA_REPORT_FIELD_OPTIONS.filter(
                          (o) => o.group === grp.group
                        ).map((opt) => (
                          <label
                            key={opt.key}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] cursor-pointer select-none transition-colors ${
                              recorderCameraReportFields[opt.key]
                                ? grp.activeClass
                                : 'bg-slate-950/60 border-slate-800 text-slate-500'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={recorderCameraReportFields[opt.key]}
                              onChange={() => toggleRecorderCameraReportField(opt.key)}
                              className={`rounded ${grp.accent} cursor-pointer`}
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Equipment Installation Area Filter & Grouping Controls */}
            {equipmentLocationOptions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span className="font-semibold text-slate-200 whitespace-nowrap">
                    พื้นที่ติดตั้ง (รายการอุปกรณ์และภาพถ่าย):
                  </span>
                  <select
                    value={selectedEquipmentLocation}
                    onChange={(e) => setSelectedEquipmentLocation(e.target.value)}
                    className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white font-medium cursor-pointer max-w-[240px]"
                  >
                    <option value="ALL">ทุกพื้นที่ติดตั้ง ({equipmentList.length})</option>
                    {equipmentLocationOptions.map((loc) => (
                      <option key={loc.key} value={loc.key}>
                        {loc.label} ({loc.count})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedEquipmentLocation === 'ALL' && (
                  <label className="flex items-center gap-1.5 cursor-pointer hover:text-white whitespace-nowrap select-none">
                    <input
                      type="checkbox"
                      checked={groupEquipmentByLoc}
                      onChange={(e) => setGroupEquipmentByLoc(e.target.checked)}
                      className="rounded accent-teal-500 cursor-pointer"
                    />
                    <span>จัดกลุ่มรายการอุปกรณ์และภาพถ่ายแยกตามพื้นที่ติดตั้ง</span>
                  </label>
                )}
              </div>
            )}

            {/* Photo Type (Before/After) & Selectable Equipment Info Fields Controls */}
            {selectedTables.photosAnnex && (
              <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2.5 text-xs text-slate-300">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="font-semibold text-slate-200 whitespace-nowrap">
                    เลือกรูปที่แสดงในรายงาน:
                  </span>
                  <label className="flex items-center gap-1.5 cursor-pointer hover:text-white whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={photoReportConfig.showBeforePhoto}
                      onChange={() => handleTogglePhotoSide('showBeforePhoto')}
                      className="rounded accent-sky-500 cursor-pointer"
                    />
                    <span>รูปก่อนติดตั้ง (Pre-Installation)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer hover:text-white whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={photoReportConfig.showAfterPhoto}
                      onChange={() => handleTogglePhotoSide('showAfterPhoto')}
                      className="rounded accent-emerald-500 cursor-pointer"
                    />
                    <span>รูปหลังติดตั้ง (Post-Installation)</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-200 whitespace-nowrap tabular-nums">
                    ข้อมูลอุปกรณ์ที่แสดงไปกับภาพ ({countSelectedPhotoFields(photoReportConfig.fields)}/{EQUIPMENT_PHOTO_FIELD_OPTIONS.length}):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {EQUIPMENT_PHOTO_FIELD_OPTIONS.map((opt) => {
                      const active = photoReportConfig.fields[opt.key];
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleTogglePhotoField(opt.key)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-sky-600 text-white border-sky-500'
                              : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          {opt.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] ml-auto">
                    <button
                      type="button"
                      onClick={handleResetDefaultPhotoFields}
                      className="text-slate-400 hover:text-white underline cursor-pointer whitespace-nowrap"
                    >
                      ค่าเริ่มต้น
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllPhotoFields(true)}
                      className="text-sky-400 hover:text-sky-300 underline font-semibold cursor-pointer whitespace-nowrap"
                    >
                      เลือกทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllPhotoFields(false)}
                      className="text-slate-400 hover:text-rose-400 underline cursor-pointer whitespace-nowrap"
                    >
                      ล้าง
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Printable Paper Document Sheet */}
      <div
        className={`report-scalable print-doc-root mx-auto bg-white p-8 sm:p-12 shadow-xl border border-slate-200 rounded-2xl print:shadow-none print:border-none print:p-0 print:rounded-none font-sans ${
          paperOrientation === 'landscape' ? 'max-w-6xl print-doc-landscape' : 'max-w-5xl'
        }`}
        data-font-scale={fontScale}
        data-img-scale={imageScale}
      >
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 pb-6 mb-6 print:pb-2.5 print:mb-2.5 flex justify-between items-start print-keep-with-next">
          <div>
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xl tracking-tight">
              <ShieldCheck className="w-6 h-6 text-blue-700 print:text-black" />
              <span>SYSTEM COMMISSIONING & ACCEPTANCE REPORT</span>
            </div>
            <p className="text-xs text-slate-600 mt-1 font-semibold">
              รายงานผลการตั้งค่าอุปกรณ์ในโครงการ
            </p>
          </div>

          <div className="text-right">
            <div className="text-sm font-mono font-bold text-slate-900">{project.projectCode}</div>
            <span className="inline-block mt-2 px-2.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-300 print:border-black print:text-black">
              ผลรวม: Passed {passPercent}%
            </span>
          </div>
        </div>

        {/* Project Info Block */}
        {includeSummary && (
          <div className="bg-slate-50 p-4 print:p-2.5 rounded-xl border border-slate-200 mb-6 print:mb-3 text-xs grid grid-cols-2 sm:grid-cols-3 gap-4 print:gap-2 print:bg-slate-100 print:border-slate-300">
            <div className="col-span-2 sm:col-span-2">
              <span className="font-bold text-slate-500 block text-[10px] uppercase">ชื่อโครงการ:</span>
              <span className="font-bold text-slate-900 text-sm">{project.projectName}</span>
            </div>

            <div>
              <span className="font-bold text-slate-500 block text-[10px] uppercase">
                สถานะโครงการ:
              </span>
              <span className="font-bold text-blue-800">{project.status}</span>
            </div>

            <div className="col-span-2 sm:col-span-3">
              <span className="font-bold text-slate-500 block text-[10px] uppercase">
                ระบบที่ติดตั้ง:
              </span>
              <span className="font-semibold text-slate-900">
                {project.installedSystems && project.installedSystems.length > 0
                  ? project.installedSystems.join(' · ')
                  : '-'}
              </span>
            </div>

            <div>
              <span className="font-bold text-slate-500 block text-[10px] uppercase">
                ชื่อผู้ดำเนินงานโครงการ:
              </span>
              <span className="font-semibold text-slate-900">{project.projectManager || '-'}</span>
            </div>

            <div>
              <span className="font-bold text-slate-500 block text-[10px] uppercase">
                ชื่อผู้ตรวจสอบและตั้งค่าระบบ:
              </span>
              <span className="font-semibold text-slate-900">
                {project.inspectorName || project.engineerName || '-'}
              </span>
            </div>

            <div>
              <span className="font-bold text-slate-500 block text-[10px] uppercase">
                ลูกค้า / สถานที่ติดตั้ง:
              </span>
              <span className="font-semibold text-slate-800">
                {[project.clientName, project.installationSite].filter(Boolean).join(' — ') || '-'}
              </span>
            </div>
          </div>
        )}

        {/* Empty selection notice */}
        {activeTableCount === 0 && (
          <div className="py-12 px-4 text-center border-2 border-dashed border-slate-300 rounded-xl my-6 bg-slate-50">
            <SlidersHorizontal className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="font-bold text-slate-700 text-sm">ยังไม่ได้เลือกตารางที่จะแสดงในรายงาน</p>
            <p className="text-xs text-slate-500 mt-1">
              กรุณาเลือกอย่างน้อย 1 หมวดหมู่จากแผงควบคุมด้านบนเพื่อพิมพ์รายงาน
            </p>
            <button
              onClick={selectAllTables}
              className="mt-3 px-4 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-500 cursor-pointer"
            >
              เลือกตารางทั้งหมด
            </button>
          </div>
        )}

        {/* Section 1: Equipment Inventory (Photos separated onto dedicated annex page) */}
        {selectedTables.equipment && (
          <div className="mb-6 print:mb-3">
            <div className="border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5 print-keep-with-next">
              <h2 className="text-sm font-bold text-slate-900 uppercase">
                {sectionCounter++}. ตารางรายการอุปกรณ์สินค้าในโครงการ (Project Equipment Inventory)
                {activeEquipmentLocationLabel ? ` — พื้นที่ติดตั้ง: ${activeEquipmentLocationLabel}` : ''}
              </h2>
              {selectedEquipmentLocation === 'ALL' && groupEquipmentByLoc && (
                <p className="text-[10px] text-teal-800 print:text-slate-700 font-medium mt-0.5">
                  จัดกลุ่มแสดงผลตามพื้นที่ติดตั้ง ({equipmentLocationOptions.length} พื้นที่ · รวม{' '}
                  {activeEquipmentList.length} รายการ)
                </p>
              )}
              {selectedTables.photosAnnex && (
                <p className="text-[10px] text-slate-500 mt-0.5">
                  หมายเหตุ: 6. รูปก่อนติดตั้ง และ 7. รูปหลังติดตั้ง แยกแสดงไว้ในหน้าเอกสารภาพถ่ายอุปกรณ์ โดยอ้างอิงตามลำดับ, หมายเลขซีเรียลนัมเบอร์ (S/N) และหมายเลขครุภัณฑ์
                </p>
              )}
            </div>

            {selectedEquipmentLocation === 'ALL' && groupEquipmentByLoc ? (
              <div className="space-y-4 print:space-y-2">
                {(() => {
                  const grouped = groupEquipmentByLocation<Equipment>(activeEquipmentList);
                  let runningNo = 0;
                  return grouped.map((group) => (
                    <div key={`print-eq-loc-${group.key}`} className="space-y-1.5">
                      <div className="px-2.5 py-1 bg-teal-50 print:bg-slate-100 border border-slate-300 flex items-center justify-between text-[11px] print-keep-with-next">
                        <span className="font-bold text-slate-900">
                          พื้นที่ติดตั้ง: {group.label}
                        </span>
                        <span className="font-mono font-semibold text-slate-700 tabular-nums">
                          {group.items.length} รายการ
                        </span>
                      </div>
                      <table className="w-full text-left text-[10.5px] border-collapse border border-slate-300">
                        <thead>
                          <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300">
                            <th className="p-2 border-r border-slate-300 text-center w-8">#</th>
                            <th className="p-2 border-r border-slate-300">1. ประเภทอุปกรณ์</th>
                            <th className="p-2 border-r border-slate-300">2. ยี่ห้อ</th>
                            <th className="p-2 border-r border-slate-300">3. รุ่น</th>
                            <th className="p-2 border-r border-slate-300">4. รายละเอียดอุปกรณ์</th>
                            <th className="p-2 border-r border-slate-300">5. ซีเรียลนัมเบอร์ (S/N)</th>
                            <th className="p-2 border-r border-slate-300">พื้นที่ติดตั้ง</th>
                            <th className="p-2 border-r border-slate-300">ตำแหน่งจุดติดตั้ง</th>
                            {showAssetNumber && (
                              <th className="p-2 border-r border-slate-300">8. หมายเลขครุภัณฑ์</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {group.items.map((item) => {
                            runningNo += 1;
                            return (
                              <tr key={item.id} className="border-b border-slate-200 align-top">
                                <td className="p-2 border-r border-slate-200 text-center font-mono tabular-nums">
                                  {runningNo}
                                </td>
                                <td className="p-2 border-r border-slate-200">
                                  <span className="font-semibold">{item.deviceType}</span>
                                </td>
                                <td className="p-2 border-r border-slate-200 font-bold">
                                  {item.brand || '-'}
                                </td>
                                <td className="p-2 border-r border-slate-200 font-mono">
                                  {item.model || '-'}
                                </td>
                                <td className="p-2 border-r border-slate-200 leading-snug whitespace-pre-wrap">
                                  {item.details !== undefined
                                    ? item.details || '-'
                                    : item.notes || '-'}
                                </td>
                                <td className="p-2 border-r border-slate-200 font-mono font-bold">
                                  {item.serialNumber || '-'}
                                </td>
                                <td className="p-2 border-r border-slate-200 font-semibold text-teal-950 print:text-slate-900">
                                  {item.installationArea?.trim() || '-'}
                                </td>
                                <td className="p-2 border-r border-slate-200">
                                  {item.location || '-'}
                                </td>
                                {showAssetNumber && (
                                  <td className="p-2 border-r border-slate-200 font-mono font-semibold text-indigo-950 print:text-slate-900">
                                    {item.assetNumber || '-'}
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ));
                })()}
              </div>
            ) : (
              <table className="w-full text-left text-[10.5px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300">
                    <th className="p-2 border-r border-slate-300 text-center w-8">#</th>
                    <th className="p-2 border-r border-slate-300">1. ประเภทอุปกรณ์</th>
                    <th className="p-2 border-r border-slate-300">2. ยี่ห้อ</th>
                    <th className="p-2 border-r border-slate-300">3. รุ่น</th>
                    <th className="p-2 border-r border-slate-300">4. รายละเอียดอุปกรณ์</th>
                    <th className="p-2 border-r border-slate-300">5. ซีเรียลนัมเบอร์ (S/N)</th>
                    <th className="p-2 border-r border-slate-300">พื้นที่ติดตั้ง</th>
                    <th className="p-2 border-r border-slate-300">ตำแหน่งจุดติดตั้ง</th>
                    {showAssetNumber && (
                      <th className="p-2 border-r border-slate-300">8. หมายเลขครุภัณฑ์</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {activeEquipmentList.map((item, idx) => (
                    <tr key={item.id} className="border-b border-slate-200 align-top">
                      <td className="p-2 border-r border-slate-200 text-center font-mono tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="p-2 border-r border-slate-200">
                        <span className="font-semibold">{item.deviceType}</span>
                      </td>
                      <td className="p-2 border-r border-slate-200 font-bold">{item.brand || '-'}</td>
                      <td className="p-2 border-r border-slate-200 font-mono">{item.model || '-'}</td>
                      <td className="p-2 border-r border-slate-200 leading-snug whitespace-pre-wrap">
                        {item.details !== undefined ? item.details || '-' : item.notes || '-'}
                      </td>
                      <td className="p-2 border-r border-slate-200 font-mono font-bold">
                        {item.serialNumber || '-'}
                      </td>
                      <td className="p-2 border-r border-slate-200 font-semibold text-teal-950 print:text-slate-900">
                        {item.installationArea?.trim() || '-'}
                      </td>
                      <td className="p-2 border-r border-slate-200">
                        {item.location || '-'}
                      </td>
                      {showAssetNumber && (
                        <td className="p-2 border-r border-slate-200 font-mono font-semibold text-indigo-950 print:text-slate-900">
                          {item.assetNumber || '-'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Separate Equipment Photo Evidence Annex Pages (5 items per page, customizable before/after & equipment info) */}
        {effectiveShowPhotosAnnex &&
          activeEquipmentList.length > 0 &&
          (() => {
            const photoEntries = activeEquipmentList
              .map((eq, idx) => ({ eq, itemNumber: idx + 1, installationArea: eq.installationArea }))
              .filter(({ eq }) =>
                onlyItemsWithPhotos ? hasSelectedEquipmentPhoto(eq, photoReportConfig) : true
              );

            if (photoEntries.length === 0) return null;

            const showBothSides =
              photoReportConfig.showBeforePhoto && photoReportConfig.showAfterPhoto;

            const ITEMS_PER_PHOTO_PAGE = 5;
            const photoPages: Array<{
              entries: typeof photoEntries;
              locationLabel?: string;
            }> = [];

            if (selectedEquipmentLocation === 'ALL' && groupEquipmentByLoc) {
              const grouped = groupItemsByLocation<(typeof photoEntries)[number]>(
                photoEntries,
                (entry) => entry.eq.installationArea
              );
              grouped.forEach((group) => {
                for (let i = 0; i < group.items.length; i += ITEMS_PER_PHOTO_PAGE) {
                  photoPages.push({
                    entries: group.items.slice(i, i + ITEMS_PER_PHOTO_PAGE),
                    locationLabel: group.label,
                  });
                }
              });
            } else {
              for (let i = 0; i < photoEntries.length; i += ITEMS_PER_PHOTO_PAGE) {
                photoPages.push({
                  entries: photoEntries.slice(i, i + ITEMS_PER_PHOTO_PAGE),
                  locationLabel: activeEquipmentLocationLabel || undefined,
                });
              }
            }

            return photoPages.map((photoPage, pageIdx) => {
              const prevLocationLabel = pageIdx > 0 ? photoPages[pageIdx - 1]?.locationLabel : undefined;
              const shouldPrintHeader = pageIdx === 0 || photoPage.locationLabel !== prevLocationLabel;
              return (
                <div
                  key={`eq-photo-annex-page-${pageIdx}`}
                  className="mb-6 pt-4 border-t-2 border-dashed border-slate-300 print:mb-2 print:pt-0 print:border-t-0"
                >
                  <div
                    className={`border-b-2 border-slate-900 pb-1.5 mb-2 flex items-baseline justify-between gap-3 print-keep-with-next ${
                      shouldPrintHeader ? 'print:mt-2' : 'print:hidden'
                    }`}
                  >
                    <h2 className="text-sm font-bold text-slate-900 uppercase">
                      {photoAnnexSectionTitle}
                      {photoPage.locationLabel ? ` — พื้นที่: ${photoPage.locationLabel}` : ''}
                    </h2>
                    <span className="text-[10px] font-mono text-slate-600 shrink-0 tabular-nums print:hidden">
                      หน้าภาพถ่าย {pageIdx + 1} / {photoPages.length}
                    </span>
                  </div>

                  <div className="space-y-2 print:space-y-1.5">
                    {photoPage.entries.map(({ eq, itemNumber }) => (
                      <div
                        key={eq.id}
                        className="border border-slate-400 rounded-sm bg-white overflow-hidden print:overflow-visible page-break-inside-avoid"
                      >
                        {/* User-Selected Equipment Metadata Bar */}
                        <EquipmentPhotoInfoBar
                          item={eq}
                          itemNumber={itemNumber}
                          fields={photoReportConfig.fields}
                          textSizeClass="text-[10.5px]"
                        />

                        {/* Dynamic 1-Column or 2-Column Before/After Installation Photos */}
                        <div
                          className={`grid ${
                            showBothSides ? 'grid-cols-2 divide-x divide-slate-300' : 'grid-cols-1'
                          } text-center text-[9.5px]`}
                        >
                          {photoReportConfig.showBeforePhoto && (
                            <div className="p-1.5">
                              <span className="block font-bold text-blue-800 print:text-slate-900 mb-0.5 leading-tight">
                                รูปก่อนติดตั้ง (PRE-INSTALLATION)
                              </span>
                              {eq.beforeImage ? (
                                <img
                                  src={eq.beforeImage}
                                  alt={`รูปก่อนติดตั้ง S/N ${eq.serialNumber || itemNumber}`}
                                  className="w-full rpt-print-annex-5-img object-contain border border-blue-200 bg-slate-50 rounded-xs"
                                />
                              ) : (
                                <div className="w-full rpt-print-annex-5-img border border-dashed border-slate-200 bg-slate-50 rounded-xs flex items-center justify-center text-slate-400">
                                  ไม่มีรูปก่อนติดตั้ง
                                </div>
                              )}
                            </div>
                          )}
                          {photoReportConfig.showAfterPhoto && (
                            <div className="p-1.5">
                              <span className="block font-bold text-emerald-800 print:text-slate-900 mb-0.5 leading-tight">
                                รูปหลังติดตั้ง (POST-INSTALLATION)
                              </span>
                              {eq.afterImage ? (
                                <img
                                  src={eq.afterImage}
                                  alt={`รูปหลังติดตั้ง S/N ${eq.serialNumber || itemNumber}`}
                                  className="w-full rpt-print-annex-5-img object-contain border border-emerald-200 bg-slate-50 rounded-xs"
                                />
                              ) : (
                                <div className="w-full rpt-print-annex-5-img border border-dashed border-slate-200 bg-slate-50 rounded-xs flex items-center justify-center text-slate-400">
                                  ไม่มีรูปหลังติดตั้ง
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            });
          })()}

        {/* Section 2: VLAN & IP Range Scheme */}
        {selectedTables.vlan && (
          <div className="mb-6 print:mb-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
              {sectionCounter++}. ตารางกำหนดช่วง IP Address และ VLAN ของแต่ละระบบ
            </h2>
            <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300">
                  <th className="p-2 border-r border-slate-300">VLAN ID</th>
                  <th className="p-2 border-r border-slate-300">ชื่อ VLAN</th>
                  <th className="p-2 border-r border-slate-300">ระบบ</th>
                  <th className="p-2 border-r border-slate-300">Network Subnet</th>
                  <th className="p-2 border-r border-slate-300">ช่วง IP (Start - End)</th>
                  <th className="p-2">Gateway</th>
                </tr>
              </thead>
              <tbody>
                {vlanList.map((item) => (
                  <tr key={item.id} className="border-b border-slate-200">
                    <td className="p-2 border-r border-slate-200 font-mono font-bold">
                      {item.vlanId}
                    </td>
                    <td className="p-2 border-r border-slate-200 font-semibold">{item.vlanName}</td>
                    <td className="p-2 border-r border-slate-200">{item.systemType}</td>
                    <td className="p-2 border-r border-slate-200 font-mono">{item.networkSubnet}</td>
                    <td className="p-2 border-r border-slate-200 font-mono">
                      {item.ipRangeStart} - {item.ipRangeEnd}
                    </td>
                    <td className="p-2 font-mono">{item.gateway}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 3: IP Settings */}
        {selectedTables.ipSettings && (
          <div className="mb-6 print:mb-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
              {sectionCounter++}. ตารางการตั้งค่า IP Address และ MAC Address
            </h2>
            <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300">
                  <th className="p-2 border-r border-slate-300">อุปกรณ์</th>
                  <th className="p-2 border-r border-slate-300">MAC Address</th>
                  <th className="p-2 border-r border-slate-300">IP Address</th>
                  <th className="p-2 border-r border-slate-300">Subnet Mask</th>
                  <th className="p-2 border-r border-slate-300">Gateway</th>
                  <th className="p-2">VLAN / Port</th>
                </tr>
              </thead>
              <tbody>
                {ipSettingList.slice(0, 20).map((item) => (
                  <tr key={item.id} className="border-b border-slate-200">
                    <td className="p-2 border-r border-slate-200 font-semibold">{item.deviceName}</td>
                    <td className="p-2 border-r border-slate-200 font-mono">{item.macAddress}</td>
                    <td className="p-2 border-r border-slate-200 font-mono font-bold text-blue-900">
                      {item.ipAddress}
                    </td>
                    <td className="p-2 border-r border-slate-200 font-mono">{item.subnetMask}</td>
                    <td className="p-2 border-r border-slate-200 font-mono">{item.gateway}</td>
                    <td className="p-2 font-mono">{item.vlanId} {item.switchPort}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 4: CCTV Cameras */}
        {selectedTables.cctv && (() => {
          const activeTableFields = CCTV_REPORT_FIELD_OPTIONS.filter(
            (opt) => opt.group === 'table' && cctvReportFields[opt.key]
          );
          const showCctvTable = activeTableFields.length > 0;
          const showBrandModelCol = cctvReportFields.brand || cctvReportFields.model;
          const activeNetworkCount =
            (cctvReportFields.ipAddress ? 1 : 0) +
            (cctvReportFields.subnetMask ? 1 : 0) +
            (cctvReportFields.gateway ? 1 : 0) +
            (cctvReportFields.macAddress ? 1 : 0);
          const showNetworkCol = activeNetworkCount > 0;
          const activeColCount =
            activeTableFields.length -
            (cctvReportFields.brand && cctvReportFields.model ? 1 : 0) -
            (activeNetworkCount > 1 ? activeNetworkCount - 1 : 0);
          const networkColHeader =
            activeNetworkCount === 1
              ? cctvReportFields.ipAddress
                ? 'IP Address'
                : cctvReportFields.subnetMask
                ? 'Subnet Mask'
                : cctvReportFields.gateway
                ? 'Gateway'
                : 'MAC Address'
              : 'ข้อมูลเครือข่าย (IP / Subnet / GW / MAC)';
          const cctvTableTextClass =
            activeColCount >= 11
              ? 'text-[9.5px] leading-[1.35]'
              : activeColCount >= 8
              ? 'text-[10px] leading-[1.35]'
              : 'text-[11px] leading-[1.4]';
          const cctvCellPad =
            activeColCount >= 11
              ? 'px-1.5 py-1.5'
              : activeColCount >= 8
              ? 'px-2 py-1.5'
              : 'px-2.5 py-2';
          const showInstallPhoto = cctvReportFields.installationImage;
          const showViewPhoto = cctvReportFields.viewAngleImage;
          const showAnyCctvPhoto = showInstallPhoto || showViewPhoto;
          const cctvWithPhotos = showAnyCctvPhoto
            ? cctvList.filter(
                (c) =>
                  (showInstallPhoto && c.installationImage) ||
                  (showViewPhoto && c.viewAngleImage)
              )
            : [];

          return (
            <div className="mb-6 print:mb-3">
              <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
                {sectionCounter++}. ตารางตั้งค่ากล้อง CCTV ({cctvList.length} รายการ)
              </h2>

              {showCctvTable && (
                <div className="overflow-x-auto print:overflow-visible">
                  <table
                    className={`w-full text-left border-collapse border border-slate-300 print-compact-table ${cctvTableTextClass}`}
                  >
                    <thead>
                      <tr className="bg-slate-200 font-bold text-slate-900 border-b border-slate-300 align-middle leading-snug">
                        {cctvReportFields.cameraId && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>ชื่อกล้อง</th>
                        )}
                        {showBrandModelCol && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>
                            {cctvReportFields.brand && cctvReportFields.model
                              ? 'ยี่ห้อ / รุ่น'
                              : cctvReportFields.brand
                              ? 'ยี่ห้อ'
                              : 'รุ่น'}
                          </th>
                        )}
                        {cctvReportFields.serialNumber && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>ซีเรียลนัมเบอร์</th>
                        )}
                        {cctvReportFields.location && (
                          <th className={`${cctvCellPad} border-r border-slate-300 min-w-[160px] w-[20%]`}>จุดติดตั้ง</th>
                        )}
                        {showNetworkCol && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>
                            {activeNetworkCount === 1 ? networkColHeader : 'ข้อมูลเครือข่าย'}
                          </th>
                        )}
                        {cctvReportFields.firmware && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>Firmware</th>
                        )}
                        {cctvReportFields.ports && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>Port (HTTP/RTSP)</th>
                        )}
                        {cctvReportFields.resolution && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>ความละเอียด</th>
                        )}
                        {cctvReportFields.nvr && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>ชื่อ NVR เชื่อมต่อ</th>
                        )}
                        {cctvReportFields.credentials && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap`}>Username / Password</th>
                        )}
                        {cctvReportFields.status && (
                          <th className={`${cctvCellPad} border-r border-slate-300 whitespace-nowrap text-center`}>ผลทดสอบ</th>
                        )}
                        {cctvReportFields.notes && (
                          <th className={`${cctvCellPad}`}>หมายเหตุ</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {cctvList.map((c, idx) => (
                        <tr
                          key={c.id}
                          className={`border-b border-slate-200 align-top break-inside-avoid ${
                            idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                          }`}
                        >
                          {cctvReportFields.cameraId && (
                            <td className={`${cctvCellPad} border-r border-slate-200`}>
                              <div className="font-bold text-slate-900 whitespace-nowrap">{c.cameraId}</div>
                              <div className="text-[88%] text-slate-500 leading-tight mt-0.5">{c.cameraType}</div>
                            </td>
                          )}
                          {showBrandModelCol && (
                            <td className={`${cctvCellPad} border-r border-slate-200 leading-tight`}>
                              {cctvReportFields.brand && (
                                <div className="font-semibold text-slate-900 whitespace-nowrap">
                                  {c.brand || '-'}
                                </div>
                              )}
                              {cctvReportFields.model && (
                                <div
                                  className={`font-mono whitespace-nowrap ${
                                    cctvReportFields.brand
                                      ? 'text-[90%] text-slate-600 mt-0.5'
                                      : 'text-slate-900'
                                  }`}
                                >
                                  {c.model || '-'}
                                </div>
                              )}
                            </td>
                          )}
                          {cctvReportFields.serialNumber && (
                            <td className={`${cctvCellPad} border-r border-slate-200 font-mono whitespace-nowrap tabular-nums`}>
                              {c.serialNumber || '-'}
                            </td>
                          )}
                          {cctvReportFields.location && (
                            <td className={`${cctvCellPad} border-r border-slate-200 min-w-[160px] leading-snug break-words`}>
                              {c.location || '-'}
                            </td>
                          )}
                          {showNetworkCol && (
                            <td className={`${cctvCellPad} border-r border-slate-200 font-mono leading-tight whitespace-nowrap tabular-nums`}>
                              <div className="space-y-0.5">
                                {cctvReportFields.ipAddress && (
                                  <div className="font-bold text-blue-900">
                                    {activeNetworkCount > 1 && (
                                      <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">
                                        IP:
                                      </span>
                                    )}
                                    {c.ipAddress || '-'}
                                  </div>
                                )}
                                {cctvReportFields.subnetMask && (
                                  <div className="text-slate-700">
                                    {activeNetworkCount > 1 && (
                                      <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">
                                        SM:
                                      </span>
                                    )}
                                    {c.subnetMask || '-'}
                                  </div>
                                )}
                                {cctvReportFields.gateway && (
                                  <div className="text-slate-700">
                                    {activeNetworkCount > 1 && (
                                      <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">
                                        GW:
                                      </span>
                                    )}
                                    {c.gateway || '-'}
                                  </div>
                                )}
                                {cctvReportFields.macAddress && (
                                  <div className="text-slate-600">
                                    {activeNetworkCount > 1 && (
                                      <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">
                                        MAC:
                                      </span>
                                    )}
                                    {c.macAddress || '-'}
                                  </div>
                                )}
                              </div>
                            </td>
                          )}
                          {cctvReportFields.firmware && (
                            <td className={`${cctvCellPad} border-r border-slate-200 font-mono whitespace-nowrap`}>
                              {c.firmware || '-'}
                            </td>
                          )}
                          {cctvReportFields.ports && (
                            <td className={`${cctvCellPad} border-r border-slate-200 font-mono whitespace-nowrap tabular-nums`}>
                              {c.httpPort} / {c.rtspPort}
                            </td>
                          )}
                          {cctvReportFields.resolution && (
                            <td className={`${cctvCellPad} border-r border-slate-200 whitespace-nowrap`}>{c.resolution}</td>
                          )}
                          {cctvReportFields.nvr && (
                            <td className={`${cctvCellPad} border-r border-slate-200 leading-tight whitespace-nowrap`}>
                              <div className="font-semibold text-slate-900">{c.nvrName || '-'}</div>
                              <div className="font-mono text-[88%] text-blue-800 mt-0.5 tabular-nums">
                                CH {c.nvrChannel}
                              </div>
                            </td>
                          )}
                          {cctvReportFields.credentials && (
                            <td className={`${cctvCellPad} border-r border-slate-200 font-mono leading-tight whitespace-nowrap`}>
                              <div className="space-y-0.5">
                                <div className="text-slate-900">
                                  <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">U:</span>
                                  {c.username || '-'}
                                </div>
                                <div className="text-slate-700">
                                  <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">P:</span>
                                  {c.password || '-'}
                                </div>
                              </div>
                            </td>
                          )}
                          {cctvReportFields.status && (
                            <td className={`${cctvCellPad} border-r border-slate-200 font-bold text-center whitespace-nowrap`}>
                              {c.commissionStatus}
                            </td>
                          )}
                          {cctvReportFields.notes && (
                            <td className={`${cctvCellPad} leading-snug`}>{c.notes || '-'}</td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {showAnyCctvPhoto && cctvWithPhotos.length > 0 && (
                <div className="mt-4 space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                    ภาพประกอบกล้อง CCTV (
                    {[
                      showInstallPhoto ? 'ภาพจุดติดตั้ง' : '',
                      showViewPhoto ? 'ภาพมุมภาพ' : '',
                    ]
                      .filter(Boolean)
                      .join(' และ ')}
                    ) — {cctvWithPhotos.length} กล้อง
                  </h3>

                  <div className="grid grid-cols-1 gap-3">
                    {cctvWithPhotos.map((cam) => (
                      <div
                        key={cam.id}
                        className="border border-slate-300 rounded-lg p-3 bg-slate-50/70 break-inside-avoid"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-200 text-[11px]">
                          <div className="font-bold text-slate-900">
                            <span className="font-mono text-blue-900">{cam.cameraId}</span>
                            {cctvReportFields.location && cam.location ? ` — ${cam.location}` : ''}
                          </div>
                          <div className="text-[10px] text-slate-600 font-mono">
                            {[
                              cctvReportFields.brand && cam.brand ? cam.brand : '',
                              cctvReportFields.model && cam.model ? cam.model : '',
                              cctvReportFields.serialNumber && cam.serialNumber
                                ? `S/N: ${cam.serialNumber}`
                                : '',
                              cctvReportFields.ipAddress ? `IP: ${cam.ipAddress}` : '',
                              cctvReportFields.macAddress && cam.macAddress
                                ? `MAC: ${cam.macAddress}`
                                : '',
                              cctvReportFields.firmware && cam.firmware
                                ? `FW: ${cam.firmware}`
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' | ')}
                          </div>
                        </div>

                        <div
                          className={`grid gap-3 ${
                            showInstallPhoto && showViewPhoto
                              ? 'grid-cols-2'
                              : 'grid-cols-1 max-w-md'
                          }`}
                        >
                          {showInstallPhoto && (
                            <div>
                              <div className="text-[10px] font-bold text-blue-900 mb-1">
                                ภาพจุดติดตั้งกล้อง
                              </div>
                              {cam.installationImage ? (
                                <div className="aspect-video w-full rounded border border-slate-300 overflow-hidden bg-white rpt-img-box">
                                  <img
                                    src={cam.installationImage}
                                    alt={`จุดติดตั้ง ${cam.cameraId}`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="aspect-video w-full rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[10px] text-slate-400">
                                  ไม่มีภาพจุดติดตั้ง
                                </div>
                              )}
                            </div>
                          )}

                          {showViewPhoto && (
                            <div>
                              <div className="text-[10px] font-bold text-emerald-900 mb-1">
                                ภาพมุมภาพที่ได้
                              </div>
                              {cam.viewAngleImage ? (
                                <div className="aspect-video w-full rounded border border-slate-300 overflow-hidden bg-white rpt-img-box">
                                  <img
                                    src={cam.viewAngleImage}
                                    alt={`มุมภาพ ${cam.cameraId}`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="aspect-video w-full rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[10px] text-slate-400">
                                  ไม่มีภาพมุมภาพ
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Section 5: Recorders & Camera Stream Settings */}
        {selectedTables.recorders && (
          <div className="mb-6 print:mb-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
              {sectionCounter++}. ตารางการตั้งค่าเครื่องบันทึก NVR/DVR และตั้งค่ากล้อง (Main/Sub Stream)
            </h2>
            <div className="overflow-x-auto mb-3 print:overflow-visible print:mb-2">
              <table className="w-full text-left text-[11px] border-collapse border border-slate-300 print-compact-table">
                <thead>
                  <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300">
                    <th className="p-2 border-r border-slate-300">เครื่องบันทึก</th>
                    <th className="p-2 border-r border-slate-300">ยี่ห้อ / รุ่น</th>
                    <th className="p-2 border-r border-slate-300">ตำแหน่งติดตั้ง</th>
                    <th className="p-2 border-r border-slate-300">IP Address</th>
                    <th className="p-2 border-r border-slate-300">Subnet Mask</th>
                    <th className="p-2 border-r border-slate-300">Gateway</th>
                    <th className="p-2 border-r border-slate-300">ความจุช่อง (Used/Total)</th>
                    <th className="p-2 border-r border-slate-300">HDD / RAID</th>
                    <th className="p-2 border-r border-slate-300">ความจุ HDD รวม</th>
                    <th className="p-2 border-r border-slate-300">เป้าหมายเก็บ</th>
                    <th className="p-2 border-r border-slate-300 whitespace-nowrap">Username / Password</th>
                    <th className="p-2">สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {recorderList.map((rec) => (
                    <tr key={rec.id} className="border-b border-slate-200">
                      <td className="p-2 border-r border-slate-200 font-bold">{rec.recorderName}</td>
                      <td className="p-2 border-r border-slate-200">{rec.brand} {rec.model}</td>
                      <td className="p-2 border-r border-slate-200">{rec.location || '-'}</td>
                      <td className="p-2 border-r border-slate-200 font-mono font-bold text-blue-800 whitespace-nowrap">{rec.ipAddress}</td>
                      <td className="p-2 border-r border-slate-200 font-mono whitespace-nowrap">{rec.subnetMask || '-'}</td>
                      <td className="p-2 border-r border-slate-200 font-mono whitespace-nowrap">{rec.gateway || '-'}</td>
                      <td className="p-2 border-r border-slate-200 font-mono font-bold tabular-nums whitespace-nowrap">{rec.usedChannels} / {rec.totalChannels} Ch</td>
                      <td className="p-2 border-r border-slate-200">{rec.hddInfo} ({rec.raidType})</td>
                      <td className="p-2 border-r border-slate-200 font-mono font-bold text-emerald-800 whitespace-nowrap">{rec.totalHddCapacity || '-'}</td>
                      <td className="p-2 border-r border-slate-200 font-mono font-bold tabular-nums whitespace-nowrap">{rec.retentionDaysGoal} วัน</td>
                      <td className="p-2 border-r border-slate-200 font-mono leading-tight whitespace-nowrap">
                        <div className="space-y-0.5">
                          <div className="text-slate-900">
                            <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">U:</span>
                            {rec.username || '-'}
                          </div>
                          <div className="text-slate-700">
                            <span className="font-sans text-[85%] font-semibold text-slate-500 mr-1">P:</span>
                            {rec.password || '-'}
                          </div>
                        </div>
                      </td>
                      <td className="p-2 font-bold">{rec.commissionStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Recorder Hardware Photos (if present) */}
            {showRecorderCameraPhotos &&
              recorderList.some((r) => r.installationImage || r.locationImage) && (
                <div className="space-y-2.5 mb-4">
                  {recorderList
                    .filter((r) => r.installationImage || r.locationImage)
                    .map((rec) => (
                      <div
                        key={`rec-hw-photo-${rec.id}`}
                        className="border border-slate-300 rounded-md p-2.5 bg-white break-inside-avoid"
                      >
                        <div className="text-[10.5px] font-bold text-slate-900 mb-2">
                          ภาพเครื่องบันทึก: {rec.recorderName} ({rec.brand} {rec.model} · {rec.location})
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="text-[9.5px] font-semibold text-slate-700 mb-1">
                              ภาพจุดติดตั้งเครื่องบันทึก
                            </div>
                            {rec.installationImage ? (
                              <div className="border border-slate-300 rounded overflow-hidden aspect-video bg-slate-50 flex items-center justify-center">
                                <img
                                  src={rec.installationImage}
                                  alt={`จุดติดตั้งเครื่องบันทึก ${rec.recorderName}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain rpt-photo-img"
                                />
                              </div>
                            ) : (
                              <div className="border border-dashed border-slate-300 rounded aspect-video bg-slate-50 flex items-center justify-center text-[9.5px] text-slate-400">
                                ไม่มีภาพจุดติดตั้งเครื่องบันทึก
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="text-[9.5px] font-semibold text-slate-700 mb-1">
                              ภาพตำแหน่งเครื่องบันทึก (Rack / Placement)
                            </div>
                            {rec.locationImage ? (
                              <div className="border border-slate-300 rounded overflow-hidden aspect-video bg-slate-50 flex items-center justify-center">
                                <img
                                  src={rec.locationImage}
                                  alt={`ตำแหน่งเครื่องบันทึก ${rec.recorderName}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain rpt-photo-img"
                                />
                              </div>
                            ) : (
                              <div className="border border-dashed border-slate-300 rounded aspect-video bg-slate-50 flex items-center justify-center text-[9.5px] text-slate-400">
                                ไม่มีภาพตำแหน่งเครื่องบันทึก
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}

            {/* Detailed Camera Stream Settings & Photos per Recorder */}
            {recorderList.some((r) => r.channelDetails && r.channelDetails.length > 0) && (() => {
              const rf = recorderCameraReportFields;
              const showIpCol = rf.cameraIp || rf.recordingMode;
              const showProtoCol = rf.protocol || rf.signalPort;
              const mainColCount =
                (rf.mainResolution ? 1 : 0) +
                (rf.mainFps ? 1 : 0) +
                (rf.mainBandwidth ? 1 : 0) +
                (rf.mainCompression ? 1 : 0) +
                (rf.mainAudio ? 1 : 0);
              const subColCount =
                (rf.subResolution ? 1 : 0) +
                (rf.subFps ? 1 : 0) +
                (rf.subBandwidth ? 1 : 0) +
                (rf.subCompression ? 1 : 0) +
                (rf.subAudio ? 1 : 0);
              const hasStreamGroups = mainColCount > 0 || subColCount > 0;
              const hRowSpan = hasStreamGroups ? 2 : 1;
              const totalCols =
                (rf.channelNo ? 1 : 0) +
                (rf.channelName ? 1 : 0) +
                (showIpCol ? 1 : 0) +
                (showProtoCol ? 1 : 0) +
                mainColCount +
                subColCount +
                (rf.status ? 1 : 0) +
                (rf.notes ? 1 : 0);

              return (
                <div className="space-y-4 print:space-y-2">
                  {recorderList
                    .filter((r) => r.channelDetails && r.channelDetails.length > 0)
                    .map((rec) => {
                      const chList = rec.channelDetails || [];
                      const bw = calculateRecorderBandwidth(chList);
                      return (
                        <div
                          key={'ch-map-' + rec.id}
                          className="bg-slate-50/70 p-2.5 print:p-1.5 border border-slate-300 rounded-md space-y-3 print:space-y-1.5"
                        >
                          <div className="text-[10.5px] font-bold text-slate-900 flex flex-wrap items-center justify-between gap-2 print-keep-with-next">
                            <span>
                              ตารางการตั้งค่ากล้อง: {rec.recorderName} ({chList.length} กล้อง)
                            </span>
                            <span className="font-mono text-[10px] font-normal text-slate-600 tabular-nums">
                              IP: {rec.ipAddress} · User: {rec.username || '-'} · Pass: {rec.password || '-'} · แบนด์วิดท์รวม: {bw.totalMbps} Mbps · บันทึกเสียง: {bw.audioCount} ช่อง
                            </span>
                          </div>

                          {totalCols === 0 ? (
                            <div className="p-4 text-center text-[10px] text-slate-500 bg-white border border-dashed border-slate-300 rounded print:hidden">
                              ยังไม่ได้เลือกข้อมูลตารางตั้งค่ากล้องที่จะแสดงในรายงาน — กรุณาเลือกอย่างน้อย 1 หัวข้อจากแผงตัวเลือกด้านบน
                            </div>
                          ) : (
                            <div className="overflow-x-auto print:overflow-visible">
                              <table
                                className={`w-full text-left text-[8.5px] border-collapse border border-slate-300 bg-white ${
                                  totalCols >= 11 ? 'print-ultra-compact-table' : 'print-compact-table'
                                }`}
                              >
                                <thead>
                                  <tr className="bg-slate-200 font-bold text-slate-900">
                                    {rf.channelNo && (
                                      <th rowSpan={hRowSpan} className="p-1 border border-slate-300 text-center whitespace-nowrap">
                                        CH
                                      </th>
                                    )}
                                    {rf.channelName && (
                                      <th rowSpan={hRowSpan} className="p-1 border border-slate-300 whitespace-nowrap">
                                        ชื่อกล้อง
                                      </th>
                                    )}
                                    {showIpCol && (
                                      <th rowSpan={hRowSpan} className="p-1 border border-slate-300 whitespace-nowrap">
                                        {rf.cameraIp && rf.recordingMode
                                          ? 'IP Address / บันทึก'
                                          : rf.cameraIp
                                          ? 'IP Address'
                                          : 'รูปแบบการบันทึก'}
                                      </th>
                                    )}
                                    {showProtoCol && (
                                      <th rowSpan={hRowSpan} className="p-1 border border-slate-300 text-center whitespace-nowrap">
                                        {rf.protocol && rf.signalPort
                                          ? 'Protocol / Port'
                                          : rf.protocol
                                          ? 'Protocol'
                                          : 'Port สัญญาณ'}
                                      </th>
                                    )}
                                    {mainColCount > 0 && (
                                      <th colSpan={mainColCount} className="p-1 border border-slate-300 text-center bg-blue-100 print:bg-slate-100">
                                        Main Stream (สตรีมหลัก)
                                      </th>
                                    )}
                                    {subColCount > 0 && (
                                      <th colSpan={subColCount} className="p-1 border border-slate-300 text-center bg-indigo-100 print:bg-slate-100">
                                        Sub Stream (สตรีมรอง)
                                      </th>
                                    )}
                                    {rf.status && (
                                      <th rowSpan={hRowSpan} className="p-1 border border-slate-300 text-center whitespace-nowrap">
                                        สถานะ
                                      </th>
                                    )}
                                    {rf.notes && (
                                      <th rowSpan={hRowSpan} className="p-1 border border-slate-300 whitespace-nowrap">
                                        หมายเหตุ
                                      </th>
                                    )}
                                  </tr>
                                  {hasStreamGroups && (
                                    <tr className="bg-slate-100 font-semibold text-slate-800">
                                      {rf.mainResolution && <th className="p-1 border border-slate-300">ขนาดภาพ</th>}
                                      {rf.mainFps && <th className="p-1 border border-slate-300 text-right">FPS</th>}
                                      {rf.mainBandwidth && <th className="p-1 border border-slate-300 text-right">แบนด์วิดท์</th>}
                                      {rf.mainCompression && <th className="p-1 border border-slate-300 text-center">บีบอัด</th>}
                                      {rf.mainAudio && <th className="p-1 border border-slate-300 text-center">เสียง</th>}
                                      {rf.subResolution && <th className="p-1 border border-slate-300">ขนาดภาพ</th>}
                                      {rf.subFps && <th className="p-1 border border-slate-300 text-right">FPS</th>}
                                      {rf.subBandwidth && <th className="p-1 border border-slate-300 text-right">แบนด์วิดท์</th>}
                                      {rf.subCompression && <th className="p-1 border border-slate-300 text-center">บีบอัด</th>}
                                      {rf.subAudio && <th className="p-1 border border-slate-300 text-center">เสียง</th>}
                                    </tr>
                                  )}
                                </thead>
                                <tbody>
                                  {chList.map((ch) => {
                                    const main = getMainStream(ch);
                                    const sub = getSubStream(ch);
                                    return (
                                      <tr key={'ch-' + (ch.id || ch.channelNo)} className="border-b border-slate-200 align-top">
                                        {rf.channelNo && (
                                          <td className="p-1 border-r border-slate-200 font-mono font-bold text-blue-900 print:text-black text-center whitespace-nowrap tabular-nums">
                                            {formatChannelCode(ch.channelNo)}
                                          </td>
                                        )}
                                        {rf.channelName && (
                                          <td className="p-1 border-r border-slate-200 font-bold text-slate-900 whitespace-nowrap">
                                            {getCameraOnlyName(ch.channelName)}
                                          </td>
                                        )}
                                        {showIpCol && (
                                          <td className="p-1 border-r border-slate-200 font-mono text-slate-700 whitespace-nowrap">
                                            {rf.cameraIp && <div>{ch.cameraIp || '-'}</div>}
                                            {rf.recordingMode && ch.recordingMode ? (
                                              <div className="font-sans text-[7.5px] text-slate-500">
                                                {ch.recordingMode}
                                              </div>
                                            ) : rf.recordingMode && !rf.cameraIp ? (
                                              <div className="font-sans text-[7.5px] text-slate-500">-</div>
                                            ) : null}
                                          </td>
                                        )}
                                        {showProtoCol && (
                                          <td className="p-1 border-r border-slate-200 text-center font-mono whitespace-nowrap">
                                            {rf.protocol && (
                                              <div className="font-semibold text-slate-900">
                                                {ch.protocol || '-'}
                                              </div>
                                            )}
                                            {rf.signalPort && (
                                              <div className="text-slate-600">
                                                {ch.signalPort ? (rf.protocol ? `Port: ${ch.signalPort}` : ch.signalPort) : '-'}
                                              </div>
                                            )}
                                          </td>
                                        )}
                                        {rf.mainResolution && (
                                          <td className="p-1 border-r border-slate-200 whitespace-nowrap tabular-nums">{main.resolution}</td>
                                        )}
                                        {rf.mainFps && (
                                          <td className="p-1 border-r border-slate-200 text-right font-mono tabular-nums">{main.fps}</td>
                                        )}
                                        {rf.mainBandwidth && (
                                          <td className="p-1 border-r border-slate-200 text-right font-mono whitespace-nowrap tabular-nums">{formatBandwidthShort(main.bandwidthKbps)}</td>
                                        )}
                                        {rf.mainCompression && (
                                          <td className="p-1 border-r border-slate-200 text-center font-mono whitespace-nowrap">{main.compression}</td>
                                        )}
                                        {rf.mainAudio && (
                                          <td className="p-1 border-r border-slate-300 text-center font-semibold whitespace-nowrap">
                                            {formatAudioLabel(main.audioRecording)}
                                          </td>
                                        )}
                                        {rf.subResolution && (
                                          <td className="p-1 border-r border-slate-200 whitespace-nowrap tabular-nums">{sub.resolution}</td>
                                        )}
                                        {rf.subFps && (
                                          <td className="p-1 border-r border-slate-200 text-right font-mono tabular-nums">{sub.fps}</td>
                                        )}
                                        {rf.subBandwidth && (
                                          <td className="p-1 border-r border-slate-200 text-right font-mono whitespace-nowrap tabular-nums">{formatBandwidthShort(sub.bandwidthKbps)}</td>
                                        )}
                                        {rf.subCompression && (
                                          <td className="p-1 border-r border-slate-200 text-center font-mono whitespace-nowrap">{sub.compression}</td>
                                        )}
                                        {rf.subAudio && (
                                          <td className="p-1 border-r border-slate-300 text-center font-semibold whitespace-nowrap">
                                            {formatAudioLabel(sub.audioRecording)}
                                          </td>
                                        )}
                                        {rf.status && (
                                          <td className="p-1 border-r border-slate-200 text-center font-bold whitespace-nowrap">{ch.status || 'Connected'}</td>
                                        )}
                                        {rf.notes && (
                                          <td className="p-1 text-slate-700">{ch.notes || '-'}</td>
                                        )}
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              );
            })()}
          </div>
        )}

        {/* Section 6: Access Control */}
        {selectedTables.accessControl && (
          <div className="mb-6 print:mb-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
              {sectionCounter++}. ตารางตั้งค่า Access Control ({accessControlList.length} ประตู)
            </h2>
            <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-200 font-bold text-slate-900 border-b border-slate-300">
                  <th className="p-2 border-r border-slate-300">ชื่อประตู / โซน</th>
                  <th className="p-2 border-r border-slate-300">Controller IP / Port</th>
                  <th className="p-2 border-r border-slate-300">Reader / Lock</th>
                  <th className="p-2 border-r border-slate-300 text-center">Fire Interlock</th>
                  <th className="p-2">ผลการทดสอบ</th>
                </tr>
              </thead>
              <tbody>
                {accessControlList.map((a) => (
                  <tr key={a.id} className="border-b border-slate-200">
                    <td className="p-2 border-r border-slate-200 font-bold">{a.doorName} ({a.zone})</td>
                    <td className="p-2 border-r border-slate-200 font-mono">{a.controllerIp} (Port {a.doorNo})</td>
                    <td className="p-2 border-r border-slate-200">
                      {a.readerType} / {a.lockType}
                    </td>
                    <td className="p-2 border-r border-slate-200 text-center font-bold text-red-700">
                      {a.fireAlarmInterlock ? 'ปลดล็อกอัตโนมัติ (Active)' : 'ไม่มี'}
                    </td>
                    <td className="p-2 font-bold">{a.commissionStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 6.1: Access Control Handover Documentation */}
        {selectedTables.accessControlHandover && (
          <div className="mb-6 print:mb-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
              {sectionCounter++}. ตารางส่งมอบงานระบบ Access Control (ACCESS CONTROL HANDOVER REPORT)
            </h2>
            <div className="overflow-x-auto mb-3 print:overflow-visible print:mb-2">
              <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-200 font-bold text-slate-900 border-b border-slate-300">
                    <th className="p-2 border-r border-slate-300">ประตู #</th>
                    <th className="p-2 border-r border-slate-300">ชื่อประตู / สถานที่</th>
                    <th className="p-2 border-r border-slate-300">Controller & IP</th>
                    <th className="p-2 border-r border-slate-300">หัวอ่าน / กลอน</th>
                    <th className="p-2 border-r border-slate-300">สถานะส่งมอบ</th>
                    <th className="p-2 border-r border-slate-300">รูปภาพประกอบ</th>
                    <th className="p-2">รายละเอียดตรวจรับ</th>
                  </tr>
                </thead>
                <tbody>
                  {(accessControlHandoverList || StorageService.getAccessControlHandovers(project.id)).map((item) => (
                    <tr key={item.id} className="border-b border-slate-200">
                      <td className="p-2 border-r border-slate-200 font-mono font-bold text-amber-900">{item.doorNumber}</td>
                      <td className="p-2 border-r border-slate-200 font-bold">
                        {item.doorName}
                        <span className="block text-[10px] font-normal text-slate-500">{item.location}</span>
                      </td>
                      <td className="p-2 border-r border-slate-200 font-mono text-xs">{item.controllerInfo || '-'}</td>
                      <td className="p-2 border-r border-slate-200 text-xs">
                        {item.readerType || '-'} / {item.lockType || '-'}
                      </td>
                      <td className="p-2 border-r border-slate-200 font-bold">{item.handoverStatus}</td>
                      <td className="p-2 border-r border-slate-200">
                        {(() => {
                          const photos = [
                            item.readerImage || item.installationImage,
                            item.lockImage || item.lockControllerImage,
                            item.exitButtonImage,
                            item.controllerImage,
                            item.doorOverviewImage,
                            item.wiringImage,
                          ].filter(Boolean);
                          return (
                            <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                              {photos.length} / 6 รูป
                            </span>
                          );
                        })()}
                      </td>
                      <td className="p-2 text-xs">{item.details || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Photo Annex for Access Control Handover (6 Equipment Photos per Door) */}
            {(accessControlHandoverList || StorageService.getAccessControlHandovers(project.id)).some((item) =>
              [
                item.readerImage,
                item.lockImage,
                item.exitButtonImage,
                item.controllerImage,
                item.doorOverviewImage,
                item.wiringImage,
                item.installationImage,
                item.lockControllerImage,
              ].some(Boolean)
            ) && (
              <div className="space-y-4 mt-4">
                <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wide border-b border-slate-300 pb-1">
                  ภาพถ่ายส่งมอบงานอุปกรณ์ Access Control (6 รูปต่อ 1 ประตู - 16:9 Aspect Ratio):
                </div>
                <div className="space-y-4">
                  {(accessControlHandoverList || StorageService.getAccessControlHandovers(project.id))
                    .filter((item) =>
                      [
                        item.readerImage,
                        item.lockImage,
                        item.exitButtonImage,
                        item.controllerImage,
                        item.doorOverviewImage,
                        item.wiringImage,
                        item.installationImage,
                        item.lockControllerImage,
                      ].some(Boolean)
                    )
                    .map((item) => {
                      const slots = [
                        { label: '1. หัวอ่าน Reader', img: item.readerImage || item.installationImage },
                        { label: '2. กลอน EM Lock', img: item.lockImage || item.lockControllerImage },
                        { label: '3. ปุ่มกด Exit Switch', img: item.exitButtonImage },
                        { label: '4. ตู้ Controller', img: item.controllerImage },
                        { label: '5. มุมมองประตูภาพรวม', img: item.doorOverviewImage },
                        { label: '6. วงจร/การเข้าสาย', img: item.wiringImage },
                      ];
                      return (
                        <div key={'ac-photo-' + item.id} className="border border-slate-300 p-2.5 rounded-sm bg-slate-50/50">
                          <div className="text-[11px] font-bold text-slate-900 mb-2 border-b border-slate-200 pb-1 flex justify-between items-center">
                            <span>ประตู {item.doorNumber}: {item.doorName} ({item.location})</span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {slots.filter((s) => !!s.img).length}/6 รูป
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-center text-[9px]">
                            {slots.map((s, sIdx) => (
                              <div key={sIdx} className="bg-white p-1 rounded border border-slate-200">
                                <span className="block font-bold text-slate-700 truncate mb-0.5">{s.label}</span>
                                {s.img ? (
                                  <img src={s.img} alt={s.label} className="w-full rpt-print-ac-img object-cover border border-slate-200 rounded-2xs" />
                                ) : (
                                  <div className="w-full rpt-print-ac-img border border-dashed border-slate-200 bg-slate-50 rounded-2xs flex items-center justify-center text-slate-400">
                                    ยังไม่มีรูป
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Section 7: Fire Alarm */}
        {selectedTables.fireAlarm && fireAlarmList.length > 0 && (
          <div className="mb-6 print:mb-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
              {sectionCounter++}. รายการตั้งค่าและทดสอบระบบแจ้งเหตุเพลิงไหม้ (FIRE ALARM SYSTEM COMMISSIONING)
            </h2>
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full text-left text-[11px] border border-slate-300">
                <thead>
                  <tr className="bg-slate-200 font-bold text-slate-900 border-b border-slate-300">
                    <th className="p-2 border-r border-slate-300">ตู้ควบคุม / Zone</th>
                    <th className="p-2 border-r border-slate-300">Loop / Address</th>
                    <th className="p-2 border-r border-slate-300">ประเภทอุปกรณ์</th>
                    <th className="p-2 border-r border-slate-300">ตำแหน่งติดตั้ง</th>
                    <th className="p-2 border-r border-slate-300">ผลการทดสอบ</th>
                    <th className="p-2 border-r border-slate-300">การเชื่อมโยง (Interlock)</th>
                    <th className="p-2">สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {fireAlarmList.map((f) => (
                    <tr key={f.id} className="border-b border-slate-200">
                      <td className="p-2 border-r border-slate-200 font-bold">
                        {f.panelName} ({f.zone})
                      </td>
                      <td className="p-2 border-r border-slate-200 font-mono font-bold text-rose-700">
                        {f.loopAddress}
                      </td>
                      <td className="p-2 border-r border-slate-200">{f.deviceType}</td>
                      <td className="p-2 border-r border-slate-200">{f.location}</td>
                      <td className="p-2 border-r border-slate-200">{f.testResult}</td>
                      <td className="p-2 border-r border-slate-200 font-medium text-purple-800">
                        {f.interlockFunction || '-'}
                      </td>
                      <td className="p-2 font-bold">{f.commissionStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section: Network Switch Config & Port Mapping */}
        {selectedTables.networkSwitch && (networkSwitchList || StorageService.getNetworkSwitches(project.id)).length > 0 && (
          <div className="mb-6 print:mb-3">
            {(() => {
              const currentSectionNum = sectionCounter++;
              const switches = networkSwitchList || StorageService.getNetworkSwitches(project.id);
              return (
                <>
                  <h2 className="text-sm font-bold text-slate-900 uppercase border-b border-slate-300 pb-1.5 mb-3 print:pb-1 print:mb-1.5">
                    {currentSectionNum}. รายการตั้งค่าอุปกรณ์ Network Switch & พอร์ตเชื่อมต่อ (NETWORK SWITCH CONFIGURATION & PORT MAPPING)
                  </h2>

                  {/* Table 8.1: Summary Table of Network Switches */}
                  <div className="mb-5 print:mb-2.5">
                    <h3 className="text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                      <span>ตารางที่ {currentSectionNum}.1: สรุปรายการอุปกรณ์ Network Switch ในโครงการ (Network Switch Summary Table)</span>
                      <span className="text-[10px] text-slate-500 font-mono">จำนวนทั้งหมด {switches.length} เครื่อง</span>
                    </h3>
                    <div className="overflow-x-auto print:overflow-visible">
                      <table className="w-full text-left text-[10px] border border-slate-300 bg-white">
                        <thead>
                          <tr className="bg-slate-200 font-bold text-slate-900 border-b border-slate-300">
                            <th className="p-1.5 border-r border-slate-300 w-8 text-center">#</th>
                            <th className="p-1.5 border-r border-slate-300">ชื่อ Switch</th>
                            <th className="p-1.5 border-r border-slate-300">ยี่ห้อ / รุ่น</th>
                            <th className="p-1.5 border-r border-slate-300 font-mono">Serial Number</th>
                            <th className="p-1.5 border-r border-slate-300 font-mono">Management IP</th>
                            <th className="p-1.5 border-r border-slate-300">ตำแหน่ง / ตู้ Rack</th>
                            <th className="p-1.5 border-r border-slate-300 text-center">จำนวน Port ใช้งาน</th>
                            <th className="p-1.5 text-center">สถานะส่งมอบ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {switches.map((sw, idx) => {
                            const connectedCount = (sw.ports || []).filter((p) => p.connectedDevice).length;
                            const total = sw.totalPorts || (sw.ports ? sw.ports.length : 24);
                            return (
                              <tr key={sw.id || idx} className="border-b border-slate-200">
                                <td className="p-1.5 border-r border-slate-200 text-center font-bold font-mono text-slate-500">
                                  {idx + 1}
                                </td>
                                <td className="p-1.5 border-r border-slate-200 font-bold text-cyan-900">{sw.switchName}</td>
                                <td className="p-1.5 border-r border-slate-200">{sw.brand} {sw.model}</td>
                                <td className="p-1.5 border-r border-slate-200 font-mono text-slate-700">{sw.serialNumber || '-'}</td>
                                <td className="p-1.5 border-r border-slate-200 font-mono text-slate-700">{sw.ipAddress || '-'}</td>
                                <td className="p-1.5 border-r border-slate-200">{sw.location || '-'}</td>
                                <td className="p-1.5 border-r border-slate-200 text-center font-mono font-semibold">
                                  {connectedCount} / {total} Ports
                                </td>
                                <td className="p-1.5 text-center font-semibold text-slate-800">{sw.handoverStatus}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Table 8.2: Detailed Port Mapping per Switch */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-800 mb-2">
                      ตารางที่ {currentSectionNum}.2: รายละเอียดการเชื่อมต่อพอร์ตสายสัญญาณแต่ละอุปกรณ์ (Switch Port Mapping Details Table)
                    </h3>

                    {switches.map((sw, swIdx) => {
                      const installationImg = sw.installationImage || (sw as any).locationImage;
                      return (
                        <div key={sw.id || swIdx} className="mb-5 print:mb-3 border border-slate-300 rounded p-3 print:p-2 bg-slate-50/30">
                          <div className="flex justify-between items-start mb-2 border-b border-slate-300 pb-2 print:pb-1 print:mb-1.5 print-keep-with-next">
                            <div>
                              <h4 className="text-xs font-bold text-slate-900">
                                Switch #{swIdx + 1}: <span className="text-cyan-900">{sw.switchName}</span> <span className="font-normal text-slate-600">({sw.brand} {sw.model})</span>
                              </h4>
                              <p className="text-[10px] text-slate-500 font-mono">
                                S/N: {sw.serialNumber || '-'} | IP: {sw.ipAddress || '-'} | จำนวน Port: {sw.totalPorts || 24} Ports
                              </p>
                              {sw.description && (
                                <p className="text-[10px] text-slate-600 mt-0.5">{sw.description}</p>
                              )}
                            </div>
                            <div className="text-[10px] text-right font-mono text-slate-500">
                              <div>ตำแหน่ง/ตู้ Rack: {sw.location || '-'}</div>
                              <div>สถานะส่งมอบ: {sw.handoverStatus || '-'}</div>
                            </div>
                          </div>

                          {/* Switch Photos */}
                          {(installationImg || sw.rackImage) && (
                            <div className="grid grid-cols-2 gap-3 mb-3 print:mb-2 text-center text-[9px] break-inside-avoid">
                              <div>
                                <span className="block font-bold text-slate-700 mb-0.5">1. รูปจุดติดตั้ง (INSTALLATION LOCATION)</span>
                                {installationImg ? (
                                  <img src={installationImg} alt="Installation Location" className="w-full rpt-print-annex-img object-cover border border-slate-300 rounded-2xs" />
                                ) : (
                                  <div className="w-full rpt-print-annex-img border border-dashed border-slate-200 bg-slate-100 flex items-center justify-center text-slate-400">
                                    ไม่มีรูป
                                  </div>
                                )}
                              </div>
                              <div>
                                <span className="block font-bold text-slate-700 mb-0.5">2. รูปตำแหน่งในตู้ Rack (RACK POSITION)</span>
                                {sw.rackImage ? (
                                  <img src={sw.rackImage} alt="Rack Position" className="w-full rpt-print-annex-img object-cover border border-slate-300 rounded-2xs" />
                                ) : (
                                  <div className="w-full rpt-print-annex-img border border-dashed border-slate-200 bg-slate-100 flex items-center justify-center text-slate-400">
                                    ไม่มีรูป
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Port Mapping Table (7-Column Configuration) */}
                          {sw.ports && sw.ports.length > 0 && (
                            <div className="overflow-x-auto print:overflow-visible">
                              <div className="text-[10px] font-bold text-slate-800 mb-1 flex items-center justify-between print-keep-with-next">
                                <span>รายละเอียดช่องสัญญาณแต่ละช่อง (Port Mapping Table — {sw.totalPorts || sw.ports.length} ช่องสัญญาณ)</span>
                                <span className="text-[9px] text-slate-500 font-mono">
                                  ON {sw.ports.filter(p => p.portStatus === 'ON').length} | ต่ออุปกรณ์ {sw.ports.filter(p => (p.connectedDevice || '').trim()).length} / {sw.ports.length} ช่อง
                                </span>
                              </div>
                              <table className="w-full text-left text-[10px] border border-slate-300 bg-white">
                                <thead>
                                  <tr className="bg-slate-200 font-bold text-slate-900 border-b border-slate-300">
                                    <th className="p-1.5 border-r border-slate-300 w-20 text-center">หมายเลขช่อง</th>
                                    <th className="p-1.5 border-r border-slate-300 w-24 text-center">ประเภทช่อง</th>
                                    <th className="p-1.5 border-r border-slate-300 w-20 text-center">ประเภท POE</th>
                                    <th className="p-1.5 border-r border-slate-300">อุปกรณ์ที่เชื่อมต่อ</th>
                                    <th className="p-1.5 border-r border-slate-300 w-20 text-center">VID</th>
                                    <th className="p-1.5 border-r border-slate-300 w-20 text-center">Port VLAN</th>
                                    <th className="p-1.5 w-16 text-center">สถานะ</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {sw.ports.map((p, idx) => (
                                    <tr key={p.id || idx} className="border-b border-slate-200 hover:bg-slate-50">
                                      <td className="p-1.5 border-r border-slate-200 text-center font-bold font-mono text-indigo-900 bg-slate-50">
                                        {p.portNumber}
                                      </td>
                                      <td className="p-1.5 border-r border-slate-200 text-center font-mono text-slate-800">
                                        {p.portType || 'RJ45'}
                                      </td>
                                      <td className="p-1.5 border-r border-slate-200 text-center">
                                        {p.poeType === 'POE .AT' || p.poeType === 'POE .AF' ? (
                                          <span className="font-bold text-amber-700">{p.poeType}</span>
                                        ) : (
                                          <span className="text-slate-500">{p.poeType || 'Non POE'}</span>
                                        )}
                                      </td>
                                      <td className="p-1.5 border-r border-slate-200 font-medium">
                                        {(p.connectedDevice || '').trim() ? (
                                          <span className="text-slate-900 font-semibold">{p.connectedDevice}</span>
                                        ) : (
                                          <span className="text-slate-400 italic">ว่าง (Unused)</span>
                                        )}
                                      </td>
                                      <td className="p-1.5 border-r border-slate-200 text-center font-mono text-indigo-800">
                                        {p.vid || '-'}
                                      </td>
                                      <td className="p-1.5 border-r border-slate-200 text-center font-bold">
                                        <span className={p.vlanMode === 'TRUNK' ? 'text-violet-700' : 'text-sky-700'}>
                                          {p.vlanMode || 'ACCESS'}
                                        </span>
                                      </td>
                                      <td className="p-1.5 text-center font-bold">
                                        <span className={p.portStatus === 'ON' ? 'text-emerald-700' : 'text-slate-400'}>
                                          {p.portStatus || 'OFF'}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* Official Sign-Off Signature Blocks */}
        {includeSignatures && (
          <div className="pt-8 print:pt-4 border-t-2 border-slate-900 mt-12 print:mt-5 page-break-inside-avoid">
            <p className="text-xs font-bold text-slate-900 mb-6 print:mb-3 text-center uppercase tracking-wider">
              ลงนามรับรองผลการคอมมิสชันนิ่งและตรวจรับระบบ (COMMISSIONING SIGN-OFF)
            </p>

            <div className="grid grid-cols-3 gap-6 print:gap-4 text-center text-xs">
              {/* Inspector / Configurator Signature */}
              <div className="space-y-12 print:space-y-6">
                <div className="border-b border-slate-400 pb-1 text-slate-400 font-mono text-[10px]">
                  ( ลงชื่อผู้ตรวจสอบและตั้งค่าระบบ )
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    ( {project.inspectorName || project.engineerName || '..........................................................'} )
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">ผู้ตรวจสอบและตั้งค่าระบบ (Commissioning Inspector)</div>
                  <div className="text-[10px] text-slate-400 mt-1">วันที่ ......... / ......... / .............</div>
                </div>
              </div>

              {/* Client Signature */}
              <div className="space-y-12 print:space-y-6">
                <div className="border-b border-slate-400 pb-1 text-slate-400 font-mono text-[10px]">
                  ( ลงชื่อผู้ตรวจรับโครงการ )
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    ( .......................................................... )
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    ตัวแทนลูกค้า / {project.clientName || 'เจ้าของโครงการ'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">วันที่ ......... / ......... / .............</div>
                </div>
              </div>

              {/* Project Operator Signature */}
              <div className="space-y-12 print:space-y-6">
                <div className="border-b border-slate-400 pb-1 text-slate-400 font-mono text-[10px]">
                  ( ลงชื่อผู้ดำเนินงานโครงการ )
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    ( {project.projectManager || '..........................................................'} )
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">ผู้ดำเนินงานโครงการ</div>
                  <div className="text-[10px] text-slate-400 mt-1">วันที่ ......... / ......... / .............</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Report Footer */}
        <div className="mt-8 print:mt-3 pt-3 print:pt-2 border-t border-slate-200 text-[10px] text-slate-400 flex items-center justify-between">
          <span>COMMISSIONING SYSTEM PRO — OFFICIAL ACCEPTANCE REPORT</span>
          <span>เอกสารรายงานผ่านการทดสอบสมบูรณ์</span>
        </div>
      </div>
    </div>
  );
};

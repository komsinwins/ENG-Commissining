import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Printer,
  Eye,
  EyeOff,
  Image as ImageIcon,
  FileCheck2,
  Camera,
  MapPin,
} from 'lucide-react';
import { Equipment, Project } from '../types';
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
  normalizeLocationKey,
  getLocationLabel,
} from '../utils/equipmentLocation';

interface EquipmentA4ReportViewProps {
  project: Project;
  equipmentList: Equipment[];
  initialShowAssetNumber: boolean;
  initialShowPhotos?: boolean;
  initialLocationFilter?: string;
  initialGroupByLocation?: boolean;
  onBack: () => void;
}

type ImageFitMode = 'contain' | 'cover';

interface IndexedEquipment {
  item: Equipment;
  itemNumber: number;
  locationKey: string;
  locationLabel: string;
}

interface TablePageData {
  entries: IndexedEquipment[];
  locationBanner?: {
    label: string;
    totalInLocation: number;
    isContinuation: boolean;
  };
}

interface PhotoPageData {
  entries: IndexedEquipment[];
  locationLabel?: string;
}

export const EquipmentA4ReportView: React.FC<EquipmentA4ReportViewProps> = ({
  project,
  equipmentList,
  initialShowAssetNumber,
  initialShowPhotos = true,
  initialLocationFilter = 'ALL',
  initialGroupByLocation = false,
  onBack,
}) => {
  const [selectedLocation, setSelectedLocation] = useState<string>(initialLocationFilter || 'ALL');
  const [groupByLocation, setGroupByLocation] = useState<boolean>(Boolean(initialGroupByLocation));
  const [pageBreakByLocation, setPageBreakByLocation] = useState<boolean>(true);
  const [showPhotos, setShowPhotos] = useState<boolean>(initialShowPhotos);
  const [photoReportConfig, setPhotoReportConfig] = useState<EquipmentPhotoReportConfig>(
    loadEquipmentPhotoReportConfig
  );
  const [onlyItemsWithPhotos, setOnlyItemsWithPhotos] = useState<boolean>(false);
  const [tableItemsPerPage, setTableItemsPerPage] = useState<number>(10);
  const [photoItemsPerPage, setPhotoItemsPerPage] = useState<number>(5);
  const [imageFit, setImageFit] = useState<ImageFitMode>('contain');
  const [showAssetNumber, setShowAssetNumber] = useState<boolean>(initialShowAssetNumber);
  const [includeSignatures, setIncludeSignatures] = useState<boolean>(true);
  const [fontScale, setFontScale] = useState<number>(loadSavedReportFontScale);
  const [imageScale, setImageScale] = useState<number>(loadSavedReportImageScale);
  const [reportTitle, setReportTitle] = useState<string>(
    'รายงานรายการอุปกรณ์สินค้าในโครงการ (Project Equipment Inventory Report)'
  );

  const effectiveShowPhotos =
    showPhotos && (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto);

  const persistShowPhotosFlag = (next: boolean) => {
    try {
      localStorage.setItem('commissioning_show_equipment_photos', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleShowPhotos = () => {
    if (effectiveShowPhotos) {
      setShowPhotos(false);
      persistShowPhotosFlag(false);
    } else {
      if (!photoReportConfig.showBeforePhoto && !photoReportConfig.showAfterPhoto) {
        const restored: EquipmentPhotoReportConfig = {
          ...photoReportConfig,
          showBeforePhoto: true,
          showAfterPhoto: true,
        };
        setPhotoReportConfig(restored);
        saveEquipmentPhotoReportConfig(restored);
      }
      setShowPhotos(true);
      persistShowPhotosFlag(true);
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
    setShowPhotos(anyOn);
    persistShowPhotosFlag(anyOn);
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

  const todayThai = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const locationOptions = useMemo(
    () => extractLocationOptions(equipmentList),
    [equipmentList]
  );

  useEffect(() => {
    if (
      selectedLocation !== 'ALL' &&
      !locationOptions.some((opt) => opt.key === selectedLocation)
    ) {
      setSelectedLocation('ALL');
    }
  }, [selectedLocation, locationOptions]);

  const isGroupedAllMode = selectedLocation === 'ALL' && groupByLocation;
  const activeLocationLabel =
    selectedLocation !== 'ALL' ? getLocationLabel(selectedLocation) : null;

  const activeEquipment = useMemo(() => {
    if (selectedLocation !== 'ALL') {
      return filterEquipmentByLocation(equipmentList, selectedLocation);
    }
    if (groupByLocation) {
      return groupEquipmentByLocation(equipmentList).flatMap((g) => g.items);
    }
    return equipmentList;
  }, [equipmentList, selectedLocation, groupByLocation]);

  const locationCountMap = useMemo(() => {
    const map = new Map<string, number>();
    locationOptions.forEach((opt) => map.set(opt.key, opt.count));
    return map;
  }, [locationOptions]);

  // Preserve consistent 1-based item numbering so photo pages always match table row numbers
  const indexedEquipment = useMemo<IndexedEquipment[]>(
    () =>
      activeEquipment.map((item, idx) => {
        const locationKey = normalizeLocationKey(item.installationArea);
        return {
          item,
          itemNumber: idx + 1,
          locationKey,
          locationLabel: getLocationLabel(locationKey),
        };
      }),
    [activeEquipment]
  );

  // Part 1: Equipment Inventory Table pages (no embedded photos)
  const tablePages = useMemo<TablePageData[]>(() => {
    if (indexedEquipment.length === 0) {
      return [{ entries: [] }];
    }

    if (isGroupedAllMode && pageBreakByLocation) {
      const grouped = groupItemsByLocation<IndexedEquipment>(
        indexedEquipment,
        (entry) => entry.item.installationArea
      );
      const pages: TablePageData[] = [];
      grouped.forEach((group) => {
        for (let i = 0; i < group.items.length; i += tableItemsPerPage) {
          pages.push({
            entries: group.items.slice(i, i + tableItemsPerPage),
            locationBanner: {
              label: group.label,
              totalInLocation: group.items.length,
              isContinuation: i > 0,
            },
          });
        }
      });
      return pages.length > 0 ? pages : [{ entries: [] }];
    }

    const result: TablePageData[] = [];
    for (let i = 0; i < indexedEquipment.length; i += tableItemsPerPage) {
      result.push({
        entries: indexedEquipment.slice(i, i + tableItemsPerPage),
      });
    }
    return result;
  }, [indexedEquipment, tableItemsPerPage, isGroupedAllMode, pageBreakByLocation]);

  // Items eligible for Part 2: Separate Photo Pages (Before &/or After Installation)
  const photoEntries = useMemo(() => {
    if (!effectiveShowPhotos) return [] as IndexedEquipment[];
    if (onlyItemsWithPhotos) {
      return indexedEquipment.filter(({ item }) =>
        hasSelectedEquipmentPhoto(item, photoReportConfig)
      );
    }
    return indexedEquipment;
  }, [indexedEquipment, effectiveShowPhotos, onlyItemsWithPhotos, photoReportConfig]);

  const photoPages = useMemo<PhotoPageData[]>(() => {
    if (!effectiveShowPhotos || activeEquipment.length === 0) {
      return [];
    }
    if (photoEntries.length === 0) {
      return [
        {
          entries: [],
          locationLabel: activeLocationLabel || undefined,
        },
      ];
    }

    if (isGroupedAllMode && pageBreakByLocation) {
      const grouped = groupItemsByLocation<IndexedEquipment>(
        photoEntries,
        (entry) => entry.item.installationArea
      );
      const pages: PhotoPageData[] = [];
      grouped.forEach((group) => {
        for (let i = 0; i < group.items.length; i += photoItemsPerPage) {
          pages.push({
            entries: group.items.slice(i, i + photoItemsPerPage),
            locationLabel: group.label,
          });
        }
      });
      return pages;
    }

    const result: PhotoPageData[] = [];
    for (let i = 0; i < photoEntries.length; i += photoItemsPerPage) {
      result.push({
        entries: photoEntries.slice(i, i + photoItemsPerPage),
        locationLabel: activeLocationLabel || undefined,
      });
    }
    return result;
  }, [
    effectiveShowPhotos,
    activeEquipment.length,
    photoEntries,
    photoItemsPerPage,
    isGroupedAllMode,
    pageBreakByLocation,
    activeLocationLabel,
  ]);

  const totalPages = tablePages.length + photoPages.length;
  const photoStartPageNumber = tablePages.length + 1;
  const photoCountWithImages = useMemo(
    () =>
      activeEquipment.filter((e) => hasSelectedEquipmentPhoto(e, photoReportConfig)).length,
    [activeEquipment, photoReportConfig]
  );

  const photoSectionTitle = useMemo(
    () =>
      getPhotoReportSectionTitle(
        photoReportConfig.showBeforePhoto,
        photoReportConfig.showAfterPhoto
      ),
    [photoReportConfig.showBeforePhoto, photoReportConfig.showAfterPhoto]
  );

  // Live millimeter dimension readout for separate A4 Portrait photo cards
  const imageDimensionHint = useMemo(() => {
    const baseHMap: Record<number, number> = { 1: 165, 2: 96, 3: 65, 4: 49, 5: 39 };
    const baseH = baseHMap[photoItemsPerPage] ?? 39;
    const hMm = Math.round(Math.min(185, Math.max(24, (baseH * imageScale) / 100)));
    const wMm =
      photoReportConfig.showBeforePhoto && photoReportConfig.showAfterPhoto ? 91 : 184;
    return `${wMm}×${hMm} มม.`;
  }, [
    photoItemsPerPage,
    imageScale,
    photoReportConfig.showBeforePhoto,
    photoReportConfig.showAfterPhoto,
  ]);

  const handlePrint = () => {
    window.print();
  };

  const renderSignaturesBlock = () => (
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
  );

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
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>กลับไปตารางอุปกรณ์</span>
            </button>
            <div className="border-l border-slate-200 pl-3">
              <div className="text-sm font-heading font-bold text-slate-900">
                รายงานอุปกรณ์สินค้า (A4 แนวตั้ง)
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {activeLocationLabel
                  ? `พื้นที่ติดตั้ง: ${activeLocationLabel} · `
                  : isGroupedAllMode
                  ? `แยกตามพื้นที่ติดตั้ง (${locationOptions.length} พื้นที่) · `
                  : ''}
                ทั้งหมด {activeEquipment.length} รายการ · ตาราง {tablePages.length} หน้า
                {effectiveShowPhotos
                  ? ` + หน้ารูปภาพ ${photoPages.length} หน้า (รวม ${totalPages} หน้า)`
                  : ` (ไม่รวมหน้ารูปภาพ · รวม ${totalPages} หน้า)`}
              </div>
            </div>
          </div>

          {/* Right: Print CTA */}
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์ / บันทึกเป็น PDF (A4 แนวตั้ง)</span>
          </button>
        </div>

        {/* Report Formatting Options Bar */}
        <div className="bg-slate-50 border-t border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            {/* Installation Area Filter & Grouping Controls */}
            {locationOptions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 bg-teal-50/70 border border-teal-200 rounded-lg px-2.5 py-1">
                <span className="font-semibold text-teal-900 inline-flex items-center gap-1 whitespace-nowrap">
                  <MapPin className="w-3.5 h-3.5 text-teal-600" />
                  <span>พื้นที่ติดตั้ง:</span>
                </span>
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="px-2 py-0.5 bg-white border border-teal-200 rounded-md text-xs font-medium text-slate-800 cursor-pointer max-w-[210px]"
                >
                  <option value="ALL">ทุกพื้นที่ติดตั้ง ({equipmentList.length})</option>
                  {locationOptions.map((loc) => (
                    <option key={loc.key} value={loc.key}>
                      {loc.label} ({loc.count})
                    </option>
                  ))}
                </select>

                {selectedLocation === 'ALL' && (
                  <>
                    <label className="inline-flex items-center gap-1.5 text-teal-900 font-medium cursor-pointer whitespace-nowrap select-none">
                      <input
                        type="checkbox"
                        checked={groupByLocation}
                        onChange={(e) => setGroupByLocation(e.target.checked)}
                        className="rounded accent-teal-600 cursor-pointer"
                      />
                      <span>แยกตามพื้นที่ติดตั้ง</span>
                    </label>
                    {groupByLocation && (
                      <label className="inline-flex items-center gap-1.5 text-teal-800 font-medium cursor-pointer whitespace-nowrap select-none">
                        <input
                          type="checkbox"
                          checked={pageBreakByLocation}
                          onChange={(e) => setPageBreakByLocation(e.target.checked)}
                          className="rounded accent-teal-600 cursor-pointer"
                        />
                        <span>ขึ้นหน้าใหม่ทุกพื้นที่</span>
                      </label>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Table Rows per A4 Page */}
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600 whitespace-nowrap">รายการตาราง / หน้า:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                {[8, 10, 12, 15].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setTableItemsPerPage(count)}
                    className={`px-2 py-1 rounded-md text-xs font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      tableItemsPerPage === count
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggle Separate Photo Section Visibility */}
            <button
              type="button"
              onClick={handleToggleShowPhotos}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                effectiveShowPhotos
                  ? 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100/70'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {effectiveShowPhotos ? (
                <Eye className="w-3.5 h-3.5 text-sky-600" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>ส่วนแสดงรูปภาพ (แยกหน้า): {effectiveShowPhotos ? 'แสดง' : 'ไม่แสดง'}</span>
            </button>

            {/* Select Before / After Photos Independently */}
            <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1">
              <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                เลือกรูป:
              </span>
              <label className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={effectiveShowPhotos && photoReportConfig.showBeforePhoto}
                  onChange={() => {
                    if (!showPhotos) {
                      const next = { ...photoReportConfig, showBeforePhoto: true };
                      setPhotoReportConfig(next);
                      saveEquipmentPhotoReportConfig(next);
                      setShowPhotos(true);
                      persistShowPhotosFlag(true);
                    } else {
                      handleTogglePhotoSide('showBeforePhoto');
                    }
                  }}
                  className="rounded accent-blue-600 cursor-pointer"
                />
                <span>ก่อนติดตั้ง</span>
              </label>
              <span className="text-slate-300" aria-hidden="true">|</span>
              <label className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={effectiveShowPhotos && photoReportConfig.showAfterPhoto}
                  onChange={() => {
                    if (!showPhotos) {
                      const next = { ...photoReportConfig, showAfterPhoto: true };
                      setPhotoReportConfig(next);
                      saveEquipmentPhotoReportConfig(next);
                      setShowPhotos(true);
                      persistShowPhotosFlag(true);
                    } else {
                      handleTogglePhotoSide('showAfterPhoto');
                    }
                  }}
                  className="rounded accent-emerald-600 cursor-pointer"
                />
                <span>หลังติดตั้ง</span>
              </label>
            </div>

            {/* Photo Page Controls (only when Separate Photo Section is ON) */}
            {effectiveShowPhotos && (
              <>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-600 whitespace-nowrap">จำนวนรูป / หน้า:</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                    {[1, 2, 3, 4, 5].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setPhotoItemsPerPage(count)}
                        className={`px-2 py-1 rounded-md text-xs font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          photoItemsPerPage === count
                            ? 'bg-blue-700 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {count} {count === 5 ? '(แนะนำ)' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-600 whitespace-nowrap">การแสดงภาพ:</span>
                  <select
                    value={imageFit}
                    onChange={(e) => setImageFit(e.target.value as ImageFitMode)}
                    className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <option value="contain">เห็นครบทั้งภาพ</option>
                    <option value="cover">เต็มกรอบภาพ</option>
                  </select>
                </div>

                <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={onlyItemsWithPhotos}
                    onChange={(e) => setOnlyItemsWithPhotos(e.target.checked)}
                    className="rounded text-sky-600 focus:ring-sky-500"
                  />
                  <span>เฉพาะรายการที่มีรูป ({photoCountWithImages})</span>
                </label>
              </>
            )}

            {/* Toggle Asset Number */}
            <button
              type="button"
              onClick={() => setShowAssetNumber(!showAssetNumber)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
              <span>เลขครุภัณฑ์ในตาราง: {showAssetNumber ? 'แสดง' : 'ซ่อน'}</span>
            </button>

            {/* Toggle Signatures */}
            <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer whitespace-nowrap">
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

        {/* Selectable Equipment Metadata Fields Shown With Photos */}
        {effectiveShowPhotos && (
          <div className="bg-indigo-50/40 border-t border-slate-200">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
              <span className="font-semibold text-slate-700 whitespace-nowrap tabular-nums">
                ข้อมูลอุปกรณ์ที่แสดงไปกับภาพ ({countSelectedPhotoFields(photoReportConfig.fields)}/{EQUIPMENT_PHOTO_FIELD_OPTIONS.length}):
              </span>

              <div className="flex flex-wrap items-center gap-1">
                {EQUIPMENT_PHOTO_FIELD_OPTIONS.map((opt) => {
                  const active = photoReportConfig.fields[opt.key];
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleTogglePhotoField(opt.key)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-indigo-700 text-white border-indigo-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 ml-auto text-[11px]">
                <button
                  type="button"
                  onClick={handleResetDefaultPhotoFields}
                  className="text-slate-600 hover:text-slate-900 underline cursor-pointer whitespace-nowrap"
                >
                  ค่าเริ่มต้น
                </button>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleSetAllPhotoFields(true)}
                  className="text-indigo-700 hover:underline font-semibold cursor-pointer whitespace-nowrap"
                >
                  เลือกทั้งหมด
                </button>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleSetAllPhotoFields(false)}
                  className="text-slate-500 hover:text-rose-600 underline cursor-pointer whitespace-nowrap"
                >
                  ล้าง
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Font & Image Size Controls Bar */}
        <div className="bg-white border-t border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
            <ReportScaleControls
              fontScale={fontScale}
              onFontScaleChange={setFontScale}
              imageScale={imageScale}
              onImageScaleChange={setImageScale}
              showImageControl={effectiveShowPhotos}
              imageDimensionHint={imageDimensionHint}
              variant="light"
            />
            {(fontScale > 115 || (effectiveShowPhotos && imageScale > 110)) && (
              <span className="text-[11px] text-amber-700 font-medium">
                หากเนื้อหาสูงเกิน 1 หน้า A4 แนะนำลดจำนวนรายการ/หน้า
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
        data-photo-items-per-page={photoItemsPerPage}
      >
        {/* =================================================================
            PART 1: EQUIPMENT INVENTORY TABLE PAGES (NO EMBEDDED PHOTOS)
            ================================================================= */}
        {tablePages.map((pageData, pageIndex) => {
          const pageEntries = pageData.entries;
          const currentPageNumber = pageIndex + 1;
          const isFirstPage = pageIndex === 0;
          const isLastDocumentPage = currentPageNumber === totalPages;
          const tableColCount = showAssetNumber ? 9 : 8;

          return (
            <section
              key={`table-page-${pageIndex}`}
              className="a4-portrait-sheet mx-auto bg-white shadow-md border border-slate-300 flex flex-col justify-between print:shadow-none print:border-none"
            >
              {/* Top Content Area */}
              <div className="flex-1 flex flex-col">
                {isFirstPage ? (
                  <header className="mb-3">
                    <div className="flex items-start justify-between border-b-2 border-slate-900 pb-2.5 mb-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 text-slate-900 font-heading font-bold text-[15px] leading-tight">
                          <FileCheck2 className="w-4 h-4 text-blue-700 print:text-slate-900 shrink-0" />
                          <span>{reportTitle}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          ส่วนที่ 1: ตารางรายการอุปกรณ์สินค้าในโครงการ (A4 Portrait)
                          {activeLocationLabel
                            ? ` · เฉพาะพื้นที่ติดตั้ง: ${activeLocationLabel}`
                            : isGroupedAllMode
                            ? ` · จัดกลุ่มตามพื้นที่ติดตั้ง (${locationOptions.length} พื้นที่)`
                            : ''}
                          {effectiveShowPhotos && photoPages.length > 0
                            ? ` · รูปภาพอุปกรณ์แยกแสดงหน้า ${photoStartPageNumber}${
                                totalPages > photoStartPageNumber ? `–${totalPages}` : ''
                              }`
                            : ' · แบบตารางรายการอุปกรณ์ (ไม่แสดงส่วนรูปภาพ)'}
                        </p>
                      </div>
                      <div className="text-right text-[10px] shrink-0 pl-3">
                        <div className="font-mono font-bold text-slate-900 text-[11px]">
                          {project.projectCode}
                        </div>
                        <div className="text-slate-600 mt-0.5">วันที่ออกรายงาน: {todayThai}</div>
                        <div className="font-semibold text-slate-800 mt-0.5 tabular-nums">
                          รวม {activeEquipment.length} รายการ ({totalPages} หน้า)
                        </div>
                      </div>
                    </div>

                    {/* 4 Core Project Info Fields (+ Selected Installation Area if filtered) */}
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
                      {activeLocationLabel && (
                        <div className="col-span-2 flex items-baseline gap-1.5 pt-0.5 border-t border-slate-200/80">
                          <span className="font-bold text-teal-800 print:text-slate-800 shrink-0">
                            พื้นที่ติดตั้งที่แสดงในรายงาน:
                          </span>
                          <span className="font-bold text-teal-950 print:text-slate-950">
                            {activeLocationLabel} ({activeEquipment.length} รายการ)
                          </span>
                        </div>
                      )}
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
                      {reportTitle} (ส่วนที่ 1: ตารางรายการอุปกรณ์
                      {activeLocationLabel ? ` · พื้นที่: ${activeLocationLabel}` : ''}) —{' '}
                      <span className="font-normal text-slate-700">{project.projectName}</span>
                    </div>
                    <div className="font-mono text-slate-600 shrink-0 tabular-nums">
                      {project.projectCode} · หน้า {currentPageNumber}/{totalPages}
                    </div>
                  </header>
                )}

                {/* Per-Area Page Banner when Grouped with Page Break per Location */}
                {pageData.locationBanner && (
                  <div className="mb-2 px-3 py-1.5 bg-teal-50 print:bg-slate-100 border border-teal-300 print:border-slate-400 rounded-md flex items-center justify-between text-[10.5px]">
                    <div className="flex items-center gap-1.5 font-bold text-teal-950 print:text-slate-950">
                      <MapPin className="w-3.5 h-3.5 text-teal-700 print:text-slate-800 shrink-0" />
                      <span>
                        พื้นที่ติดตั้ง: {pageData.locationBanner.label}
                        {pageData.locationBanner.isContinuation ? ' (ต่อ)' : ''}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-teal-800 print:text-slate-800 tabular-nums">
                      รวม {pageData.locationBanner.totalInLocation} รายการในพื้นที่นี้
                    </span>
                  </div>
                )}

                {/* Full-Width Equipment Table (190mm exact width) */}
                {activeEquipment.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-lg py-16 text-slate-400 text-xs">
                    <ImageIcon className="w-8 h-8 mb-2 opacity-40" />
                    <span>ยังไม่มีรายการอุปกรณ์สินค้าในพื้นที่ที่เลือก</span>
                  </div>
                ) : (
                  <table className="w-full border-collapse border border-slate-400 text-[9px] table-fixed">
                    <thead>
                      <tr className="bg-slate-800 text-white print:bg-slate-200 print:text-slate-950 font-bold">
                        <th className="border border-slate-400 py-1.5 px-1 text-center w-[7mm]">
                          #
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1.5 text-left ${
                            showAssetNumber ? 'w-[23mm]' : 'w-[25mm]'
                          }`}
                        >
                          1. ประเภทอุปกรณ์
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1.5 text-left ${
                            showAssetNumber ? 'w-[16mm]' : 'w-[17mm]'
                          }`}
                        >
                          2. ยี่ห้อ
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1.5 text-left ${
                            showAssetNumber ? 'w-[19mm]' : 'w-[21mm]'
                          }`}
                        >
                          3. รุ่น
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1.5 text-left ${
                            showAssetNumber ? 'w-[35mm]' : 'w-[45mm]'
                          }`}
                        >
                          4. รายละเอียดอุปกรณ์
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1.5 text-left ${
                            showAssetNumber ? 'w-[24mm]' : 'w-[25mm]'
                          }`}
                        >
                          5. ซีเรียลนัมเบอร์ (S/N)
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1.5 text-left ${
                            showAssetNumber ? 'w-[23mm]' : 'w-[25mm]'
                          }`}
                        >
                          พื้นที่ติดตั้ง
                        </th>
                        <th
                          className={`border border-slate-400 py-1.5 px-1.5 text-left ${
                            showAssetNumber ? 'w-[22mm]' : 'w-[25mm]'
                          }`}
                        >
                          ตำแหน่งจุดติดตั้ง
                        </th>
                        {showAssetNumber && (
                          <th className="border border-slate-400 py-1.5 px-1.5 text-left w-[21mm]">
                            8. หมายเลขครุภัณฑ์
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {pageEntries.map((entry, idx) => {
                        const { item, itemNumber, locationKey, locationLabel } = entry;
                        const prevLocationKey =
                          idx > 0 ? pageEntries[idx - 1].locationKey : null;
                        const showInlineLocationHeader =
                          isGroupedAllMode &&
                          !pageBreakByLocation &&
                          locationKey !== prevLocationKey;

                        return (
                          <React.Fragment key={item.id}>
                            {showInlineLocationHeader && (
                              <tr className="bg-teal-50 print:bg-slate-100">
                                <td
                                  colSpan={tableColCount}
                                  className="border border-slate-400 py-1 px-2 font-bold text-teal-950 print:text-slate-950 text-[10px]"
                                >
                                  พื้นที่ติดตั้ง: {locationLabel} (
                                  {locationCountMap.get(locationKey) ?? 0} รายการ)
                                </td>
                              </tr>
                            )}
                            <tr
                              className={`align-top ${
                                idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                              }`}
                            >
                              <td className="border border-slate-400 py-1.5 px-1 text-center font-mono font-bold text-slate-700 tabular-nums">
                                {itemNumber}
                              </td>
                              <td className="border border-slate-400 py-1.5 px-1.5 font-semibold text-slate-950 break-words leading-snug">
                                {item.deviceType || '-'}
                              </td>
                              <td className="border border-slate-400 py-1.5 px-1.5 font-bold text-blue-900 print:text-slate-950 break-words leading-snug">
                                {item.brand || '-'}
                              </td>
                              <td className="border border-slate-400 py-1.5 px-1.5 font-mono text-slate-900 break-all leading-snug">
                                {item.model || '-'}
                              </td>
                              <td className="border border-slate-400 py-1.5 px-1.5 text-slate-800 leading-snug break-words whitespace-pre-wrap">
                                {item.details !== undefined
                                  ? item.details || '-'
                                  : item.notes || '-'}
                              </td>
                              <td className="border border-slate-400 py-1.5 px-1.5 font-mono font-bold text-slate-950 break-all leading-snug">
                                {item.serialNumber || '-'}
                              </td>
                              <td className="border border-slate-400 py-1.5 px-1.5 text-teal-950 print:text-slate-950 font-semibold leading-snug break-words">
                                {item.installationArea?.trim() || '-'}
                              </td>
                              <td className="border border-slate-400 py-1.5 px-1.5 text-slate-900 font-medium leading-snug break-words">
                                {item.location || '-'}
                              </td>
                              {showAssetNumber && (
                                <td className="border border-slate-400 py-1.5 px-1.5 font-mono font-semibold text-indigo-950 print:text-slate-900 break-all leading-snug">
                                  {item.assetNumber || '-'}
                                </td>
                              )}
                            </tr>
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Bottom Signatures (Only if this is the final page of the whole document) & Footer */}
              <div className="mt-3 pt-2">
                {isLastDocumentPage && includeSignatures && renderSignaturesBlock()}

                <footer className="border-t border-slate-300 pt-1.5 flex items-center justify-between text-[9px] text-slate-500">
                  <span>
                    COMMISSIONING APP · {project.projectName} ({project.projectCode})
                  </span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    หน้า {currentPageNumber} / {totalPages}
                  </span>
                </footer>
              </div>
            </section>
          );
        })}

        {/* =================================================================
            PART 2: SEPARATE PHOTO PAGES (BEFORE &/OR AFTER INSTALLATION)
            WITH USER-SELECTED EQUIPMENT INFO FIELDS
            ================================================================= */}
        {effectiveShowPhotos &&
          photoPages.map((photoPageData, photoPageIdx) => {
            const pageEntries = photoPageData.entries;
            const currentPageNumber = tablePages.length + photoPageIdx + 1;
            const isFirstPhotoPage = photoPageIdx === 0;
            const isLastDocumentPage = currentPageNumber === totalPages;
            const showBothSides =
              photoReportConfig.showBeforePhoto && photoReportConfig.showAfterPhoto;

            return (
              <section
                key={`photo-page-${photoPageIdx}`}
                className="a4-portrait-sheet mx-auto bg-white shadow-md border border-slate-300 flex flex-col justify-between print:shadow-none print:border-none"
              >
                <div className="flex-1 flex flex-col">
                  {/* Photo Section Header */}
                  {isFirstPhotoPage ? (
                    <header className="mb-2 pb-1.5 border-b-2 border-slate-900 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 text-slate-900 font-heading font-bold text-[13px] leading-tight min-w-0">
                        <Camera className="w-4 h-4 text-blue-700 print:text-slate-900 shrink-0" />
                        <span className="truncate">
                          {photoSectionTitle}
                          {photoPageData.locationLabel
                            ? ` — พื้นที่: ${photoPageData.locationLabel}`
                            : ''}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-600 shrink-0 tabular-nums">
                        {project.projectCode} · หน้า {currentPageNumber}/{totalPages}
                      </div>
                    </header>
                  ) : (
                    <header className="mb-2 pb-1.5 border-b border-slate-900 flex items-center justify-between text-[10.5px]">
                      <div className="font-bold text-slate-900 truncate pr-4">
                        {photoSectionTitle}
                        {photoPageData.locationLabel
                          ? ` — พื้นที่: ${photoPageData.locationLabel}`
                          : ''}
                      </div>
                      <div className="font-mono text-slate-600 shrink-0 tabular-nums">
                        {project.projectCode} · หน้า {currentPageNumber}/{totalPages}
                      </div>
                    </header>
                  )}

                  {/* Photo Reference Cards */}
                  {pageEntries.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-lg py-16 text-slate-400 text-xs">
                      <ImageIcon className="w-8 h-8 mb-2 opacity-40" />
                      <span>ไม่พบรายการอุปกรณ์ที่มีรูปถ่ายตามตัวเลือกที่กำหนด</span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {pageEntries.map(({ item, itemNumber }) => (
                        <div
                          key={`photo-card-${item.id}`}
                          className="border border-slate-400 rounded-md overflow-hidden bg-white break-inside-avoid"
                        >
                          {/* User-Selected Equipment Metadata Bar */}
                          <EquipmentPhotoInfoBar
                            item={item}
                            itemNumber={itemNumber}
                            fields={photoReportConfig.fields}
                          />

                          {/* Dynamic 1-Column or 2-Column Before/After Photos */}
                          <div
                            className={`grid ${
                              showBothSides
                                ? 'grid-cols-2 divide-x divide-slate-300'
                                : 'grid-cols-1'
                            }`}
                          >
                            {/* รูปก่อนติดตั้ง */}
                            {photoReportConfig.showBeforePhoto && (
                              <div className="p-1 flex flex-col">
                                <div className="text-[9px] font-bold text-blue-900 print:text-slate-900 mb-0.5 text-center leading-tight">
                                  รูปก่อนติดตั้ง (PRE-INSTALLATION)
                                </div>
                                {item.beforeImage ? (
                                  <div className="w-full rpt-a4-sep-photo-box bg-slate-50 border border-slate-300 rounded-xs overflow-hidden flex items-center justify-center">
                                    <img
                                      src={item.beforeImage}
                                      alt={`รูปก่อนติดตั้ง S/N ${item.serialNumber || itemNumber}`}
                                      className={`w-full h-full ${
                                        imageFit === 'cover' ? 'object-cover' : 'object-contain'
                                      }`}
                                    />
                                  </div>
                                ) : (
                                  <div className="w-full rpt-a4-sep-photo-box border border-dashed border-slate-300 bg-slate-50/50 rounded-xs flex flex-col items-center justify-center text-slate-400 text-[9px]">
                                    <ImageIcon className="w-4 h-4 mb-0.5 opacity-40" />
                                    <span>ไม่มีภาพก่อนติดตั้ง</span>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* รูปหลังติดตั้ง */}
                            {photoReportConfig.showAfterPhoto && (
                              <div className="p-1 flex flex-col">
                                <div className="text-[9px] font-bold text-emerald-800 print:text-slate-900 mb-0.5 text-center leading-tight">
                                  รูปหลังติดตั้ง (POST-INSTALLATION)
                                </div>
                                {item.afterImage ? (
                                  <div className="w-full rpt-a4-sep-photo-box bg-slate-50 border border-slate-300 rounded-xs overflow-hidden flex items-center justify-center">
                                    <img
                                      src={item.afterImage}
                                      alt={`รูปหลังติดตั้ง S/N ${item.serialNumber || itemNumber}`}
                                      className={`w-full h-full ${
                                        imageFit === 'cover' ? 'object-cover' : 'object-contain'
                                      }`}
                                    />
                                  </div>
                                ) : (
                                  <div className="w-full rpt-a4-sep-photo-box border border-dashed border-slate-300 bg-slate-50/50 rounded-xs flex flex-col items-center justify-center text-slate-400 text-[9px]">
                                    <ImageIcon className="w-4 h-4 mb-0.5 opacity-40" />
                                    <span>ไม่มีภาพหลังติดตั้ง</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Signatures on very last page & Page Footer */}
                <div className="mt-3 pt-2">
                  {isLastDocumentPage && includeSignatures && renderSignaturesBlock()}

                  <footer className="border-t border-slate-300 pt-1.5 flex items-center justify-between text-[9px] text-slate-500">
                    <span>
                      COMMISSIONING APP · {project.projectName} ({project.projectCode})
                    </span>
                    <span className="font-mono font-semibold text-slate-700 tabular-nums">
                      หน้า {currentPageNumber} / {totalPages}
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

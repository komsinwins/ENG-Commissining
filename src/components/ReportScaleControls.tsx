import React from 'react';
import { Type, Image as ImageIcon, Minus, Plus, RotateCcw } from 'lucide-react';

export const REPORT_FONT_SCALE_MIN = 75;
export const REPORT_FONT_SCALE_MAX = 150;
export const REPORT_FONT_SCALE_STEP = 5;

export const REPORT_IMAGE_SCALE_MIN = 60;
export const REPORT_IMAGE_SCALE_MAX = 160;
export const REPORT_IMAGE_SCALE_STEP = 10;

const STORAGE_KEY_FONT = 'commissioning_report_font_scale';
const STORAGE_KEY_IMAGE = 'commissioning_report_image_scale';

export const clampFontScale = (value: number): number => {
  const snapped = Math.round(value / REPORT_FONT_SCALE_STEP) * REPORT_FONT_SCALE_STEP;
  return Math.min(REPORT_FONT_SCALE_MAX, Math.max(REPORT_FONT_SCALE_MIN, snapped));
};

export const clampImageScale = (value: number): number => {
  const snapped = Math.round(value / REPORT_IMAGE_SCALE_STEP) * REPORT_IMAGE_SCALE_STEP;
  return Math.min(REPORT_IMAGE_SCALE_MAX, Math.max(REPORT_IMAGE_SCALE_MIN, snapped));
};

export const loadSavedReportFontScale = (): number => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FONT);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) return clampFontScale(parsed);
    }
  } catch {
    // ignore storage errors
  }
  return 100;
};

export const loadSavedReportImageScale = (): number => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_IMAGE);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) return clampImageScale(parsed);
    }
  } catch {
    // ignore storage errors
  }
  return 100;
};

export const saveReportFontScale = (value: number): void => {
  try {
    localStorage.setItem(STORAGE_KEY_FONT, String(clampFontScale(value)));
  } catch {
    // ignore storage errors
  }
};

export const saveReportImageScale = (value: number): void => {
  try {
    localStorage.setItem(STORAGE_KEY_IMAGE, String(clampImageScale(value)));
  } catch {
    // ignore storage errors
  }
};

interface ReportScaleControlsProps {
  fontScale: number;
  onFontScaleChange: (next: number) => void;
  imageScale: number;
  onImageScaleChange: (next: number) => void;
  showImageControl?: boolean;
  imageDimensionHint?: string;
  variant?: 'light' | 'dark';
}

export const ReportScaleControls: React.FC<ReportScaleControlsProps> = ({
  fontScale,
  onFontScaleChange,
  imageScale,
  onImageScaleChange,
  showImageControl = true,
  imageDimensionHint,
  variant = 'light',
}) => {
  const isDark = variant === 'dark';
  const isModified = fontScale !== 100 || (showImageControl && imageScale !== 100);

  const handleFontChange = (next: number) => {
    const clamped = clampFontScale(next);
    onFontScaleChange(clamped);
    saveReportFontScale(clamped);
  };

  const handleImageChange = (next: number) => {
    const clamped = clampImageScale(next);
    onImageScaleChange(clamped);
    saveReportImageScale(clamped);
  };

  const handleReset = () => {
    handleFontChange(100);
    if (showImageControl) {
      handleImageChange(100);
    }
  };

  const labelClass = isDark
    ? 'text-slate-300 font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5'
    : 'text-slate-700 font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5';

  const groupClass = isDark
    ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-700/80'
    : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200';

  const stepBtnClass = isDark
    ? 'p-1 rounded text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0'
    : 'p-1 rounded text-slate-600 hover:text-slate-950 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0';

  const valueClass = isDark
    ? 'font-mono font-bold text-blue-300 tabular-nums w-10 text-center shrink-0'
    : 'font-mono font-bold text-slate-900 tabular-nums w-10 text-center shrink-0';

  const sliderClass = isDark
    ? 'w-20 sm:w-24 accent-blue-500 cursor-pointer'
    : 'w-20 sm:w-24 accent-blue-700 cursor-pointer';

  const hintClass = isDark
    ? 'text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0 pl-1 border-l border-slate-700'
    : 'text-[11px] font-mono text-slate-500 tabular-nums whitespace-nowrap shrink-0 pl-1.5 border-l border-slate-200';

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
      {/* Font Size Control */}
      <div className="flex items-center gap-2">
        <span className={labelClass}>
          <Type className={`w-3.5 h-3.5 ${isDark ? 'text-blue-400' : 'text-blue-700'}`} />
          <span>ขนาดตัวอักษร:</span>
        </span>
        <div className={groupClass}>
          <button
            type="button"
            onClick={() => handleFontChange(fontScale - REPORT_FONT_SCALE_STEP)}
            disabled={fontScale <= REPORT_FONT_SCALE_MIN}
            title="ลดขนาดตัวอักษร"
            aria-label="ลดขนาดตัวอักษร"
            className={stepBtnClass}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min={REPORT_FONT_SCALE_MIN}
            max={REPORT_FONT_SCALE_MAX}
            step={REPORT_FONT_SCALE_STEP}
            value={fontScale}
            onChange={(e) => handleFontChange(Number(e.target.value))}
            aria-label="ปรับขนาดตัวอักษรในรายงาน"
            className={sliderClass}
          />
          <button
            type="button"
            onClick={() => handleFontChange(fontScale + REPORT_FONT_SCALE_STEP)}
            disabled={fontScale >= REPORT_FONT_SCALE_MAX}
            title="เพิ่มขนาดตัวอักษร"
            aria-label="เพิ่มขนาดตัวอักษร"
            className={stepBtnClass}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <span className={valueClass}>{fontScale}%</span>
        </div>
      </div>

      {/* Image Size Control */}
      {showImageControl && (
        <div className="flex items-center gap-2">
          <span className={labelClass}>
            <ImageIcon className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
            <span>ขนาดรูปภาพ:</span>
          </span>
          <div className={groupClass}>
            <button
              type="button"
              onClick={() => handleImageChange(imageScale - REPORT_IMAGE_SCALE_STEP)}
              disabled={imageScale <= REPORT_IMAGE_SCALE_MIN}
              title="ลดขนาดรูปภาพ"
              aria-label="ลดขนาดรูปภาพ"
              className={stepBtnClass}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={REPORT_IMAGE_SCALE_MIN}
              max={REPORT_IMAGE_SCALE_MAX}
              step={REPORT_IMAGE_SCALE_STEP}
              value={imageScale}
              onChange={(e) => handleImageChange(Number(e.target.value))}
              aria-label="ปรับขนาดรูปภาพในรายงาน"
              className={sliderClass}
            />
            <button
              type="button"
              onClick={() => handleImageChange(imageScale + REPORT_IMAGE_SCALE_STEP)}
              disabled={imageScale >= REPORT_IMAGE_SCALE_MAX}
              title="เพิ่มขนาดรูปภาพ"
              aria-label="เพิ่มขนาดรูปภาพ"
              className={stepBtnClass}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <span className={valueClass}>{imageScale}%</span>
            {imageDimensionHint && <span className={hintClass}>{imageDimensionHint}</span>}
          </div>
        </div>
      )}

      {/* Quick Reset Button */}
      {isModified && (
        <button
          type="button"
          onClick={handleReset}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isDark
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          <span>รีเซ็ตขนาด (100%)</span>
        </button>
      )}
    </div>
  );
};

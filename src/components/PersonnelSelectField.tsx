import React, { useState } from 'react';
import { Plus, Trash2, Check, UserCog, X } from 'lucide-react';

interface PersonnelSelectFieldProps {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  onAddOption: (name: string) => void;
  onRemoveOption: (name: string) => void;
  selectPlaceholder: string;
  addPlaceholder: string;
  emptyText: string;
  accent?: 'blue' | 'teal';
}

export const PersonnelSelectField: React.FC<PersonnelSelectFieldProps> = ({
  label,
  required = false,
  value,
  onChange,
  options,
  onAddOption,
  onRemoveOption,
  selectPlaceholder,
  addPlaceholder,
  emptyText,
  accent = 'blue',
}) => {
  const [isManaging, setIsManaging] = useState(false);
  const [newNameInput, setNewNameInput] = useState('');

  const trimmedValue = value.trim();
  const hasUnlistedCurrentValue =
    trimmedValue.length > 0 && !options.includes(trimmedValue);

  const handleAdd = () => {
    const trimmed = newNameInput.trim();
    if (!trimmed) return;
    onAddOption(trimmed);
    onChange(trimmed);
    setNewNameInput('');
  };

  const handleRemove = (name: string) => {
    onRemoveOption(name);
    if (value === name) {
      onChange('');
    }
  };

  const toggleBtnStyle =
    accent === 'teal'
      ? isManaging
        ? 'bg-teal-600 text-white border-teal-600'
        : 'text-teal-700 bg-teal-50/80 hover:bg-teal-100/80 border-teal-200/80'
      : isManaging
      ? 'bg-blue-600 text-white border-blue-600'
      : 'text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 border-blue-200/80';

  const panelBorderStyle =
    accent === 'teal'
      ? 'border-teal-200/80 bg-teal-50/30'
      : 'border-blue-200/80 bg-blue-50/30';

  const addBtnStyle =
    accent === 'teal'
      ? 'bg-teal-600 hover:bg-teal-700 text-white'
      : 'bg-blue-600 hover:bg-blue-700 text-white';

  const activeItemStyle =
    accent === 'teal'
      ? 'bg-teal-50/80 text-teal-800 font-medium'
      : 'bg-blue-50/80 text-blue-800 font-medium';

  const activeCheckStyle = accent === 'teal' ? 'text-teal-600' : 'text-blue-600';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setIsManaging((prev) => !prev)}
          className={`px-2 py-0.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${toggleBtnStyle}`}
        >
          {isManaging ? (
            <>
              <X className="w-3 h-3" />
              <span>ปิดจัดการรายชื่อ</span>
            </>
          ) : (
            <>
              <UserCog className="w-3 h-3" />
              <span>เพิ่ม / ลบรายชื่อ</span>
            </>
          )}
        </button>
      </div>

      <select
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden transition-all cursor-pointer"
      >
        <option value="">{selectPlaceholder}</option>
        {hasUnlistedCurrentValue && (
          <option value={trimmedValue}>{trimmedValue}</option>
        )}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      {isManaging && (
        <div
          className={`p-3 rounded-xl border space-y-2.5 transition-all ${panelBorderStyle}`}
        >
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={newNameInput}
              onChange={(e) => setNewNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder={addPlaceholder}
              className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-white text-slate-900 border border-slate-200 rounded-lg focus:border-blue-500 focus:outline-hidden"
            />
            <button
              type="button"
              onClick={handleAdd}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${addBtnStyle}`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่ม</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-lg divide-y divide-slate-100 max-h-40 overflow-y-auto">
            {options.length === 0 ? (
              <div className="px-3 py-3 text-center text-[11px] text-slate-400">
                {emptyText}
              </div>
            ) : (
              options.map((name) => {
                const isSelected = value === name;
                return (
                  <div
                    key={name}
                    className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                      isSelected ? activeItemStyle : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onChange(name)}
                      className="flex-1 min-w-0 text-left flex items-center gap-1.5 truncate cursor-pointer"
                      title={`เลือก "${name}"`}
                    >
                      {isSelected && (
                        <Check className={`w-3.5 h-3.5 shrink-0 ${activeCheckStyle}`} />
                      )}
                      <span className="truncate">{name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(name)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
                      title={`ลบรายชื่อ "${name}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

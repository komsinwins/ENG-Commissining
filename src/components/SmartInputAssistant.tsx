import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { SpellCheck2, History, BookOpen, Database, X, Trash2 } from 'lucide-react';
import { InputHistoryService, InputSuggestion } from '../services/inputHistoryService';

type EditableEl = HTMLInputElement | HTMLTextAreaElement;

const SKIP_INPUT_TYPES = new Set([
  'password',
  'number',
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
  'file',
  'checkbox',
  'radio',
  'range',
  'color',
  'hidden',
  'submit',
  'button',
  'reset',
]);

// Technical code/ID fields where browser red spellcheck underlines are undesirable
const TECHNICAL_FIELD_PATTERN =
  /(ip\s*address|subnet|gateway|mac\s*address|vlan|vid|serial|s\/n|ซีเรียล|ครุภัณฑ์|asset|password|รหัสผ่าน|port|พอร์ต|bitrate|fps|db|rssi|speedtest|url|link|รหัสโครงการ)/i;

function isEligibleElement(target: EventTarget | null): target is EditableEl {
  if (!target || !(target instanceof HTMLElement)) return false;
  if (target.dataset.disableSmartInput === 'true') return false;

  if (target instanceof HTMLTextAreaElement) {
    return !target.readOnly && !target.disabled;
  }

  if (target instanceof HTMLInputElement) {
    const type = (target.type || 'text').toLowerCase();
    if (SKIP_INPUT_TYPES.has(type)) return false;
    if (target.readOnly || target.disabled) return false;
    // Skip pure filter/search bars so typing search filters stays unobstructed
    const placeholder = (target.placeholder || '').trim();
    if (placeholder.startsWith('ค้นหา') || type === 'search') return false;
    return true;
  }

  return false;
}

function getFieldDescriptor(el: EditableEl): string {
  if (el.dataset.autocompleteKey) return el.dataset.autocompleteKey;

  // Look for explicit <label for="...">
  if (el.id) {
    const linked = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (linked?.textContent?.trim()) {
      return linked.textContent.trim().replace(/\*/g, '').slice(0, 60);
    }
  }

  // Look for nearest enclosing or sibling <label> inside the same form group
  const parent = el.parentElement;
  if (parent) {
    const label = parent.querySelector('label');
    if (label?.textContent?.trim()) {
      return label.textContent.trim().replace(/\*/g, '').slice(0, 60);
    }
    const grandParent = parent.parentElement;
    if (grandParent) {
      const gpLabel = grandParent.querySelector(':scope > label');
      if (gpLabel?.textContent?.trim()) {
        return gpLabel.textContent.trim().replace(/\*/g, '').slice(0, 60);
      }
    }
  }

  if (el.name) return el.name;
  if (el.placeholder) return el.placeholder.slice(0, 60);
  return 'general';
}

function getActiveTokenInfo(el: EditableEl): { token: string; start: number; end: number } {
  const value = el.value || '';
  const caret = el.selectionStart ?? value.length;
  const beforeCaret = value.slice(0, caret);

  // Split by whitespace or newline to isolate the current word/token
  const match = beforeCaret.match(/([^\s\n]+)$/);
  if (!match) {
    return { token: '', start: caret, end: caret };
  }
  const token = match[1];
  const start = caret - token.length;
  return { token, start, end: caret };
}

// React-safe controlled input value updater (invokes native setter + bubbles input event)
function setNativeInputValue(el: EditableEl, nextValue: string): void {
  const prototype =
    el instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  if (nativeSetter) {
    nativeSetter.call(el, nextValue);
  } else {
    el.value = nextValue;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

export const SmartInputAssistant: React.FC = () => {
  const activeElRef = useRef<EditableEl | null>(null);
  const fieldKeyRef = useRef<string>('general');
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [isVisible, setIsVisible] = useState(false);
  const [suggestions, setSuggestions] = useState<InputSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [spellcheckEnabled, setSpellcheckEnabled] = useState<boolean>(() =>
    InputHistoryService.isSpellcheckEnabled()
  );
  const [positionTick, setPositionTick] = useState(0);

  const updateSuggestionsForElement = useCallback((el: EditableEl) => {
    const fieldKey = getFieldDescriptor(el);
    fieldKeyRef.current = fieldKey;
    const isTextarea = el instanceof HTMLTextAreaElement;
    const { token } = getActiveTokenInfo(el);
    const list = InputHistoryService.getSuggestions(fieldKey, el.value, token, isTextarea);
    setSuggestions(list);
    setActiveIndex(-1);
    setIsVisible(list.length > 0);
    setPositionTick((t) => t + 1);
  }, []);

  const applySuggestion = useCallback(
    (suggestion: InputSuggestion) => {
      const el = activeElRef.current;
      if (!el) return;

      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }

      let nextValue = suggestion.text;
      let nextCaret = nextValue.length;

      if (suggestion.replaceMode === 'token') {
        const { start, end } = getActiveTokenInfo(el);
        const currentVal = el.value || '';
        const prefix = currentVal.slice(0, start);
        const suffix = currentVal.slice(end);
        nextValue = `${prefix}${suggestion.text}${suffix}`;
        nextCaret = prefix.length + suggestion.text.length;
      }

      setNativeInputValue(el, nextValue);
      InputHistoryService.recordInput(fieldKeyRef.current, suggestion.text);

      // Keep focus and move cursor neatly to the end of inserted phrase
      el.focus();
      try {
        el.setSelectionRange(nextCaret, nextCaret);
      } catch {
        // ignore selection errors on non-selectable input types
      }

      setIsVisible(false);
      setActiveIndex(-1);
    },
    []
  );

  // Position the floating popover right under (or above) the active input via CSS custom properties
  useLayoutEffect(() => {
    if (!isVisible || !activeElRef.current || !popoverRef.current) return;
    const rect = activeElRef.current.getBoundingClientRect();
    const popEl = popoverRef.current;
    const viewportH = window.innerHeight;
    const viewportW = window.innerWidth;

    const popHeight = Math.min(popEl.offsetHeight || 240, 290);
    const spaceBelow = viewportH - rect.bottom;
    const placeAbove = spaceBelow < popHeight + 14 && rect.top > popHeight + 14;

    const width = Math.min(Math.max(rect.width, 260), Math.min(460, viewportW - 20));
    const left = Math.max(10, Math.min(rect.left, viewportW - width - 10));
    const top = placeAbove ? Math.max(10, rect.top - popHeight - 6) : rect.bottom + 6;

    popEl.style.setProperty('--sia-top', `${Math.round(top)}px`);
    popEl.style.setProperty('--sia-left', `${Math.round(left)}px`);
    popEl.style.setProperty('--sia-width', `${Math.round(width)}px`);
  }, [isVisible, suggestions, positionTick]);

  // Global DOM listeners for focus, typing, keyboard navigation, and history recording
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }

      if (!isEligibleElement(e.target)) {
        activeElRef.current = null;
        setIsVisible(false);
        return;
      }

      const el = e.target;
      activeElRef.current = el;

      // Enable native Thai + English browser spellcheck on descriptive fields automatically
      const descriptor = getFieldDescriptor(el);
      const isTechnical = TECHNICAL_FIELD_PATTERN.test(descriptor);
      el.spellcheck = spellcheckEnabled && !isTechnical;
      el.setAttribute('lang', 'th');

      updateSuggestionsForElement(el);
    };

    const handleInput = (e: Event) => {
      if (!isEligibleElement(e.target)) return;
      activeElRef.current = e.target;
      updateSuggestionsForElement(e.target);
    };

    const handleFocusOut = (e: FocusEvent) => {
      const target = e.target;
      if (isEligibleElement(target)) {
        const val = target.value.trim();
        if (val.length >= 2) {
          InputHistoryService.recordInput(getFieldDescriptor(target), val);
        }
      }

      hideTimerRef.current = window.setTimeout(() => {
        setIsVisible(false);
        setActiveIndex(-1);
      }, 160);
    };

    const handleSubmit = (e: SubmitEvent) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      const fields = form.querySelectorAll('input, textarea');
      fields.forEach((node) => {
        if (isEligibleElement(node)) {
          const val = node.value.trim();
          if (val.length >= 2) {
            InputHistoryService.recordInput(getFieldDescriptor(node), val);
          }
        }
      });
    };

    const handleScrollOrResize = () => {
      if (activeElRef.current) {
        setPositionTick((t) => t + 1);
      }
    };

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('input', handleInput, true);
    document.addEventListener('focusout', handleFocusOut, true);
    document.addEventListener('submit', handleSubmit, true);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('input', handleInput, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      document.removeEventListener('submit', handleSubmit, true);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [spellcheckEnabled, updateSuggestionsForElement]);

  // Keyboard navigation when popover is visible
  useEffect(() => {
    if (!isVisible || suggestions.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeElRef.current || document.activeElement !== activeElRef.current) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setIsVisible(false);
        setActiveIndex(-1);
      } else if (e.key === 'Tab' && activeIndex >= 0 && suggestions[activeIndex]) {
        e.preventDefault();
        applySuggestion(suggestions[activeIndex]);
      } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
        e.preventDefault();
        applySuggestion(suggestions[activeIndex]);
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [isVisible, suggestions, activeIndex, applySuggestion]);

  const handleDeleteEntry = (e: React.MouseEvent, text: string) => {
    e.preventDefault();
    e.stopPropagation();
    InputHistoryService.removeHistoryItem(fieldKeyRef.current, text);
    if (activeElRef.current) {
      updateSuggestionsForElement(activeElRef.current);
    }
  };

  const handleToggleSpellcheck = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !spellcheckEnabled;
    setSpellcheckEnabled(next);
    InputHistoryService.setSpellcheckEnabled(next);
    if (activeElRef.current) {
      const isTechnical = TECHNICAL_FIELD_PATTERN.test(getFieldDescriptor(activeElRef.current));
      activeElRef.current.spellcheck = next && !isTechnical;
      updateSuggestionsForElement(activeElRef.current);
    }
  };

  const handleClearAllHistory = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    InputHistoryService.clearAllHistory();
    if (activeElRef.current) {
      updateSuggestionsForElement(activeElRef.current);
    }
  };

  if (!isVisible || suggestions.length === 0) return null;

  const getSourceMeta = (source: InputSuggestion['source']) => {
    switch (source) {
      case 'spell':
        return {
          label: 'แก้คำสะกด',
          icon: <SpellCheck2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
          labelClass: 'text-amber-700 font-medium',
        };
      case 'field_history':
        return {
          label: 'เคยพิมพ์ช่องนี้',
          icon: <History className="w-3.5 h-3.5 text-blue-600 shrink-0" />,
          labelClass: 'text-blue-600',
        };
      case 'global_history':
        return {
          label: 'เคยพิมพ์',
          icon: <History className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
          labelClass: 'text-slate-500',
        };
      case 'project_data':
        return {
          label: 'ข้อมูลในโครงการ',
          icon: <Database className="w-3.5 h-3.5 text-teal-600 shrink-0" />,
          labelClass: 'text-teal-700',
        };
      default:
        return {
          label: 'คำศัพท์ระบบ',
          icon: <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />,
          labelClass: 'text-indigo-600',
        };
    }
  };

  return (
    <div
      ref={popoverRef}
      role="listbox"
      aria-label="คำแนะนำการสะกดคำและประวัติคำที่เคยพิมพ์"
      className="smart-input-popover fixed z-[9999] bg-white border border-slate-200 rounded-xl shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] overflow-hidden print:hidden"
    >
      {/* Suggestion Items */}
      <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
        {suggestions.map((item, idx) => {
          const meta = getSourceMeta(item.source);
          const isHighlighted = idx === activeIndex;

          return (
            <div
              key={`${item.source}-${item.text}-${idx}`}
              role="option"
              aria-selected={isHighlighted}
              onMouseDown={(e) => {
                e.preventDefault();
                applySuggestion(item);
              }}
              onMouseEnter={() => setActiveIndex(idx)}
              className={`px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                isHighlighted
                  ? 'bg-blue-50 text-slate-950'
                  : item.source === 'spell'
                    ? 'bg-amber-50/40 hover:bg-amber-50/80 text-slate-900'
                    : 'bg-white hover:bg-slate-50 text-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {meta.icon}
                <span className="truncate font-medium" title={item.text}>
                  {item.text}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`text-[10px] whitespace-nowrap ${meta.labelClass}`}>
                  {meta.label}
                </span>
                {item.canDelete && (
                  <button
                    type="button"
                    onMouseDown={(e) => handleDeleteEntry(e, item.text)}
                    title="ลบคำนี้ออกจากประวัติ"
                    aria-label={`ลบ ${item.text} ออกจากประวัติ`}
                    className="p-0.5 text-slate-300 hover:text-rose-600 rounded transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Utility Footer */}
      <div className="bg-slate-50 border-t border-slate-200/80 px-3 py-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-500">
        <span className="truncate">↑↓ เลือก · คลิก/Enter ใช้คำ · Esc ปิด</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onMouseDown={handleToggleSpellcheck}
            className={`font-medium transition-colors cursor-pointer whitespace-nowrap ${
              spellcheckEnabled ? 'text-amber-700 hover:text-amber-900' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            ตรวจคำสะกด: {spellcheckEnabled ? 'เปิด' : 'ปิด'}
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <button
            type="button"
            onMouseDown={handleClearAllHistory}
            title="ล้างประวัติคำที่เคยพิมพ์ทั้งหมด"
            className="text-slate-400 hover:text-rose-600 inline-flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-2.5 h-2.5" />
            <span>ล้างประวัติ</span>
          </button>
        </div>
      </div>
    </div>
  );
};

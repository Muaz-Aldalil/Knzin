'use client';

/**
 * Purpose: Reusable 5-mode Winner Name Formatting selector grid with bilingual live AR/EN visual examples and real-time preview.
 * Reused In: WinnerMetadataForm.tsx (/admin/draws/[id]) and HallOfFameAdminPage (/admin/draws/hall-of-fame).
 * Key Props/Inputs: value (WinnerNameFormatMode), onChange ((mode: WinnerNameFormatMode) => void), isAr (boolean), livePreviewText (optional string).
 */

import React from 'react';
import { Eye } from 'lucide-react';
import {
  WINNER_NAME_FORMAT_OPTIONS,
  WinnerNameFormatMode,
} from '@/lib/winnerNameFormat';

export interface WinnerNameFormatSelectorProps {
  value: WinnerNameFormatMode;
  onChange: (mode: WinnerNameFormatMode) => void;
  isAr: boolean;
  livePreviewText?: string;
  testId?: string;
}

export function WinnerNameFormatSelector({
  value,
  onChange,
  isAr,
  livePreviewText,
  testId = 'winner-name-format-selector',
}: WinnerNameFormatSelectorProps) {
  return (
    <div
      className="p-4 rounded-xl bg-surface-elevated/50 border border-border-subtle space-y-3"
      data-testid={testId}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label className="text-xs font-bold text-content-primary flex items-center gap-1.5">
          <Eye className="w-4 h-4 text-primary shrink-0" />
          <span>
            {isAr
              ? 'طريقة تنسيق وإظهار اسم الفائز للجمهور (مع أمثلة حية للشكل النهائي):'
              : 'Winner Name Formatting Rule (with Live Visual Examples):'}
          </span>
        </label>
        {livePreviewText && (
          <span className="text-[11px] font-bold text-primary bg-surface-card border border-border-subtle px-2.5 py-1 rounded-lg">
            {isAr ? 'المعاينة الحية للاسم الحالي: ' : 'Live Output Preview: '}
            <bdi className="font-black underline">{livePreviewText}</bdi>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {WINNER_NAME_FORMAT_OPTIONS.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              data-testid={`name-format-option-${opt.value}`}
              className={`p-2.5 rounded-xl border text-start transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                isSelected
                  ? 'border-primary bg-surface-card text-content-primary ring-1 ring-primary/30'
                  : 'border-border-subtle bg-surface-card/50 text-content-secondary hover:text-content-primary'
              }`}
            >
              <div>
                <span className="text-[11px] font-extrabold block text-content-primary">
                  {isAr ? opt.title_ar : opt.title_en}
                </span>
                <span className="text-[10px] text-content-secondary block mt-0.5 leading-snug">
                  {isAr ? opt.desc_ar : opt.desc_en}
                </span>
              </div>
              <div className="pt-1.5 border-t border-border-subtle/70 flex flex-col gap-0.5 text-[11px]">
                <span className="text-[10px] text-content-secondary">
                  {isAr ? 'مثال:' : 'Example:'}{' '}
                  <bdi className="font-extrabold text-primary">{opt.example_output_ar}</bdi>
                </span>
                <span className="text-[10px] text-content-secondary" dir="ltr">
                  <bdi className="font-bold text-content-primary">{opt.example_output_en}</bdi>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

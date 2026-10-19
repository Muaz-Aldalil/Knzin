'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { CheckCircle2, ShieldAlert, Award, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';

export interface QuizAnswers {
  experience_level: string;
  learning_goal: string;
  weekly_hours: string;
}

interface AntiPiracyQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (answers: QuizAnswers) => void;
  initialAnswers?: QuizAnswers | null;
}

export default function AntiPiracyQuizModal({
  isOpen,
  onClose,
  onComplete,
  initialAnswers,
}: AntiPiracyQuizModalProps) {
  const t = useTranslations('quiz');
  const [mounted, setMounted] = useState(false);
  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 180);
  const [step, setStep] = useState<number>(1);
  const [experienceLevel, setExperienceLevel] = useState<string>(initialAnswers?.experience_level || 'beginner');
  const [learningGoal, setLearningGoal] = useState<string>(initialAnswers?.learning_goal || 'launch_workshop');
  const [weeklyHours, setWeeklyHours] = useState<string>(initialAnswers?.weekly_hours || '6_to_10');
  const [isFinished, setIsFinished] = useState<boolean>(!!initialAnswers);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard accessibility: Escape key closes modal (DEF-10B)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender || !mounted) return null;

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      setIsFinished(true);
      onComplete({
        experience_level: experienceLevel,
        learning_goal: learningGoal,
        weekly_hours: weeklyHours,
      });
      onClose();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-modal-title"
      data-state={dataState}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150"
    >
      <div
        data-state={dataState}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-surface border border-border-subtle rounded-2xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:slide-out-to-bottom-2 data-[state=open]:duration-200 data-[state=closed]:duration-150"
      >
        {/* Close Button (Logical End Corner) */}
        <button
          onClick={onClose}
          className="absolute top-4 end-4 p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Pinned Header */}
        <div className="p-6 pb-2 shrink-0 text-start">
          <div className="inline-flex items-center gap-1.5 text-primary text-xs font-bold mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-primary" />
            <span>{t('step', { current: step, total: 3 })}</span>
          </div>
          <h3 id="quiz-modal-title" className="text-lg font-bold text-content-primary">
            {t('title')}
          </h3>
          <p className="text-xs text-content-secondary mt-1">
            {t('subtitle')}
          </p>
        </div>

        {/* Scrollable Questions Area */}
        <div className="px-6 py-2 overflow-y-auto flex-1">
          {/* Step 1: Experience Level */}
          {step === 1 && (
            <div className="space-y-3">
              <label className="text-sm font-semibold text-content-primary block text-start">
                {t('q1')}
              </label>
              <div className="space-y-2">
                {[
                  { id: 'beginner', label: t('q1_opt1') },
                  { id: 'intermediate', label: t('q1_opt2') },
                  { id: 'advanced', label: t('q1_opt3') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setExperienceLevel(opt.id)}
                    className={`w-full text-start p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                      experienceLevel === opt.id
                        ? 'border-primary bg-surface-secondary text-content-primary'
                        : 'border-border-subtle hover:bg-surface-secondary/60 text-content-secondary'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {experienceLevel === opt.id && (
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Learning Goal */}
          {step === 2 && (
            <div className="space-y-3">
              <label className="text-sm font-semibold text-content-primary block text-start">
                {t('q2')}
              </label>
              <div className="space-y-2">
                {[
                  { id: 'launch_workshop', label: t('q2_opt1') },
                  { id: 'job_placement', label: t('q2_opt2') },
                  { id: 'freelancing', label: t('q2_opt3') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLearningGoal(opt.id)}
                    className={`w-full text-start p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                      learningGoal === opt.id
                        ? 'border-primary bg-surface-secondary text-content-primary'
                        : 'border-border-subtle hover:bg-surface-secondary/60 text-content-secondary'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {learningGoal === opt.id && (
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Weekly Commitment */}
          {step === 3 && (
            <div className="space-y-3">
              <label className="text-sm font-semibold text-content-primary block text-start">
                {t('q3')}
              </label>
              <div className="space-y-2">
                {[
                  { id: '2_to_5', label: t('q3_opt1') },
                  { id: '6_to_10', label: t('q3_opt2') },
                  { id: 'more_than_10', label: t('q3_opt3') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWeeklyHours(opt.id)}
                    className={`w-full text-start p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                      weeklyHours === opt.id
                        ? 'border-primary bg-surface-secondary text-content-primary'
                        : 'border-border-subtle hover:bg-surface-secondary/60 text-content-secondary'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {weeklyHours === opt.id && (
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    )}
                  </button>
                ))}
              </div>

              {/* Watermark preview badge */}
              <div className="mt-4 p-3 rounded-lg bg-surface-secondary text-content-primary flex items-center gap-2 text-xs">
                <Award className="w-4 h-4 text-success shrink-0" />
                <span className="font-semibold">{t('watermarkStamp')}</span>
              </div>
            </div>
          )}
        </div>

        {/* Pinned Action Controls */}
        <div className="p-6 pt-3 border-t border-border-subtle shrink-0 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
              <span>{t('prev')}</span>
            </button>
          ) : <div />}

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-all active:scale-95"
          >
            <span>{step === 3 ? t('submit') : t('next')}</span>
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

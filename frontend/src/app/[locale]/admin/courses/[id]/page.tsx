'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useAdminCourseDetail } from '@/hooks/admin/useAdminCourses';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AppImage } from '@/components/ui/AppImage';
import { AdminCoursePart, CourseCategoryEntry, OutcomeItem } from '@/types/admin';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import {
  CourseFiltersSelector,
  mergePendingCourseFilters,
} from '@/components/admin/courses/CourseFiltersSelector';
import {
  VideoPosterPicker,
  analyzeLocalVideoAndCaptureFrame,
} from '@/components/admin/courses/VideoPosterPicker';
import { CourseSectionsEditor } from '@/components/admin/courses/CourseSectionsEditor';
import { PartLessonSectionsOverride } from '@/components/admin/courses/PartLessonSectionsOverride';
import { CourseCoverVideoCapture } from '@/components/admin/courses/CourseCoverVideoCapture';
import type {
  CourseSectionSettings,
  PartLessonSections,
  VideoOrientation,
} from '@/types/course-sections';
import {
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  DollarSign,
  Ticket,
  ShoppingBag,
  Sparkles,
  Layers,
  Video,
  Headphones,
  FileText,
  PlayCircle,
  Lock,
  CheckCircle,
  PauseCircle,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Edit,
  Loader2,
  AlertTriangle,
  ImageIcon,
  Upload,
  X,
  RotateCcw,
  Archive,
  HelpCircle,
  Eye,
  EyeOff,
  Sliders,
  Film,
} from 'lucide-react';
import CourseCard from '@/components/catalog/CourseCard';
import { normalizeImageUrl } from '@/lib/image';
import {
  uploadAdminAudio,
  uploadAdminImage,
  uploadAdminPdf,
  uploadAdminVideo,
  validateLocalImageFile,
  validateLocalVideoFile,
} from '@/lib/api/media';
import { isSafeMediaUrl, sanitizeMediaUrl, validateMediaUrlInput } from '@/lib/safe-url';
import { ContextualTip } from '@/components/tour/ContextualTip';

export default function CourseDetailPage() {
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const isAr = locale === 'ar';
  const id = params?.id as string;
  const { showSuccess, showError, showWarning } = useAdminFeedback();

  const {
    course,
    isLoading,
    isError,
    refetch,
    updateCourse,
    isUpdating,
    toggleStatus,
    isTogglingStatus,
    deleteCourse,
    isDeleting,
    createPart,
    isCreatingPart,
    updatePart,
    isUpdatingPart,
    deletePart,
    isDeletingPart,
    restorePart,
    isRestoringPart,
    reorderParts,
    isReorderingParts,
  } = useAdminCourseDetail(id);

  const [activeTab, setActiveTab] = useState<'general' | 'content' | 'outcomes' | 'sections' | 'parts'>('general');

  // Form states for General Info & Pricing
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<CourseCategoryEntry[]>([]);
  const [categoryAr, setCategoryAr] = useState('');
  const [categoryEn, setCategoryEn] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [coverImageError, setCoverImageError] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [isCardPreviewOpen, setIsCardPreviewOpen] = useState(false);
  const [priceDollars, setPriceDollars] = useState('10.00');
  const [promotionalTickets, setPromotionalTickets] = useState('15');
  const [originalPriceDollars, setOriginalPriceDollars] = useState('');
  const [originalPriceError, setOriginalPriceError] = useState<string | null>(null);
  const [salesBaseCount, setSalesBaseCount] = useState('0');
  const [salesBaseCountError, setSalesBaseCountError] = useState<string | null>(null);

  // Local image upload & video-frame cover capture state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isCoverVideoCaptureOpen, setIsCoverVideoCaptureOpen] = useState(false);

  const persistCourseCoverUrl = async (uploadedUrl: string, successAr: string, successEn: string) => {
    setCoverImageUrl(uploadedUrl);
    setCoverImageError(null);
    setPreviewError(false);
    try {
      await updateCourse({ cover_image_url: uploadedUrl });
      showSuccess(isAr ? successAr : successEn);
    } catch (saveErr: any) {
      console.error(saveErr);
      showWarning(
        isAr
          ? 'تم رفع الصورة. اضغط على "حفظ المعلومات الأساسية" لتثبيتها في الدورة.'
          : 'Image uploaded. Click "Save General Info" to persist it on the course.'
      );
    }
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateLocalImageFile(file, isAr);
    if (!validation.valid) {
      showWarning(validation.error || (isAr ? 'يرجى اختيار ملف صورة صالح.' : 'Please select a valid image file.'));
      return;
    }

    setIsUploadingImage(true);
    try {
      const data = await uploadAdminImage(file, 'courses');
      if (data?.url) {
        await persistCourseCoverUrl(
          data.url,
          'تم رفع وحفظ صورة الغلاف للدورة بنجاح.',
          'Cover image uploaded and saved to course.'
        );
      }
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر رفع الصورة.' : 'Failed to upload image.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Form states for Content & Curriculum Summary
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [curriculumSummaryAr, setCurriculumSummaryAr] = useState('');
  const [curriculumSummaryEn, setCurriculumSummaryEn] = useState('');

  // Outcomes builder + visibility & custom heading
  const [outcomes, setOutcomes] = useState<OutcomeItem[]>([]);
  const [outcomesEnabled, setOutcomesEnabled] = useState(true);
  const [outcomesTitleAr, setOutcomesTitleAr] = useState('');
  const [outcomesTitleEn, setOutcomesTitleEn] = useState('');
  const [outcomesSubtitleAr, setOutcomesSubtitleAr] = useState('');
  const [outcomesSubtitleEn, setOutcomesSubtitleEn] = useState('');

  // Part modal states
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<AdminCoursePart | null>(null);
  const [partTitleAr, setPartTitleAr] = useState('');
  const [partTitleEn, setPartTitleEn] = useState('');
  const [partSyllabusAr, setPartSyllabusAr] = useState('');
  const [partSyllabusEn, setPartSyllabusEn] = useState('');
  const [partDuration, setPartDuration] = useState('45');
  const [partIsFree, setPartIsFree] = useState(false);
  const [partVideoUrl, setPartVideoUrl] = useState('');
  const [partVideoOrientation, setPartVideoOrientation] = useState<VideoOrientation>('landscape');
  const [partAutoOrientation, setPartAutoOrientation] = useState<VideoOrientation | null>(null);
  const [partVideoPosterUrl, setPartVideoPosterUrl] = useState('');
  const [partLocalVideoFile, setPartLocalVideoFile] = useState<File | null>(null);
  const [partLessonSections, setPartLessonSections] = useState<PartLessonSections | null>(null);
  const [partAudioUrl, setPartAudioUrl] = useState('');
  const [partAudioTitleAr, setPartAudioTitleAr] = useState('');
  const [partAudioTitleEn, setPartAudioTitleEn] = useState('');
  const [partPdfUrl, setPartPdfUrl] = useState('');
  const [partPdfTitleAr, setPartPdfTitleAr] = useState('');
  const [partPdfTitleEn, setPartPdfTitleEn] = useState('');
  const [partPriceDollars, setPartPriceDollars] = useState('2.00');
  const [partTickets, setPartTickets] = useState('1');
  const [partVideoUrlError, setPartVideoUrlError] = useState<string | null>(null);
  const [partAudioUrlError, setPartAudioUrlError] = useState<string | null>(null);
  const [partPdfUrlError, setPartPdfUrlError] = useState<string | null>(null);
  const [partVideoEnabled, setPartVideoEnabled] = useState(true);
  const [partAudioEnabled, setPartAudioEnabled] = useState(true);
  const [partPdfEnabled, setPartPdfEnabled] = useState(true);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const pdfFileInputRef = useRef<HTMLInputElement>(null);

  // Delete course confirmation
  const [isDeleteCourseOpen, setIsDeleteCourseOpen] = useState(false);

  // Delete part confirmation
  const [partToDelete, setPartToDelete] = useState<AdminCoursePart | null>(null);
  const [forceDeletePart, setForceDeletePart] = useState(false);

  // Sync state when course is loaded
  useEffect(() => {
    if (course) {
      setTitleAr(course.title_ar || '');
      setTitleEn(course.title_en || '');
      setCategoryAr('');
      setCategoryEn('');
      if (Array.isArray(course.categories) && course.categories.length > 0) {
        setSelectedCategories(
          course.categories
            .map((c) => ({
              name_ar: (c.name_ar || c.name_en || '').trim(),
              name_en: (c.name_en || c.name_ar || '').trim(),
            }))
            .filter((c) => c.name_ar || c.name_en)
        );
      } else if (course.category_ar || course.category_en) {
        setSelectedCategories([
          {
            name_ar: (course.category_ar || course.category_en || '').trim(),
            name_en: (course.category_en || course.category_ar || '').trim(),
          },
        ]);
      } else {
        setSelectedCategories([]);
      }
      setCoverImageUrl(course.cover_image_url || '');
      setCoverImageError(null);
      setPriceDollars(((course.bundle_price_cents || 0) / 100).toFixed(2));
      setPromotionalTickets(String(course.bundle_promotional_tickets || 15));
      setOriginalPriceDollars(
        (course.original_bundle_price_cents || 0) > 0
          ? ((course.original_bundle_price_cents || 0) / 100).toFixed(2)
          : ''
      );
      setOriginalPriceError(null);
      setSalesBaseCount(String(course.sales_base_count ?? 0));
      setSalesBaseCountError(null);

      setDescAr(course.description_ar || '');
      setDescEn(course.description_en || '');
      setCurriculumSummaryAr(course.curriculum_summary_ar || '');
      setCurriculumSummaryEn(course.curriculum_summary_en || '');

      if (course.outcomes && Array.isArray(course.outcomes) && course.outcomes.length > 0) {
        setOutcomes(
          course.outcomes.map((o: any) => ({
            title_ar: o.title_ar || o.title || '',
            title_en: o.title_en || o.title || '',
            desc_ar: o.desc_ar || o.description || '',
            desc_en: o.desc_en || o.description || '',
          }))
        );
      } else {
        setOutcomes([]);
      }
      setOutcomesEnabled(course.section_settings?.outcomes?.enabled ?? true);
      setOutcomesTitleAr(course.section_settings?.outcomes?.title_ar || '');
      setOutcomesTitleEn(course.section_settings?.outcomes?.title_en || '');
      setOutcomesSubtitleAr(course.section_settings?.outcomes?.subtitle_ar || '');
      setOutcomesSubtitleEn(course.section_settings?.outcomes?.subtitle_en || '');
    }
  }, [course]);

  const handlePriceChange = (val: string) => {
    setPriceDollars(val);
    setOriginalPriceError(null);
  };

  const resolveOriginalPriceCents = (): { cents: number; error: string | null } => {
    const raw = originalPriceDollars.trim();
    if (!raw) return { cents: 0, error: null };
    const parsedOriginal = parseFloat(raw);
    const parsedPrice = parseFloat(priceDollars || '0');
    if (isNaN(parsedOriginal) || parsedOriginal <= parsedPrice) {
      return {
        cents: 0,
        error: isAr
          ? 'السعر الأصلي يجب أن يكون أكبر من سعر الاشتراك الحالي، أو اتركه فارغاً.'
          : 'Original price must be higher than the current bundle price, or leave it empty.',
      };
    }
    return { cents: Math.round(parsedOriginal * 100), error: null };
  };

  const resolveSalesBaseCount = (): { count: number; error: string | null } => {
    const raw = salesBaseCount.trim();
    if (!raw) return { count: 0, error: null };
    if (!/^\d+$/.test(raw)) {
      return {
        count: 0,
        error: isAr
          ? 'عدد مرات الشراء البدائي يجب أن يكون رقماً صحيحاً غير سالب (0 أو أكبر).'
          : 'Starting purchase count must be a non-negative whole number (0 or higher).',
      };
    }
    const parsed = Number.parseInt(raw, 10);
    if (parsed > 10_000_000) {
      return {
        count: 0,
        error: isAr
          ? 'الحد الأقصى لعدد مرات الشراء البدائي هو 10,000,000.'
          : 'Starting purchase count cannot exceed 10,000,000.',
      };
    }
    return { count: parsed, error: null };
  };

  const realCompletedPurchases = course?.completed_purchases_count ?? 0;
  const previewSalesBaseCount = /^\d+$/.test(salesBaseCount.trim())
    ? Math.min(10_000_000, Number.parseInt(salesBaseCount.trim(), 10))
    : salesBaseCount.trim() === ''
      ? 0
      : (course?.sales_base_count ?? 0);
  const previewEffectivePurchaseCount = previewSalesBaseCount + realCompletedPurchases;

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();

    if (coverImageUrl.trim()) {
      const valRes = validateMediaUrlInput(coverImageUrl, isAr);
      if (!valRes.isValid) {
        setCoverImageError(valRes.error);
        showError(valRes.error || (isAr ? 'رابط صورة الغلاف غير آمن أو غير صالح.' : 'Cover image URL is unsafe or invalid.'));
        return;
      }
    }

    const originalPrice = resolveOriginalPriceCents();
    if (originalPrice.error) {
      setOriginalPriceError(originalPrice.error);
      showError(originalPrice.error);
      return;
    }

    const resolvedSalesBase = resolveSalesBaseCount();
    if (resolvedSalesBase.error) {
      setSalesBaseCountError(resolvedSalesBase.error);
      showError(resolvedSalesBase.error);
      return;
    }

    try {
      const priceCents = Math.round(parseFloat(priceDollars || '0') * 100);
      const finalCategories = mergePendingCourseFilters(selectedCategories, categoryAr, categoryEn);
      setSelectedCategories(finalCategories);
      setCategoryAr('');
      setCategoryEn('');

      await updateCourse({
        title_ar: titleAr.trim(),
        title_en: titleEn.trim(),
        category_ar: finalCategories[0]?.name_ar || null,
        category_en: finalCategories[0]?.name_en || null,
        categories: finalCategories,
        cover_image_url: coverImageUrl.trim(),
        bundle_price_cents: priceCents,
        bundle_promotional_tickets: parseInt(promotionalTickets, 10) || 15,
        sales_base_count: resolvedSalesBase.count,
        compare_at_price_cents: originalPrice.cents,
      });
      showSuccess(isAr ? 'تم حفظ المعلومات الأساسية والتسعير بنجاح.' : 'General info & pricing saved successfully.');
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر حفظ التعديلات.' : 'Failed to save changes.');
    }
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateCourse({
        description_ar: descAr.trim(),
        description_en: descEn.trim(),
        curriculum_summary_ar: curriculumSummaryAr.trim() || undefined,
        curriculum_summary_en: curriculumSummaryEn.trim() || undefined,
      });
      showSuccess(isAr ? 'تم حفظ الوصف ومخطط المنهاج بنجاح.' : 'Description & curriculum summary saved successfully.');
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر حفظ التعديلات.' : 'Failed to save changes.');
    }
  };

  const handleSaveOutcomes = async () => {
    const valid = outcomes.filter((o) => o.title_ar.trim() || o.title_en.trim() || o.desc_ar.trim() || o.desc_en.trim());
    try {
      const nextSectionSettings: CourseSectionSettings = {
        ...(course?.section_settings ?? {}),
        outcomes: {
          enabled: outcomesEnabled,
          title_ar: outcomesTitleAr.trim() || null,
          title_en: outcomesTitleEn.trim() || null,
          subtitle_ar: outcomesSubtitleAr.trim() || null,
          subtitle_en: outcomesSubtitleEn.trim() || null,
        },
      };
      await updateCourse({
        outcomes: valid.length > 0 ? valid : [],
        section_settings: nextSectionSettings,
      });
      showSuccess(isAr ? 'تم حفظ إعدادات ومخرجات المنهاج ("ما ستتقنه") بنجاح.' : 'Learning outcomes & visibility saved successfully.');
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر حفظ المخرجات.' : 'Failed to save outcomes.');
    }
  };

  const handleSaveCourseSections = async (nextSettings: CourseSectionSettings) => {
    try {
      await updateCourse({
        section_settings: nextSettings,
      });
      showSuccess(isAr ? 'تم حفظ إعدادات ومحتوى أقسام الدرس بنجاح.' : 'Lesson sections configuration saved successfully.');
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر حفظ أقسام الدرس.' : 'Failed to save lesson sections.');
    }
  };

  const handleAddOutcome = () => {
    setOutcomes((prev) => [
      ...prev,
      {
        title_ar: '',
        title_en: '',
        desc_ar: '',
        desc_en: '',
      },
    ]);
  };

  const handleRemoveOutcome = (idx: number) => {
    setOutcomes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleOutcomeChange = (idx: number, field: keyof OutcomeItem, val: string) => {
    setOutcomes((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateLocalVideoFile(file, isAr);
    if (!validation.valid) {
      showWarning(
        validation.error ||
          (isAr ? 'يرجى اختيار ملف فيديو صالح فقط.' : 'Please select a valid video file only.')
      );
      if (videoFileInputRef.current) {
        videoFileInputRef.current.value = '';
      }
      return;
    }

    setIsUploadingVideo(true);
    setPartLocalVideoFile(file);
    try {
      const [uploadRes, analysis] = await Promise.all([
        uploadAdminVideo(file),
        analyzeLocalVideoAndCaptureFrame(file),
      ]);
      const uploadedPath = uploadRes?.relative_url || uploadRes?.url;
      if (uploadedPath) {
        setPartVideoUrl(uploadedPath);
        setPartVideoEnabled(true);
        setPartVideoUrlError(null);

        if (analysis.width > 0 && analysis.height > 0) {
          setPartVideoOrientation(analysis.orientation);
          setPartAutoOrientation(analysis.orientation);
        }

        if (analysis.posterFile) {
          try {
            const posterRes = await uploadAdminImage(analysis.posterFile, 'courses');
            if (posterRes?.url) {
              setPartVideoPosterUrl(posterRes.url);
            }
          } catch {
            // Non-blocking: admin can still pick or upload a cover image manually
          }
        }

        showSuccess(
          analysis.posterFile
            ? isAr
              ? 'تم رفع الفيديو والتقاط صورة الإطار واكتشاف الاتجاه تلقائياً.'
              : 'Video uploaded with automatic cover frame and orientation detection.'
            : isAr
              ? 'تم رفع الفيديو بنجاح.'
              : 'Video uploaded successfully.'
        );
      }
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر رفع الفيديو.' : 'Failed to upload video.');
    } finally {
      setIsUploadingVideo(false);
      if (videoFileInputRef.current) {
        videoFileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveVideo = () => {
    setPartVideoUrl('');
    setPartVideoPosterUrl('');
    setPartLocalVideoFile(null);
    setPartAutoOrientation(null);
    setPartVideoUrlError(null);
    if (videoFileInputRef.current) {
      videoFileInputRef.current.value = '';
    }
    showSuccess(isAr ? 'تم إزالة الفيديو المرفق.' : 'Video detached.');
  };

  const handleAudioFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isValidAudio =
      file.type.startsWith('audio/') ||
      lowerName.endsWith('.mp3') ||
      lowerName.endsWith('.wav') ||
      lowerName.endsWith('.m4a') ||
      lowerName.endsWith('.aac') ||
      lowerName.endsWith('.ogg') ||
      lowerName.endsWith('.webm');

    if (!isValidAudio) {
      showWarning(isAr ? 'يرجى اختيار ملف صوتي صالح (MP3, WAV, M4A, AAC, OGG).' : 'Please select a valid audio file (MP3, WAV, M4A, AAC, OGG).');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      showWarning(isAr ? 'حجم الملف الصوتي كبير جداً. الحد الأقصى المسموح هو 50 ميغابايت.' : 'Audio file is too large. Max allowed size is 50MB.');
      return;
    }

    setIsUploadingAudio(true);
    try {
      const data = await uploadAdminAudio(file);
      const uploadedPath = data?.relative_url || data?.url;
      if (uploadedPath) {
        setPartAudioUrl(uploadedPath);
        setPartAudioEnabled(true);
        setPartAudioUrlError(null);
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        if (!partAudioTitleAr.trim()) {
          setPartAudioTitleAr(baseName);
        }
        if (!partAudioTitleEn.trim()) {
          setPartAudioTitleEn(baseName);
        }
        showSuccess(isAr ? 'تم رفع الملف الصوتي بنجاح.' : 'Audio file uploaded successfully.');
      }
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر رفع الملف الصوتي.' : 'Failed to upload audio file.');
    } finally {
      setIsUploadingAudio(false);
      if (audioFileInputRef.current) {
        audioFileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAudio = () => {
    setPartAudioUrl('');
    setPartAudioTitleAr('');
    setPartAudioTitleEn('');
    setPartAudioUrlError(null);
    if (audioFileInputRef.current) {
      audioFileInputRef.current.value = '';
    }
    showSuccess(isAr ? 'تم إزالة الملف الصوتي المرفق.' : 'Audio file detached.');
  };

  const handlePdfFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      showWarning(isAr ? 'يرجى اختيار ملف مستند بصيغة PDF فقط.' : 'Please select a valid PDF document.');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      showWarning(isAr ? 'حجم ملف الـ PDF كبير جداً. الحد الأقصى المسموح هو 25 ميغابايت.' : 'PDF file is too large. Max allowed size is 25MB.');
      return;
    }

    setIsUploadingPdf(true);
    try {
      const data = await uploadAdminPdf(file);
      const uploadedPath = data?.relative_url || data?.url;
      if (uploadedPath) {
        setPartPdfUrl(uploadedPath);
        setPartPdfEnabled(true);
        setPartPdfUrlError(null);
        // Suggest titles if currently empty
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        if (!partPdfTitleAr.trim()) {
          setPartPdfTitleAr(baseName);
        }
        if (!partPdfTitleEn.trim()) {
          setPartPdfTitleEn(baseName);
        }
        showSuccess(isAr ? 'تم رفع ملف الـ PDF بنجاح.' : 'PDF document uploaded successfully.');
      }
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر رفع ملف الـ PDF.' : 'Failed to upload PDF.');
    } finally {
      setIsUploadingPdf(false);
      if (pdfFileInputRef.current) {
        pdfFileInputRef.current.value = '';
      }
    }
  };

  const handleRemovePdf = () => {
    setPartPdfUrl('');
    setPartPdfTitleAr('');
    setPartPdfTitleEn('');
    setPartPdfUrlError(null);
    if (pdfFileInputRef.current) {
      pdfFileInputRef.current.value = '';
    }
    showSuccess(isAr ? 'تم إزالة ملف الـ PDF المرفق.' : 'PDF document detached.');
  };

  const handleOpenAddPart = () => {
    setEditingPart(null);
    const nextNumber = (course?.parts?.length || 0) + 1;
    setPartTitleAr('');
    setPartTitleEn('');
    setPartSyllabusAr('');
    setPartSyllabusEn('');
    setPartDuration('45');
    // First part defaults to free preview if no parts yet
    setPartIsFree(nextNumber === 1);
    setPartVideoEnabled(true);
    setPartAudioEnabled(true);
    setPartPdfEnabled(true);
    setPartVideoUrl('');
    setPartVideoOrientation('landscape');
    setPartAutoOrientation(null);
    setPartVideoPosterUrl('');
    setPartLocalVideoFile(null);
    setPartLessonSections(null);
    setPartAudioUrl('');
    setPartAudioTitleAr('');
    setPartAudioTitleEn('');
    setPartPdfUrl('');
    setPartPdfTitleAr('');
    setPartPdfTitleEn('');
    const nextPartsCount = (course?.parts?.length || 0) + 1;
    const derivedPartCents = Math.ceil((course?.bundle_price_cents ?? 0) / nextPartsCount);
    setPartPriceDollars((derivedPartCents / 100).toFixed(2));
    setPartTickets('1');
    setPartVideoUrlError(null);
    setPartAudioUrlError(null);
    setPartPdfUrlError(null);
    setIsUploadingVideo(false);
    setIsUploadingAudio(false);
    setIsUploadingPdf(false);
    setIsPartModalOpen(true);
  };

  const handleOpenEditPart = (part: AdminCoursePart) => {
    setEditingPart(part);
    setPartTitleAr(part.title_ar || '');
    setPartTitleEn(part.title_en || '');
    setPartSyllabusAr(part.syllabus_ar || '');
    setPartSyllabusEn(part.syllabus_en || '');
    setPartIsFree(!!part.is_free);
    const types = Array.isArray(part.resource_types) ? part.resource_types : ['video', 'pdf'];
    setPartVideoEnabled(types.includes('video'));
    setPartAudioEnabled(types.includes('audio'));
    setPartPdfEnabled(types.includes('pdf'));
    setPartVideoUrl(part.video_url || '');
    setPartVideoOrientation(part.video_orientation === 'portrait' ? 'portrait' : 'landscape');
    setPartAutoOrientation(null);
    setPartVideoPosterUrl(part.video_poster_url || '');
    setPartLocalVideoFile(null);
    setPartLessonSections(part.lesson_sections ?? null);
    setPartAudioUrl(part.audio_url || '');
    setPartAudioTitleAr(part.audio_title_ar || '');
    setPartAudioTitleEn(part.audio_title_en || '');
    setPartPdfUrl(part.pdf_url || '');
    setPartPdfTitleAr(part.pdf_title_ar || '');
    setPartPdfTitleEn(part.pdf_title_en || '');
    setPartPriceDollars(((part.part_price_cents ?? 0) / 100).toFixed(2));
    setPartTickets(String(part.part_promotional_tickets || 1));
    setPartVideoUrlError(null);
    setPartAudioUrlError(null);
    setPartPdfUrlError(null);
    setIsUploadingVideo(false);
    setIsUploadingAudio(false);
    setIsUploadingPdf(false);
    setIsPartModalOpen(true);
  };

  const handleSavePart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partTitleAr.trim()) {
      showWarning(isAr ? 'يرجى إدخال عنوان الجزء بالعربية.' : 'Please enter part title in Arabic.');
      return;
    }

    if (partVideoUrl.trim()) {
      const videoVal = validateMediaUrlInput(partVideoUrl, isAr);
      if (!videoVal.isValid) {
        setPartVideoUrlError(videoVal.error);
        showError(videoVal.error || (isAr ? 'رابط الفيديو غير آمن أو غير صالح.' : 'Video URL is unsafe or invalid.'));
        return;
      }
    }

    if (partAudioUrl.trim()) {
      const audioVal = validateMediaUrlInput(partAudioUrl, isAr);
      if (!audioVal.isValid) {
        setPartAudioUrlError(audioVal.error);
        showError(audioVal.error || (isAr ? 'رابط الملف الصوتي غير آمن أو غير صالح.' : 'Audio URL is unsafe or invalid.'));
        return;
      }
    }

    if (partPdfUrl.trim()) {
      const pdfVal = validateMediaUrlInput(partPdfUrl, isAr);
      if (!pdfVal.isValid) {
        setPartPdfUrlError(pdfVal.error);
        showError(pdfVal.error || (isAr ? 'رابط ملف الـ PDF غير آمن أو غير صالح.' : 'PDF URL is unsafe or invalid.'));
        return;
      }
    }

    const resourceTypes: string[] = [];
    if (partVideoEnabled) {
      resourceTypes.push('video');
    }
    if (partAudioEnabled) {
      resourceTypes.push('audio');
    }
    if (partPdfEnabled) {
      resourceTypes.push('pdf');
    }

    const payload: any = {
      title_ar: partTitleAr.trim(),
      title_en: partTitleEn.trim() || partTitleAr.trim(),
      syllabus_ar: partSyllabusAr.trim() || undefined,
      syllabus_en: partSyllabusEn.trim() || undefined,
      is_free: partIsFree,
      resource_types: resourceTypes,
      video_url: partVideoUrl.trim() || null,
      video_orientation: partVideoOrientation,
      video_poster_url: partVideoPosterUrl.trim() || null,
      audio_url: partAudioUrl.trim() || null,
      audio_title_ar: partAudioTitleAr.trim() || null,
      audio_title_en: partAudioTitleEn.trim() || null,
      pdf_url: partPdfUrl.trim() || null,
      pdf_title_ar: partPdfTitleAr.trim() || null,
      pdf_title_en: partPdfTitleEn.trim() || null,
      lesson_sections: partLessonSections,
      part_promotional_tickets: parseInt(partTickets, 10) || 1,
    };

    try {
      if (editingPart) {
        await updatePart({ partId: editingPart.id, data: payload });
        showSuccess(isAr ? 'تم تحديث الجزء التدريبي بنجاح.' : 'Training part updated successfully.');
      } else {
        await createPart(payload);
        showSuccess(isAr ? 'تم إضافة الجزء التدريبي بنجاح.' : 'Training part added successfully.');
      }
      setIsPartModalOpen(false);
      refetch();
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر حفظ الجزء التدريبي.' : 'Failed to save part.');
    }
  };

  const handleMovePart = async (index: number, direction: 'up' | 'down') => {
    if (!course?.parts) return;
    const parts = [...course.parts];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= parts.length) return;

    // Swap
    const temp = parts[index];
    parts[index] = parts[targetIndex];
    parts[targetIndex] = temp;

    const orderedIds = parts.map((p) => p.id);
    try {
      await reorderParts(orderedIds);
      showSuccess(isAr ? 'تم حفظ الترتيب الجديد للأجزاء بنجاح.' : 'Parts reordered successfully.');
    } catch (err) {
      console.error(err);
      showError(isAr ? 'فشل إعادة ترتيب الأجزاء.' : 'Failed to reorder parts.');
    }
  };

  const handleToggleCourseStatus = async () => {
    try {
      const res = await toggleStatus();
      const newStatus = res?.is_active ?? !course?.is_active;
      showSuccess(
        newStatus
          ? (isAr ? 'تم تفعيل الدورة التدريبية ونشرها بنجاح.' : 'Course activated and published successfully.')
          : (isAr ? 'تم إيقاف الدورة مؤقتاً ونقلها للأرشيف.' : 'Course paused and moved to archive.')
      );
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر تغيير حالة الدورة.' : 'Failed to toggle course status.');
    }
  };

  const handleDeletePart = async () => {
    if (!partToDelete) return;
    try {
      const shouldForce = forceDeletePart || !partToDelete.is_active;
      const res = await deletePart({ partId: partToDelete.id, force: shouldForce });
      showSuccess(res.message || (isAr ? 'تمت معالجة حذف / أرشفة الجزء بنجاح.' : 'Part successfully processed.'));
      setPartToDelete(null);
      setForceDeletePart(false);
      refetch();
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر حذف الجزء التدريبي.' : 'Failed to delete part.');
    }
  };

  const handleRestorePart = async (part: AdminCoursePart) => {
    try {
      await restorePart(part.id);
      showSuccess(isAr ? 'تمت استعادة وتفعيل الجزء التدريبي بنجاح.' : 'Training part restored and activated.');
      refetch();
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّرت استعادة الجزء التدريبي.' : 'Failed to restore part.');
    }
  };

  const handleDeleteCourse = async () => {
    try {
      const res = await deleteCourse();
      showSuccess(res.message || (isAr ? 'تمت أرشفة أو حذف الدورة بنجاح.' : 'Course safely deleted/archived.'));
      router.push(`/${locale}/admin/courses`);
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر حذف الدورة.' : 'Failed to delete course.');
    }
  };

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-primary">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm font-semibold">{isAr ? 'جاري تحميل الدورة...' : 'Loading course...'}</span>
        </div>
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-rose-400 font-bold">{isAr ? 'تعذر العثور على الدورة المطلوبة.' : 'Course not found.'}</p>
        <Link
          href={`/${locale}/admin/courses`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-elevated text-xs font-bold text-content-primary"
        >
          <BackIcon className="w-4 h-4" />
          <span>{isAr ? 'العودة لقائمة الدورات' : 'Back to Courses'}</span>
        </Link>
      </div>
    );
  }

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div className="space-y-6 max-w-5xl mx-auto pb-16" data-testid="admin-course-editor-page">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
          <div className="flex items-start gap-3 min-w-0">
            <Link
              href={`/${locale}/admin/courses`}
              className="p-2 mt-1 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-content-secondary hover:text-content-primary transition-colors"
              title={isAr ? 'العودة' : 'Back'}
            >
              <BackIcon className="w-5 h-5" />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-content-primary min-w-0 break-words">
                  {isAr ? course.title_ar : course.title_en}
                </h1>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                    course.is_active
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}
                >
                  {course.is_active ? <CheckCircle className="w-3 h-3" /> : <PauseCircle className="w-3 h-3" />}
                  <span>{course.is_active ? (isAr ? 'نشط' : 'Active') : (isAr ? 'متوقف مؤقتاً' : 'Paused')}</span>
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap text-xs text-content-muted mt-1">
                <Link
                  href={`/${locale}/courses/${course.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isAr ? 'معاينة في الموقع' : 'Public Catalog Preview'}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center" data-testid="admin-course-header-actions">
            <button
              onClick={handleToggleCourseStatus}
              disabled={isTogglingStatus}
              className={`min-w-0 justify-center text-center px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors flex items-center gap-1.5 ${
                course.is_active
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              {course.is_active ? <PauseCircle className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
              <span>
                {course.is_active ? (isAr ? 'إيقاف مؤقت' : 'Pause Course') : (isAr ? 'تفعيل ونشر' : 'Activate Course')}
              </span>
            </button>

            <button
              onClick={() => setIsDeleteCourseOpen(true)}
              className="min-w-0 justify-center text-center px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title={isAr ? 'أرشفة أو حذف الدورة كاملة' : 'Archive or Delete Entire Course'}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'حذف / أرشفة الدورة' : 'Delete / Archive'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCardPreviewOpen((prev) => !prev)}
              data-testid="toggle-course-card-preview-btn"
              className={`min-w-0 justify-center text-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isCardPreviewOpen
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface-elevated border-border-subtle text-content-primary hover:border-primary/40'
              }`}
            >
              {isCardPreviewOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-primary" />}
              <span>{isAr ? 'معاينة البطاقة' : 'Card Preview'}</span>
            </button>

            <Link
              href={`/${locale}/admin/courses/guide`}
              className="min-w-0 justify-center text-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-primary hover:text-primary-hover transition-colors shadow-2xs"
              data-testid="admin-authoring-guide-link"
            >
              <HelpCircle className="w-3.5 h-3.5 text-primary" />
              <span>{isAr ? 'دليل إعداد المناهج' : 'Authoring Guide'}</span>
            </Link>
          </div>
        </div>

        {isCardPreviewOpen && (
          <div
            data-testid="course-single-card-preview"
            className="rounded-2xl bg-surface border-2 border-primary/30 p-5 space-y-3"
          >
            <div className="text-xs font-extrabold text-primary">
              {isAr ? 'معاينة حية لبطاقة الدورة المستهدفة:' : 'Targeted Single-Card Live Preview:'}
            </div>
            <div className="max-w-md mx-auto">
              <CourseCard
                course={{
                  id: course.id,
                  slug: course.slug,
                  title_ar: titleAr.trim() || course.title_ar,
                  title_en: titleEn.trim() || course.title_en,
                  description_ar: descAr.trim() || course.description_ar,
                  description_en: descEn.trim() || course.description_en,
                  cover_image_url: coverImageUrl.trim() || course.cover_image_url || '',
                  bundle_price_cents: Math.max(0, Math.round((parseFloat(priceDollars) || 0) * 100)),
                  part_price_cents:
                    (course.parts?.length || 0) > 0
                      ? Math.ceil(
                          Math.max(0, Math.round((parseFloat(priceDollars) || 0) * 100)) /
                            (course.parts?.length || 1)
                        )
                      : null,
                  original_bundle_price_cents:
                    parseFloat(originalPriceDollars) > 0
                      ? Math.round(parseFloat(originalPriceDollars) * 100)
                      : null,
                  purchase_count: previewEffectivePurchaseCount,
                  bundle_promotional_tickets: Math.max(
                    0,
                    parseInt(promotionalTickets, 10) || course.bundle_promotional_tickets || 0
                  ),
                  display_price_label: `$${(Math.max(0, Math.round((parseFloat(priceDollars) || 0) * 100)) / 100).toFixed(2)}`,
                  parts_count: course.parts?.length || 0,
                  categories: selectedCategories,
                }}
                onQuickCheckout={() => {}}
              />
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 bg-surface-elevated p-1 rounded-2xl border border-border-subtle text-xs sm:text-sm overflow-x-auto">
          {[
            { id: 'general', labelAr: 'المعلومات والتسعير', labelEn: 'General & Pricing', icon: DollarSign },
            { id: 'content', labelAr: 'الوصف ومنهاج التعلم', labelEn: 'Description & Curriculum', icon: BookOpen },
            { id: 'outcomes', labelAr: 'ما ستتقنه (المخرجات)', labelEn: 'What You Will Master', icon: Sparkles },
            { id: 'sections', labelAr: 'أقسام الدرس والمرفقات', labelEn: 'Lesson Sections', icon: Sliders },
            {
              id: 'parts',
              labelAr: `الأجزاء والدروس (${course.parts?.length || 0})`,
              labelEn: `Parts & Lessons (${course.parts?.length || 0})`,
              icon: Layers,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold transition-all shrink-0 ${
                  isActive
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-elevated/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{isAr ? tab.labelAr : tab.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: General Info & Pricing */}
        {activeTab === 'general' && (
          <div className="space-y-8">
            <form onSubmit={handleSaveGeneral} className="space-y-6">
              <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
                <h2 className="text-base font-bold text-content-primary pb-2 border-b border-border-subtle">
                  {isAr ? 'بيانات الدورة الأساسية' : 'Course Details'}
                </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'عنوان الدورة (بالعربية) *' : 'Course Title (Arabic) *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'عنوان الدورة (بالإنجليزية) *' : 'Course Title (English) *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary transition-colors"
                  />
                </div>
              </div>

              {/* Category / Filtration Assignment (Multi-Select & Inline New Filter Creator) */}
              <CourseFiltersSelector
                isAr={isAr}
                selectedCategories={selectedCategories}
                onChangeSelectedCategories={setSelectedCategories}
                newFilterAr={categoryAr}
                onChangeNewFilterAr={setCategoryAr}
                newFilterEn={categoryEn}
                onChangeNewFilterEn={setCategoryEn}
              />

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-content-secondary">
                      {isAr ? 'صورة الغلاف (Cover Image)' : 'Cover Image'}
                    </label>
                    <span className="text-[11px] text-content-muted">
                      {isAr ? 'رفع من الجهاز أو إدخال رابط' : 'Upload from device or URL'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <input
                        type="text"
                        inputMode="url"
                        value={coverImageUrl}
                        onChange={(e) => {
                          const normalized = normalizeImageUrl(e.target.value);
                          setCoverImageUrl(normalized);
                          const valRes = validateMediaUrlInput(normalized, isAr);
                          setCoverImageError(valRes.error);
                          setPreviewError(false);
                        }}
                        placeholder={isAr ? 'أدخل رابط الصورة https://... أو ارفع من جهازك' : 'https://... or upload from device'}
                        className={`w-full px-3.5 py-2.5 pe-8 bg-surface-elevated border rounded-xl text-sm font-mono text-content-primary focus:outline-hidden transition-colors ${
                          coverImageError ? 'border-rose-500 focus:border-rose-500' : 'border-border-subtle focus:border-primary'
                        }`}
                      />
                      {coverImageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImageUrl('');
                            setCoverImageError(null);
                            setPreviewError(false);
                          }}
                          className="absolute end-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-content-muted hover:text-content-primary hover:bg-surface transition-colors cursor-pointer"
                          title={isAr ? 'مسح الرابط' : 'Clear'}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageFileSelect}
                      accept="image/*"
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingImage}
                      data-testid="upload-course-cover-btn"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary hover:text-primary transition-colors cursor-pointer shrink-0 shadow-2xs disabled:opacity-50"
                      title={isAr ? 'رفع صورة من جهازك المحلي' : 'Upload image from local device'}
                    >
                      {isUploadingImage ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          <span>{isAr ? 'جاري الرفع...' : 'Uploading...'}</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 text-primary" />
                          <span>{isAr ? 'رفع من الجهاز' : 'Upload Image'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCoverVideoCaptureOpen((prev) => !prev)}
                      data-testid="open-cover-video-capture-btn"
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-2xs ${
                        isCoverVideoCaptureOpen
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface-elevated hover:bg-surface-elevated/80 border-border-subtle text-content-primary hover:text-primary'
                      }`}
                      title={isAr ? 'استخراج صورة الغلاف تلقائياً أو يدوياً من فيديو الدورة' : 'Auto-cut or capture cover from a video'}
                    >
                      <Film className={`w-4 h-4 ${isCoverVideoCaptureOpen ? 'text-white' : 'text-primary'}`} />
                      <span>{isAr ? 'من فيديو' : 'From Video'}</span>
                    </button>
                  </div>

                  {isCoverVideoCaptureOpen && (
                    <CourseCoverVideoCapture
                      isAr={isAr}
                      partVideos={(course?.parts || [])
                        .filter((p) => Boolean(p.video_url))
                        .map((p) => ({
                          id: p.id,
                          partNumber: p.part_number,
                          label: (isAr ? p.title_ar : p.title_en) || p.title_ar || p.title_en,
                          videoUrl: p.video_preview_url || p.video_url || '',
                        }))}
                      onCoverCaptured={(url) =>
                        persistCourseCoverUrl(
                          url,
                          'تم استخراج وحفظ صورة غلاف الدورة من الفيديو بنجاح.',
                          'Course cover extracted from video and saved.'
                        )
                      }
                      onClose={() => setIsCoverVideoCaptureOpen(false)}
                      onNotifyError={(err, fallback) => showError(err, undefined, fallback)}
                    />
                  )}

                  {coverImageError && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{coverImageError}</span>
                    </div>
                  )}

                  {coverImageUrl && !coverImageError && isSafeMediaUrl(coverImageUrl) && (
                    <div className="mt-2.5 flex items-center gap-3 p-2.5 bg-surface-elevated/60 border border-border-subtle rounded-xl">
                      <div className="relative w-16 h-10 rounded-lg overflow-hidden bg-slate-900 border border-border-subtle shrink-0 flex items-center justify-center">
                        <AppImage
                          src={sanitizeMediaUrl(coverImageUrl)}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={() => setPreviewError(true)}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-semibold text-content-primary block truncate">
                          {previewError
                            ? (isAr ? 'رابط الصورة معطل — سيتم عرض الصورة البديلة الافتراضية' : 'Broken image link — KNZiN fallback image will be shown')
                            : (isAr ? 'معاينة الغلاف' : 'Cover image preview')}
                        </span>
                        <span className="text-[10px] text-content-muted font-mono block truncate" dir="ltr">
                          {coverImageUrl}
                        </span>
                      </div>
                    </div>
                  )}

                  <span className="text-[11px] text-content-muted mt-1.5 block">
                    {isAr
                      ? 'يمكنك رفع صورة مباشرة من جهازك (PNG, JPG, WebP) أو إدخال رابط صورة خارجي.'
                      : 'You can upload an image from your device (PNG, JPG, WebP) or paste an external URL.'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-content-primary pb-2 border-b border-border-subtle flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <span>{isAr ? 'التسعير والتذاكر الترويجية' : 'Pricing & Subscription'}</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'سعر الاشتراك الكامل ($)' : 'Full Bundle Price (USD $)'}
                  </label>
                  <div className="relative">
                    <span className="absolute start-3 top-1/2 -translate-y-1/2 text-content-muted font-bold">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={priceDollars}
                      onChange={(e) => handlePriceChange(e.target.value)}
                      className="w-full ps-9 pe-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm font-bold text-content-primary focus:outline-hidden focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'السعر الأصلي المشطوب ($) - اختياري' : 'Original Price (USD $) - Optional'}
                  </label>
                  <div className="relative">
                    <span className="absolute start-3 top-1/2 -translate-y-1/2 text-content-muted font-bold">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      data-testid="course-original-price-input"
                      value={originalPriceDollars}
                      onChange={(e) => {
                        setOriginalPriceDollars(e.target.value);
                        setOriginalPriceError(null);
                      }}
                      placeholder={isAr ? 'مثال: 12.00' : 'e.g. 12.00'}
                      aria-invalid={!!originalPriceError}
                      className={`w-full ps-9 pe-3.5 py-2.5 bg-surface-elevated border rounded-xl text-sm font-bold text-content-primary focus:outline-hidden focus:border-primary ${
                        originalPriceError ? 'border-rose-500' : 'border-border-subtle'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] text-content-muted mt-1 block">
                    {isAr
                      ? 'يظهر بخط مشطوب بجانب السعر الحالي. اتركه فارغاً لإخفائه.'
                      : 'Shown struck-through next to the current price. Leave empty to hide.'}
                  </span>
                  {originalPriceError && (
                    <span className="text-[11px] text-rose-400 mt-1 block">{originalPriceError}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'تذاكر السحب الترويجية المجانية' : 'Promotional Raffle Tickets'}
                  </label>
                  <div className="relative">
                    <Ticket className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-amber-400" />
                    <input
                      type="number"
                      min="0"
                      required
                      value={promotionalTickets}
                      onChange={(e) => setPromotionalTickets(e.target.value)}
                      className="w-full ps-10 pe-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm font-bold text-amber-400 focus:outline-hidden focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'عدد مرات الشراء البدائي (يدوي)' : 'Starting Purchase Count (Manual Base)'}
                  </label>
                  <div className="relative">
                    <ShoppingBag className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-content-muted" />
                    <input
                      type="number"
                      min="0"
                      max="10000000"
                      step="1"
                      inputMode="numeric"
                      data-testid="course-sales-base-count-input"
                      value={salesBaseCount}
                      onChange={(e) => {
                        setSalesBaseCount(e.target.value);
                        setSalesBaseCountError(null);
                      }}
                      placeholder={isAr ? 'مثال: 200' : 'e.g. 200'}
                      aria-invalid={!!salesBaseCountError}
                      className={`w-full ps-10 pe-3.5 py-2.5 bg-surface-elevated border rounded-xl text-sm font-bold text-content-primary font-mono tabular-nums focus:outline-hidden focus:border-primary ${
                        salesBaseCountError ? 'border-rose-500' : 'border-border-subtle'
                      }`}
                    />
                  </div>
                  <span
                    data-testid="course-sales-count-breakdown"
                    className="text-[11px] text-content-muted mt-1 block leading-relaxed"
                  >
                    {isAr ? (
                      <>
                        الظاهر في البطاقة:{' '}
                        <bdi dir="ltr" className="font-mono font-bold text-content-primary tabular-nums">
                          {previewSalesBaseCount.toLocaleString()} + {realCompletedPurchases.toLocaleString()} ={' '}
                          {previewEffectivePurchaseCount.toLocaleString()}+
                        </bdi>{' '}
                        (الرقم اليدوي + المشتريات الفعلية؛ يزيد تلقائياً مع كل شراء مكتمل)
                      </>
                    ) : (
                      <>
                        Live on card:{' '}
                        <bdi dir="ltr" className="font-mono font-bold text-content-primary tabular-nums">
                          {previewSalesBaseCount.toLocaleString()} + {realCompletedPurchases.toLocaleString()} ={' '}
                          {previewEffectivePurchaseCount.toLocaleString()}+
                        </bdi>{' '}
                        (manual base + real orders; auto-increments with every completed purchase)
                      </>
                    )}
                  </span>
                  {salesBaseCountError && (
                    <span className="text-[11px] text-rose-400 mt-1 block">{salesBaseCountError}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isUpdating}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-hover transition-colors shadow-xs disabled:opacity-50"
              >
                {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{isAr ? 'حفظ التعديلات' : 'Save Changes'}</span>
              </button>
            </div>
          </form>

          {/* Danger Zone */}
          <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  <span>{isAr ? 'منطقة الخطر: حذف أو أرشفة الدورة كاملة' : 'Danger Zone: Delete or Archive Course'}</span>
                </h3>
                <p className="text-xs text-content-muted leading-relaxed max-w-xl">
                  {isAr
                    ? 'إذا لم يكن هناك طلاب مشتركون أو طلبات سابقة، فسيتم حذف الدورة وجميع دروسها نهائياً. وإذا كان هناك طلاب مشتركون، فسيتم أرشفة الدورة وتعطيلها بأمان لحماية سجلات إنجازات الطلاب.'
                    : 'Permanently deletes this course and its draft lessons if no students are enrolled. If active student enrollments exist, it is safely deactivated and archived.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDeleteCourseOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors shrink-0 shadow-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isAr ? 'حذف هذه الدورة بالكامل' : 'Delete Entire Course'}</span>
              </button>
            </div>
          </div>
        </div>
        )}

        {/* TAB 2: Description & Curriculum Overview */}
        {activeTab === 'content' && (
          <form onSubmit={handleSaveContent} className="space-y-6">
            <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-content-primary pb-2 border-b border-border-subtle">
                {isAr ? 'وصف الدورة الشامل' : 'Full Course Description'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'الوصف بالعربية' : 'Arabic Description'}
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={descAr}
                    onChange={(e) => setDescAr(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'الوصف بالإنجليزية' : 'English Description'}
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={descEn}
                    onChange={(e) => setDescEn(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary leading-relaxed"
                  />
                </div>
              </div>
            </div>

            <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-content-primary pb-2 border-b border-border-subtle">
                {isAr ? 'ملخص المنهاج التفصيلي (Detailed Curriculum)' : 'Detailed Curriculum Summary'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'ملخص المنهاج بالعربية' : 'Arabic Curriculum Overview'}
                  </label>
                  <textarea
                    rows={4}
                    value={curriculumSummaryAr}
                    onChange={(e) => setCurriculumSummaryAr(e.target.value)}
                    placeholder="مقدمة ومحاور المنهاج التفصيلي..."
                    className="w-full px-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'ملخص المنهاج بالإنجليزية' : 'English Curriculum Overview'}
                  </label>
                  <textarea
                    rows={4}
                    value={curriculumSummaryEn}
                    onChange={(e) => setCurriculumSummaryEn(e.target.value)}
                    placeholder="Curriculum syllabus overview..."
                    className="w-full px-3.5 py-2.5 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary leading-relaxed"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isUpdating}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-hover transition-colors shadow-xs disabled:opacity-50"
              >
                {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{isAr ? 'حفظ المحتوى' : 'Save Content'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: What You Will Master (Learning Outcomes) */}
        {activeTab === 'outcomes' && (
          <div className="space-y-6">
            <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <div>
                    <h2 className="text-base font-bold text-content-primary">
                      {isAr ? 'ما ستتقنه في هذا المنهاج' : 'What You Will Master in This Curriculum'}
                    </h2>
                    <p className="text-xs text-content-muted mt-0.5">
                      {isAr
                        ? 'يمكنك إظهار أو إخفاء هذا القسم للمستخدمين وتعديل عنوانه ومخرجاته لكل دورة.'
                        : 'Show or hide this section for learners and customize its heading and outcomes per course.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <label className="min-h-10 inline-flex items-center gap-2 cursor-pointer">
                    <span className={`text-xs font-bold ${outcomesEnabled ? 'text-emerald-400' : 'text-content-muted'}`}>
                      {outcomesEnabled ? (isAr ? 'القسم مفعّل' : 'Section Visible') : isAr ? 'القسم مخفي' : 'Section Hidden'}
                    </span>
                    <span className="relative inline-flex items-center">
                      <input
                        type="checkbox"
                        role="switch"
                        aria-checked={outcomesEnabled}
                        data-testid="toggle-course-outcomes"
                        checked={outcomesEnabled}
                        onChange={(e) => setOutcomesEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <span className="w-10 h-6 bg-surface-secondary rounded-full border border-border-subtle peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[3px] after:start-[3px] after:w-[18px] after:h-[18px] after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 rtl:peer-checked:after:-translate-x-4" />
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleAddOutcome}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-primary transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة مخرج' : 'Add Outcome'}</span>
                  </button>
                </div>
              </div>

              {outcomesEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2">
                  <input
                    type="text"
                    value={outcomesTitleAr}
                    onChange={(e) => setOutcomesTitleAr(e.target.value)}
                    placeholder={isAr ? 'عنوان القسم بالعربية (اختياري)' : 'Section Heading (AR — optional)'}
                    className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-xs text-content-primary"
                  />
                  <input
                    type="text"
                    value={outcomesTitleEn}
                    onChange={(e) => setOutcomesTitleEn(e.target.value)}
                    placeholder="Section Heading (EN — optional)"
                    className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-xs text-content-primary"
                  />
                  <input
                    type="text"
                    value={outcomesSubtitleAr}
                    onChange={(e) => setOutcomesSubtitleAr(e.target.value)}
                    placeholder={isAr ? 'وصف القسم الفرعي بالعربية (اختياري)' : 'Section Subtitle (AR — optional)'}
                    className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-xs text-content-primary"
                  />
                  <input
                    type="text"
                    value={outcomesSubtitleEn}
                    onChange={(e) => setOutcomesSubtitleEn(e.target.value)}
                    placeholder="Section Subtitle (EN — optional)"
                    className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-xs text-content-primary"
                  />
                </div>
              )}

              {outcomes.length === 0 ? (
                <div className="text-center py-8 px-4 border border-dashed border-border-subtle rounded-xl bg-surface-elevated/30 space-y-2">
                  <Sparkles className="w-8 h-8 text-content-muted mx-auto opacity-50" />
                  <p className="text-xs text-content-secondary font-medium">
                    {isAr ? 'لم تتم إضافة أي مخرجات تدريبية بعد.' : 'No learning outcomes added yet.'}
                  </p>
                  <p className="text-[11px] text-content-muted max-w-sm mx-auto">
                    {isAr
                      ? 'المخرجات التدريبية اختيارية ولكنها توضح المهارات المهنية والعملية المكتسبة للطلاب.'
                      : 'Learning outcomes are optional but highlight practical vocational skills for students.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleAddOutcome}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-bold transition-colors cursor-pointer mt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة مخرج تدريبي' : 'Add Learning Outcome'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {outcomes.map((outcome, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-surface-elevated/50 border border-border-subtle rounded-xl space-y-3 relative group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-primary">
                          {isAr ? `المخرج المهني #${idx + 1}` : `Learning Outcome #${idx + 1}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveOutcome(idx)}
                          className="text-content-muted hover:text-rose-400 transition-colors p-1 cursor-pointer"
                          title={isAr ? 'حذف هذا المخرج' : 'Remove outcome'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-content-muted mb-1">
                          {isAr ? 'العنوان بالعربية' : 'Arabic Title'}
                        </label>
                        <input
                          type="text"
                          value={outcome.title_ar}
                          onChange={(e) => handleOutcomeChange(idx, 'title_ar', e.target.value)}
                          className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary focus:outline-hidden focus:border-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-content-muted mb-1">
                          {isAr ? 'العنوان بالإنجليزية' : 'English Title'}
                        </label>
                        <input
                          type="text"
                          value={outcome.title_en}
                          onChange={(e) => handleOutcomeChange(idx, 'title_en', e.target.value)}
                          className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary focus:outline-hidden focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-content-muted mb-1">
                          {isAr ? 'الوصف بالعربية' : 'Arabic Description'}
                        </label>
                        <textarea
                          rows={2}
                          value={outcome.desc_ar}
                          onChange={(e) => handleOutcomeChange(idx, 'desc_ar', e.target.value)}
                          className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary focus:outline-hidden focus:border-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-content-muted mb-1">
                          {isAr ? 'الوصف بالإنجليزية' : 'English Description'}
                        </label>
                        <textarea
                          rows={2}
                          value={outcome.desc_en}
                          onChange={(e) => handleOutcomeChange(idx, 'desc_en', e.target.value)}
                          className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary focus:outline-hidden focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveOutcomes}
                disabled={isUpdating}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-hover transition-colors shadow-xs disabled:opacity-50"
              >
                {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{isAr ? 'حفظ مخرجات المنهاج' : 'Save Learning Outcomes'}</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: Course-Level Lesson Sections & Attachments */}
        {activeTab === 'sections' && (
          <CourseSectionsEditor
            isAr={isAr}
            initialSettings={course.section_settings}
            isSaving={isUpdating}
            onSave={handleSaveCourseSections}
            onNotifySuccess={showSuccess}
            onNotifyWarning={showWarning}
            onNotifyError={(err, fallback) => showError(err, undefined, fallback)}
          />
        )}

        {/* TAB 4: Modular Parts & Lessons */}
        {activeTab === 'parts' && (
          <div className="space-y-6">
            <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border-subtle">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-base font-bold text-content-primary flex items-center gap-2">
                      <Layers className="w-5 h-5 text-primary" />
                      <span>{isAr ? 'الأجزاء والدروس التدريبية' : 'Modular Course Parts & Lessons'}</span>
                    </h2>
                    {course.parts && course.parts.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-elevated border border-border-subtle text-content-secondary">
                        <span>{isAr ? `إجمالي الأجزاء: ${course.parts.length}` : `Total: ${course.parts.length}`}</span>
                        <span>•</span>
                        <span className="text-emerald-400 font-bold">
                          {isAr
                            ? `النشطة: ${course.parts.filter((p) => p.is_active).length}`
                            : `Active: ${course.parts.filter((p) => p.is_active).length}`}
                        </span>
                        {course.parts.filter((p) => !p.is_active).length > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-amber-400 font-bold">
                              {isAr
                                ? `المؤرشفة: ${course.parts.filter((p) => !p.is_active).length}`
                                : `Archived: ${course.parts.filter((p) => !p.is_active).length}`}
                            </span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-content-muted mt-0.5">
                    {isAr
                      ? 'يمكنك هنا إضافة الدروس، إدارة روابط الفيديو والصوت وملفات الـ PDF، وضبط نموذج الوصول (معاينة مجانية مقابل اشتراك).'
                      : 'Manage modular parts, video/audio/PDF resources, and configure Free Preview vs. Subscription Access.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddPart}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-colors shadow-xs shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة جزء تدريبي جديد' : 'Add New Part'}</span>
                </button>
              </div>

              {/* Parts List */}
              {(!course.parts || course.parts.length === 0) ? (
                <div className="p-12 text-center border-2 border-dashed border-border-subtle rounded-2xl space-y-3">
                  <Layers className="w-8 h-8 text-content-muted mx-auto" />
                  <p className="text-sm font-semibold text-content-secondary">
                    {isAr ? 'لا توجد أجزاء تدريبية في هذه الدورة حتى الآن.' : 'No training parts added yet.'}
                  </p>
                  <button
                    onClick={handleOpenAddPart}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة الجزء الأول الآن' : 'Add First Part Now'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {course.parts.map((part, index) => {
                    const isFirst = index === 0;
                    const isLast = index === course.parts!.length - 1;
                    const isArchived = !part.is_active;
                    const partTypes = Array.isArray(part.resource_types) ? part.resource_types : ['video', 'pdf'];
                    const isVideoOn = partTypes.includes('video');
                    const isAudioOn = partTypes.includes('audio');
                    const isPdfOn = partTypes.includes('pdf');

                    return (
                      <div
                        key={part.id}
                        className={`p-4 border rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                          isArchived
                            ? 'bg-amber-500/5 border-amber-500/30 opacity-90 hover:opacity-100'
                            : 'bg-surface-elevated/40 border-border-subtle hover:border-primary/30'
                        }`}
                      >
                        {/* Left Info */}
                        <div className="flex items-start gap-3.5 flex-1 min-w-0">
                          {/* Part order badge & buttons */}
                          <div className="flex flex-col items-center gap-1">
                            <span
                              className={`w-7 h-7 rounded-xl text-xs font-black flex items-center justify-center shrink-0 border ${
                                isArchived
                                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                  : 'bg-primary/10 border-primary/20 text-primary'
                              }`}
                            >
                              {part.part_number}
                            </span>
                            <div className="flex flex-col -space-y-1">
                              <button
                                disabled={isFirst || isReorderingParts}
                                onClick={() => handleMovePart(index, 'up')}
                                className="p-0.5 text-content-muted hover:text-primary disabled:opacity-20"
                                title={isAr ? 'تحريك للأعلى' : 'Move Up'}
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                disabled={isLast || isReorderingParts}
                                onClick={() => handleMovePart(index, 'down')}
                                className="p-0.5 text-content-muted hover:text-primary disabled:opacity-20"
                                title={isAr ? 'تحريك للأسفل' : 'Move Down'}
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              {/* Status badge: Archived vs Active */}
                              {isArchived ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                  <Archive className="w-3 h-3" />
                                  <span>{isAr ? 'معطل ومؤرشف' : 'Archived / Inactive'}</span>
                                </span>
                              ) : part.is_free ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  <PlayCircle className="w-3 h-3" />
                                  <span>{isAr ? 'معاينة مجانية' : 'Free Preview'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-navy/60 text-content-secondary border border-border-subtle">
                                  <Lock className="w-3 h-3 text-primary" />
                                  <span>{isAr ? 'يتطلب اشتراكاً' : 'Subscription Required'}</span>
                                </span>
                              )}

                              {!part.is_free && (
                                <>
                                  <span className="text-[11px] font-mono font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                                    <bdi dir="ltr">${((part.part_price_cents ?? 0) / 100).toFixed(2)}</bdi>
                                  </span>
                                  <span className="text-[11px] text-amber-400 font-semibold flex items-center gap-1">
                                    <Ticket className="w-3 h-3" />
                                    <span>
                                      {part.part_promotional_tickets} {isAr ? 'تذكرة' : 'ticket'}
                                    </span>
                                  </span>
                                </>
                              )}
                            </div>

                            <h3
                              className={`text-sm sm:text-base font-bold leading-snug ${
                                isArchived
                                  ? 'text-content-secondary line-through decoration-amber-500/40'
                                  : 'text-content-primary'
                              }`}
                            >
                              {isAr ? part.title_ar : part.title_en}
                            </h3>

                            {/* Media indicators */}
                            <div className="flex items-center gap-3 flex-wrap pt-1 text-xs">
                              {isVideoOn ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400">
                                  <Video className="w-3.5 h-3.5" />
                                  <span>
                                    {part.video_url
                                      ? part.video_orientation === 'portrait'
                                        ? isAr
                                          ? 'فيديو ريلز عمودي (9:16)'
                                          : 'Reel video (9:16)'
                                        : isAr
                                          ? 'فيديو أفقي مفعّل (16:9)'
                                          : 'Video active (16:9)'
                                      : isAr
                                        ? 'الفيديو الافتراضي'
                                        : 'Default video'}
                                  </span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-content-muted">
                                  <Video className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'الفيديو معطّل' : 'Video disabled'}</span>
                                </span>
                              )}

                              {isAudioOn && part.audio_url ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400">
                                  <Headphones className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'ملف صوتي متاح' : 'Audio active'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-content-muted">
                                  <Headphones className="w-3.5 h-3.5" />
                                  <span>
                                    {part.audio_url
                                      ? (isAr ? 'الصوت معطّل (الرابط محفوظ)' : 'Audio disabled (saved)')
                                      : (isAr ? 'بدون صوت' : 'No Audio')}
                                  </span>
                                </span>
                              )}

                              {isPdfOn && part.pdf_url ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400">
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'ملف PDF متاح' : 'PDF active'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-content-muted">
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>
                                    {part.pdf_url
                                      ? (isAr ? 'الـ PDF معطّل (الرابط محفوظ)' : 'PDF disabled (saved)')
                                      : (isAr ? 'بدون PDF' : 'No PDF')}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                          {isArchived ? (
                            <>
                              <button
                                onClick={() => handleRestorePart(part)}
                                disabled={isRestoringPart}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs font-bold text-emerald-400 transition-colors disabled:opacity-50"
                                title={isAr ? 'استعادة وتفعيل هذا الجزء' : 'Restore & Activate Part'}
                              >
                                {isRestoringPart ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <RotateCcw className="w-3.5 h-3.5" />
                                )}
                                <span>{isAr ? 'استعادة وتفعيل' : 'Restore'}</span>
                              </button>

                              <button
                                onClick={() => {
                                  setForceDeletePart(true);
                                  setPartToDelete(part);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-400 transition-colors"
                                title={isAr ? 'حذف نهائي من قاعدة البيانات' : 'Permanently Delete Part'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{isAr ? 'حذف نهائي' : 'Delete Permanently'}</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleOpenEditPart(part)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-primary transition-colors"
                              >
                                <Edit className="w-3.5 h-3.5" />
                                <span>{isAr ? 'تعديل والوسائط' : 'Edit & Media'}</span>
                              </button>

                              <button
                                onClick={() => {
                                  setForceDeletePart(false);
                                  setPartToDelete(part);
                                }}
                                className="p-1.5 rounded-xl bg-surface-elevated hover:bg-rose-500/10 border border-border-subtle text-content-muted hover:text-rose-400 transition-colors"
                                title={isAr ? 'حذف أو أرشفة الجزء' : 'Delete/Archive Part'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL: Add/Edit Part */}
        {isPartModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-surface-card border border-border-subtle rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
                  <Layers className="w-5 h-5 text-primary" />
                  <span>
                    {editingPart
                      ? isAr
                        ? `تعديل الجزء #${editingPart.part_number}`
                        : `Edit Part #${editingPart.part_number}`
                      : isAr
                      ? 'إضافة جزء تدريبي جديد'
                      : 'Add New Training Part'}
                  </span>
                </h3>
                <button
                  onClick={() => setIsPartModalOpen(false)}
                  className="text-content-muted hover:text-content-primary p-1 text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSavePart} className="space-y-4">
                {/* Titles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'عنوان الجزء (بالعربية) *' : 'Part Title (Arabic) *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={partTitleAr}
                      onChange={(e) => setPartTitleAr(e.target.value)}
                      placeholder="مثال: الجزء الأول: تشخيص عيوب الطلاء"
                      className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'عنوان الجزء (بالإنجليزية)' : 'Part Title (English)'}
                    </label>
                    <input
                      type="text"
                      value={partTitleEn}
                      onChange={(e) => setPartTitleEn(e.target.value)}
                      placeholder="e.g. Part 1: Paint Defect Diagnostics"
                      className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary focus:outline-hidden focus:border-primary"
                    />
                  </div>
                </div>

                {/* Access Model Switch (Part Timer Removed) */}
                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr ? 'نموذج الوصول (مجاني أم اشتراك)' : 'Access Control Model'}
                  </label>
                  <div className="flex items-center gap-3 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={partIsFree}
                        onChange={(e) => setPartIsFree(e.target.checked)}
                        className="w-4 h-4 rounded border-border-subtle accent-emerald-500 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-emerald-400">
                        {isAr ? 'معاينة مجانية للمتعلمين (Free Preview)' : 'Free Preview for all learners'}
                      </span>
                    </label>
                  </div>
                  <span className="text-[11px] text-content-muted mt-1 block">
                    {partIsFree
                      ? isAr
                        ? 'يمكن لأي مستخدم قراءة واستماع هذا الجزء داخل التطبيق بدون دفع.'
                        : 'Any user can stream and view this lesson inside the app without payment.'
                      : isAr
                        ? 'محمي ومتاح للطلاب المشتركين في الدورة أو للمؤثرين والمشرفين.'
                        : 'Requires active course enrollment, Influencer status, or Admin access.'}
                  </span>
                </div>

                {/* Single Part Purchase Options */}
                {!partIsFree && (
                  <div className="p-3 bg-surface-elevated/40 border border-border-subtle rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-content-muted mb-1">
                        {isAr ? 'سعر شراء هذا الجزء منفرداً ($) — تلقائي' : 'Single Part Price ($) — Auto-derived'}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        readOnly
                        value={partPriceDollars}
                        className="w-full px-3 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs font-bold text-content-secondary cursor-not-allowed"
                      />
                      <span className="text-[10px] text-content-muted mt-1 block">
                        {isAr
                          ? 'يُحتسب تلقائياً بالتساوي من سعر الاشتراك الكامل للدورة (بالدولار والسنتات).'
                          : 'Distributed automatically and evenly from the Full Bundle Price.'}
                      </span>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-content-muted mb-1">
                        {isAr ? 'تذاكر السحب الترويجية عند شراء الجزء' : 'Raffle Tickets upon part purchase'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={partTickets}
                        onChange={(e) => setPartTickets(e.target.value)}
                        className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs font-bold text-amber-400"
                      />
                    </div>
                  </div>
                )}

                {/* Contextual Tip: Media Management & Persistence */}
                <ContextualTip
                  tipId="course_part_media"
                  titleAr="إدارة وسائط الدرس وحفظ الروابط"
                  titleEn="Lesson Media & Link Preservation"
                  descAr="يمكنك تفعيل أو تعطيل الفيديو، الملخص الصوتي، أو ملف الـ PDF بشكل مستقل لكل جزء مع الحفاظ الكامل على جميع الروابط المحفوظة في قاعدة البيانات."
                  descEn="You can independently enable or disable Video, Audio, or PDF for each part while keeping all saved media URLs safely preserved in the database."
                />

                {/* Video Resource, Independent Toggle & Local Upload */}
                <div className="p-4 bg-surface-elevated/30 border border-border-subtle rounded-xl space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-content-primary">
                      <Video className="w-4 h-4 text-primary" />
                      <span>{isAr ? 'إدارة الفيديو والتشغيل المحمي' : 'Video Resource Management'}</span>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      {/* Per-Lesson Video Enable/Disable Toggle */}
                      <div className="flex items-center gap-2">
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            data-testid="part-video-toggle"
                            checked={partVideoEnabled}
                            onChange={(e) => setPartVideoEnabled(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-surface-elevated peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 border border-border-subtle"></div>
                        </label>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          partVideoEnabled
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}>
                          {partVideoEnabled
                            ? isAr ? 'الفيديو مفعّل' : 'Video Enabled'
                            : isAr ? 'الفيديو معطّل' : 'Video Disabled'}
                        </span>
                      </div>

                      {/* Local Video Upload Trigger */}
                      <div>
                        <input
                          ref={videoFileInputRef}
                          type="file"
                          accept="video/*,.mp4,.m4v,.webm,.mov,.mkv,.avi,.wmv,.flv,.ogv,.ogg,.3gp,.3g2,.mpeg,.mpg,.ts"
                          onChange={handleVideoFileSelect}
                          data-testid="part-video-file-input"
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => videoFileInputRef.current?.click()}
                          disabled={isUploadingVideo}
                          data-testid="part-video-upload-btn"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-primary transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isUploadingVideo ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{isAr ? 'جاري الرفع...' : 'Uploading...'}</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>{isAr ? 'رفع فيديو' : 'Upload video'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-content-muted">
                    {partVideoEnabled
                      ? isAr
                        ? 'سيتم عرض مشغل الفيديو المعتمد في مشغل الطلاب.'
                        : 'Authenticated video player will render in learner view.'
                      : isAr
                        ? 'تم تعطيل عرض الفيديو لهذا الدرس مع الحفاظ على الرابط المحفوظ في قاعدة البيانات.'
                        : 'Video playback is hidden for this lesson while keeping the saved video URL intact.'}
                  </p>

                  {partVideoUrl && (
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Video className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-xs font-bold text-emerald-300 truncate" dir="ltr">
                          {partVideoUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveVideo}
                        className="text-xs text-rose-400 hover:text-rose-300 font-bold shrink-0 px-2 py-0.5 rounded hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        {isAr ? 'إزالة' : 'Remove'}
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-content-muted mb-1">
                      {isAr ? 'رابط الفيديو (تلقائي عند الرفع أو رابط خارجي)' : 'Custom Video URL'}
                    </label>
                    <input
                      type="text"
                      value={partVideoUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPartVideoUrl(val);
                        const valRes = validateMediaUrlInput(val, isAr);
                        setPartVideoUrlError(valRes.error);
                      }}
                      placeholder={isAr ? 'https://... أو مسار التخزين /storage/' : 'https://... or /storage/ path'}
                      className={`w-full px-3 py-2 bg-surface-card border rounded-lg text-xs font-mono text-content-primary focus:outline-hidden transition-colors ${
                        partVideoUrlError ? 'border-rose-500 focus:border-rose-500' : 'border-border-subtle focus:border-primary'
                      }`}
                    />
                    {partVideoUrlError && (
                      <span className="text-[11px] text-rose-400 mt-1 block">
                        {partVideoUrlError}
                      </span>
                    )}
                    <span className="text-[10px] text-content-muted mt-1 block">
                      {isAr
                        ? 'الرابط يُحفظ دائماً حتى عند تعطيل الفيديو، ويمكن استعادته فوراً دون إعادة الإدخال.'
                        : 'URL is preserved even when video is disabled, and will be restored immediately when re-enabled.'}
                    </span>
                  </div>

                  {/* Video Orientation (16:9 vs Reel 9:16) & Cover Frame Picker */}
                  <VideoPosterPicker
                    isAr={isAr}
                    videoUrl={partVideoUrl}
                    previewVideoUrl={
                      editingPart && editingPart.video_url === partVideoUrl
                        ? editingPart.video_preview_url
                        : null
                    }
                    localVideoFile={partLocalVideoFile}
                    orientation={partVideoOrientation}
                    autoDetectedOrientation={partAutoOrientation}
                    posterUrl={partVideoPosterUrl}
                    onChangeOrientation={setPartVideoOrientation}
                    onChangePosterUrl={setPartVideoPosterUrl}
                    onNotifySuccess={showSuccess}
                    onNotifyWarning={showWarning}
                    onNotifyError={(err, fallback) => showError(err, undefined, fallback)}
                  />
                </div>

                {/* Audio Resource, Independent Toggle & Local Upload */}
                <div className="p-4 bg-surface-elevated/30 border border-border-subtle rounded-xl space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-content-primary">
                      <Headphones className="w-4 h-4 text-primary" />
                      <span>{isAr ? 'الملف الصوتي والشرح المسموع' : 'Audio Lesson & Commentary'}</span>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            data-testid="part-audio-toggle"
                            checked={partAudioEnabled}
                            onChange={(e) => setPartAudioEnabled(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-surface-elevated peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 border border-border-subtle"></div>
                        </label>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          partAudioEnabled
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}>
                          {partAudioEnabled
                            ? isAr ? 'الصوت مفعّل' : 'Audio Enabled'
                            : isAr ? 'الصوت معطّل' : 'Audio Disabled'}
                        </span>
                      </div>

                      <div>
                        <input
                          ref={audioFileInputRef}
                          type="file"
                          accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/webm,.mp3,.wav,.m4a,.aac,.ogg,.webm"
                          onChange={handleAudioFileSelect}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => audioFileInputRef.current?.click()}
                          disabled={isUploadingAudio}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-primary transition-colors disabled:opacity-50"
                        >
                          {isUploadingAudio ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{isAr ? 'جاري الرفع...' : 'Uploading...'}</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>{partAudioUrl ? (isAr ? 'استبدال الملف الصوتي' : 'Replace Audio') : (isAr ? 'رفع ملف صوتي' : 'Upload Audio')}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {partAudioUrl && (
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Headphones className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-xs font-bold text-emerald-300 truncate">
                          {partAudioTitleAr || partAudioTitleEn || (isAr ? 'ملف صوتي مرفق' : 'Attached Audio Track')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveAudio}
                        className="text-xs text-rose-400 hover:text-rose-300 font-bold shrink-0 px-2 py-0.5 rounded hover:bg-rose-500/10 transition-colors"
                      >
                        {isAr ? 'إزالة' : 'Remove'}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-content-muted mb-1">
                        {isAr ? 'عنوان الملف الصوتي (بالعربية)' : 'Audio Title (Arabic)'}
                      </label>
                      <input
                        type="text"
                        value={partAudioTitleAr}
                        onChange={(e) => setPartAudioTitleAr(e.target.value)}
                        placeholder={isAr ? 'الملخص الصوتي للدرس' : 'Audio Lesson Summary (AR)'}
                        className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-content-muted mb-1">
                        {isAr ? 'عنوان الملف الصوتي (بالإنجليزية)' : 'Audio Title (English)'}
                      </label>
                      <input
                        type="text"
                        value={partAudioTitleEn}
                        onChange={(e) => setPartAudioTitleEn(e.target.value)}
                        placeholder="Audio Lesson Summary"
                        className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-content-muted mb-1">
                      {isAr ? 'رابط الملف الصوتي (تلقائي عند الرفع أو مخصص)' : 'Audio File URL (Auto on upload or custom)'}
                    </label>
                    <input
                      type="text"
                      value={partAudioUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPartAudioUrl(val);
                        const valRes = validateMediaUrlInput(val, isAr);
                        setPartAudioUrlError(valRes.error);
                      }}
                      placeholder={isAr ? 'https://... أو مسار التخزين /storage/' : 'https://... or /storage/ path'}
                      className={`w-full px-3 py-2 bg-surface-card border rounded-lg text-xs font-mono text-content-primary focus:outline-hidden transition-colors ${
                        partAudioUrlError ? 'border-rose-500 focus:border-rose-500' : 'border-border-subtle focus:border-primary'
                      }`}
                    />
                    {partAudioUrlError && (
                      <span className="text-[11px] text-rose-400 mt-1 block">
                        {partAudioUrlError}
                      </span>
                    )}
                  </div>
                </div>

                {/* PDF Resource, Independent Toggle & Local Upload */}
                <div className="p-4 bg-surface-elevated/30 border border-border-subtle rounded-xl space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-content-primary">
                      <FileText className="w-4 h-4 text-emerald-400" />
                      <span>{isAr ? 'ملف الـ PDF المرفق للدرس' : 'PDF Study Guide / Syllabus'}</span>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            data-testid="part-pdf-toggle"
                            checked={partPdfEnabled}
                            onChange={(e) => setPartPdfEnabled(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-surface-elevated peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 border border-border-subtle"></div>
                        </label>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          partPdfEnabled
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}>
                          {partPdfEnabled
                            ? isAr ? 'الـ PDF مفعّل' : 'PDF Enabled'
                            : isAr ? 'الـ PDF معطّل' : 'PDF Disabled'}
                        </span>
                      </div>

                      {/* Local PDF Upload Trigger */}
                      <div>
                        <input
                          ref={pdfFileInputRef}
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={handlePdfFileSelect}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => pdfFileInputRef.current?.click()}
                          disabled={isUploadingPdf}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-primary transition-colors disabled:opacity-50"
                        >
                          {isUploadingPdf ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{isAr ? 'جاري الرفع...' : 'Uploading...'}</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>{partPdfUrl ? (isAr ? 'استبدال ملف PDF' : 'Replace PDF') : (isAr ? 'رفع ملف PDF' : 'Upload PDF')}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Attached PDF Banner if present */}
                  {partPdfUrl && (
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-xs font-bold text-emerald-300 truncate">
                          {partPdfTitleAr || partPdfTitleEn || (isAr ? 'مستند PDF مرفق' : 'Attached PDF Document')}
                        </span>
                        <a
                          href={partPdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-primary hover:underline shrink-0 flex items-center gap-0.5"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{isAr ? 'معاينة' : 'Preview'}</span>
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemovePdf}
                        className="text-xs text-rose-400 hover:text-rose-300 font-bold shrink-0 px-2 py-0.5 rounded hover:bg-rose-500/10 transition-colors"
                      >
                        {isAr ? 'إزالة' : 'Remove'}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-content-muted mb-1">
                        {isAr ? 'عنوان ملف الـ PDF (بالعربية)' : 'PDF Title (Arabic)'}
                      </label>
                      <input
                        type="text"
                        value={partPdfTitleAr}
                        onChange={(e) => setPartPdfTitleAr(e.target.value)}
                        placeholder="دليل تشخيص عيوب الطلاء.pdf"
                        className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-content-muted mb-1">
                        {isAr ? 'عنوان ملف الـ PDF (بالإنجليزية)' : 'PDF Title (English)'}
                      </label>
                      <input
                        type="text"
                        value={partPdfTitleEn}
                        onChange={(e) => setPartPdfTitleEn(e.target.value)}
                        placeholder="Defect_Diagnostics_Guide.pdf"
                        className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-content-muted mb-1">
                      {isAr ? 'رابط ملف الـ PDF (تلقائي عند الرفع أو مخصص)' : 'PDF Document URL (Auto on upload or custom)'}
                    </label>
                    <input
                      type="text"
                      value={partPdfUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPartPdfUrl(val);
                        const valRes = validateMediaUrlInput(val, isAr);
                        setPartPdfUrlError(valRes.error);
                      }}
                      placeholder={isAr ? 'https://... أو مسار التخزين /storage/' : 'https://... or /storage/ path'}
                      className={`w-full px-3 py-2 bg-surface-card border rounded-lg text-xs font-mono text-content-primary focus:outline-hidden transition-colors ${
                        partPdfUrlError ? 'border-rose-500 focus:border-rose-500' : 'border-border-subtle focus:border-primary'
                      }`}
                    />
                    {partPdfUrlError && (
                      <span className="text-[11px] text-rose-400 mt-1 block">
                        {partPdfUrlError}
                      </span>
                    )}
                  </div>
                </div>

                {/* Per-Part Lesson Sections Override (Summary / Examination List / Attached Files / Notes) */}
                <PartLessonSectionsOverride
                  isAr={isAr}
                  value={partLessonSections}
                  onChange={setPartLessonSections}
                  onNotifySuccess={showSuccess}
                  onNotifyWarning={showWarning}
                  onNotifyError={(err, fallback) => showError(err, undefined, fallback)}
                />

                {/* Modal Buttons */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setIsPartModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-secondary"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>

                  <button
                    type="submit"
                    disabled={isCreatingPart || isUpdatingPart}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-colors shadow-xs disabled:opacity-50"
                  >
                    {(isCreatingPart || isUpdatingPart) ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{isAr ? 'حفظ بيانات الجزء' : 'Save Part'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Course Confirm Dialog */}
        <ConfirmDialog
          isOpen={isDeleteCourseOpen}
          title={isAr ? 'حذف أو أرشفة الدورة التدريبية بالكامل' : 'Delete or Archive Entire Course'}
          description={
            isAr
              ? `هل أنت متأكد من رغبتك في حذف الدورة كاملة "${course.title_ar}"؟ إذا لم يكن هناك طلاب مشتركون أو طلبات سابقة، فسيتم حذف الدورة وجميع دروسها نهائياً من قاعدة البيانات. وإذا كان هناك طلاب مشتركون، فسيتم إلغاء تفعيلها وأرشفتها بأمان لحماية سجلات الطلاب.`
              : `Are you sure you want to delete the entire course "${course.title_en}"? If no student enrollments exist, this course and all its lessons will be permanently deleted. If students are enrolled, it will be safely deactivated and archived.`
          }
          confirmText={isAr ? 'تأكيد حذف الدورة كاملة' : 'Confirm Delete Course'}
          cancelText={isAr ? 'إلغاء' : 'Cancel'}
          isDestructive={true}
          isLoading={isDeleting}
          onConfirm={handleDeleteCourse}
          onClose={() => setIsDeleteCourseOpen(false)}
        />

        {/* Delete Part Confirm Dialog */}
        <ConfirmDialog
          isOpen={!!partToDelete}
          title={
            !partToDelete?.is_active || forceDeletePart
              ? isAr
                ? 'حذف الجزء التدريبي نهائياً من قاعدة البيانات'
                : 'Permanently Delete Training Part'
              : isAr
              ? 'حذف أو أرشفة الجزء التدريبي'
              : 'Delete or Archive Training Part'
          }
          description={
            !partToDelete?.is_active || forceDeletePart
              ? isAr
                ? `تنبيه: أنت على وشك حذف الجزء التدريبي "${partToDelete?.title_ar}" نهائياً من قاعدة البيانات. سيتم مسح هذا الجزء وجميع موارده، ولا يمكن التراجع عن هذا الإجراء.`
                : `Warning: You are about to permanently delete "${partToDelete?.title_en}" from the database. This part and all its resources will be removed and cannot be undone.`
              : isAr
              ? `هل تريد حذف الجزء التدريبي "${partToDelete?.title_ar}"؟ إذا لم يكن هناك طلاب مشتركون أو تقدم مسجل، فسيتم حذفه نهائياً من قاعدة البيانات. وإذا كان هناك طلاب مشتركون، فسيتم إلغاء تفعيله وأرشفته بأمان لحماية مسار الطلاب.`
              : `Are you sure you want to delete the training part "${partToDelete?.title_en}"? If no students are enrolled, it will be permanently deleted. If students are enrolled, it will be safely deactivated and archived.`
          }
          confirmText={
            !partToDelete?.is_active || forceDeletePart
              ? isAr
                ? 'تأكيد الحذف النهائي'
                : 'Confirm Permanent Deletion'
              : isAr
              ? 'تأكيد حذف / أرشفة الجزء'
              : 'Confirm Delete / Archive'
          }
          cancelText={isAr ? 'إلغاء' : 'Cancel'}
          isDestructive={true}
          isLoading={isDeletingPart}
          onConfirm={handleDeletePart}
          onClose={() => {
            setPartToDelete(null);
            setForceDeletePart(false);
          }}
        >
          {partToDelete?.is_active && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle cursor-pointer text-xs text-content-primary hover:border-primary/40 transition-colors mt-2">
              <input
                type="checkbox"
                checked={forceDeletePart}
                onChange={(e) => setForceDeletePart(e.target.checked)}
                className="rounded text-primary focus:ring-primary w-4 h-4 mt-0.5"
              />
              <div>
                <span className="font-bold text-rose-400 block">
                  {isAr ? 'فرض الحذف النهائي (تجاوز الأرشفة)' : 'Force Permanent Deletion (Skip Archive)'}
                </span>
                <p className="text-[11px] text-content-muted mt-0.5 leading-relaxed">
                  {isAr
                    ? 'مسح الجزء مباشرة وكلياً من قاعدة البيانات دون الاكتفاء بأرشفته وتعطيله.'
                    : 'Purge directly from database instead of soft deactivating and archiving.'}
                </p>
              </div>
            </label>
          )}
        </ConfirmDialog>
      </div>
    </AdminGuard>
  );
}

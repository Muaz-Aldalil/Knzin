'use client';

import React, { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { DeveloperAttribution } from '@/components/layout/DeveloperAttribution';
import { HowItWorksModal } from '@/components/layout/HowItWorksModal';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  ShieldCheck,
  Scale,
  FileText,
  MapPin,
  CheckCircle2,
  BookOpen,
  Trophy,
  Ticket,
  Users,
  Award,
  Sparkles,
} from 'lucide-react';

/* =========================================================================
   SOCIAL MEDIA ICONS (High-fidelity SVGs)
   ========================================================================= */
function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function LinkedInIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
    </svg>
  );
}

function YouTubeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function TikTokIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  );
}

/* =========================================================================
   MAIN FOOTER COMPONENT
   ========================================================================= */
export default function Footer() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('footer');
  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  // Modals state
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [activeLegalModal, setActiveLegalModal] = useState<'privacy' | 'terms' | 'sitemap' | 'legalShield' | null>(null);

  // Authoritative text from CMS with robust i18n fallback
  const copyrightText =
    (isAr ? siteShell?.footer_copyright_ar : siteShell?.footer_copyright_en) ||
    t('copyright');

  const disclaimerText =
    (isAr ? siteShell?.footer_disclaimer_ar : siteShell?.footer_disclaimer_en) ||
    t('disclaimer');

  // WhatsApp Support Trigger
  const handleContactClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const customUrl = siteShell?.whatsapp_url?.trim();
    const configuredUrl = customUrl && customUrl.length > 0 ? customUrl : process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_URL;
    if (configuredUrl) {
      const greeting = (isAr ? siteShell?.whatsapp_greeting_ar : siteShell?.whatsapp_greeting_en) || 'مرحباً، أود الاستفسار عن منصة كَنزين';
      const separator = configuredUrl.includes('?') ? '&' : '?';
      window.open(`${configuredUrl.trim()}${separator}text=${encodeURIComponent(greeting)}`, '_blank', 'noopener,noreferrer');
    } else {
      window.open('https://wa.me/9647800000000', '_blank', 'noopener,noreferrer');
    }
  };

  // Tickets Drawer Trigger
  const handleTicketsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('knzin:open-tickets-drawer'));
    }
  };

  return (
    <footer
      dir={isAr ? 'rtl' : 'ltr'}
      className="w-full bg-[#0b1e3a] dark:bg-[#070e1b] text-slate-300 border-t border-slate-700/60 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        {/* =========================================================================
            TOP SECTION: 4-COLUMN RICH GRID
            ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-12">
          
          {/* COLUMN 1: BRAND IDENTITY & PLATFORM ESSENCE (Takes 4 cols on desktop) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Logo & Brand Name */}
            <Link href="/" className="inline-flex items-center gap-2.5 group focus:outline-none">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-base shadow-sm group-hover:bg-primary-hover transition-colors">
                <span>{isAr ? 'ك' : 'K'}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-extrabold text-xl tracking-tight text-white group-hover:text-primary transition-colors">
                  {isAr ? 'كَنزين' : 'KNZIN'}
                </span>
                <span className="text-xs font-semibold text-accent tracking-wider uppercase">
                  {isAr ? 'KNZIN' : 'كَنزين'}
                </span>
              </div>
            </Link>

            {/* Tagline */}
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-semibold">
              {t('tagline')}
            </p>

            {/* Platform Description */}
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAr
                ? 'منصة تعليمية مهنية مرخصة في العراق تجمع بين التدريب العملي الموجه للعمل الحر، والجوائز الترويجية الشفافة بنزاهة رقمية معلنة وفق الأطر القانونية.'
                : 'Licensed vocational learning platform in Iraq combining high-impact practical freelance training with transparent, provably fair promotional awards.'}
            </p>

            {/* Key Trust Pillars */}
            <div className="pt-2 flex flex-col gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-[11px] font-medium">
                  {isAr ? 'ترخيص مهني متوافق مع قوانين حماية المستهلك' : 'Licensed under Iraqi Consumer Protection Laws'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Sparkles className="w-4 h-4 text-accent shrink-0" />
                <span className="text-[11px] font-medium">
                  {isAr ? 'سحوبات علنية مباشرة بنزاهة رقمية وإثبات بذور' : 'Transparent public draws with cryptographic proof'}
                </span>
              </div>
            </div>
          </div>

          {/* COLUMN 2: GET STARTED (ابدأ الآن) (Takes 3 cols on desktop) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-white font-bold text-sm tracking-wide border-b border-slate-700/50 pb-2">
              {t('colStartNow')}
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={handleContactClick}
                  className="text-slate-300 hover:text-accent transition-colors cursor-pointer text-start"
                >
                  {t('linkContact')}
                </button>
              </li>
              <li>
                <Link href="/courses" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkCourses')}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsHowItWorksOpen(true)}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer text-start"
                >
                  {t('linkHowItWorks')}
                </button>
              </li>
              <li>
                <Link href="/draws" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkDraws')}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleTicketsClick}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer text-start"
                >
                  {t('linkTickets')}
                </button>
              </li>
              <li>
                <Link href="/affiliate" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkAffiliate')}
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkFaq')}
                </Link>
              </li>
              <li>
                <Link href="/raffle" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkTransparency')}
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3: ABOUT KNZiN (نبذة عن كَنزين) (Takes 2 cols on desktop) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-white font-bold text-sm tracking-wide border-b border-slate-700/50 pb-2">
              {t('colAbout')}
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/#vision" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkAboutUs')}
                </Link>
              </li>
              <li>
                <Link href="/#vision" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkVision')}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveLegalModal('legalShield')}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer text-start"
                >
                  {t('linkLegalShield')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleContactClick}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer text-start"
                >
                  {t('linkHelp')}
                </button>
              </li>
              <li>
                <Link href="/affiliate#register" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkJoinPartners')}
                </Link>
              </li>
              <li>
                <Link href="/draws" className="text-slate-300 hover:text-white transition-colors block">
                  {t('linkNews')}
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4: SOCIAL MEDIA (روابط وسائل التواصل الاجتماعي) (Takes 3 cols on desktop) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-white font-bold text-sm tracking-wide border-b border-slate-700/50 pb-2">
              {t('colSocial')}
            </h3>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between group p-1.5 -mx-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
                >
                  <span className="text-slate-300 group-hover:text-white font-medium">Facebook</span>
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-white group-hover:bg-[#1877F2] transition-colors">
                    <FacebookIcon className="w-4 h-4" />
                  </div>
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between group p-1.5 -mx-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
                >
                  <span className="text-slate-300 group-hover:text-white font-medium">Instagram</span>
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-white group-hover:bg-gradient-to-tr group-hover:from-[#f09433] group-hover:via-[#dc2743] group-hover:to-[#bc1888] transition-colors">
                    <InstagramIcon className="w-4 h-4" />
                  </div>
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between group p-1.5 -mx-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
                >
                  <span className="text-slate-300 group-hover:text-white font-medium">LinkedIn</span>
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-white group-hover:bg-[#0A66C2] transition-colors">
                    <LinkedInIcon className="w-4 h-4" />
                  </div>
                </a>
              </li>
              <li>
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between group p-1.5 -mx-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
                >
                  <span className="text-slate-300 group-hover:text-white font-medium">YouTube</span>
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-white group-hover:bg-[#FF0000] transition-colors">
                    <YouTubeIcon className="w-4 h-4" />
                  </div>
                </a>
              </li>
              <li>
                <a
                  href="https://tiktok.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between group p-1.5 -mx-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
                >
                  <span className="text-slate-300 group-hover:text-white font-medium">TikTok</span>
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-white group-hover:bg-black group-hover:border group-hover:border-slate-600 transition-colors">
                    <TikTokIcon className="w-4 h-4" />
                  </div>
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* =========================================================================
            MIDDLE SECTION: DEVELOPER ATTRIBUTION (Required by Architecture)
            Enhanced with high-contrast text color for dark navy footer background
            ========================================================================= */}
        <div className="py-6 flex flex-col items-center justify-center border-t border-slate-700/40 dark:border-slate-800/60">
          <DeveloperAttribution
            logoSize={64}
            textColor="text-slate-100 dark:text-slate-100 hover:text-white"
            className="opacity-95 hover:opacity-100 transition-opacity"
          />
        </div>

        {/* =========================================================================
            BOTTOM BAR: LEGAL LINKS & COPYRIGHT
            ========================================================================= */}
        <div className="border-t border-slate-700/50 dark:border-slate-800 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          {/* Copyright & Regulatory Notice */}
          <div className="text-center md:text-start space-y-1">
            <p className="font-semibold text-slate-200">{copyrightText}</p>
            <p className="text-[11px] text-slate-400/90 max-w-2xl">{disclaimerText}</p>
          </div>

          {/* Legal Navigation Links */}
          <div className="flex items-center gap-3 shrink-0 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setActiveLegalModal('privacy')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t('privacyPolicy')}
            </button>
            <span className="text-slate-600">•</span>
            <button
              type="button"
              onClick={() => setActiveLegalModal('terms')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t('termsOfService')}
            </button>
            <span className="text-slate-600">•</span>
            <button
              type="button"
              onClick={() => setActiveLegalModal('sitemap')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t('siteMap')}
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          INTERACTIVE MODALS & DIALOGS
          ========================================================================= */}

      {/* 1. How It Works Modal */}
      <HowItWorksModal open={isHowItWorksOpen} onOpenChange={setIsHowItWorksOpen} />

      {/* 2. Legal & Sitemap Modals */}
      <Dialog open={activeLegalModal !== null} onOpenChange={(open) => !open && setActiveLegalModal(null)}>
        <DialogContent className="max-w-lg bg-surface text-content-primary">
          {activeLegalModal === 'privacy' && (
            <>
              <DialogHeader>
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center mb-1">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <DialogTitle className="text-base font-bold">{t('privacyPolicy')}</DialogTitle>
                <DialogDescription className="text-xs text-content-secondary">
                  {isAr ? 'معايير حماية وخصوصية بيانات المشتركين في كَنزين' : 'KNZiN Learner Data Privacy and Security Standards'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs text-content-secondary max-h-[60vh] overflow-y-auto pe-1 leading-relaxed">
                <p>
                  {isAr
                    ? 'تلتزم منصة كَنزين بأعلى معايير حماية الخصوصية الرقمية وسلامة البيانات وفق القوانين العراقية المنظمة للتجارة الرقمية وحماية المستهلك.'
                    : 'KNZiN is strictly committed to data privacy and digital safety in compliance with Iraqi consumer protection laws.'}
                </p>
                <div className="p-3 rounded-xl bg-surface-secondary space-y-1.5 border border-border-subtle">
                  <h4 className="font-bold text-content-primary">
                    {isAr ? '1. التحقق وحفظ الهوية' : '1. Identity & Verification'}
                  </h4>
                  <p>
                    {isAr
                      ? 'يتم التحقق من الحسابات عبر رمز التحقق المؤقت (OTP) إلى الهاتف العراقي أو تسجيل الدخول الآمن بحساب Google. لا نشارك أرقام الهواتف مع أي جهات خارجية.'
                      : 'Accounts are verified via mobile OTP or Google Identity. Phone numbers are strictly encrypted and never shared.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary space-y-1.5 border border-border-subtle">
                  <h4 className="font-bold text-content-primary">
                    {isAr ? '2. إعلانات الفائزين والبث المباشر' : '2. Live Stream & Public Draws'}
                  </h4>
                  <p>
                    {isAr
                      ? 'حفاظاً على خصوصية الفائزين، يتم إعلان كود المشترك الفريد والأرقام الأخيرة فقط من الهاتف، ولا يتم الكشف عن العنوان أو التفاصيل الحساسة إلا لممثلي التحقق القانوني.'
                      : 'During live public draws, only the unique learner code and masked phone digits are shown to safeguard winner privacy.'}
                  </p>
                </div>
              </div>
            </>
          )}

          {activeLegalModal === 'terms' && (
            <>
              <DialogHeader>
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-1">
                  <Scale className="w-5 h-5" />
                </div>
                <DialogTitle className="text-base font-bold">{t('termsOfService')}</DialogTitle>
                <DialogDescription className="text-xs text-content-secondary">
                  {isAr ? 'الشروط والأحكام المنظمة للبرامج التدريبية والسحوبات الترويجية' : 'Terms governing educational courses and promotional draws'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs text-content-secondary max-h-[60vh] overflow-y-auto pe-1 leading-relaxed">
                <div className="p-3 rounded-xl bg-surface-secondary space-y-1.5 border border-border-subtle">
                  <h4 className="font-bold text-content-primary">
                    {isAr ? 'طبيعة الخدمة والمنتج' : 'Nature of Service'}
                  </h4>
                  <p>
                    {isAr
                      ? 'كَنزين هي منصة لبيع دورات ومحتوى تدريبي مهني مرخص. تذاكر السحب المرفقة مع كل دورة هي هدية ترويجية مجانية بالكامل ومطابقة لتعليمات وزارة التجارة العراقية.'
                      : 'KNZiN sells licensed vocational training content. Draw tickets included with course purchases are 100% complimentary promotional gifts.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary space-y-1.5 border border-border-subtle">
                  <h4 className="font-bold text-content-primary">
                    {isAr ? 'الأسعار والمدفوعات' : 'Pricing & Payments'}
                  </h4>
                  <p>
                    {isAr
                      ? 'قيمة الجزء التدريبي 2$ (2,600 د.ع) أو 10$ (13,000 د.ع) للباقة الكاملة. تتم معالجة المدفوعات عبر بوابات الدفع الرسمية (زين كاش، آسيا حوالة).'
                      : 'Course parts are priced at $2 (2,600 IQD) or $10 (13,000 IQD) for the bundle, processed securely via authorized Iraqi gateways.'}
                  </p>
                </div>
              </div>
            </>
          )}

          {activeLegalModal === 'legalShield' && (
            <>
              <DialogHeader>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-1">
                  <Scale className="w-5 h-5" />
                </div>
                <DialogTitle className="text-base font-bold">{t('linkLegalShield')}</DialogTitle>
                <DialogDescription className="text-xs text-content-secondary">
                  {isAr ? 'الامتثال لقانون حماية المستهلك العراقي رقم (1) لسنة 2010' : 'Compliance with Iraqi Consumer Protection Law No. 1 (2010)'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs text-content-secondary leading-relaxed">
                <p className="bg-surface-secondary p-3.5 rounded-xl border border-border-subtle">
                  {isAr
                    ? '« منصة كَنزين مرخصة وفق القوانين العراقية. جميع تذاكر السحب هي هدايا ترويجية مجانية مرافقة لشراء الدورات والبرامج التعليمية ولا تباع بشكل منفصل بأي حال من الأحوال. »'
                    : '« KNZiN is fully licensed under Iraqi regulations. All draw tickets are complimentary promotional gifts awarded with educational course purchases and are never sold separately. »'}
                </p>
              </div>
            </>
          )}

          {activeLegalModal === 'sitemap' && (
            <>
              <DialogHeader>
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center mb-1">
                  <MapPin className="w-5 h-5" />
                </div>
                <DialogTitle className="text-base font-bold">{t('siteMap')}</DialogTitle>
                <DialogDescription className="text-xs text-content-secondary">
                  {isAr ? 'دليل سريع لجميع صفحات وأقسام منصة كَنزين' : 'Fast navigation index to all KNZiN platform sections'}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                <Link
                  href="/"
                  onClick={() => setActiveLegalModal(null)}
                  className="p-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle flex items-center gap-2 transition-colors font-medium"
                >
                  <BookOpen className="w-4 h-4 text-primary" />
                  <span>{isAr ? 'الرئيسية والدورات' : 'Home & Courses'}</span>
                </Link>
                <Link
                  href="/draws"
                  onClick={() => setActiveLegalModal(null)}
                  className="p-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle flex items-center gap-2 transition-colors font-medium"
                >
                  <Trophy className="w-4 h-4 text-accent" />
                  <span>{isAr ? 'ساحة السحوبات' : 'Raffle Arena'}</span>
                </Link>
                <Link
                  href="/tickets"
                  onClick={() => setActiveLegalModal(null)}
                  className="p-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle flex items-center gap-2 transition-colors font-medium"
                >
                  <Ticket className="w-4 h-4 text-emerald-500" />
                  <span>{isAr ? 'دفتر التذاكر' : 'Tickets Ledger'}</span>
                </Link>
                <Link
                  href="/affiliate"
                  onClick={() => setActiveLegalModal(null)}
                  className="p-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle flex items-center gap-2 transition-colors font-medium"
                >
                  <Users className="w-4 h-4 text-rose-500" />
                  <span>{isAr ? 'برنامج الشركاء' : 'Affiliate Hub'}</span>
                </Link>
              </div>
            </>
          )}

          <div className="pt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setActiveLegalModal(null)}
              className="px-4 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-bold transition-colors cursor-pointer"
            >
              {t('close')}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </footer>
  );
}

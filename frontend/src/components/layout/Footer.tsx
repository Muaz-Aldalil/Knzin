'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { DeveloperAttribution } from '@/components/layout/DeveloperAttribution';
import { HowItWorksModal } from '@/components/layout/HowItWorksModal';
import { KnzinTreasureIcon } from '@/components/ui/knzin-treasure-icon';
import { Sparkles } from 'lucide-react';
import { HairlineShieldIcon as ShieldCheck } from '@/components/ui/hairline-icons';
import { isBarePlaceholderSocialUrl, resolveSocialLinks } from '@/lib/social-links';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

/* =========================================================================
   MAIN FOOTER COMPONENT
   ========================================================================= */
export default function Footer() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('footer');
  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();

  // How It Works modal state
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);

  useEffect(() => {
    const checkHash = () => {
      if (typeof window !== 'undefined' && window.location.hash === '#how-it-works') {
        setIsHowItWorksOpen(true);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  // Authoritative text from CMS with robust i18n fallback
  const copyrightText =
    (isAr ? siteShell?.footer_copyright_ar : siteShell?.footer_copyright_en) ||
    t('copyright');

  const disclaimerText =
    (isAr ? siteShell?.footer_disclaimer_ar : siteShell?.footer_disclaimer_en) ||
    t('disclaimer');

  const socialLinks = resolveSocialLinks(siteShell).filter(
    (link) => !isBarePlaceholderSocialUrl(link.href)
  );

  return (
    <footer
      dir={isAr ? 'rtl' : 'ltr'}
      className="w-full bg-[#0b1e3a] dark:bg-black text-slate-300 border-t border-slate-700/60 dark:border-border-subtle transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 space-y-8">
        {/* =========================================================================
            TOP SECTION: KNZIN (1) & SOCIAL LINKS (2)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-8 border-b border-slate-700/50 dark:border-slate-800">
          {/* 1. KNZiN SECTION: BRAND IDENTITY & TRUST PILLARS */}
          <div
            data-testid="footer-section-knzin"
            className={`${socialLinks.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}
          >
            <Link href="/" className="inline-flex items-center gap-2.5 group focus:outline-none">
              <KnzinTreasureIcon variant="dark-surface" className="w-9 h-9 shrink-0" />
              <div className="flex items-baseline gap-2">
                <span className="font-extrabold text-xl tracking-tight text-white group-hover:text-primary transition-colors">
                  {isAr ? 'كنزين' : 'KNZiN'}
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-semibold max-w-xl">
              {t('tagline')}
            </p>

            <div className="pt-1 flex flex-col gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-[11px] font-medium">
                  {isAr ? 'متوافق مع معايير وقوانين حماية المستهلك' : 'Compliant with Consumer Protection Standards'}
                </span>
              </div>
              {/* Draws trust-blurb: hidden while draws section is deactivated */}
              {featureFlags.draws_section && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Sparkles className="w-4 h-4 text-accent shrink-0" />
                  <span className="text-[11px] font-medium">
                    {isAr ? 'سحوبات علنية مباشرة بنزاهة رقمية وإثبات بذور' : 'Transparent public draws with cryptographic proof'}
                  </span>
                </div>
              )}
            </div>

            {/* Legal & Contact Links inside Section 1 (Preserves 4-part footer sequence) */}
            <nav
              aria-label={isAr ? 'الروابط القانونية والتواصل' : 'Legal and Contact Links'}
              data-testid="footer-legal-links"
              className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold"
            >
              <Link
                href="/terms"
                data-testid="footer-link-terms"
                className="text-slate-300 hover:text-white transition-colors"
              >
                {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
              </Link>
              <Link
                href="/privacy"
                data-testid="footer-link-privacy"
                className="text-slate-300 hover:text-white transition-colors"
              >
                {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </Link>
              <Link
                href="/contact"
                data-testid="footer-link-contact"
                className="text-slate-300 hover:text-white transition-colors"
              >
                {isAr ? 'تواصل معنا' : 'Contact Us'}
              </Link>
            </nav>
          </div>

          {/* 2. SOCIAL MEDIA SECTION (روابط وسائل التواصل الاجتماعي) — hidden cleanly when all platforms are disabled */}
          {socialLinks.length > 0 && (
            <div
              data-testid="footer-section-social"
              className="lg:col-span-5 space-y-3"
            >
              <h3 className="text-white font-bold text-sm tracking-wide border-b border-slate-700/50 pb-2">
                {t('colSocial')}
              </h3>
              <ul className="space-y-2.5 text-xs">
                {socialLinks.map((social) => {
                  const SocialIcon = social.icon;
                  return (
                    <li key={social.id}>
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`footer-social-${social.id}`}
                        className="flex items-center justify-between group p-1.5 -mx-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
                      >
                        <span className="text-slate-300 group-hover:text-white font-medium">
                          {social.label}
                        </span>
                        <div
                          className={`w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-white transition-colors ${social.footerHoverClass}`}
                        >
                          <SocialIcon className="w-4 h-4" />
                        </div>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* =========================================================================
            3. COPYRIGHT SECTION
            ========================================================================= */}
        <div
          data-testid="footer-section-copyright"
          className="text-center space-y-1.5 text-xs text-slate-400"
        >
          <p className="font-semibold text-slate-200">{copyrightText}</p>
          {/* Feature 042: the draw-ticket disclaimer is a legal notice about the
              draw/ticket program — hidden while the draws section is deactivated
              (FR-012). The copyright line itself stays. */}
          {featureFlags.draws_section && (
            <p className="text-[11px] text-slate-400/90 max-w-2xl mx-auto">{disclaimerText}</p>
          )}
        </div>

        {/* =========================================================================
            4. COMPANY ATTRIBUTION SECTION (DigAge Solutions / ديجتال أيج)
            ========================================================================= */}
        <div
          data-testid="footer-section-company"
          className="pt-6 flex flex-col items-center justify-center border-t border-slate-700/40 dark:border-slate-800/60"
        >
          <DeveloperAttribution
            logoSize={44}
            textColor="text-slate-100 dark:text-slate-100 hover:text-white"
            className="opacity-95 hover:opacity-100 transition-opacity"
          />
        </div>
      </div>

      {/* How It Works Modal */}
      <HowItWorksModal open={isHowItWorksOpen} onOpenChange={setIsHowItWorksOpen} />
    </footer>
  );
}

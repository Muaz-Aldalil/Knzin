'use client';

import { useLocale } from 'next-intl';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

export const CANONICAL_LEGAL_SHIELD = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل";

/**
 * Feature 042 display variant: identical digital-goods consent without the
 * draw-ticket clause. Shown only while course-attached tickets are deactivated.
 * IMPORTANT: this is presentation-only — the order payload (useCheckout) always
 * submits CANONICAL_LEGAL_SHIELD, which the backend CreateOrderRequest validates
 * verbatim and stores as the legal declaration on every order.
 */
const DIGITAL_GOODS_LEGAL_SHIELD_AR = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي";

interface LegalShieldCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | null;
}

export default function LegalShieldCheckbox({
  checked,
  onChange,
  error,
}: LegalShieldCheckboxProps) {
  const locale = useLocale();
  // Feature 042: ticket clause hides from the displayed acknowledgment while
  // course-attached tickets are deactivated; the submitted text stays canonical.
  const featureFlags = useFeatureFlags();
  const showTicketClause = featureFlags.tickets_from_courses === true;

  return (
    <div className={`p-4 rounded-xl border transition-colors ${
      error
        ? 'border-danger/60 bg-surface-secondary'
        : checked
        ? 'border-primary/50 bg-surface-secondary'
        : 'border-border-subtle bg-surface-secondary/50'
    }`}>
      <label
        htmlFor="legal_terms_agreed"
        className="flex items-start gap-3 cursor-pointer select-none text-start"
      >
        <div className="flex items-center h-5 mt-0.5">
          <input
            id="legal_terms_agreed"
            name="legal_terms_agreed"
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            required
            aria-required="true"
            className="w-4 h-4 text-primary rounded border-border focus:ring-primary focus:ring-2 cursor-pointer"
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-content-primary mb-1">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
            <span>
              {locale === 'ar' ? 'إقرار قانوني صريح وإخلاء مسؤولية' : 'Explicit Legal Agreement & Statutory Disclaimer'}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-content-secondary font-medium">
            {locale === 'ar' ? (
              showTicketClause ? CANONICAL_LEGAL_SHIELD : DIGITAL_GOODS_LEGAL_SHIELD_AR
            ) : showTicketClause ? (
              <>
                <span>I agree to the Terms & Conditions and Privacy Policy, and acknowledge that I am purchasing educational digital content, and that any included promotional raffle ticket is a complimentary free gift that is non-refundable and non-exchangeable.</span>
                <span className="block mt-1 text-[11px] text-content-muted font-normal">
                  (Iraqi Legal Declaration: « {CANONICAL_LEGAL_SHIELD} »)
                </span>
              </>
            ) : (
              <span>I agree to the Terms & Conditions and Privacy Policy, and acknowledge that I am purchasing educational digital content.</span>
            )}
          </p>
        </div>
      </label>

      {error && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-danger">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

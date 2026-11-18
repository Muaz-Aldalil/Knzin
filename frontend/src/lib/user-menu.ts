/**
 * Normal-user account menu model, shared by the desktop avatar menu and the mobile sheet.
 *
 * Every href points at a route that already exists in the app:
 *  - /dashboard  -> Learning Hub
 *  - /affiliate  -> Affiliate Portal (the referral link card lives on this page)
 *  - /raffle     -> promotional raffle transparency
 * "Referral" deep-links to the existing referral card via a hash anchor, not a new route.
 */
import type { FeatureTogglesSectionContent } from '@/types/cms';

export type UserMenuItemId = 'learning-hub' | 'referral' | 'transparency' | 'affiliate';

export interface UserMenuItem {
  id: UserMenuItemId;
  href: string;
  labelAr: string;
  labelEn: string;
}

export const USER_MENU_ITEMS: UserMenuItem[] = [
  { id: 'learning-hub', href: '/dashboard', labelAr: 'لوحة تدريبي ودوراتي', labelEn: 'My Learning Hub' },
  { id: 'referral', href: '/affiliate#referral', labelAr: 'رابط الإحالة', labelEn: 'Referral' },
  { id: 'transparency', href: '/raffle', labelAr: 'الشفافية', labelEn: 'Transparency' },
  { id: 'affiliate', href: '/affiliate', labelAr: 'شركاء الـ 40% (بوابة المسوّقين)', labelEn: 'Affiliate Portal' },
];

/**
 * Filter account-menu entries by the learner feature visibility switchboard
 * (presentation-level; hidden-by-default). Draws-related items follow
 * `draws_section`; referral/affiliate items follow `referral`.
 */
export function filterUserMenuItems(
  items: UserMenuItem[],
  flags: Pick<FeatureTogglesSectionContent, 'draws_section' | 'referral'>
): UserMenuItem[] {
  return items.filter((item) => {
    if (item.id === 'transparency') return flags.draws_section;
    if (item.id === 'referral' || item.id === 'affiliate') return flags.referral;
    return true;
  });
}

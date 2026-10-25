'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import HeaderHUD from '@/components/layout/HeaderHUD';
import { ActivityTicker } from '@/components/layout/ActivityTicker';
import { FloatingWhatsAppButton } from '@/components/layout/FloatingWhatsAppButton';
import { HowItWorksBottomBar } from '@/components/layout/HowItWorksBottomBar';
import Footer from '@/components/layout/Footer';
import {
  captureReferralFromUrl,
  refreshReferralCookiePersistence,
} from '@/lib/referral-cookie';
import { restoreScrollAfterLocaleSwitch } from '@/i18n/routing';

interface SiteFrameProps {
  children: React.ReactNode;
}

export function SiteFrame({ children }: SiteFrameProps) {
  const pathname = usePathname();
  const isAdmin = pathname?.includes('/admin');
  const isAuth = pathname?.includes('/auth/login') || pathname?.includes('/auth/callback');

  useEffect(() => {
    captureReferralFromUrl();
    refreshReferralCookiePersistence();
    restoreScrollAfterLocaleSwitch();
  }, [pathname]);

  if (isAdmin) {
    return <div className="min-h-screen">{children}</div>;
  }

  const isHome = pathname === '/' || pathname === '/ar' || pathname === '/en';

  return (
    <>
      {!isAuth && <HeaderHUD />}
      {!isAuth && !isHome && <ActivityTicker />}
      <div className="flex-1 flex flex-col pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-12 overflow-x-clip">
        <main className={`flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 ${isHome ? 'pt-0 pb-8' : 'py-8'}`}>
          {children}
        </main>
        {!isAuth && <Footer />}
      </div>
      {!isAuth && <HowItWorksBottomBar />}
      {!isAuth && <FloatingWhatsAppButton />}
    </>
  );
}

'use client';

import React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Smartphone, Wallet, ShieldCheck, CheckCircle2, CreditCard } from 'lucide-react';

export type PaymentGatewayType = 'zaincash' | 'asiahawala' | 'stripe' | 'simulator';

interface PaymentGatewaySelectorProps {
  selectedGateway: PaymentGatewayType;
  onSelectGateway: (gateway: PaymentGatewayType) => void;
  amountIqd: number;
  amountUsdCents?: number;
  disabled?: boolean;
}

export default function PaymentGatewaySelector({
  selectedGateway,
  onSelectGateway,
  amountIqd,
  amountUsdCents = 200,
  disabled = false,
}: PaymentGatewaySelectorProps) {
  const t = useTranslations('payment');
  const locale = useLocale();
  const isRtl = locale === 'ar';

  const formattedUsd = `$${(amountUsdCents / 100).toFixed(2)}`;

  const isSimulatorAllowed = 
    process.env.NODE_ENV !== 'production' || 
    process.env.NEXT_PUBLIC_ENABLE_PAYMENT_SIMULATOR === 'true';

  const gateways = [
    {
      id: 'stripe' as PaymentGatewayType,
      title: t('stripe'),
      description: t('stripeDesc'),
      badge: isRtl ? 'بطاقات عالمية / Apple Pay' : 'Cards & Apple Pay',
      priceLabel: `${formattedUsd} USD`,
      iconColor: 'text-primary',
      icon: CreditCard,
    },
    {
      id: 'zaincash' as PaymentGatewayType,
      title: t('zaincash'),
      description: t('zaincashDesc'),
      badge: isRtl ? 'محفظة إلكترونية' : 'Digital Wallet',
      priceLabel: `${formattedUsd} USD`,
      iconColor: 'text-emerald-400',
      icon: Wallet,
    },
    {
      id: 'asiahawala' as PaymentGatewayType,
      title: t('asiahawala'),
      description: t('asiahawalaDesc'),
      badge: isRtl ? 'محفظة إلكترونية' : 'Mobile Wallet',
      priceLabel: `${formattedUsd} USD`,
      iconColor: 'text-indigo-400',
      icon: Smartphone,
    },
    ...(isSimulatorAllowed ? [
      {
        id: 'simulator' as PaymentGatewayType,
        title: t('simulator'),
        description: t('simulatorDesc'),
        badge: isRtl ? 'تجريبي' : 'Sandbox',
        priceLabel: `${formattedUsd} USD`,
        iconColor: 'text-amber-400',
        icon: ShieldCheck,
      },
    ] : []),
  ];

  return (
    <div className="space-y-3" role="radiogroup" aria-label={t('gatewaySelectorTitle')}>
      <div className="flex items-center justify-between">
        <label className="text-sm font-bold text-content-primary">
          {t('gatewaySelectorTitle')}
        </label>
        <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-emerald-400 font-mono tabular-nums">
          <bdi dir="ltr">{formattedUsd} USD</bdi>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {gateways.map((gw) => {
          const isSelected = selectedGateway === gw.id;
          const Icon = gw.icon;

          return (
            <div
              key={gw.id}
              role="radio"
              aria-checked={isSelected}
              tabIndex={disabled ? -1 : 0}
              onClick={() => !disabled && onSelectGateway(gw.id)}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !disabled) {
                  e.preventDefault();
                  onSelectGateway(gw.id);
                }
              }}
              className={`relative flex items-center p-3.5 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'border-primary bg-surface-secondary'
                  : 'border-border-subtle bg-surface hover:bg-surface-secondary/60'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className={`flex items-center justify-center w-9 h-9 rounded-lg bg-surface-secondary ${gw.iconColor} shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>

              <div className="mx-3 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-content-primary">
                    {gw.title}
                  </span>
                  {gw.badge && (
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-[10px] font-medium text-content-muted">
                      · {gw.badge}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <p className="text-xs text-content-secondary truncate">
                    {gw.description}
                  </p>
                  <span className="text-[11px] font-bold text-content-primary font-mono tabular-nums ms-2 shrink-0">
                    <bdi dir="ltr">{gw.priceLabel}</bdi>
                  </span>
                </div>
              </div>

              <div className="shrink-0 flex items-center justify-center">
                {isSelected ? (
                  <CheckCircle2 className="w-5 h-5 text-primary animate-in zoom-in-50 duration-150" />
                ) : (
                  <div className="w-5 h-5 rounded-full border border-border" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-content-muted text-center">
        {t('gatewaySelectorHelp')}
      </p>
    </div>
  );
}

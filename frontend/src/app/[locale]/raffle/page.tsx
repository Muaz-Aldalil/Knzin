import React from 'react';
import { setRequestLocale } from 'next-intl/server';
import { DrawsArena } from '@/components/draws/DrawsArena';

export default async function RafflePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="max-w-6xl mx-auto pb-16">
      <DrawsArena />
    </div>
  );
}

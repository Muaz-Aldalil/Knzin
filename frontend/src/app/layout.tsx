import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/seo';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'كنزين | منصة الدورات المهنية',
  description: 'منصة كنزين للتدريب المهني التطبيقي — دورات مهنية عملية بفيديو وملخصات صوتية وملفات PDF، متاحة للجميع من كل مكان.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

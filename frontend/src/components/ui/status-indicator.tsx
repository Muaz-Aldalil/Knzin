import React from 'react';
import { cn } from '@/lib/utils';
import { Play, CheckCircle2, CircleDashed, Lock } from 'lucide-react';

export type StatusType = 'now-playing' | 'completed' | 'in-progress' | 'locked';

export interface StatusIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  status: StatusType;
  label?: string;
  showIconOnly?: boolean;
}

const statusConfig: Record<
  StatusType,
  {
    icon: React.ReactNode;
    defaultLabelAr: string;
    containerClass: string;
    textClass: string;
  }
> = {
  'now-playing': {
    icon: <Play className="w-3.5 h-3.5 fill-current shrink-0" />,
    defaultLabelAr: 'قيد التشغيل الآن',
    containerClass: 'bg-surface-secondary text-primary',
    textClass: 'text-primary font-semibold',
  },
  completed: {
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />,
    defaultLabelAr: 'مكتمل بنجاح',
    containerClass: 'bg-surface-secondary text-success',
    textClass: 'text-success font-semibold',
  },
  'in-progress': {
    icon: <CircleDashed className="w-3.5 h-3.5 text-accent-hover dark:text-accent animate-spin-slow shrink-0" />,
    defaultLabelAr: 'قيد التعلم',
    containerClass: 'bg-surface-secondary text-amber-700 dark:text-accent',
    textClass: 'text-amber-700 dark:text-accent font-semibold',
  },
  locked: {
    icon: <Lock className="w-3.5 h-3.5 text-content-muted shrink-0" />,
    defaultLabelAr: 'مغلق (يتطلب الشراء)',
    containerClass: 'bg-surface-secondary text-content-muted',
    textClass: 'text-content-muted font-medium',
  },
};

export function StatusIndicator({
  status,
  label,
  showIconOnly = false,
  className,
  ...props
}: StatusIndicatorProps) {
  const config = statusConfig[status];
  const displayLabel = label || config.defaultLabelAr;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs select-none',
        config.containerClass,
        className
      )}
      {...props}
    >
      {config.icon}
      {!showIconOnly && <span className={config.textClass}>{displayLabel}</span>}
    </div>
  );
}

import React from 'react';
import { Card } from './Card';

interface SectionCardProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  description,
  children,
  badge,
  className = '',
}) => {
  return (
    <Card className={`flex flex-col justify-between p-8 ${className}`}>
      <div>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-sm font-black text-brand-text uppercase tracking-wider leading-snug truncate">
            {title}
          </h3>
          {badge && <div className="shrink-0">{badge}</div>}
        </div>

        {description && (
          <p className="text-xs text-brand-muted leading-normal mt-1">
            {description}
          </p>
        )}
      </div>

      <div className="mt-6 flex-1 flex flex-col justify-end">
        {children}
      </div>
    </Card>
  );
};
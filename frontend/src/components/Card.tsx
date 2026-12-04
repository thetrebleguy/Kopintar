import React from 'react';

interface CardProps {
  title: string;
  description?: string;
  stepBadge?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export const Card: React.FC<CardProps> = ({
  title,
  description,
  stepBadge,
  headerRight,
  children,
  className = '',
  compact = false,
}) => {
  return (
    <section
      className={`bg-[#FFFDF8] border-[1.5px] border-[#D6C7B2] rounded-2xl shadow-[0_6px_20px_-4px_rgba(44,36,30,0.08)] transition-shadow duration-200 ${
        compact ? 'p-4 sm:p-5' : 'p-6'
      } ${className}`}
    >
      <div
        className={`flex flex-wrap items-start justify-between gap-2 ${
          compact ? 'mb-3.5' : 'mb-5'
        }`}
      >
        <div className="space-y-0.5">
          {stepBadge && (
            <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4A7C59] bg-[#EDF5EF] border border-[#B7D6C0] px-2 py-0.5 rounded-full mb-1">
              {stepBadge}
            </span>
          )}
          <h2
            className={`font-serif font-semibold text-[#2C241E] leading-snug ${
              compact ? 'text-lg' : 'text-xl'
            }`}
          >
            {title}
          </h2>
          {description && (
            <p className="text-xs text-[#6B5B4E] leading-relaxed">
              {description}
            </p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
};

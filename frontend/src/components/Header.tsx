import React from 'react';
import type { HealthStatus } from '../types';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  health?: HealthStatus;
  healthLoading?: boolean;
  onRefreshHealth?: () => void;
  maxWidthClass?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'Kopintar',
  subtitle = 'Sunlit Study Cafe',
  health,
  healthLoading = false,
  onRefreshHealth,
  maxWidthClass = 'max-w-5xl',
}) => {
  const isConnected = health?.status === 'ok';

  return (
    <header className="shrink-0 bg-[#FFFDF8]/90 backdrop-blur-md border-b-[1.5px] border-[#D6C7B2]">
      <div
        className={`${maxWidthClass} mx-auto px-5 py-2.5 flex items-center justify-between gap-4 transition-[max-width] duration-300`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl bg-[#EDF5EF] border border-[#B7D6C0] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M11 8C11 5.5 13.2 3.5 16 3.5C15.8 6.2 13.8 8 11 8Z"
                fill="#4A7C59"
              />
              <path
                d="M5 10.5H16.5V15C16.5 17.8 14.3 20 11.5 20H10C7.2 20 5 17.8 5 15V10.5Z"
                fill="#FFFDF8"
                stroke="#2C241E"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M16.5 12H18.2C19.5 12 20.5 13 20.5 14.2C20.5 15.4 19.5 16.5 18.2 16.5H16.5"
                stroke="#2C241E"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M7.5 14H14"
                stroke="#D97736"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#2C241E] leading-none">
              {title}
            </h1>
            <span className="hidden sm:inline text-xs text-[#6B5B4E]">
              {subtitle}
            </span>
          </div>
        </div>

        {health && (
          <button
            type="button"
            onClick={onRefreshHealth}
            disabled={healthLoading}
            title={health.message}
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer disabled:opacity-60 ${
              healthLoading
                ? 'bg-[#FCF4E8] border-[#E8CFA8] text-[#B46528]'
                : isConnected
                ? 'bg-[#EDF5EF] border-[#B7D6C0] text-[#4A7C59] hover:bg-[#E2EFE5]'
                : 'bg-[#FDF0EF] border-[#EBC2BF] text-[#C85A53] hover:bg-[#F9E3E1]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                healthLoading
                  ? 'bg-[#D97736] animate-pulse'
                  : isConnected
                  ? 'bg-[#4A7C59]'
                  : 'bg-[#C85A53]'
              }`}
            />
            <span>
              {healthLoading
                ? 'Checking kitchen...'
                : isConnected
                ? 'Cafe API Ready'
                : 'Local Preview'}
            </span>
          </button>
        )}
      </div>
    </header>
  );
};

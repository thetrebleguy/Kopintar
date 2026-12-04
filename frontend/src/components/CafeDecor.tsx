import React from 'react';

export const BotanicalDivider: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  return (
    <div
      className={`flex items-center justify-center gap-3 select-none ${className}`}
      aria-hidden="true"
    >
      <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#D6C7B2] to-[#D6C7B2]" />
      <svg
        width="36"
        height="18"
        viewBox="0 0 36 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-[#4A7C59] shrink-0 opacity-85"
      >
        <path
          d="M18 14C18 9 13 4.5 5 5.5C6.5 11.5 12 14.5 18 14Z"
          fill="#EDF5EF"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 14C18 9 23 4.5 31 5.5C29.5 11.5 24 14.5 18 14Z"
          fill="#EDF5EF"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 14V17"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </svg>
      <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#D6C7B2] to-[#D6C7B2]" />
    </div>
  );
};

export const CoffeeSteamBadge: React.FC<{
  active: boolean;
  label?: string;
}> = ({ active, label = 'Caffeine Boost Active' }) => {
  if (!active) return null;

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FCF4E8] border border-[#E8CFA8] text-[#B46528] text-xs font-medium">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 overflow-visible"
        aria-hidden="true"
      >
        {/* Animated rising steam wisps */}
        <path
          d="M8.5 9C8.5 7.7 9.4 7.2 9.4 6C9.4 5.2 8.9 4.7 8.5 4.2"
          stroke="#D97736"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="animate-steam-1"
        />
        <path
          d="M12 8.5C12 7.1 12.9 6.6 12.9 5.3C12.9 4.5 12.4 3.9 12 3.4"
          stroke="#B46528"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="animate-steam-2"
        />
        <path
          d="M15.5 9C15.5 7.8 16.3 7.2 16.3 6.1C16.3 5.4 15.9 4.9 15.5 4.4"
          stroke="#D97736"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="animate-steam-3"
        />
        {/* Warm ceramic cup */}
        <path
          d="M5.5 11.5H16.5V15.5C16.5 18 14.5 20 12 20H10C7.5 20 5.5 18 5.5 15.5V11.5Z"
          fill="#FFFDF8"
          stroke="#B46528"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 12.5H18C19.1 12.5 20 13.4 20 14.5C20 15.6 19.1 16.5 18 16.5H16.5"
          stroke="#B46528"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span>{label}</span>
    </div>
  );
};

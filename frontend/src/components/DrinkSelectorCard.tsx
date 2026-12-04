import React from 'react';
import { Card } from './Card';
import { CoffeeSteamBadge } from './CafeDecor';
import { DRINK_MENU } from '../data/drinks';
import type { DrinkId } from '../types';

interface DrinkSelectorCardProps {
  selectedDrinkId: DrinkId;
  onSelectDrink: (drinkId: DrinkId) => void;
}

const DrinkIcon: React.FC<{ id: DrinkId; active: boolean }> = ({
  id,
  active,
}) => {
  const stroke = active ? '#B46528' : '#6B5B4E';
  const leafStroke = active ? '#4A7C59' : '#6B5B4E';

  if (id === 'infused_water') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M7 5H17L15.8 19.2C15.7 20.2 14.9 21 13.8 21H10.2C9.1 21 8.3 20.2 8.2 19.2L7 5Z"
          stroke={leafStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M7.6 11.5C9.4 10.6 10.9 12.2 12.5 11.5C14 10.8 15.2 11.4 16.4 11.8"
          stroke="#3B6E8C"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === 'matcha_latte' || id === 'chamomile_tea' || id === 'hojicha_tea') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M5 10.5H16.5V14.8C16.5 17.7 14.2 20 11.3 20H10.2C7.3 20 5 17.7 5 14.8V10.5Z"
          stroke={id === 'chamomile_tea' ? leafStroke : stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 12H18C19.2 12 20 12.9 20 14C20 15.1 19.2 16 18 16H16.5"
          stroke={id === 'chamomile_tea' ? leafStroke : stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M9 8.2C9.4 6.2 11.1 5 13 5C12.7 7 11.1 8.2 9 8.2Z"
          fill="#EDF5EF"
          stroke={leafStroke}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (id === 'none') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="5.5"
          y="4.5"
          width="13"
          height="15"
          rx="2.5"
          stroke={leafStroke}
          strokeWidth="1.5"
        />
        <path
          d="M9 9.5H15M9 13H13.5"
          stroke={leafStroke}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5 10.5H16.5V15C16.5 17.8 14.3 20 11.5 20H10C7.2 20 5 17.8 5 15V10.5Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 12H18.2C19.3 12 20.2 12.9 20.2 14C20.2 15.1 19.3 16 18.2 16H16.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M9 7.5C9 6.5 9.8 6.2 9.8 5.2M12.5 7.5C12.5 6.5 13.3 6.2 13.3 5.2"
        stroke="#D97736"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const DrinkSelectorCard: React.FC<DrinkSelectorCardProps> = ({
  selectedDrinkId,
  onSelectDrink,
}) => {
  const selectedDrink =
    DRINK_MENU.find((d) => d.id === selectedDrinkId) ?? DRINK_MENU[0];

  return (
    <Card
      compact
      stepBadge="03 · Cafe Menu"
      title="Drink of choice"
      headerRight={
        <CoffeeSteamBadge
          active={selectedDrink.hasCaffeine}
          label={`~${selectedDrink.caffeineMg} mg caffeine`}
        />
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {DRINK_MENU.map((drink) => {
          const isSelected = drink.id === selectedDrinkId;
          const selectedStyles = drink.hasCaffeine
            ? 'bg-[#FCF4E8] border-[#E8CFA8] shadow-xs'
            : 'bg-[#EDF5EF] border-[#B7D6C0] shadow-xs';

          return (
            <button
              key={drink.id}
              type="button"
              onClick={() => onSelectDrink(drink.id)}
              aria-pressed={isSelected}
              title={drink.moodNote}
              className={`text-left p-2.5 rounded-xl border-[1.5px] transition-all duration-150 cursor-pointer flex flex-col gap-1.5 ${
                isSelected
                  ? selectedStyles
                  : 'bg-[#F9F5EB]/65 border-[#D6C7B2]/85 hover:bg-[#FFFDF8] hover:border-[#D6C7B2]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? drink.hasCaffeine
                        ? 'bg-[#FFFDF8] border-[#E8CFA8]'
                        : 'bg-[#FFFDF8] border-[#B7D6C0]'
                      : 'bg-[#FFFDF8] border-[#D6C7B2]/80'
                  }`}
                >
                  <DrinkIcon id={drink.id} active={isSelected} />
                </div>
                <span
                  className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full border ${
                    drink.hasCaffeine
                      ? 'bg-[#FCF4E8] border-[#E8CFA8] text-[#B46528]'
                      : 'bg-[#EDF5EF] border-[#B7D6C0] text-[#4A7C59]'
                  }`}
                >
                  {drink.hasCaffeine ? `${drink.caffeineMg}mg` : '0mg'}
                </span>
              </div>

              <div className="min-w-0">
                <p className="font-serif text-xs sm:text-[13px] font-semibold text-[#2C241E] leading-tight truncate">
                  {drink.name}
                </p>
                <p className="text-[10px] text-[#6B5B4E] mt-0.5 truncate">
                  {drink.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
};

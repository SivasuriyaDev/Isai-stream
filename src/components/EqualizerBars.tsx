import React from 'react';

interface EqualizerBarsProps {
  active?: boolean;
}

export const EqualizerBars: React.FC<EqualizerBarsProps> = ({ active = true }) => {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-end gap-[2px] h-3.5 w-3.5 shrink-0"
    >
      <span
        className={`w-[3px] h-full rounded-[1px] bg-[#1DB954] ${
          active ? 'eq-bar-1' : 'scale-y-50'
        }`}
      />
      <span
        className={`w-[3px] h-full rounded-[1px] bg-[#1DB954] ${
          active ? 'eq-bar-2' : 'scale-y-75'
        }`}
      />
      <span
        className={`w-[3px] h-full rounded-[1px] bg-[#1DB954] ${
          active ? 'eq-bar-3' : 'scale-y-40'
        }`}
      />
    </span>
  );
};

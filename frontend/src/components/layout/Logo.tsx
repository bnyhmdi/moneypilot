import React from 'react';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ className = '', iconOnly = false, size }) => {
  const defaultSize = iconOnly ? 36 : 140;
  const s = size || defaultSize;

  if (iconOnly) {
    return (
      <div 
        className={`relative overflow-hidden rounded-full flex items-center justify-center ${className}`}
        style={{
          width: `${s}px`,
          height: `${s}px`,
        }}
      >
        <img
          src="/logo-moneypilot.png"
          alt="MoneyPilot Icon"
          className="w-full h-full object-cover scale-[1.7] -translate-y-[17%] select-none pointer-events-none"
          style={{
            filter: 'contrast(1.05) saturate(1.05)',
          }}
        />
      </div>
    );
  }

  // Teks lengkap dari logo bawaan asli (tanpa teks buatan kita)
  return (
    <div 
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{
        width: `${s}px`,
        height: `${s}px`,
      }}
    >
      <img
        src="/logo-moneypilot.png"
        alt="MoneyPilot Logo"
        className="w-full h-full object-contain select-none pointer-events-none"
        style={{
          filter: 'contrast(1.05) saturate(1.05)',
        }}
      />
    </div>
  );
};

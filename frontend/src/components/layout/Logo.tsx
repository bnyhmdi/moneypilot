import React from 'react';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ className = '', iconOnly = false, size }) => {
  if (iconOnly) {
    return (
      <svg
        viewBox="0 0 320 320"
        width={size || '100%'}
        height={size || '100%'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        {/* Circle/Arch enclosing the helm */}
        <path d="M 50,170 A 110,110 0 0,1 270,155" stroke="#C5A059" strokeWidth="3.5" strokeLinecap="round" />
        
        {/* Wave underneath */}
        <path d="M 45,225 C 105,170 195,245 275,175" stroke="#C5A059" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M 55,235 C 110,185 200,255 265,190" stroke="#C5A059" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" />

        {/* Ship Helm */}
        <circle cx="160" cy="160" r="42" stroke="#C5A059" strokeWidth="4.5" />
        <circle cx="160" cy="160" r="13" stroke="#C5A059" strokeWidth="3.5" fill="#FFFFFF" />
        <circle cx="160" cy="160" r="5" fill="#C5A059" />
        
        {/* Spokes (8 directions) */}
        {/* Up */}
        <line x1="160" y1="147" x2="160" y2="92" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="160" cy="92" r="4.5" fill="#C5A059" />
        {/* Down */}
        <line x1="160" y1="173" x2="160" y2="208" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="160" cy="208" r="4.5" fill="#C5A059" />
        {/* Left */}
        <line x1="147" y1="160" x2="92" y2="160" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="92" cy="160" r="4.5" fill="#C5A059" />
        {/* Right */}
        <line x1="173" y1="160" x2="228" y2="160" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="228" cy="160" r="4.5" fill="#C5A059" />
        {/* Diagonals */}
        <line x1="151" y1="151" x2="112" y2="112" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="112" cy="112" r="4.5" fill="#C5A059" />
        
        <line x1="169" y1="151" x2="208" y2="112" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="208" cy="112" r="4.5" fill="#C5A059" />
        
        <line x1="151" y1="169" x2="112" y2="208" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="112" cy="208" r="4.5" fill="#C5A059" />
        
        <line x1="169" y1="169" x2="208" y2="208" stroke="#C5A059" strokeWidth="6" strokeLinecap="round" />
        <circle cx="208" cy="208" r="4.5" fill="#C5A059" />

        {/* Paper Airplane */}
        <path d="M 275,175 L 305,148 L 282,161 L 275,175 Z" fill="#C5A059" stroke="#C5A059" strokeWidth="0.8" />
        <path d="M 282,161 L 305,148 L 292,166 L 282,161 Z" fill="#B89047" stroke="#C5A059" strokeWidth="0.8" />
        <line x1="282" y1="161" x2="305" y2="148" stroke="#9E7933" strokeWidth="0.8" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 500 500"
      width={size || '100%'}
      height={size || '100%'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Circle/Arch enclosing the helm */}
      <path d="M 120,220 A 130,130 0 0,1 368,206" stroke="#C5A059" strokeWidth="4.5" strokeLinecap="round" />
      
      {/* Wave underneath */}
      <path d="M 115,280 C 180,220 280,300 370,225" stroke="#C5A059" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <path d="M 125,290 C 185,235 285,310 360,240" stroke="#C5A059" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6" />

      {/* Ship Helm (Kemudi) */}
      <circle cx="240" cy="210" r="50" stroke="#C5A059" strokeWidth="5.5" />
      <circle cx="240" cy="210" r="15" stroke="#C5A059" strokeWidth="4" fill="#FFFFFF" />
      <circle cx="240" cy="210" r="6" fill="#C5A059" />
      
      {/* Spokes (8 directions) */}
      <line x1="240" y1="195" x2="240" y2="135" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="240" cy="135" r="5" fill="#C5A059" />
      
      <line x1="240" y1="225" x2="240" y2="285" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="240" cy="285" r="5" fill="#C5A059" />
      
      <line x1="225" y1="210" x2="165" y2="210" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="165" cy="210" r="5" fill="#C5A059" />
      
      <line x1="255" y1="210" x2="315" y2="210" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="315" cy="210" r="5" fill="#C5A059" />
      
      <line x1="230" y1="200" x2="187" y2="157" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="187" cy="157" r="5" fill="#C5A059" />
      
      <line x1="250" y1="200" x2="293" y2="157" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="293" cy="157" r="5" fill="#C5A059" />
      
      <line x1="230" y1="220" x2="187" y2="263" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="187" cy="263" r="5" fill="#C5A059" />
      
      <line x1="250" y1="220" x2="293" y2="263" stroke="#C5A059" strokeWidth="7" strokeLinecap="round" />
      <circle cx="293" cy="263" r="5" fill="#C5A059" />

      {/* Paper Airplane */}
      <path d="M 370,225 L 405,195 L 378,210 L 370,225 Z" fill="#C5A059" stroke="#C5A059" strokeWidth="1" />
      <path d="M 378,210 L 405,195 L 390,215 L 378,210 Z" fill="#B89047" stroke="#C5A059" strokeWidth="1" />
      <line x1="378" y1="210" x2="405" y2="195" stroke="#9E7933" strokeWidth="1" />

      {/* Elegant serif Wordmark "money pilot" */}
      <text
        x="240"
        y="345"
        fontFamily="'Playfair Display', 'Didot', 'Georgia', serif"
        fontSize="54"
        fill="#C5A059"
        fontWeight="400"
        textAnchor="middle"
        letterSpacing="0.5"
      >
        money pilot
      </text>

      {/* Elegant Divider Star */}
      <line x1="160" y1="375" x2="220" y2="375" stroke="#C5A059" strokeWidth="1" opacity="0.4" />
      <path
        d="M 240,369 L 242,374 L 247,374 L 243,377 L 245,382 L 240,379 L 235,382 L 237,377 L 233,374 L 238,374 Z"
        fill="#C5A059"
      />
      <line x1="260" y1="375" x2="320" y2="375" stroke="#C5A059" strokeWidth="1" opacity="0.4" />

      {/* Tagline */}
      <text
        x="240"
        y="410"
        fontFamily="'Inter', sans-serif"
        fontSize="11"
        fontWeight="700"
        fill="#6B6455"
        textAnchor="middle"
        letterSpacing="3.5"
      >
        ARAHKAN KEUANGAN, CAPAI TUJUAN
      </text>
    </svg>
  );
};

import React from 'react';

interface SyndicateLogoProps {
  className?: string;
}

/**
 * Official-style emblem for the Egyptian Engineers Syndicate (نقابة المهندسين المصرية):
 * Engineering gear ring, drafting compass, pyramid/triangle motif in navy, emerald, and gold.
 */
export const SyndicateLogo: React.FC<SyndicateLogoProps> = ({ className = 'w-12 h-12' }) => {
  const teeth = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <svg
      viewBox="0 0 120 120"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="شعار نقابة المهندسين المصرية"
    >
      <defs>
        <linearGradient id="eesGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5C451" />
          <stop offset="50%" stopColor="#D9A026" />
          <stop offset="100%" stopColor="#B67E12" />
        </linearGradient>
        <linearGradient id="eesNavy" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#13335E" />
          <stop offset="100%" stopColor="#071529" />
        </linearGradient>
      </defs>

      {/* Outer Shield / Coin Base */}
      <circle cx="60" cy="60" r="57" fill="url(#eesNavy)" stroke="url(#eesGold)" strokeWidth="3" />

      {/* Engineering Gear Teeth */}
      <g fill="url(#eesGold)">
        {teeth.map((deg) => (
          <rect
            key={deg}
            x="55"
            y="8"
            width="10"
            height="10"
            rx="2"
            transform={`rotate(${deg} 60 60)`}
          />
        ))}
      </g>

      {/* Gear Ring */}
      <circle cx="60" cy="60" r="42" fill="none" stroke="url(#eesGold)" strokeWidth="6" />
      <circle cx="60" cy="60" r="35" fill="#0B1F3A" stroke="#046A38" strokeWidth="2.5" />

      {/* Emerald Subtle Inner Accent */}
      <circle cx="60" cy="60" r="32" fill="#046A38" fillOpacity="0.22" />

      {/* Pyramid / Drafting Set-Square Base */}
      <polygon
        points="60,34 84,78 36,78"
        fill="none"
        stroke="url(#eesGold)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Engineering Compass (فرجار) */}
      <circle cx="60" cy="31" r="4.5" fill="url(#eesGold)" />
      <line x1="60" y1="35" x2="43" y2="83" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <line x1="60" y1="35" x2="77" y2="83" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <line x1="47" y1="67" x2="73" y2="67" stroke="url(#eesGold)" strokeWidth="2.5" strokeLinecap="round" />

      {/* Bottom Ribbon / Base */}
      <rect x="33" y="85" width="54" height="11" rx="5.5" fill="#046A38" stroke="url(#eesGold)" strokeWidth="1.2" />
      <text
        x="60"
        y="93"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="7"
        fontWeight="bold"
        fontFamily="Cairo, sans-serif"
      >
        نقابة المهندسين
      </text>
    </svg>
  );
};

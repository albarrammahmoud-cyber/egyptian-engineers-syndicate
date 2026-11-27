import React from 'react';

interface SyndicateLogoProps {
  className?: string;
}

export const SyndicateLogo: React.FC<SyndicateLogoProps> = ({ className = 'w-12 h-12' }) => {
  return (
    <div
      className={`bg-white rounded-xl p-1 flex items-center justify-center shadow-md border border-emerald-200/80 overflow-hidden ${className}`}
    >
      <img
        src="/syndicate-logo.png"
        alt="شعار نقابة المهندسين المصرية"
        className="w-full h-full object-contain"
      />
    </div>
  );
};

import { useState } from 'react';

interface SalonImageProps {
  src?: string;
  alt: string;
  subtitle?: string;
  className?: string;
  aspectClass?: string;
}

export function SalonImage({ src, alt, subtitle, className = '', aspectClass = 'aspect-[4/3]' }: SalonImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#EEF2FF] border-b border-[#E9ECEF] flex flex-col items-center justify-center p-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className="w-10 h-10 text-[#3A57E8]/70 mb-2.5"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <rect x="8" y="8" width="32" height="32" rx="8" />
          <circle cx="24" cy="24" r="7" />
          <path d="M24 12v5M24 31v5M12 24h5M31 24h5" />
        </svg>
        <p className="text-sm font-semibold text-[#232D42] leading-snug max-w-[22ch]">{alt}</p>
        {subtitle && <p className="text-xs text-[#8A92A6] mt-1">{subtitle}</p>}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F5F6FA] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 ease-out"
      />
    </div>
  );
}

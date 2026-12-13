import { Camera } from 'lucide-react';
import type { ProductCategory } from '../types/store';

export function CategoryPictureArt({ category }: { category: ProductCategory }) {
  if (category === 'Sarees') {
    return (
      <svg
        viewBox="0 0 120 88"
        className="w-full h-full"
        aria-hidden="true"
      >
        <rect width="120" height="88" rx="8" fill="#EFE8DA" />
        {/* Folded saree drape with copper zari border */}
        <path
          d="M16 14 H92 L104 74 H28 Z"
          fill="#134E52"
          stroke="#B86B35"
          strokeWidth="1.5"
        />
        {/* Pleated folds */}
        <path
          d="M32 14 L44 74 M48 14 L60 74 M64 14 L76 74"
          stroke="#0E3C3F"
          strokeWidth="1.5"
          opacity="0.7"
        />
        {/* Copper zari pallu border */}
        <path
          d="M78 14 H92 L104 74 H90 Z"
          fill="#B86B35"
          opacity="0.92"
        />
        <path
          d="M82 22 L87 26 L82 30 L87 34 L82 38 L87 42 L82 46 L87 50 L82 54 L87 58 L82 62 L87 66"
          fill="none"
          stroke="#FFFDF9"
          strokeWidth="1.2"
        />
        {/* Subtle motif dots */}
        <circle cx="42" cy="36" r="2" fill="#D4844A" />
        <circle cx="58" cy="48" r="2" fill="#D4844A" />
        <circle cx="38" cy="58" r="2" fill="#D4844A" />
      </svg>
    );
  }

  if (category === 'Chudidar Sets') {
    return (
      <svg
        viewBox="0 0 120 88"
        className="w-full h-full"
        aria-hidden="true"
      >
        <rect width="120" height="88" rx="8" fill="#EFE8DA" />
        {/* 3-piece unstitched fabric fold stack */}
        <rect
          x="18"
          y="18"
          width="48"
          height="54"
          rx="4"
          fill="#1D676C"
          stroke="#B86B35"
          strokeWidth="1.4"
        />
        {/* Yoke embroidery */}
        <path
          d="M34 24 H50 V38 L42 44 L34 38 Z"
          fill="#FFFDF9"
          stroke="#B86B35"
          strokeWidth="1.2"
        />
        {/* Dupatta draped fold */}
        <path
          d="M58 14 H98 C102 34 96 58 102 74 H62 C56 54 64 34 58 14 Z"
          fill="#D4844A"
          stroke="#134E52"
          strokeWidth="1.3"
        />
        <path
          d="M66 22 H92 M66 64 H94"
          stroke="#134E52"
          strokeWidth="1.4"
          strokeDasharray="3 2"
        />
      </svg>
    );
  }

  // Tops
  return (
    <svg viewBox="0 0 120 88" className="w-full h-full" aria-hidden="true">
      <rect width="120" height="88" rx="8" fill="#EFE8DA" />
      {/* Tailored kurti / top silhouette */}
      <path
        d="M42 16 L30 24 L22 44 L33 48 L38 34 V72 H82 V34 L87 48 L98 44 L90 24 L78 16 L67 21 C63 23 57 23 53 21 Z"
        fill="#134E52"
        stroke="#B86B35"
        strokeWidth="1.5"
      />
      {/* Neckline & placket */}
      <path
        d="M52 19 L60 29 L68 19 M60 29 V46"
        fill="none"
        stroke="#F8F4EC"
        strokeWidth="1.6"
      />
      <circle cx="60" cy="35" r="1.4" fill="#D4844A" />
      <circle cx="60" cy="41" r="1.4" fill="#D4844A" />
    </svg>
  );
}

export function RealPhotoPlaceholder({
  label,
  hint,
  compact = false,
}: {
  label: string;
  hint?: string;
  compact?: boolean;
}) {
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center text-center px-4 py-6 border border-dashed border-[#B86B35]/60 dark:border-[#D4844A]/50 bg-[#EFE8DA]/75 dark:bg-[#102629] text-[#555E63] dark:text-[#B5C7C4]"
      role="img"
      aria-label={label}
    >
      <div className="w-11 h-11 rounded-full bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#D4844A]/45 flex items-center justify-center mb-2.5 text-[#134E52] dark:text-[#D4844A]">
        <Camera className="w-5 h-5" />
      </div>
      <p className="text-xs font-semibold text-[#222629] dark:text-[#F5EFE6]">
        {label}
      </p>
      {hint && !compact && (
        <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4] mt-1 max-w-[22ch]">
          {hint}
        </p>
      )}
    </div>
  );
}

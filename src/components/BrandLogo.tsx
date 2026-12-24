interface BrandLogoProps {
  /** Square tile size class, e.g. "w-8 h-8" */
  sizeClass?: string;
  /** Accessible alt text (leave empty when right next to the "LendAVolt" wordmark) */
  alt?: string;
}

export const BRAND_LOGO_PATH = '/assets/aistudio/LendAVolt_original_logo_512x512_b6002f72.png';

export function BrandLogo({ sizeClass = 'w-8 h-8', alt = '' }: BrandLogoProps) {
  return (
    <span
      className={`${sizeClass} rounded-xl bg-white ring-1 ring-black/5 dark:ring-white/15 inline-flex items-center justify-center overflow-hidden shrink-0 shadow-xs`}
    >
      <img
        src={BRAND_LOGO_PATH}
        alt={alt}
        width={512}
        height={512}
        draggable={false}
        className="w-full h-full object-contain scale-[1.4]"
      />
    </span>
  );
}

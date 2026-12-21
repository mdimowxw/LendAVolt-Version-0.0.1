import { useEffect, useState } from 'react';

interface AvatarImageProps {
  src?: string;
  name: string;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
}

export function AvatarImage({
  src,
  name,
  sizeClass = 'w-12 h-12',
  textClass = 'text-sm',
  roundedClass = 'rounded-2xl',
}: AvatarImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'LV';

  if (!src || failed) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} ${roundedClass} shrink-0 flex items-center justify-center font-semibold ${textClass} bg-[#E2ECE5] text-[#14532D] dark:bg-[#1A261E] dark:text-[#86EFAC] border border-[#CBD8CE] dark:border-[#26342A]`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${roundedClass} shrink-0 object-cover bg-[#141A16] border border-[#DCE3DD] dark:border-[#232D26]`}
    />
  );
}

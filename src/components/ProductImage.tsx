import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  fallback?: string;
}

// Renders a real product image. On error it tries the thumbnail, then shows
// a neutral placeholder (never a randomly generated image).
export function ProductImage({ src, alt, className = '', fallback }: ProductImageProps) {
  const [current, setCurrent] = useState(src);
  const [failed, setFailed] = useState(false);

  if (failed || !current) {
    return (
      <div className={`grid place-items-center bg-[#eef7f5] text-[32px] text-[#8a929c] ${className}`} aria-label={alt}>
        {fallback ?? '📦'}
      </div>
    );
  }

  return (
    <img
      src={current}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => {
        if (fallback && fallback.startsWith('http') && current !== fallback) {
          setCurrent(fallback);
        } else {
          setFailed(true);
        }
      }}
    />
  );
}

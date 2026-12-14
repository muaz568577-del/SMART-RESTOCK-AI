import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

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

  useEffect(() => {
    setCurrent(src);
    setFailed(false);
  }, [src]);

  if (failed || !current) {
    return (
      <div className={`grid place-items-center bg-[#eef7f5] text-[#8a929c] ${className}`} aria-label={alt}>
        <Package size={28} strokeWidth={1.6} aria-hidden="true" />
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

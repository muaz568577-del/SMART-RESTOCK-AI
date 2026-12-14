import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePrefersReducedMotion } from '../utils/deviceTier';

gsap.registerPlugin(ScrollTrigger);

/**
 * Splits display headline text into word spans wrapped in clip masks
 * and scrubs reveal on scroll (or animates on mount for hero).
 * Preserves real selectable, screen-reader-accessible DOM text.
 */
export function KineticHeading({
  text,
  as: Tag = 'h2',
  className = '',
  immediate = false,
}) {
  const containerRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || reducedMotion) return undefined;

    const words = el.querySelectorAll('.kinetic-word');
    if (!words.length) return undefined;

    const ctx = gsap.context(() => {
      if (immediate) {
        gsap.fromTo(
          words,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.06,
            ease: 'power3.out',
            delay: 0.15,
          }
        );
      } else {
        gsap.fromTo(
          words,
          { yPercent: 105, opacity: 0.08 },
          {
            yPercent: 0,
            opacity: 1,
            stagger: 0.05,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              end: 'top 42%',
              scrub: 0.6,
            },
          }
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, [immediate, reducedMotion, text]);

  const words = text.split(' ');

  return (
    <Tag ref={containerRef} className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
          <span className="kinetic-word inline-block will-change-transform">{word}</span>
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Tag>
  );
}

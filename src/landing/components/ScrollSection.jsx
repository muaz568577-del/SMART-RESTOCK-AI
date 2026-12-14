import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollStore, updateMorphCursor } from '../store/scrollStore';
import { usePrefersReducedMotion } from '../utils/deviceTier';

gsap.registerPlugin(ScrollTrigger);

/**
 * Registers a ScrollTrigger for a page section and feeds continuous
 * scroll progress into the shared morph store.
 */
export function ScrollSection({
  id,
  index,
  children,
  className = '',
  as: Tag = 'section',
  pin = false,
  ...rest
}) {
  const sectionRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || index === 0) return undefined;

    const ctx = gsap.context(() => {
      const shouldPin = pin && !reducedMotion && window.innerWidth >= 1024;

      ScrollTrigger.create({
        trigger: el,
        start: 'top 86%',
        end: shouldPin ? '+=45%' : 'top 22%',
        scrub: true,
        pin: shouldPin,
        pinSpacing: shouldPin,
        onUpdate: (self) => {
          scrollStore.sectionTransitions[index] = self.progress;
          updateMorphCursor();
        },
      });
    }, sectionRef);

    return () => {
      scrollStore.sectionTransitions[index] = 0;
      updateMorphCursor();
      ctx.revert();
    };
  }, [index, pin, reducedMotion]);

  return (
    <Tag id={id} ref={sectionRef} className={`relative z-10 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

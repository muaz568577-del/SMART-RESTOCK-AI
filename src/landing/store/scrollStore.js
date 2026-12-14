// Shared high-frequency mutable store for 60fps scroll + particle synchronization.
// Avoids React state updates during scroll scrubbing.

export const SECTION_IDS = [
  'hero',
  'manifesto',
  'solutions',
  'services',
  'showcase',
  'work',
  'contact',
  'footer',
];

export const scrollStore = {
  // Normalized page scroll progress 0..1
  pageProgress: 0,
  // Scroll velocity for subtle particle energy boost
  velocity: 0,
  // Per-section transition progress (index 1..7)
  sectionTransitions: new Float32Array(SECTION_IDS.length),
  // Continuous morph cursor across shapes: 0 .. SECTION_IDS.length - 1
  morphCursor: 0,
  // Pointer NDC (-1..1) for subtle camera/particle parallax
  pointerX: 0,
  pointerY: 0,
  // Active work item hover boost (-1 = none, 0..2 = work item index)
  hoveredWorkIndex: -1,
  // Active section index for minimal nav/progress UI
  activeSectionIndex: 0,
  listeners: new Set(),
};

export function updateMorphCursor() {
  let sum = 0;
  for (let i = 1; i < scrollStore.sectionTransitions.length; i += 1) {
    sum += scrollStore.sectionTransitions[i];
  }
  const maxCursor = SECTION_IDS.length - 1;
  scrollStore.morphCursor = Math.max(0, Math.min(maxCursor, sum));

  const nearest = Math.round(scrollStore.morphCursor);
  if (nearest !== scrollStore.activeSectionIndex) {
    scrollStore.activeSectionIndex = nearest;
    scrollStore.listeners.forEach((cb) => cb(nearest));
  }
}

export function subscribeActiveSection(callback) {
  scrollStore.listeners.add(callback);
  return () => scrollStore.listeners.delete(callback);
}

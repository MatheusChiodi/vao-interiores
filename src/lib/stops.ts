/**
 * Scroll position at which an element is "arrived at": centred, or resting near
 * the bottom on upright screens, where the scene lives above the caption.
 */
export const stopOf = (element: HTMLElement, viewport: number, portrait: boolean) => {
  const top = element.getBoundingClientRect().top + window.scrollY;
  const height = Math.min(element.offsetHeight, viewport);
  if (portrait && element.hasAttribute('data-low')) return top + height - viewport * 0.95;
  return top + height / 2 - viewport / 2;
};

export const isPortrait = () => window.innerWidth / window.innerHeight < 0.9;

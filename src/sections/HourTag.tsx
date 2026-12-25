import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/scroll';

/** Hour of the day at each camera stop, in minutes after midnight. */
const hours: Record<string, number> = {
  vazio: 460, tapete: 530, sofa: 620, poltrona: 730, mesa: 840, livros: 930, quadro: 1020, materiais: 1030, noite: 1120,
};

/** Small plate with the hour inside the room. The sun travels along the arc. */
export const HourTag = () => {
  const root = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const sun = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let stops: { y: number; minutes: number }[] = [];
    let end = Infinity;
    const update = () => {
      const y = window.scrollY;
      if (!root.current || stops.length < 2) return;
      let i = 0;
      while (i < stops.length - 2 && stops[i + 1].y < y) i++;
      const [a, b] = [stops[i], stops[i + 1]];
      const t = Math.min(1, Math.max(0, (y - a.y) / Math.max(1, b.y - a.y)));
      const minutes = Math.round((a.minutes + (b.minutes - a.minutes) * t) / 5) * 5;
      time.current!.textContent = `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
      const angle = Math.PI * Math.min(1, Math.max(0, (minutes - 400) / 700));
      sun.current!.setAttribute('cx', String(22 - 18 * Math.cos(angle)));
      sun.current!.setAttribute('cy', String(22 - 18 * Math.sin(angle)));
      root.current.dataset.visible = String(y > window.innerHeight * 0.35 && y < end);
    };
    const measure = () => {
      const middle = (element: Element) => {
        const box = element.getBoundingClientRect();
        return box.top + window.scrollY + Math.min(box.height, window.innerHeight) / 2 - window.innerHeight / 2;
      };
      stops = [...document.querySelectorAll<HTMLElement>('[data-cam]')]
        .filter((element) => element.dataset.cam! in hours)
        .map((element) => ({ y: middle(element), minutes: hours[element.dataset.cam!] }));
      end = middle(document.querySelector('[data-cam="noite"]')!) + window.innerHeight * 0.45;
      update();
    };
    measure();
    ScrollTrigger.addEventListener('refresh', measure);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      ScrollTrigger.removeEventListener('refresh', measure);
      window.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <div className="hour" ref={root} data-visible="false" aria-hidden="true">
      <svg viewBox="0 0 44 26" width="44" height="26">
        <path d="M4 22a18 18 0 0 1 36 0M1 22h42" />
        <circle ref={sun} cx="6" cy="16" r="3.4" />
      </svg>
      <span ref={time}>7h40</span>
    </div>
  );
};

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AgXToneMapping, NoToneMapping, PCFShadowMap, Vector3 } from 'three';
import { maxPixelRatio, quality } from '../lib/device';
import { prefersReducedMotion } from '../lib/scroll';
import { Effects } from './Effects';
import { LightField } from './light-field';
import { patchShadows } from './materials';
import { Room } from './Room';
import { Story } from './story';

const high = quality === 'high';
patchShadows(high ? 16 : 7);

const Loader = (props: Omit<React.ComponentProps<typeof Room>, 'light'>) => {
  const gl = useThree((state) => state.gl);
  const [light, setLight] = useState<LightField | null>(null);
  useEffect(() => {
    let current: LightField | null = null;
    let cancelled = false;
    LightField.load(gl, high ? 1024 : 512).then(
      (field) => {
        if (cancelled) return field.dispose();
        current = field;
        setLight(field);
      },
      (error) => console.error('Mapas de luz indisponíveis, a página segue com a imagem parada.', error)
    );
    return () => {
      cancelled = true;
      current?.dispose();
    };
  }, [gl]);
  return light ? <Room light={light} {...props} /> : null;
};

/** True when an opaque section hides the whole canvas, so there is nothing to draw. */
const isCovered = () =>
  document.hidden ||
  [...document.querySelectorAll('[data-covers]')].some((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return top <= 0 && bottom >= window.innerHeight;
  });

const Scene = ({ onReady }: { onReady: () => void }) => {
  const focus = useMemo(() => ({ point: new Vector3(0, 0.6, -1), depth: 5 }), []);
  const story = useMemo(() => {
    const value = new Story();
    value.still = prefersReducedMotion();
    return value;
  }, []);
  const covered = useCallback(isCovered, []);

  useEffect(() => {
    const measure = () => {
      story.measure();
      window.dispatchEvent(new Event('scroll'));
    };
    measure();
    ScrollTrigger.addEventListener('refresh', measure);
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => {
      ScrollTrigger.removeEventListener('refresh', measure);
      observer.disconnect();
    };
  }, [story]);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, maxPixelRatio]}
      shadows={{ type: PCFShadowMap }}
      gl={{ antialias: !high, powerPreference: 'high-performance', toneMapping: high ? NoToneMapping : AgXToneMapping }}
      camera={{ fov: 30, near: 0.15, far: 40, position: [1.5, 1.4, 5] }}
      aria-hidden="true"
      tabIndex={-1}
    >
      <color attach="background" args={['#8f8877']} />
      <Suspense fallback={null}>
        <Loader story={story} focus={focus} covered={covered} onReady={onReady} />
        {high && <Effects focus={focus} />}
      </Suspense>
    </Canvas>
  );
};

export default Scene;

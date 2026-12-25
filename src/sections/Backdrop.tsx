import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { hasWebGL } from '../lib/device';
import { prefersReducedMotion } from '../lib/scroll';

const Scene = lazy(() => import('../scene/Scene'));

/** If the 3D fails for any reason the poster stays and the page keeps working. */
class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const Backdrop = () => {
  const [ready, setReady] = useState(false);
  const [start, setStart] = useState(false);
  const [failed, setFailed] = useState(!hasWebGL);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFailed(true), []);

  // Text and poster paint first, then the 3D starts to load.
  useEffect(() => {
    const id = window.setTimeout(() => setStart(true), 60);
    return () => window.clearTimeout(id);
  }, []);

  const furnished = failed || prefersReducedMotion();
  // The still room is already furnished, so the headline needs a surface of its own.
  useEffect(() => {
    document.documentElement.classList.toggle('still', furnished);
  }, [furnished]);

  return (
    <div className="backdrop" data-ready={ready} aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 9/10)" srcSet={furnished ? '/images/sala-retrato.webp' : '/images/vazio-retrato.webp'} />
        <img className="backdrop-poster" src={furnished ? '/images/sala.webp' : '/images/vazio.webp'} alt="" fetchPriority="high" />
      </picture>
      {start && !failed && (
        <Guard onFail={onFail}>
          <Suspense fallback={null}>
            <div className="backdrop-scene">
              <Scene onReady={onReady} />
            </div>
          </Suspense>
        </Guard>
      )}
    </div>
  );
};

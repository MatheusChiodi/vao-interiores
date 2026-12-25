import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, HueSaturation, N8AO, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing';
import type { Vector3 } from 'three';

/** Desktop only: contact shading, shallow focus and a film-like grade. */
export const Effects = ({ focus }: { focus: { point: Vector3; depth: number } }) => {
  const camera = useThree((state) => state.camera);
  const dof = useRef<DepthOfFieldEffect>(null);
  const still = useMemo(() => focus.point.clone(), [focus]);

  useFrame(() => {
    const effect = dof.current;
    if (!effect) return;
    const material = effect.cocMaterial as unknown as { focusDistance: number; focusRange: number };
    material.focusDistance = still.copy(focus.point).distanceTo(camera.position);
    material.focusRange = focus.depth;
  });

  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={0.45} distanceFalloff={0.6} intensity={2.2} quality="medium" halfRes color="#1a130c" />
      <DepthOfField ref={dof} focusDistance={4} focusRange={3} bokehScale={3.2} resolutionScale={0.6} />
      <Bloom mipmapBlur luminanceThreshold={2.6} luminanceSmoothing={1.2} intensity={0.22} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <HueSaturation saturation={0.08} />
      <Vignette offset={0.28} darkness={0.34} />
      <SMAA />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.05} />
    </EffectComposer>
  );
};

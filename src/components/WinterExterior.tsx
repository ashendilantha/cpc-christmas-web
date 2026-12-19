import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SnowIntensity } from '../types';
import { createSoftParticleTexture } from '../textures';

interface WinterExteriorProps {
  snowIntensity: SnowIntensity;
}

const MAX_SNOW = 700;
const DUST_COUNT = 120;

export function WinterExterior({ snowIntensity }: WinterExteriorProps) {
  const snowPointsRef = useRef<THREE.Points>(null);
  const dustPointsRef = useRef<THREE.Points>(null);
  const particleTex = useMemo(() => createSoftParticleTexture(), []);

  // Exterior falling snow particles positioned just outside the panoramic right window (x: 5.3 -> 11.5)
  const snowData = useMemo(() => {
    const positions = new Float32Array(MAX_SNOW * 3);
    const speeds = new Float32Array(MAX_SNOW);
    const drifts = new Float32Array(MAX_SNOW);

    for (let i = 0; i < MAX_SNOW; i++) {
      positions[i * 3] = 5.35 + Math.random() * 6.0;
      positions[i * 3 + 1] = -0.5 + Math.random() * 5.2;
      positions[i * 3 + 2] = -5.5 + Math.random() * 11.0;
      speeds[i] = 0.45 + Math.random() * 0.65;
      drifts[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, drifts };
  }, []);

  // Subtle warm floating sparkle / dust motes inside the cozy office
  const dustData = useMemo(() => {
    const positions = new Float32Array(DUST_COUNT * 3);
    const phases = new Float32Array(DUST_COUNT);

    for (let i = 0; i < DUST_COUNT; i++) {
      positions[i * 3] = -4.2 + Math.random() * 8.4;
      positions[i * 3 + 1] = 0.35 + Math.random() * 2.4;
      positions[i * 3 + 2] = -3.4 + Math.random() * 6.8;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, phases };
  }, []);

  // Starfield points in the winter night sky outside the window
  const starGeo = useMemo(() => {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = 13.8;
      positions[i * 3 + 1] = 1.0 + Math.random() * 6.5;
      positions[i * 3 + 2] = -9.5 + Math.random() * 19.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  // Distant snowy pine tree silhouettes outside the window
  const exteriorTrees = useMemo(
    () => [
      { pos: [9.5, -0.4, -3.4] as [number, number, number], s: 1.3 },
      { pos: [10.6, -0.4, -1.6] as [number, number, number], s: 1.55 },
      { pos: [9.2, -0.4, 0.8] as [number, number, number], s: 1.15 },
      { pos: [10.8, -0.4, 2.8] as [number, number, number], s: 1.4 },
      { pos: [8.8, -0.4, 4.4] as [number, number, number], s: 1.25 },
    ],
    []
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    // Animate exterior snow
    if (snowPointsRef.current && snowIntensity !== 'off') {
      const posAttr = snowPointsRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const speedMul = snowIntensity === 'blizzard' ? 2.25 : 0.85;
      const windZ = snowIntensity === 'blizzard' ? 1.15 : 0.22;
      const activeCount = snowIntensity === 'blizzard' ? MAX_SNOW : Math.floor(MAX_SNOW * 0.45);

      snowPointsRef.current.geometry.setDrawRange(0, activeCount);

      for (let i = 0; i < activeCount; i++) {
        const i3 = i * 3;
        arr[i3 + 1] -= snowData.speeds[i] * speedMul * dt;
        arr[i3 + 2] += (Math.sin(t * 0.9 + snowData.drifts[i]) * 0.25 + windZ) * dt;
        arr[i3] += Math.cos(t * 0.7 + snowData.drifts[i]) * 0.12 * dt;

        if (arr[i3 + 1] < -0.5) {
          arr[i3 + 1] = 4.6;
          arr[i3 + 2] = -5.5 + Math.random() * 11.0;
          arr[i3] = 5.35 + Math.random() * 6.0;
        }
        if (arr[i3 + 2] > 6.0) arr[i3 + 2] = -5.5;
      }
      posAttr.needsUpdate = true;
    }

    // Animate interior warm floating dust/sparkle motes
    if (dustPointsRef.current) {
      const posAttr = dustPointsRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < DUST_COUNT; i++) {
        const i3 = i * 3;
        arr[i3 + 1] += Math.sin(t * 0.55 + dustData.phases[i]) * 0.0014;
        arr[i3] += Math.cos(t * 0.4 + dustData.phases[i]) * 0.001;
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group name="winter-exterior">
      {/* Deep Winter Midnight Sky Backdrop outside right window */}
      <mesh position={[14.5, 2.8, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[24, 14]} />
        <meshBasicMaterial color="#091226" />
      </mesh>

      {/* Horizon cold twilight glow band */}
      <mesh position={[14.2, 0.2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[24, 3.8]} />
        <meshBasicMaterial color="#162848" transparent opacity={0.75} />
      </mesh>

      {/* Twinkling Night Sky Stars */}
      <points geometry={starGeo}>
        <pointsMaterial
          map={particleTex}
          color="#e0f2fe"
          size={0.12}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Glowing Winter Moon visible through the panoramic window */}
      <mesh position={[13.4, 3.2, -1.6]}>
        <sphereGeometry args={[0.48, 24, 24]} />
        <meshStandardMaterial
          color="#e8f3ff"
          emissive="#b9d9ff"
          emissiveIntensity={2.1}
          toneMapped={false}
        />
      </mesh>

      {/* Snowy Exterior Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, -0.45, 0]}>
        <planeGeometry args={[12, 22]} />
        <meshStandardMaterial color="#8fa8c8" roughness={0.9} />
      </mesh>

      {/* Distant Snow-Dusted Pine Tree Silhouettes */}
      {exteriorTrees.map((tree, idx) => (
        <group key={idx} position={tree.pos} scale={tree.s}>
          <mesh position={[0, 0.9, 0]}>
            <coneGeometry args={[0.68, 1.8, 8]} />
            <meshStandardMaterial color="#122338" roughness={0.95} />
          </mesh>
          <mesh position={[0, 1.7, 0]}>
            <coneGeometry args={[0.5, 1.4, 8]} />
            <meshStandardMaterial color="#172d47" roughness={0.95} />
          </mesh>
          {/* Snow cap */}
          <mesh position={[0, 2.22, 0]}>
            <coneGeometry args={[0.22, 0.46, 8]} />
            <meshStandardMaterial color="#b9d1ea" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Falling Snow Particles Outside the Window */}
      {snowIntensity !== 'off' && (
        <points ref={snowPointsRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={MAX_SNOW}
              array={snowData.positions}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            map={particleTex}
            color="#f0f8ff"
            size={snowIntensity === 'blizzard' ? 0.11 : 0.085}
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      )}

      {/* Subtle Warm Floating Dust / Sparkle Motes Inside the Office */}
      <points ref={dustPointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={DUST_COUNT}
            array={dustData.positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={particleTex}
          color="#ffe3a8"
          size={0.042}
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

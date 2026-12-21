import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCarpetTexture, createCeilingTexture, createCodeScreenTexture } from '../textures';
import { LightingMode } from '../types';
import { MiniTableTree } from './MiniTableTree';
import { SirCharacter } from './MadamCharacter';
import { TinySanta } from './TinySanta';
import { DoorPinKeypad3D } from './DoorPinKeypad3D';
import { MAHANAMA_PIN } from './TerminalApp';

interface HardwareOfficeProps {
  fireDoorTarget: number; // 0 = closed, 1 = open (Door 3 at z = 15.2)
  hwDoorTarget: number; // 0 = closed, 1 = open (Door 4 at z = 18.6)
  mahanamaDoorTarget: number; // 0 = closed, 1 = open (Mr. Mahanama door at z = 13.3)
  mahanamaUnlocked: boolean;
  mahanamaKeypadActive: boolean;
  lightingMode: LightingMode;
  onEnterHardwareSide: () => void;
  onMahanamaDoorClick: () => void;
  onMahanamaUnlock: () => void;
  onReturnToMain: () => void;
}

/** Procedural cream/beige ceramic tile floor texture matching photos 6–11 */
function createTileFloorTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ddd7c9';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(140,130,115,0.06)';
    ctx.fillRect((i * 37) % size, (i * 53) % size, 32, 32);
  }

  ctx.strokeStyle = 'rgba(110, 102, 92, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Glowing green FIRE EXIT sign texture (photos 1–5) */
function createFireExitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FIRE EXIT', 128, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Gold-bordered office nameplate plaque for "Mr. Mahanama" */
function createMahanamaSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.strokeStyle = 'rgba(212, 166, 74, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 152);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Mr. Mahanama', 256, 82);

  ctx.fillStyle = '#e5bd66';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('OFFICE', 256, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Twinkling Fairy Light String + optional Pine Garland (matches Main Office decor) */
function HwFairyLightString({
  start,
  end,
  sag = 0.22,
  count = 16,
  lightingMode,
  withGarland = true,
  phaseOffset = 0,
  enabled = true,
}: {
  start: [number, number, number];
  end: [number, number, number];
  sag?: number;
  count?: number;
  lightingMode: LightingMode;
  withGarland?: boolean;
  phaseOffset?: number;
  enabled?: boolean;
}) {
  const bulbMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const { curveGeo, bulbs } = useMemo(() => {
    const p0 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const tube = new THREE.TubeGeometry(curve, 24, withGarland ? 0.036 : 0.006, 7, false);

    const festiveColors = ['#ffbe55', '#ff4d5a', '#4ade80', '#60a5fa', '#fcd34d'];
    const pts: { pos: THREE.Vector3; festiveColor: string }[] = [];
    for (let i = 1; i < count; i++) {
      const p = curve.getPoint(i / count);
      p.y -= withGarland ? 0.032 : 0.015;
      pts.push({ pos: p, festiveColor: festiveColors[i % festiveColors.length] });
    }
    return { curveGeo: tube, bulbs: pts };
  }, [start, end, sag, count, withGarland]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bulbs.forEach((b, i) => {
      const mat = bulbMatsRef.current[i];
      if (!mat) return;
      if (!enabled) {
        mat.color.set('#525b68');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        return;
      }
      if (lightingMode === 'cozy') {
        mat.color.set('#fff1cc');
        mat.emissive.set('#ffb84d');
        mat.emissiveIntensity = 1.65 + Math.sin(t * 2.2 + i * 0.7 + phaseOffset) * 0.45;
      } else {
        mat.color.set(b.festiveColor);
        mat.emissive.set(b.festiveColor);
        mat.emissiveIntensity = Math.sin(t * 6.5 + i * 1.15 + phaseOffset) > -0.15 ? 2.8 : 0.25;
      }
    });
  });

  return (
    <group>
      <mesh geometry={curveGeo}>
        <meshStandardMaterial color={withGarland ? '#18422b' : '#24262b'} roughness={0.88} />
      </mesh>
      {bulbs.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[0.021, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => {
              bulbMatsRef.current[i] = el;
            }}
            color="#fff1cc"
            emissive="#ffb84d"
            emissiveIntensity={1.8}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Handmade Paper-Craft Christmas Tree Wall Artwork decorated with twinkling fairy lights (Photos 10 & 11) */
function PaperWallChristmasTree({
  position,
  lightingMode,
  enabled = true,
}: {
  position: [number, number, number];
  lightingMode: LightingMode;
  enabled?: boolean;
}) {
  const bulbMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  // Flat layered craft-paper triangle geometries
  const tierShapes = useMemo(() => {
    const specs = [
      { halfW: 0.56, h: 0.44, y: -0.26, color: '#15803d', z: 0.008 },
      { halfW: 0.46, h: 0.4, y: 0.04, color: '#16a34a', z: 0.014 },
      { halfW: 0.36, h: 0.36, y: 0.32, color: '#15803d', z: 0.02 },
      { halfW: 0.25, h: 0.32, y: 0.58, color: '#16a34a', z: 0.026 },
    ];
    return specs.map((s) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, s.h);
      shape.lineTo(-s.halfW, 0);
      shape.lineTo(s.halfW, 0);
      shape.closePath();
      return {
        geo: new THREE.ShapeGeometry(shape),
        y: s.y,
        z: s.z,
        color: s.color,
      };
    });
  }, []);

  // Paper star topper shape
  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.13 : 0.055;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  // Zig-zag twinkling fairy lights draped across the paper tree
  const lights = useMemo(() => {
    const palette = ['#fde047', '#ff4d5a', '#4ade80', '#60a5fa', '#ffbe55'];
    const coords: [number, number][] = [
      [-0.14, 0.68], [0.02, 0.66], [0.16, 0.64],
      [0.24, 0.46], [0.08, 0.44], [-0.08, 0.42], [-0.24, 0.4],
      [-0.34, 0.18], [-0.16, 0.16], [0.02, 0.14], [0.2, 0.16], [0.35, 0.18],
      [0.44, -0.12], [0.26, -0.14], [0.08, -0.15], [-0.1, -0.14], [-0.28, -0.12], [-0.44, -0.1],
    ];
    return coords.map(([x, y], i) => ({
      x,
      y,
      festiveColor: palette[i % palette.length],
    }));
  }, []);

  // Red & white craft-paper ornament circles glued onto the tree
  const paperDots: { x: number; y: number; color: string; r: number }[] = [
    { x: -0.06, y: 0.76, color: '#dc2626', r: 0.04 },
    { x: 0.14, y: 0.54, color: '#f8fafc', r: 0.036 },
    { x: -0.18, y: 0.48, color: '#dc2626', r: 0.044 },
    { x: 0.24, y: 0.28, color: '#dc2626', r: 0.048 },
    { x: -0.04, y: 0.28, color: '#facc15', r: 0.04 },
    { x: -0.28, y: 0.04, color: '#dc2626', r: 0.05 },
    { x: 0.12, y: 0.02, color: '#f8fafc', r: 0.042 },
    { x: 0.36, y: -0.02, color: '#dc2626', r: 0.048 },
    { x: -0.36, y: -0.2, color: '#facc15', r: 0.044 },
    { x: -0.08, y: -0.22, color: '#dc2626', r: 0.052 },
    { x: 0.22, y: -0.2, color: '#dc2626', r: 0.048 },
  ];

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    lights.forEach((l, i) => {
      const mat = bulbMatsRef.current[i];
      if (!mat) return;
      if (!enabled) {
        mat.color.set('#525b68');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        return;
      }
      if (lightingMode === 'cozy') {
        mat.color.set('#fff3cc');
        mat.emissive.set('#ffb84d');
        mat.emissiveIntensity = 1.9 + Math.sin(t * 2.5 + i * 0.65) * 0.5;
      } else {
        mat.color.set(l.festiveColor);
        mat.emissive.set(l.festiveColor);
        mat.emissiveIntensity = Math.sin(t * 6.8 + i * 1.1) > -0.15 ? 3.0 : 0.25;
      }
    });
  });

  return (
    <group position={position} rotation={[0, Math.PI, 0]}>
      {/* Brown craft-paper trunk */}
      <mesh position={[0, -0.4, 0.006]}>
        <planeGeometry args={[0.2, 0.28]} />
        <meshStandardMaterial color="#7c3f18" roughness={0.85} />
      </mesh>

      {/* Layered green cut-paper tree tiers */}
      {tierShapes.map((tier, idx) => (
        <mesh key={idx} geometry={tier.geo} position={[0, tier.y, tier.z]}>
          <meshStandardMaterial color={tier.color} roughness={0.8} />
        </mesh>
      ))}

      {/* Craft-paper red/gold/white bauble cutouts */}
      {paperDots.map((dot, i) => (
        <mesh key={i} position={[dot.x, dot.y, 0.032]}>
          <circleGeometry args={[dot.r, 16]} />
          <meshStandardMaterial color={dot.color} roughness={0.6} />
        </mesh>
      ))}

      {/* Glowing red/gold craft-paper star topper */}
      <mesh geometry={starGeo} position={[0, 0.96, 0.035]}>
        <meshStandardMaterial
          color={enabled ? '#fde047' : '#ca8a04'}
          emissive={enabled ? '#f59e0b' : '#000000'}
          emissiveIntensity={enabled ? 2.2 : 0}
          toneMapped={!enabled}
        />
      </mesh>

      {/* Twinkling fairy light bulbs pinned across the paper tree */}
      {lights.map((l, i) => (
        <mesh key={i} position={[l.x, l.y, 0.044]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => {
              bulbMatsRef.current[i] = el;
            }}
            color="#fff3cc"
            emissive="#ffb84d"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Delicate rotating hanging ceiling snowflake (matches Main Office) */
function HwSnowflake({
  position,
  threadLength = 0.44,
  scale = 1,
}: {
  position: [number, number, number];
  threadLength?: number;
  scale?: number;
}) {
  const flakeRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (flakeRef.current) {
      flakeRef.current.rotation.y = clock.getElapsedTime() * 0.35 + position[0];
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, -threadLength / 2, 0]}>
        <cylinderGeometry args={[0.002, 0.002, threadLength, 6]} />
        <meshBasicMaterial color="#cbd5e1" transparent opacity={0.5} />
      </mesh>
      <group ref={flakeRef} position={[0, -threadLength, 0]} scale={scale}>
        {[0, 1, 2].map((arm) => (
          <mesh key={arm} rotation={[0, 0, (arm * Math.PI) / 3]}>
            <boxGeometry args={[0.18, 0.016, 0.008]} />
            <meshStandardMaterial
              color="#f8fafc"
              emissive="#dbeafe"
              emissiveIntensity={0.4}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Hanging metallic Christmas ornament bauble on a thin silver thread */
function HwHangingBauble({
  position,
  threadLength = 0.48,
  color = '#dc2626',
  radius = 0.058,
}: {
  position: [number, number, number];
  threadLength?: number;
  color?: string;
  radius?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      const t = clock.getElapsedTime();
      ref.current.rotation.z = Math.sin(t * 1.1 + position[0] * 2 + position[2]) * 0.05;
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, -threadLength / 2, 0]}>
        <cylinderGeometry args={[0.0018, 0.0018, threadLength, 6]} />
        <meshBasicMaterial color="#e2e8f0" transparent opacity={0.55} />
      </mesh>
      <group ref={ref} position={[0, -threadLength, 0]}>
        {/* Gold cap */}
        <mesh position={[0, radius + 0.008, 0]}>
          <cylinderGeometry args={[0.014, 0.016, 0.018, 10]} />
          <meshStandardMaterial color="#f5c66b" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Glossy bauble sphere */}
        <mesh castShadow>
          <sphereGeometry args={[radius, 18, 18]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.18}
            metalness={0.72}
            roughness={0.18}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Festive wall/partition Christmas wreath with red velvet bow & twinkling mini lights */
function HwWallWreath({
  position,
  rotationY = 0,
  scale = 1,
  lightingMode,
  enabled = true,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  lightingMode: LightingMode;
  enabled?: boolean;
}) {
  const bulbMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const bulbData = useMemo(() => {
    const palette = ['#fde047', '#ff4d5a', '#4ade80', '#60a5fa', '#ffbe55'];
    return Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return {
        x: Math.cos(a) * 0.24,
        y: Math.sin(a) * 0.24,
        festiveColor: palette[i % palette.length],
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bulbData.forEach((b, i) => {
      const mat = bulbMatsRef.current[i];
      if (!mat) return;
      if (!enabled) {
        mat.color.set('#525b68');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        return;
      }
      if (lightingMode === 'cozy') {
        mat.color.set('#fff3cc');
        mat.emissive.set('#ffb84d');
        mat.emissiveIntensity = 1.7 + Math.sin(t * 2.4 + i * 0.8) * 0.45;
      } else {
        mat.color.set(b.festiveColor);
        mat.emissive.set(b.festiveColor);
        mat.emissiveIntensity = Math.sin(t * 6.0 + i * 1.1) > -0.15 ? 2.7 : 0.25;
      }
    });
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Pine ring */}
      <mesh castShadow>
        <torusGeometry args={[0.24, 0.058, 12, 28]} />
        <meshStandardMaterial color="#165a34" roughness={0.85} />
      </mesh>
      {/* Inner darker pine accent */}
      <mesh position={[0, 0, 0.015]}>
        <torusGeometry args={[0.22, 0.032, 8, 24]} />
        <meshStandardMaterial color="#15803d" roughness={0.8} />
      </mesh>
      {/* Red velvet bow at top */}
      <group position={[0, 0.24, 0.045]}>
        <mesh position={[-0.065, 0.01, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.11, 0.065, 0.03]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
        <mesh position={[0.065, 0.01, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.11, 0.065, 0.03]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>
        {/* Ribbon tails */}
        <mesh position={[-0.04, -0.1, -0.005]} rotation={[0, 0, -0.18]}>
          <boxGeometry args={[0.036, 0.14, 0.012]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
        <mesh position={[0.04, -0.1, -0.005]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[0.036, 0.14, 0.012]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
      </group>
      {/* Twinkling fairy bulbs around wreath */}
      {bulbData.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, 0.052]}>
          <sphereGeometry args={[0.019, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => {
              bulbMatsRef.current[i] = el;
            }}
            color="#fff3cc"
            emissive="#ffb84d"
            emissiveIntensity={1.8}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Lush Pine + Red Velvet Bow + Metallic Baubles decoration for Middle Wall Corners */
function HwMiddleCornerCluster({
  position,
  rotationY = 0,
  lightingMode,
  withHangingBaubles = true,
  enabled = true,
}: {
  position: [number, number, number];
  rotationY?: number;
  lightingMode: LightingMode;
  withHangingBaubles?: boolean;
  enabled?: boolean;
}) {
  const bulbMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const bulbOffsets: { pos: [number, number, number]; color: string }[] = useMemo(
    () => [
      { pos: [-0.14, 0.06, 0.09], color: '#fde047' },
      { pos: [0.14, 0.05, 0.09], color: '#ff4d5a' },
      { pos: [0, -0.12, 0.1], color: '#4ade80' },
      { pos: [-0.12, -0.08, -0.09], color: '#60a5fa' },
      { pos: [0.12, 0.06, -0.09], color: '#ffbe55' },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bulbOffsets.forEach((b, i) => {
      const mat = bulbMatsRef.current[i];
      if (!mat) return;
      if (!enabled) {
        mat.color.set('#525b68');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        return;
      }
      if (lightingMode === 'cozy') {
        mat.color.set('#fff3cc');
        mat.emissive.set('#ffb84d');
        mat.emissiveIntensity = 1.8 + Math.sin(t * 2.5 + i) * 0.45;
      } else {
        mat.color.set(b.color);
        mat.emissive.set(b.color);
        mat.emissiveIntensity = Math.sin(t * 6.2 + i * 1.2) > -0.15 ? 2.8 : 0.25;
      }
    });
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Lush pine bough cluster */}
      <mesh castShadow>
        <dodecahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color="#165a34" roughness={0.85} />
      </mesh>
      <mesh position={[-0.12, 0.02, 0]} rotation={[0, 0, 0.35]}>
        <coneGeometry args={[0.09, 0.24, 7]} />
        <meshStandardMaterial color="#15803d" roughness={0.82} />
      </mesh>
      <mesh position={[0.12, 0.02, 0]} rotation={[0, 0, -0.35]}>
        <coneGeometry args={[0.09, 0.24, 7]} />
        <meshStandardMaterial color="#15803d" roughness={0.82} />
      </mesh>
      {/* Double-sided red velvet bow */}
      {[0.1, -0.1].map((bz, idx) => (
        <group key={idx} position={[0, 0.03, bz]}>
          <mesh position={[-0.075, 0.01, 0]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.12, 0.07, 0.028]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.5} />
          </mesh>
          <mesh position={[0.075, 0.01, 0]} rotation={[0, 0, -0.3]}>
            <boxGeometry args={[0.12, 0.07, 0.028]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.5} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color="#dc2626" roughness={0.45} />
          </mesh>
          <mesh position={[-0.045, -0.12, 0]} rotation={[0, 0, -0.16]}>
            <boxGeometry args={[0.036, 0.18, 0.012]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.5} />
          </mesh>
          <mesh position={[0.045, -0.12, 0]} rotation={[0, 0, 0.16]}>
            <boxGeometry args={[0.036, 0.18, 0.012]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* Metallic corner ornament baubles */}
      <mesh position={[-0.08, -0.06, 0.11]}>
        <sphereGeometry args={[0.042, 14, 14]} />
        <meshStandardMaterial color="#f5c66b" metalness={0.82} roughness={0.18} />
      </mesh>
      <mesh position={[0.08, -0.05, 0.11]}>
        <sphereGeometry args={[0.038, 14, 14]} />
        <meshStandardMaterial color="#dc2626" metalness={0.7} roughness={0.2} />
      </mesh>
      <mesh position={[0.06, -0.06, -0.11]}>
        <sphereGeometry args={[0.04, 14, 14]} />
        <meshStandardMaterial color="#f5c66b" metalness={0.82} roughness={0.18} />
      </mesh>
      {/* Optional dangling mini baubles beneath corner */}
      {withHangingBaubles && (
        <>
          <HwHangingBauble position={[-0.1, -0.05, 0.04]} threadLength={0.26} color="#dc2626" radius={0.042} />
          <HwHangingBauble position={[0.1, -0.05, -0.04]} threadLength={0.34} color="#f5c66b" radius={0.046} />
        </>
      )}
      {/* Twinkling accent bulbs */}
      {bulbOffsets.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => {
              bulbMatsRef.current[i] = el;
            }}
            color="#fff3cc"
            emissive="#ffb84d"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Spiral twinkling fairy lights + gold tinsel wrapped around the Middle Wall vertical corner pole */
function HwSpiralPoleLights({
  position,
  height = 2.95,
  lightingMode,
  enabled = true,
}: {
  position: [number, number, number];
  height?: number;
  lightingMode: LightingMode;
  enabled?: boolean;
}) {
  const bulbMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const { spiralGeo, bulbs } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 64;
    const turns = 5.5;
    const radius = 0.062;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * turns;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0.14 + t * (height - 0.24), Math.sin(a) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 72, 0.014, 6, false);

    const palette = ['#fde047', '#ff4d5a', '#4ade80', '#60a5fa', '#ffbe55'];
    const bulbList: { pos: THREE.Vector3; festiveColor: string }[] = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const a = t * Math.PI * 2 * turns;
      bulbList.push({
        pos: new THREE.Vector3(Math.cos(a) * (radius + 0.016), 0.14 + t * (height - 0.24), Math.sin(a) * (radius + 0.016)),
        festiveColor: palette[i % palette.length],
      });
    }
    return { spiralGeo: tube, bulbs: bulbList };
  }, [height]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bulbs.forEach((b, i) => {
      const mat = bulbMatsRef.current[i];
      if (!mat) return;
      if (!enabled) {
        mat.color.set('#525b68');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        return;
      }
      if (lightingMode === 'cozy') {
        mat.color.set('#fff3cc');
        mat.emissive.set('#ffb84d');
        mat.emissiveIntensity = 1.7 + Math.sin(t * 2.6 + i * 0.5) * 0.45;
      } else {
        mat.color.set(b.festiveColor);
        mat.emissive.set(b.festiveColor);
        mat.emissiveIntensity = Math.sin(t * 6.5 + i * 0.9) > -0.15 ? 2.8 : 0.25;
      }
    });
  });

  return (
    <group position={position}>
      {/* Golden-green spiral garland ribbon */}
      <mesh geometry={spiralGeo}>
        <meshStandardMaterial color="#166534" roughness={0.75} />
      </mesh>
      {/* Spiral twinkling lights */}
      {bulbs.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => {
              bulbMatsRef.current[i] = el;
            }}
            color="#fff3cc"
            emissive="#ffb84d"
            emissiveIntensity={1.9}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Small decorative wrapped gift box for corners & under the wall tree */
function HwMiniGift({
  position,
  size = [0.28, 0.24, 0.28],
  boxColor = '#b91c1c',
  ribbonColor = '#f5c66b',
  rotationY = 0,
}: {
  position: [number, number, number];
  size?: [number, number, number];
  boxColor?: string;
  ribbonColor?: string;
  rotationY?: number;
}) {
  const [w, h, d] = size;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={boxColor} roughness={0.48} />
      </mesh>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w + 0.008, h + 0.008, 0.036]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.5} roughness={0.28} />
      </mesh>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[0.036, h + 0.008, d + 0.008]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.5} roughness={0.28} />
      </mesh>
      <mesh position={[0, h + 0.022, 0]}>
        <torusGeometry args={[0.034, 0.011, 8, 14]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.5} roughness={0.28} />
      </mesh>
    </group>
  );
}

/** Cozy flickering pillar candle */
function HwCandle({
  position,
  height = 0.13,
}: {
  position: [number, number, number];
  height?: number;
}) {
  const flameRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!flameRef.current) return;
    const t = clock.getElapsedTime() + position[0] * 5;
    const f = 0.9 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
    flameRef.current.scale.set(f, 1 + (f - 0.9) * 1.4, f);
  });
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, height, 12]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.6} />
      </mesh>
      <mesh ref={flameRef} position={[0, height + 0.024, 0]}>
        <coneGeometry args={[0.011, 0.04, 8]} />
        <meshStandardMaterial
          color="#fff7d6"
          emissive="#ff9922"
          emissiveIntensity={3.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Compact office swivel chair for IT Hardware Side */
function HwChair({
  position,
  rotationY = 0,
  color = '#1b1e24',
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.45, 0.065, 0.43]} />
        <meshStandardMaterial color={color} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.73, -0.19]} rotation={[-0.1, 0, 0]} castShadow>
        <boxGeometry args={[0.42, 0.46, 0.055]} />
        <meshStandardMaterial color={color} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.026, 0.026, 0.36, 10]} />
        <meshStandardMaterial color="#181a1f" metalness={0.5} roughness={0.4} />
      </mesh>
      {[0, 1, 2, 3, 4].map((idx) => (
        <mesh
          key={idx}
          position={[0, 0.05, 0]}
          rotation={[0, (idx * Math.PI * 2) / 5, 0]}
        >
          <boxGeometry args={[0.028, 0.025, 0.52]} />
          <meshStandardMaterial color="#181a1f" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** Reusable clean grey office desk */
function HwDesk({
  width = 1.4,
  depth = 0.72,
}: {
  width?: number;
  depth?: number;
}) {
  return (
    <group>
      <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.036, depth]} />
        <meshStandardMaterial color="#d9dde2" roughness={0.48} />
      </mesh>
      <mesh position={[-width / 2 + 0.03, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.032, 0.72, depth - 0.04]} />
        <meshStandardMaterial color="#c4c8ce" roughness={0.65} />
      </mesh>
      <mesh position={[width / 2 - 0.03, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.032, 0.72, depth - 0.04]} />
        <meshStandardMaterial color="#c4c8ce" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.48, -depth / 2 + 0.04]} receiveShadow>
        <boxGeometry args={[width - 0.08, 0.44, 0.025]} />
        <meshStandardMaterial color="#b8bcc3" roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Desktop monitor with glowing screen */
function HwMonitor({
  position,
  rotationY = 0,
  screenTex,
}: {
  position: [number, number, number];
  rotationY?: number;
  screenTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.01, 0]}>
        <boxGeometry args={[0.22, 0.016, 0.16]} />
        <meshStandardMaterial color="#181a1f" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.11, -0.03]}>
        <boxGeometry args={[0.04, 0.2, 0.028]} />
        <meshStandardMaterial color="#181a1f" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.28, -0.015]} castShadow>
        <boxGeometry args={[0.52, 0.32, 0.024]} />
        <meshStandardMaterial color="#15171b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.28, -0.002]}>
        <planeGeometry args={[0.48, 0.28]} />
        <meshStandardMaterial
          map={screenTex}
          emissiveMap={screenTex}
          emissive="#ffffff"
          emissiveIntensity={0.55}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/** Live Animated Christmas Monitor perched on top of the back-wall cupboard (click to upload custom video/image!) */
function ChristmasCabinetMonitor({
  position,
  rotationY = Math.PI,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animTexRef = useRef<THREE.CanvasTexture | null>(null);

  // Build live animated Christmas canvas texture
  const animTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 300;
    canvasRef.current = canvas;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    animTexRef.current = tex;
    return tex;
  }, []);

  // Pre-seeded snow particles for the 2D Christmas animation
  const flakes = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        x: (i * 73) % 512,
        y: (i * 47) % 300,
        r: 1.5 + (i % 3) * 1.1,
        speed: 22 + (i % 5) * 10,
      })),
    []
  );

  // Clean up canvas texture on unmount
  useEffect(() => {
    return () => {
      animTex.dispose();
    };
  }, [animTex]);

  // Animate the live Christmas scene on the monitor canvas
  useFrame(({ clock }) => {
    if (!canvasRef.current || !animTexRef.current) return;
    const ctx = canvasRef.current.getContext('2d')!;
    const t = clock.getElapsedTime();
    const w = 512;
    const h = 300;

    // Deep winter night gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#07132c');
    grad.addColorStop(1, '#182b52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Snowy ground hill
    ctx.fillStyle = '#e2eefc';
    ctx.beginPath();
    ctx.ellipse(w / 2, h + 18, 320, 62, 0, Math.PI, 0);
    ctx.fill();

    // Stylized glowing Christmas tree in center-left
    const tx = 135;
    ctx.fillStyle = '#5c3218';
    ctx.fillRect(tx - 10, 224, 20, 32);

    const tiers = [
      { y: 185, halfW: 66, hh: 52 },
      { y: 145, halfW: 52, hh: 46 },
      { y: 110, halfW: 38, hh: 40 },
    ];
    tiers.forEach((tr) => {
      ctx.fillStyle = '#156038';
      ctx.beginPath();
      ctx.moveTo(tx, tr.y - tr.hh);
      ctx.lineTo(tx - tr.halfW, tr.y + tr.hh * 0.4);
      ctx.lineTo(tx + tr.halfW, tr.y + tr.hh * 0.4);
      ctx.closePath();
      ctx.fill();
    });

    // Pulsing golden star topper
    const starPulse = 0.85 + Math.sin(t * 4) * 0.2;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(tx, 64, 11 * starPulse, 0, Math.PI * 2);
    ctx.fill();

    // Blinking festive lights on the tree
    const lightColors = ['#fde047', '#f87171', '#4ade80', '#60a5fa', '#fbbf24'];
    const bulbCoords = [
      [-28, 195], [0, 190], [32, 198], [-18, 155], [16, 152], [-10, 118], [14, 122],
    ];
    bulbCoords.forEach(([bx, by], idx) => {
      const glow = Math.sin(t * 5 + idx * 1.3) > -0.2 ? 1 : 0.3;
      ctx.globalAlpha = glow;
      ctx.fillStyle = lightColors[idx % lightColors.length];
      ctx.beginPath();
      ctx.arc(tx + bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Animated falling snowflakes
    ctx.fillStyle = '#ffffff';
    flakes.forEach((fl, i) => {
      const fy = (fl.y + t * fl.speed) % h;
      const fx = (fl.x + Math.sin(t * 1.4 + i) * 14 + w) % w;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(fx, fy, fl.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Festive greeting text on right
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Merry Christmas!', 352, 142);

    ctx.fillStyle = '#f5c66b';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('IT Hardware Side • CPC', 352, 182);

    animTexRef.current.needsUpdate = true;
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Monitor Stand */}
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.24, 0.02, 0.16]} />
        <meshStandardMaterial color="#181a1f" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.1, -0.02]}>
        <boxGeometry args={[0.045, 0.16, 0.03]} />
        <meshStandardMaterial color="#181a1f" roughness={0.45} />
      </mesh>
      {/* Monitor Frame */}
      <mesh position={[0, 0.29, 0]} castShadow>
        <boxGeometry args={[0.66, 0.4, 0.035]} />
        <meshStandardMaterial color="#15181e" roughness={0.38} />
      </mesh>
      {/* Live Animated Christmas Display */}
      <mesh position={[0, 0.29, 0.02]}>
        <planeGeometry args={[0.61, 0.35]} />
        <meshBasicMaterial map={animTex} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Compact PC Tower CPU unit */
function PcTower({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 0.42, 0.4]} />
        <meshStandardMaterial color="#1c1f25" roughness={0.62} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.32, 0.202]}>
        <boxGeometry args={[0.14, 0.035, 0.006]} />
        <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** Full-size interactive IT Hardware Storage Cupboard — click to open double doors revealing laptops & PCs! */
function InteractiveHardwareCupboard({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 5.2);
    const target = open ? Math.PI * 0.58 : 0;
    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        leftDoorRef.current.rotation.y,
        -target,
        speed
      );
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        rightDoorRef.current.rotation.y,
        target,
        speed
      );
    }
  });

  const W = 1.04;
  const H = 2.04;
  const D = 0.52;
  const doorColor = hovered ? '#4b5563' : '#374151';

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setOpen((prev) => !prev);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Back panel */}
      <mesh position={[0, H / 2, -D / 2 + 0.02]} castShadow receiveShadow>
        <boxGeometry args={[W, H, 0.04]} />
        <meshStandardMaterial color="#272e3a" roughness={0.65} metalness={0.25} />
      </mesh>
      {/* Left & Right side walls */}
      <mesh position={[-W / 2 + 0.02, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.04, H, D]} />
        <meshStandardMaterial color="#2d3542" roughness={0.6} metalness={0.28} />
      </mesh>
      <mesh position={[W / 2 - 0.02, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.04, H, D]} />
        <meshStandardMaterial color="#2d3542" roughness={0.6} metalness={0.28} />
      </mesh>
      {/* Top & Bottom panels */}
      <mesh position={[0, H - 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.04, D]} />
        <meshStandardMaterial color="#2d3542" roughness={0.6} metalness={0.28} />
      </mesh>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[W, 0.06, D]} />
        <meshStandardMaterial color="#1f2530" roughness={0.7} />
      </mesh>

      {/* 3 Interior Metal Shelves */}
      {[0.58, 1.12, 1.58].map((sy, i) => (
        <mesh key={i} position={[0, sy, -0.01]} receiveShadow>
          <boxGeometry args={[W - 0.08, 0.028, D - 0.06]} />
          <meshStandardMaterial color="#475569" roughness={0.55} metalness={0.35} />
        </mesh>
      ))}

      {/* === STORED HARDWARE INSIDE THE CUPBOARD === */}
      {/* Top Shelf (y = 1.60): Neatly Stacked Silver & Black Laptops */}
      <group position={[0, 1.6, 0]}>
        {/* Left laptop stack (3 laptops) */}
        {[0, 0.032, 0.064].map((ly, i) => (
          <mesh key={i} position={[-0.24, ly + 0.012, 0.02]} castShadow>
            <boxGeometry args={[0.32, 0.022, 0.24]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#cbd5e1' : '#1e2430'}
              metalness={0.55}
              roughness={0.3}
            />
          </mesh>
        ))}
        {/* Right laptop stack (3 laptops) */}
        {[0, 0.032, 0.064].map((ly, i) => (
          <mesh key={i} position={[0.22, ly + 0.012, 0.02]} castShadow>
            <boxGeometry args={[0.32, 0.022, 0.24]} />
            <meshStandardMaterial
              color={i % 2 === 1 ? '#cbd5e1' : '#1f232b'}
              metalness={0.55}
              roughness={0.3}
            />
          </mesh>
        ))}
        {/* Slightly open demo laptop on top of left stack */}
        <mesh position={[-0.24, 0.16, -0.09]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.31, 0.19, 0.01]} />
          <meshStandardMaterial
            color="#1f232b"
            emissive="#38bdf8"
            emissiveIntensity={open ? 0.35 : 0}
            metalness={0.5}
          />
        </mesh>
      </group>

      {/* Upper-Middle Shelf (y = 1.14): Desktop PC Towers & Spare Monitor */}
      <group position={[0, 1.14, 0]}>
        <PcTower position={[-0.32, 0, 0.02]} rotationY={0} />
        <PcTower position={[-0.08, 0, 0.02]} rotationY={0} />
        {/* Spare LCD Monitor */}
        <mesh position={[0.25, 0.2, 0.02]} castShadow>
          <boxGeometry args={[0.36, 0.26, 0.03]} />
          <meshStandardMaterial color="#111827" roughness={0.35} />
        </mesh>
        <mesh position={[0.25, 0.04, 0.02]}>
          <boxGeometry args={[0.16, 0.08, 0.12]} />
          <meshStandardMaterial color="#1f2937" roughness={0.5} />
        </mesh>
      </group>

      {/* Lower-Middle Shelf (y = 0.60): 3 PC Towers + Network Switch */}
      <group position={[0, 0.6, 0]}>
        <PcTower position={[-0.32, 0, 0.02]} rotationY={0} />
        <PcTower position={[-0.08, 0, 0.02]} rotationY={0} />
        <PcTower position={[0.16, 0, 0.02]} rotationY={0} />
        {/* Network switch with tiny green LEDs */}
        <mesh position={[0.37, 0.06, 0.04]}>
          <boxGeometry args={[0.16, 0.09, 0.26]} />
          <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0.37, 0.07, 0.174]}>
          <boxGeometry args={[0.09, 0.015, 0.005]} />
          <meshStandardMaterial
            color="#22c55e"
            emissive="#22c55e"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Bottom Floor (y = 0.06): Heavy PC Towers & Spare Hardware Boxes */}
      <group position={[0, 0.06, 0]}>
        <PcTower position={[-0.3, 0, 0.02]} rotationY={0} />
        <PcTower position={[-0.06, 0, 0.02]} rotationY={0} />
        <mesh position={[0.25, 0.18, 0.02]} castShadow>
          <boxGeometry args={[0.34, 0.34, 0.36]} />
          <meshStandardMaterial color="#b0895e" roughness={0.85} />
        </mesh>
      </group>

      {/* Soft interior cabinet light when doors swing open */}
      {open && (
        <pointLight
          position={[0, 1.35, 0.35]}
          color="#ffe6ba"
          intensity={1.2}
          distance={2.6}
          decay={2}
        />
      )}

      {/* === CLICKABLE DOUBLE CUPBOARD DOORS === */}
      {/* Left Door Leaf — hinged at x = -W/2 + 0.03, z = +D/2 */}
      <group ref={leftDoorRef} position={[-W / 2 + 0.03, 0, D / 2]}>
        <mesh position={[W / 4 - 0.018, H / 2, 0]} castShadow>
          <boxGeometry args={[W / 2 - 0.04, H - 0.08, 0.026]} />
          <meshStandardMaterial color={doorColor} roughness={0.5} metalness={0.35} />
        </mesh>
        {/* Chrome vertical handle */}
        <mesh position={[W / 2 - 0.08, H / 2, 0.025]}>
          <boxGeometry args={[0.018, 0.18, 0.028]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Right Door Leaf — hinged at x = +W/2 - 0.03, z = +D/2 */}
      <group ref={rightDoorRef} position={[W / 2 - 0.03, 0, D / 2]}>
        <mesh position={[-W / 4 + 0.018, H / 2, 0]} castShadow>
          <boxGeometry args={[W / 2 - 0.04, H - 0.08, 0.026]} />
          <meshStandardMaterial color={doorColor} roughness={0.5} metalness={0.35} />
        </mesh>
        {/* Chrome vertical handle */}
        <mesh position={[-W / 2 + 0.08, H / 2, 0.025]}>
          <boxGeometry args={[0.018, 0.18, 0.028]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

export function HardwareOffice({
  fireDoorTarget,
  hwDoorTarget,
  mahanamaDoorTarget,
  mahanamaUnlocked,
  mahanamaKeypadActive,
  lightingMode,
  onEnterHardwareSide,
  onMahanamaDoorClick,
  onMahanamaUnlock,
  onReturnToMain,
}: HardwareOfficeProps) {
  const carpetTex = useMemo(() => {
    const t = createCarpetTexture();
    t.repeat.set(2, 5);
    return t;
  }, []);
  const tileTex = useMemo(() => createTileFloorTexture(), []);
  const ceilingTex = useMemo(() => createCeilingTexture(), []);
  const fireExitTex = useMemo(() => createFireExitTexture(), []);
  const mahanamaSignTex = useMemo(() => createMahanamaSignTexture(), []);
  const screenTex0 = useMemo(() => createCodeScreenTexture(0), []);
  const screenTex1 = useMemo(() => createCodeScreenTexture(1), []);
  const screenTex2 = useMemo(() => createCodeScreenTexture(2), []);

  const fireDoorRef = useRef<THREE.Group>(null);
  const hwDoorRef = useRef<THREE.Group>(null);
  const mahanamaDoorRef = useRef<THREE.Group>(null);
  const [doorHovered, setDoorHovered] = useState(false);
  const [hwDecorLightsOn, setHwDecorLightsOn] = useState(false);
  const [hwSwitchHovered, setHwSwitchHovered] = useState(false);

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 3.8);
    if (fireDoorRef.current) {
      const target = fireDoorTarget * (Math.PI * 0.48);
      fireDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        fireDoorRef.current.rotation.y,
        target,
        speed
      );
    }
    if (hwDoorRef.current) {
      const target = hwDoorTarget * (Math.PI * 0.48);
      hwDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        hwDoorRef.current.rotation.y,
        target,
        speed
      );
    }
    if (mahanamaDoorRef.current) {
      const target = mahanamaDoorTarget * (Math.PI * 0.48);
      mahanamaDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        mahanamaDoorRef.current.rotation.y,
        target,
        speed
      );
    }
  });

  const ROOM_H = 3.1;

  return (
    <group name="it-hardware-side-wing">
      {/* ===================================================================== */}
      {/* SECTION A: HARDWARE CORRIDOR (z: 11.4 -> 15.2) — Photos 1–5           */}
      {/* ===================================================================== */}
      <group name="hardware-corridor-1">
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.95, 0, 13.3]} receiveShadow>
          <planeGeometry args={[2.1, 3.8]} />
          <meshStandardMaterial map={carpetTex} roughness={0.92} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[3.95, ROOM_H, 13.3]}>
          <planeGeometry args={[2.1, 3.8]} />
          <meshStandardMaterial map={ceilingTex} roughness={0.9} />
        </mesh>
        <mesh position={[5.0, ROOM_H / 2, 13.3]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, 3.8]} />
          <meshStandardMaterial color="#e4e2df" roughness={0.88} />
        </mesh>
        {/* Right corridor wall with doorway cutout for Mr. Mahanama's Office (z: 12.8 -> 13.8) */}
        <mesh position={[2.9, ROOM_H / 2, 12.1]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, 1.4]} />
          <meshStandardMaterial color="#e4e2df" roughness={0.88} />
        </mesh>
        <mesh position={[2.9, ROOM_H / 2, 14.5]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, 1.4]} />
          <meshStandardMaterial color="#e4e2df" roughness={0.88} />
        </mesh>
        <mesh position={[2.9, 2.67, 13.3]} receiveShadow>
          <boxGeometry args={[0.14, 0.86, 1.0]} />
          <meshStandardMaterial color="#e4e2df" roughness={0.88} />
        </mesh>

        {/* === MR. MAHANAMA'S OFFICE DOOR + 3D PIN KEYPAD on Right Hardware Corridor Wall (z = 13.3) === */}
        <group position={[2.92, 0, 13.3]}>
          {/* Outer White Door Frame Jambs & Header */}
          <mesh position={[0, 1.12, -0.5]}>
            <boxGeometry args={[0.08, 2.24, 0.08]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.12, 0.5]}>
            <boxGeometry args={[0.08, 2.24, 0.08]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.22, 0]}>
            <boxGeometry args={[0.08, 0.08, 1.08]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>

          {/* Interactive 3D Electronic PIN Code Keypad Machine right beside Mr. Mahanama's Door */}
          <DoorPinKeypad3D
            position={[0.06, 1.32, 0.68]}
            expectedPin={MAHANAMA_PIN}
            unlocked={mahanamaUnlocked}
            keyboardActive={mahanamaKeypadActive}
            onUnlock={onMahanamaUnlock}
          />

          {/* Clickable Office Door Leaf — hinged at z = -0.46 */}
          <group
            ref={mahanamaDoorRef}
            position={[0.01, 0, -0.46]}
            onClick={(e) => {
              e.stopPropagation();
              onMahanamaDoorClick();
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <group position={[0, 0, 0.46]}>
              <mesh position={[0, 1.1, -0.43]}>
                <boxGeometry args={[0.055, 2.18, 0.07]} />
                <meshStandardMaterial color="#f4f5f7" roughness={0.38} />
              </mesh>
              <mesh position={[0, 1.1, 0.43]}>
                <boxGeometry args={[0.055, 2.18, 0.07]} />
                <meshStandardMaterial color="#f4f5f7" roughness={0.38} />
              </mesh>
              {[0.06, 0.62, 1.16, 1.7, 2.15].map((ry, j) => (
                <mesh key={j} position={[0, ry, 0]}>
                  <boxGeometry args={[0.055, 0.06, 0.92]} />
                  <meshStandardMaterial color="#f4f5f7" roughness={0.38} />
                </mesh>
              ))}
              <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 1.1, 0]}>
                <planeGeometry args={[0.82, 2.04]} />
                <meshPhysicalMaterial
                  color="#d2e0f0"
                  transparent
                  opacity={0.28}
                  roughness={0.18}
                  side={2}
                />
              </mesh>
              <mesh position={[0.048, 1.04, 0.35]}>
                <boxGeometry args={[0.07, 0.18, 0.065]} />
                <meshStandardMaterial color="#ffffff" roughness={0.35} />
              </mesh>
              <mesh position={[0.036, 1.44, 0]} rotation={[0, Math.PI / 2, 0]}>
                <boxGeometry args={[0.46, 0.175, 0.014]} />
                <meshStandardMaterial
                  map={mahanamaSignTex}
                  roughness={0.32}
                  metalness={0.22}
                />
              </mesh>
              <group position={[0.038, 1.88, 0]} rotation={[0, Math.PI / 2, 0]}>
                <mesh>
                  <torusGeometry args={[0.14, 0.036, 10, 22]} />
                  <meshStandardMaterial color="#165a34" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.14, 0.025]}>
                  <boxGeometry args={[0.08, 0.045, 0.025]} />
                  <meshStandardMaterial color="#b91c1c" roughness={0.5} />
                </mesh>
              </group>
            </group>
          </group>
        </group>

        {/* PC Tower Stacks neatly flanking Mr. Mahanama's Doorway */}
        {[11.68, 11.92, 12.16, 12.4, 14.3, 14.54].map((z, i) => (
          <group key={i} position={[3.16, 0, z]}>
            <PcTower position={[0, 0, 0]} rotationY={Math.PI / 2} />
            <PcTower position={[0, 0.42, 0]} rotationY={Math.PI / 2} />
            <mesh position={[0, 1.02, 0]} castShadow>
              <boxGeometry args={[0.06, 0.34, 0.2]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.5} />
            </mesh>
          </group>
        ))}

        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[4.76, 0.14, 11.8 + i * 0.34]} castShadow>
            <boxGeometry args={[0.22, 0.28, 0.28]} />
            <meshStandardMaterial color="#181b22" roughness={0.65} />
          </mesh>
        ))}

        <mesh position={[3.26, 0.26, 14.88]} castShadow>
          <boxGeometry args={[0.42, 0.48, 0.38]} />
          <meshStandardMaterial color="#b0895e" roughness={0.85} />
        </mesh>

        {/* DOOR 3: Clickable FIRE EXIT Glass Door (z = 15.2) */}
        <group position={[0, 0, 15.2]}>
          <mesh position={[3.0, ROOM_H / 2, 0]}>
            <boxGeometry args={[0.14, ROOM_H, 0.1]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          <mesh position={[4.86, ROOM_H / 2, 0]}>
            <boxGeometry args={[0.24, ROOM_H, 0.1]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          <mesh position={[3.92, 2.24, 0]}>
            <boxGeometry args={[1.86, 0.09, 0.1]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          <mesh position={[3.92, 2.42, -0.06]} rotation={[0, Math.PI, 0]}>
            <boxGeometry args={[0.56, 0.2, 0.04]} />
            <meshStandardMaterial
              map={fireExitTex}
              emissiveMap={fireExitTex}
              emissive="#10b981"
              emissiveIntensity={1.5}
              toneMapped={false}
            />
          </mesh>
          <group
            ref={fireDoorRef}
            position={[3.08, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onEnterHardwareSide();
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <group position={[0.84, 0, 0]}>
              <mesh position={[-0.81, 1.1, 0]}>
                <boxGeometry args={[0.07, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              <mesh position={[0.81, 1.1, 0]}>
                <boxGeometry args={[0.07, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              {[0.06, 1.06, 2.16].map((ry, j) => (
                <mesh key={j} position={[0, ry, 0]}>
                  <boxGeometry args={[1.66, 0.065, 0.055]} />
                  <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
                </mesh>
              ))}
              <mesh position={[0, 1.11, 0]}>
                <planeGeometry args={[1.56, 2.04]} />
                <meshPhysicalMaterial color="#d2e0f0" transparent opacity={0.22} side={2} />
              </mesh>
            </group>
          </group>
        </group>

        <pointLight position={[3.95, 2.6, 13.4]} color="#ffe1b0" intensity={1.7} distance={6.5} decay={1.8} />
      </group>

      {/* ===================================================================== */}
      {/* SECTION B: STORAGE RACK, YELLOW TROLLEY & WATER DISPENSER (z:15.2->18.6) */}
      {/* ===================================================================== */}
      <group name="hardware-vestibule">
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.95, 0, 16.9]} receiveShadow>
          <planeGeometry args={[2.3, 3.4]} />
          <meshStandardMaterial map={tileTex} roughness={0.45} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[3.95, ROOM_H, 16.9]}>
          <planeGeometry args={[2.3, 3.4]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.8} />
        </mesh>
        <mesh position={[5.1, ROOM_H / 2, 16.9]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, 3.4]} />
          <meshStandardMaterial color="#e6e4e0" roughness={0.85} />
        </mesh>
        <mesh position={[2.8, ROOM_H / 2, 16.9]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, 3.4]} />
          <meshStandardMaterial color="#e6e4e0" roughness={0.85} />
        </mesh>

        <group position={[4.78, 0, 16.5]}>
          {[0.35, 0.95, 1.55, 2.15].map((sy, i) => (
            <mesh key={i} position={[0, sy, 0]} castShadow>
              <boxGeometry args={[0.48, 0.04, 2.1]} />
              <meshStandardMaterial color="#9c7a54" roughness={0.8} />
            </mesh>
          ))}
          {[-0.98, 0, 0.98].map((sz, i) => (
            <mesh key={i} position={[-0.22, 1.1, sz]}>
              <boxGeometry args={[0.04, 2.2, 0.04]} />
              <meshStandardMaterial color="#6b5338" roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 1.78, -0.5]} castShadow>
            <boxGeometry args={[0.38, 0.36, 0.55]} />
            <meshStandardMaterial color="#b89368" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.78, 0.3]} castShadow>
            <boxGeometry args={[0.36, 0.38, 0.6]} />
            <meshStandardMaterial color="#1f242d" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow>
            <boxGeometry args={[0.36, 0.38, 0.85]} />
            <meshStandardMaterial color="#272c36" roughness={0.65} />
          </mesh>
        </group>

        <group position={[4.25, 0, 17.5]}>
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[0.52, 0.05, 0.78]} />
            <meshStandardMaterial color="#eab308" roughness={0.45} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.45, 0.36]}>
            <boxGeometry args={[0.46, 0.03, 0.03]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
          </mesh>
          {[-0.22, 0.22].map((hx, i) => (
            <mesh key={i} position={[hx, 0.29, 0.36]}>
              <cylinderGeometry args={[0.015, 0.015, 0.34, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
            </mesh>
          ))}
        </group>

        <group position={[4.75, 0, 18.22]}>
          <mesh position={[0, 0.48, 0]} castShadow>
            <boxGeometry args={[0.34, 0.96, 0.34]} />
            <meshStandardMaterial color="#f1f3f5" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.16, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.4, 16]} />
            <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.78} roughness={0.15} />
          </mesh>
        </group>

        {/* DOOR 4: Wreath Glass Door Entering IT Hardware Side (z = 18.6) */}
        <group position={[0, 0, 18.6]}>
          <mesh position={[3.0, ROOM_H / 2, 0]}>
            <boxGeometry args={[0.14, ROOM_H, 0.12]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          <mesh position={[4.86, ROOM_H / 2, 0]}>
            <boxGeometry args={[0.24, ROOM_H, 0.12]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          <mesh position={[3.92, 2.24, 0]}>
            <boxGeometry args={[1.86, 0.09, 0.12]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>

          <group
            ref={hwDoorRef}
            position={[3.08, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onReturnToMain();
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setDoorHovered(true);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setDoorHovered(false);
              document.body.style.cursor = 'auto';
            }}
          >
            <group position={[0.84, 0, 0]}>
              <mesh position={[-0.81, 1.1, 0]}>
                <boxGeometry args={[0.07, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              <mesh position={[0.81, 1.1, 0]}>
                <boxGeometry args={[0.07, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              {[0.06, 1.06, 2.16].map((ry, j) => (
                <mesh key={j} position={[0, ry, 0]}>
                  <boxGeometry args={[1.66, 0.065, 0.055]} />
                  <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
                </mesh>
              ))}
              <mesh position={[0, 1.11, 0]}>
                <planeGeometry args={[1.56, 2.04]} />
                <meshPhysicalMaterial
                  color={doorHovered ? '#fef3c7' : '#d2e0f0'}
                  transparent
                  opacity={doorHovered ? 0.34 : 0.22}
                  side={2}
                />
              </mesh>
              {/* Christmas Wreath on Door 4 */}
              <mesh position={[0, 1.5, 0]}>
                <torusGeometry args={[0.18, 0.045, 10, 24]} />
                <meshStandardMaterial color="#166534" roughness={0.8} />
              </mesh>
              <mesh position={[0, 1.67, 0.04]}>
                <boxGeometry args={[0.09, 0.05, 0.03]} />
                <meshStandardMaterial color="#dc2626" roughness={0.5} />
              </mesh>
            </group>
          </group>
        </group>

        <pointLight position={[3.95, 2.6, 16.9]} color="#fff1d6" intensity={1.8} distance={6.5} decay={1.8} />
      </group>

      {/* ===================================================================== */}
      {/* SECTION C: IT HARDWARE SIDE ROOM (shifted +5 on X so Door 4 sits on   */}
      {/* the right window side, world x: 2.8 -> 11.2, z: 18.6 -> 27.0)         */}
      {/* ===================================================================== */}
      <group name="it-hardware-side-room" position={[5.0, 0, 0]}>
        {/* Cream ceramic tiled floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.0, 0, 22.8]} receiveShadow>
          <planeGeometry args={[8.4, 8.4]} />
          <meshStandardMaterial map={tileTex} roughness={0.42} metalness={0.05} />
        </mesh>

        {/* Acoustic drop ceiling */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[2.0, ROOM_H, 22.8]}>
          <planeGeometry args={[8.4, 8.4]} />
          <meshStandardMaterial map={ceilingTex} roughness={0.9} />
        </mesh>

        {/* Central Square Beige Ceiling Cassette AC Unit (photos 10–11) */}
        <group position={[2.0, ROOM_H - 0.04, 23.6]}>
          <mesh>
            <boxGeometry args={[0.92, 0.08, 0.92]} />
            <meshStandardMaterial color="#d9c6a5" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.042, 0]}>
            <boxGeometry args={[0.62, 0.01, 0.62]} />
            <meshStandardMaterial color="#8f7d60" roughness={0.8} />
          </mesh>
        </group>

        {/* Walls (Door 4 cutout sits at local x: -2.0 -> -0.14 = world x: 3.0 -> 4.86) */}
        <mesh position={[2.0, ROOM_H / 2, 27.0]} receiveShadow>
          <boxGeometry args={[8.4, ROOM_H, 0.14]} />
          <meshStandardMaterial color="#e5e3df" roughness={0.88} />
        </mesh>
        {/* Front wall right of Door 4 (local x: -2.2 -> -2.0) */}
        <mesh position={[-2.1, ROOM_H / 2, 18.6]} receiveShadow>
          <boxGeometry args={[0.2, ROOM_H, 0.14]} />
          <meshStandardMaterial color="#e5e3df" roughness={0.88} />
        </mesh>
        {/* Front wall left of Door 4 (local x: -0.14 -> +6.2, width 6.34) */}
        <mesh position={[3.03, ROOM_H / 2, 18.6]} receiveShadow>
          <boxGeometry args={[6.34, ROOM_H, 0.14]} />
          <meshStandardMaterial color="#e5e3df" roughness={0.88} />
        </mesh>

        {/* Interactive 3D Wall Light Switch beside Door 4 (turns IT Hardware Side decoration lights ON/OFF) */}
        <group
          position={[0.2, 1.32, 18.685]}
          rotation={[0, Math.PI, 0]}
          onClick={(e) => {
            e.stopPropagation();
            setHwDecorLightsOn((prev) => !prev);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHwSwitchHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHwSwitchHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Switch faceplate */}
          <mesh castShadow>
            <boxGeometry args={[0.11, 0.145, 0.018]} />
            <meshStandardMaterial
              color={hwSwitchHovered ? '#ffffff' : '#f1f3f5'}
              roughness={0.35}
            />
          </mesh>
          {/* Recessed inner bezel */}
          <mesh position={[0, -0.005, -0.008]}>
            <boxGeometry args={[0.052, 0.072, 0.008]} />
            <meshStandardMaterial color="#cfd4dc" roughness={0.45} />
          </mesh>
          {/* Tilting rocker paddle (tilts up when ON, down when OFF) */}
          <mesh
            position={[0, -0.005, -0.016]}
            rotation={[hwDecorLightsOn ? -0.26 : 0.26, 0, 0]}
          >
            <boxGeometry args={[0.042, 0.062, 0.014]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive={hwSwitchHovered ? '#f5c66b' : '#000000'}
              emissiveIntensity={hwSwitchHovered ? 0.35 : 0}
              roughness={0.3}
            />
          </mesh>
          {/* Glowing indicator LED above rocker */}
          <mesh position={[0, 0.048, -0.012]}>
            <sphereGeometry args={[0.0075, 10, 10]} />
            <meshStandardMaterial
              color={hwDecorLightsOn ? '#ffbe44' : '#64748b'}
              emissive={hwDecorLightsOn ? '#ff9922' : '#334155'}
              emissiveIntensity={hwDecorLightsOn ? 2.6 : 0.35}
              toneMapped={false}
            />
          </mesh>
        </group>
        <mesh position={[6.2, ROOM_H / 2, 22.8]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, 8.4]} />
          <meshStandardMaterial color="#e5e3df" roughness={0.88} />
        </mesh>
        <mesh position={[-2.2, ROOM_H / 2, 22.8]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, 8.4]} />
          <meshStandardMaterial color="#e5e3df" roughness={0.88} />
        </mesh>

        {/* Tall Red-and-White Vertical Blinds on Right Window Wall (x = -2.08, photos 8 & 11) */}
        {[20.4, 24.4].map((wz, wIdx) => (
          <group key={wIdx} position={[-2.08, 1.55, wz]}>
            {Array.from({ length: 12 }, (_, s) => (
              <mesh key={s} position={[0, 0, -0.82 + s * 0.15]} castShadow>
                <boxGeometry args={[0.015, 2.35, 0.12]} />
                <meshStandardMaterial
                  color={s <= 1 || s >= 10 ? '#b91c2c' : '#e5e7eb'}
                  roughness={0.75}
                />
              </mesh>
            ))}
            {/* Silver window safety rail (photo 8) */}
            <mesh position={[0.06, -0.4, 0]}>
              <boxGeometry args={[0.03, 0.03, 1.8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
            </mesh>
          </group>
        ))}

        {/* === MIDDLE WALL DIVIDER (z = 21.8, Photos 8 & 10) === */}
        {/* Divides the 3 front tables from the 3 back tables, with pine garland + fairy lights */}
        <group position={[0.1, 0, 21.8]}>
          {/* Grey half-height cubicle partition (from x = -2.15 to +2.35) */}
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.5, 1.3, 0.08]} />
            <meshStandardMaterial color="#b6bcc4" roughness={0.75} />
          </mesh>
          {/* Vertical corner support pole wrapped in festive tinsel */}
          <mesh position={[2.25, ROOM_H / 2, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, ROOM_H, 12]} />
            <meshStandardMaterial color="#166534" roughness={0.7} />
          </mesh>
        </group>

        {/* ================================================================= */}
        {/* BEFORE MIDDLE WALL: 3 TABLES (Photos 8.jpeg & 9.jpeg)             */}
        {/* ================================================================= */}

        {/* FRONT TABLE 1 — Front-Right Window Desk rotated 180° with person seated in blue chair (Photo 8.jpeg) */}
        <group position={[-0.55, 0, 20.55]} rotation={[0, -Math.PI / 2, 0]}>
          <HwDesk width={1.38} depth={0.72} />
          <HwMonitor position={[-0.05, 0.75, -0.1]} rotationY={0} screenTex={screenTex0} />
          {/* Rolling side cabinet with open black laptop (Photo 8.jpeg) */}
          <mesh position={[0.95, 0.32, 0.05]} castShadow>
            <boxGeometry args={[0.45, 0.64, 0.54]} />
            <meshStandardMaterial color="#cfd3d9" roughness={0.55} />
          </mesh>
          <mesh position={[0.95, 0.66, 0.05]} castShadow>
            <boxGeometry args={[0.32, 0.02, 0.22]} />
            <meshStandardMaterial color="#1f232b" roughness={0.4} />
          </mesh>
          {/* Small stylized Christmas tree on Table 1 */}
          <MiniTableTree position={[-0.48, 0.75, -0.14]} rotationY={0.3} scale={0.92} />
          {/* Blue swivel chair on window side facing out into room + seated person */}
          <HwChair position={[-0.05, 0, 0.76]} rotationY={Math.PI} color="#34627a" />
          <SirCharacter
            position={[-0.05, 0, 0.7]}
            rotationY={Math.PI}
            outfitColor="#d8e3f2"
            hoverOutfitColor="#eaf2ff"
            lowerColor="#1e2430"
          />
        </group>

        {/* FRONT TABLE 2 — Front-Center Partition Desk rotated 180° with person seated (Photo 8.jpeg) */}
        <group position={[1.05, 0, 20.5]} rotation={[0, 0, 0]}>
          <HwDesk width={1.36} depth={0.7} />
          <HwMonitor position={[0.18, 0.75, -0.1]} rotationY={-0.1} screenTex={screenTex1} />
          {/* Under-desk PC tower (Photo 8.jpeg) */}
          <PcTower position={[-0.35, 0, 0.05]} rotationY={0} />
          {/* Small stylized Christmas tree on Table 2 */}
          <MiniTableTree position={[-0.48, 0.75, -0.12]} rotationY={-0.4} scale={0.92} />
          <HwChair position={[0.05, 0, 0.74]} rotationY={Math.PI} color="#1b1e24" />
          <SirCharacter
            position={[0.05, 0, 0.68]}
            rotationY={Math.PI}
            outfitColor="#d1fae5"
            hoverOutfitColor="#ecfdf5"
            lowerColor="#1e2430"
          />
        </group>

        {/* FRONT TABLE 3 — IT Hardware Side Head's Desk on Left Wall facing straight out (Photo 9.jpeg) */}
        <group position={[4.85, 0, 20.55]} rotation={[0, -Math.PI / 2, 0]}>
          <HwDesk width={1.52} depth={0.76} />
          <HwMonitor position={[0.05, 0.75, -0.06]} rotationY={Math.PI} screenTex={screenTex2} />
          {/* Colorful office folders on desk right side (Photo 9.jpeg) */}
          <mesh position={[-0.42, 0.85, -0.08]} castShadow>
            <boxGeometry args={[0.06, 0.2, 0.22]} />
            <meshStandardMaterial color="#15803d" roughness={0.65} />
          </mesh>
          <mesh position={[-0.49, 0.85, -0.08]} castShadow>
            <boxGeometry args={[0.06, 0.2, 0.22]} />
            <meshStandardMaterial color="#eab308" roughness={0.65} />
          </mesh>
          {/* Desk calendar stand (Photo 9.jpeg) */}
          <mesh position={[0.52, 0.83, 0.12]} rotation={[0.2, -0.3, 0]} castShadow>
            <boxGeometry args={[0.18, 0.16, 0.04]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
          {/* Small stylized Christmas tree on Head's desk */}
          <MiniTableTree position={[-0.58, 0.75, 0.14]} rotationY={0.4} scale={0.95} />
          {/* Executive chair behind desk + IT Hardware Side Head (click for "Merry Christmas!") */}
          <HwChair position={[0.05, 0, -0.74]} rotationY={0} color="#181a20" />
          <SirCharacter
            position={[0.05, 0, -0.68]}
            rotationY={0}
            outfitColor="#e5edf7"
            hoverOutfitColor="#f4f8ff"
            lowerColor="#1e2430"
          />
          {/* Warm overhead accent light highlighting Head's desk */}
          <pointLight
            position={[0, 1.85, 0.35]}
            color="#ffdca0"
            intensity={1.6}
            distance={4.2}
            decay={1.8}
          />
        </group>

        {/* Supporting Front-Zone Details from Photos 9 & 10 */}
        {/* Red lounge chair with black laser printer (Photo 10.jpeg) */}
        <group position={[2.25, 0, 20.95]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.7, 0.48, 0.66]} />
            <meshStandardMaterial color="#991b1b" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.62, 0.26]} castShadow>
            <boxGeometry args={[0.7, 0.54, 0.14]} />
            <meshStandardMaterial color="#991b1b" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.62, -0.04]} castShadow>
            <boxGeometry args={[0.42, 0.28, 0.36]} />
            <meshStandardMaterial color="#181b20" roughness={0.5} />
          </mesh>
        </group>

        {/* Two Full-Size Interactive IT Hardware Cupboards along open front wall (click to open!) */}
        <InteractiveHardwareCupboard position={[2.2, 0, 18.96]} rotationY={0} />
        <InteractiveHardwareCupboard position={[3.36, 0, 18.96]} rotationY={0} />

        {/* Tall Grey Metal Cabinet on Front-Left (Photo 9.jpeg) + Small Stylized Santa on Top */}
        <group position={[5.68, 0, 19.35]}>
          <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 1.56, 0.92]} />
            <meshStandardMaterial color="#8d939c" metalness={0.3} roughness={0.55} />
          </mesh>
          <TinySanta position={[0, 1.56, 0]} rotationY={-0.85} scale={0.95} />
        </group>

        {/* ================================================================= */}
        {/* AFTER MIDDLE WALL: 3 MATCHING WHITE TABLES (Back-by-Back Column)  */}
        {/* All 3 seated team members are men, facing straight forward (-z)   */}
        {/* ================================================================= */}

        {/* BACK MAIN TABLE 1 (Front-most) */}
        <group position={[-0.65, 0, 22.65]} rotation={[0, 0, 0]}>
          <HwDesk width={1.38} depth={0.7} />
          <HwMonitor position={[-0.18, 0.75, -0.1]} rotationY={0.1} screenTex={screenTex0} />
          <MiniTableTree position={[0.48, 0.75, -0.12]} rotationY={0.2} scale={0.92} />
          <HwChair position={[0.05, 0, 0.72]} rotationY={Math.PI} color="#1b1e24" />
          <SirCharacter
            position={[0.05, 0, 0.66]}
            rotationY={Math.PI}
            outfitColor="#dbeafe"
            hoverOutfitColor="#eff6ff"
            lowerColor="#1e2430"
          />
        </group>

        {/* BACK MAIN TABLE 2 (Directly behind Table 1) */}
        <group position={[-0.65, 0, 24.2]} rotation={[0, 0, 0]}>
          <HwDesk width={1.38} depth={0.7} />
          <HwMonitor position={[-0.18, 0.75, -0.1]} rotationY={0.05} screenTex={screenTex1} />
          <MiniTableTree position={[0.48, 0.75, -0.12]} rotationY={-0.3} scale={0.92} />
          <HwChair position={[0.05, 0, 0.72]} rotationY={Math.PI} color="#1b1e24" />
          <SirCharacter
            position={[0.05, 0, 0.66]}
            rotationY={Math.PI}
            outfitColor="#d1fae5"
            hoverOutfitColor="#ecfdf5"
            lowerColor="#1e293b"
          />
        </group>

        {/* BACK MAIN TABLE 3 (Directly behind Table 2) */}
        <group position={[-0.65, 0, 25.75]} rotation={[0, 0, 0]}>
          <HwDesk width={1.38} depth={0.7} />
          <HwMonitor position={[-0.18, 0.75, -0.1]} rotationY={-0.08} screenTex={screenTex2} />
          <MiniTableTree position={[0.48, 0.75, -0.12]} rotationY={0.4} scale={0.92} />
          <HwCandle position={[0.22, 0.75, -0.16]} height={0.11} />
          <HwChair position={[0.05, 0, 0.72]} rotationY={Math.PI} color="#1b1e24" />
          <SirCharacter
            position={[0.05, 0, 0.66]}
            rotationY={Math.PI}
            outfitColor="#fef3c7"
            hoverOutfitColor="#fffbeb"
            lowerColor="#1f2937"
          />
        </group>

        {/* Warm Brown Wooden Desk right next to the last desk in the row (Photo 11.jpeg) */}
        <group position={[0.95, 0, 25.75]} rotation={[0, 0, 0]}>
          {/* Brown wood tabletop */}
          <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.04, 0.66]} />
            <meshStandardMaterial color="#8b5a2b" roughness={0.55} />
          </mesh>
          {/* Side panels */}
          {[-0.45, 0.45].map((sx, i) => (
            <mesh key={i} position={[sx, 0.36, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.036, 0.72, 0.6]} />
              <meshStandardMaterial color="#754921" roughness={0.62} />
            </mesh>
          ))}
          {/* Back modesty panel & lower wood shelf */}
          <mesh position={[0, 0.48, -0.28]}>
            <boxGeometry args={[0.88, 0.42, 0.025]} />
            <meshStandardMaterial color="#6b421d" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.24, -0.02]}>
            <boxGeometry args={[0.86, 0.03, 0.48]} />
            <meshStandardMaterial color="#754921" roughness={0.62} />
          </mesh>
          {/* Mini stylized Christmas tree & mug on brown desk */}
          <MiniTableTree position={[0.26, 0.75, -0.12]} rotationY={-0.25} scale={0.92} />
          <mesh position={[-0.22, 0.795, -0.06]} castShadow>
            <cylinderGeometry args={[0.038, 0.035, 0.09, 12]} />
            <meshStandardMaterial color="#991b1b" roughness={0.35} />
          </mesh>
          <HwChair position={[0, 0, 0.7]} rotationY={Math.PI} color="#1b1e24" />
        </group>

        {/* === BACK-LEFT HARDWARE REPAIR BENCH (Grounded + Upper Shelf + Rich IT Gear, Photo 12) === */}
        <group position={[5.48, 0, 24.5]}>
          {/* Main workbench tabletop */}
          <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.04, 3.85]} />
            <meshStandardMaterial color="#d4d8de" roughness={0.55} />
          </mesh>
          {/* Grounded workbench support legs & back modesty panel */}
          {[-1.85, -0.6, 0.65, 1.85].map((lz, i) => (
            <mesh key={i} position={[0, 0.36, lz]} castShadow receiveShadow>
              <boxGeometry args={[0.84, 0.72, 0.04]} />
              <meshStandardMaterial color="#b4b9c2" roughness={0.68} />
            </mesh>
          ))}
          <mesh position={[0.42, 0.98, 0.45]} receiveShadow>
            <boxGeometry args={[0.04, 0.56, 2.55]} />
            <meshStandardMaterial color="#cbd0d8" roughness={0.65} />
          </mesh>

          {/* Raised Upper Equipment Shelf along wall (right half of bench, matching photo!) */}
          <mesh position={[0.28, 1.26, 0.45]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.035, 2.55]} />
            <meshStandardMaterial color="#374151" roughness={0.6} />
          </mesh>

          {/* === LEFT HALF: DOUBLE-STACKED PC TOWERS + BEIGE DOT-MATRIX PRINTER === */}
          {/* Bottom row of 5 PC towers with white inventory label stickers */}
          {Array.from({ length: 5 }, (_, i) => {
            const tz = -1.62 + i * 0.22;
            return (
              <group key={i} position={[0.14, 0.75, tz]}>
                <PcTower position={[0, 0, 0]} rotationY={-Math.PI / 2} />
                {/* White asset sticker strip on front */}
                <mesh position={[-0.205, 0.34, 0]}>
                  <boxGeometry args={[0.005, 0.04, 0.12]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
                </mesh>
              </group>
            );
          })}
          {/* Second tier: 2 tall PC towers stacked on top */}
          <PcTower position={[0.14, 1.17, -0.96]} rotationY={-Math.PI / 2} />
          <PcTower position={[0.14, 1.17, -0.74]} rotationY={-Math.PI / 2} />

          {/* Detailed Beige Dot-Matrix Printer perched on top of front PC towers */}
          <group position={[0.12, 1.17, -1.42]}>
            <mesh position={[0, 0.13, 0]} castShadow>
              <boxGeometry args={[0.42, 0.24, 0.56]} />
              <meshStandardMaterial color="#d8d4cb" roughness={0.58} />
            </mesh>
            {/* Sloped paper feed cover */}
            <mesh position={[-0.04, 0.25, 0.02]} rotation={[0, 0, 0.18]}>
              <boxGeometry args={[0.32, 0.04, 0.48]} />
              <meshStandardMaterial color="#e5e2da" roughness={0.5} />
            </mesh>
            {/* Control keypad panel on front-left */}
            <mesh position={[-0.212, 0.13, -0.18]}>
              <boxGeometry args={[0.01, 0.12, 0.13]} />
              <meshStandardMaterial color="#b8b4aa" roughness={0.5} />
            </mesh>
          </group>

          {/* === UPPER SHELF GEAR (Tools, Cleaning Bottles, Parts Basket, Boxes) === */}
          {/* Stacked dark parts boxes & yellow cloth */}
          <mesh position={[0.26, 1.35, -0.45]} castShadow>
            <boxGeometry args={[0.24, 0.14, 0.34]} />
            <meshStandardMaterial color="#1f2937" roughness={0.7} />
          </mesh>
          <mesh position={[0.22, 1.34, -0.22]} rotation={[0.15, 0.2, -0.3]} castShadow>
            <boxGeometry args={[0.2, 0.16, 0.18]} />
            <meshStandardMaterial color="#b4832c" roughness={0.9} />
          </mesh>
          {/* Blue translucent cleaning / alcohol bottles */}
          <mesh position={[0.24, 1.35, 0.02]} castShadow>
            <cylinderGeometry args={[0.032, 0.034, 0.15, 12]} />
            <meshStandardMaterial color="#0284c7" roughness={0.35} />
          </mesh>
          <mesh position={[0.26, 1.34, 0.16]} castShadow>
            <cylinderGeometry args={[0.028, 0.03, 0.12, 12]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.35} />
          </mesh>
          {/* Spare network switch & router stack */}
          <mesh position={[0.28, 1.32, 0.55]} castShadow>
            <boxGeometry args={[0.24, 0.08, 0.42]} />
            <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.45} />
          </mesh>
          {/* Blue plastic tool caddy / parts basket (matching photo!) */}
          <mesh position={[0.28, 1.36, 1.08]} castShadow>
            <boxGeometry args={[0.24, 0.16, 0.28]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
          </mesh>
          {/* Spare hardware box & tape roll at far right */}
          <mesh position={[0.28, 1.35, 1.48]} castShadow>
            <boxGeometry args={[0.24, 0.14, 0.28]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.6} />
          </mesh>

          {/* === MAIN BENCH SURFACE: MONITORS, BACKPACK, OPEN PC, BOTTLES === */}
          {/* Lying-down black PC case being repaired */}
          <mesh position={[-0.14, 0.84, -0.58]} castShadow>
            <boxGeometry args={[0.42, 0.18, 0.42]} />
            <meshStandardMaterial color="#181b22" roughness={0.6} />
          </mesh>
          {/* Black technician backpack resting on bench */}
          <mesh position={[-0.08, 0.96, -0.05]} rotation={[0.1, -0.25, 0.15]} castShadow>
            <boxGeometry args={[0.26, 0.42, 0.32]} />
            <meshStandardMaterial color="#15181e" roughness={0.88} />
          </mesh>
          {/* Two testing desktop monitors along the right side of bench */}
          <HwMonitor position={[0.18, 0.75, 0.78]} rotationY={-Math.PI / 2} screenTex={screenTex0} />
          <HwMonitor position={[0.18, 0.75, 1.45]} rotationY={-Math.PI / 2} screenTex={screenTex2} />
          {/* Testing keyboard */}
          <mesh position={[-0.14, 0.76, 0.78]}>
            <boxGeometry args={[0.15, 0.018, 0.42]} />
            <meshStandardMaterial color="#1f242d" roughness={0.55} />
          </mesh>
          {/* Green & Silver water bottles / thermoses (matching photo!) */}
          <mesh position={[-0.24, 0.87, 1.15]} castShadow>
            <cylinderGeometry args={[0.036, 0.036, 0.24, 14]} />
            <meshStandardMaterial color="#65a30d" roughness={0.35} />
          </mesh>
          <mesh position={[-0.28, 0.85, 1.26]} castShadow>
            <cylinderGeometry args={[0.034, 0.034, 0.2, 14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.25} />
          </mesh>
          {/* Small stylized Christmas tree on the repair bench */}
          <MiniTableTree position={[-0.18, 0.75, 1.68]} rotationY={-0.6} scale={0.85} />

          {/* === UNDER-BENCH STORAGE (Extra PCs, UPS & Parts Boxes) === */}
          <PcTower position={[0.05, 0, -1.25]} rotationY={-Math.PI / 2} />
          <PcTower position={[0.05, 0, -0.98]} rotationY={-Math.PI / 2} />
          <mesh position={[0.06, 0.2, 0.1]} castShadow>
            <boxGeometry args={[0.42, 0.4, 0.54]} />
            <meshStandardMaterial color="#b0895e" roughness={0.85} />
          </mesh>
          <mesh position={[0.06, 0.16, 1.25]} castShadow>
            <boxGeometry args={[0.38, 0.32, 0.44]} />
            <meshStandardMaterial color="#1e2430" roughness={0.65} />
          </mesh>
        </group>

        {/* Two Interactive Back-Wall Cupboards (click either to open double doors & view laptops/PCs!) */}
        {/* Left Back-Wall Cupboard + Vintage Retro CRT Monitor on Top */}
        <group position={[3.45, 0, 26.55]}>
          <InteractiveHardwareCupboard position={[0, 0, 0]} rotationY={Math.PI} />
          {/* Vintage Beige Retro CRT Computer perched cleanly on top (y = 2.04) */}
          <mesh position={[0, 2.11, 0]} castShadow>
            <boxGeometry args={[0.42, 0.14, 0.36]} />
            <meshStandardMaterial color="#d6ceb8" roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.35, 0]} castShadow>
            <boxGeometry args={[0.36, 0.34, 0.32]} />
            <meshStandardMaterial color="#cfc6ae" roughness={0.6} />
          </mesh>
        </group>

        {/* Right Back-Wall Cupboard + Green Tinsel + Live Animated Uploadable Christmas Monitor */}
        <group position={[2.28, 0, 26.55]}>
          <InteractiveHardwareCupboard position={[0, 0, 0]} rotationY={Math.PI} />
          {/* Green festive tinsel strip across top front edge */}
          <mesh position={[0, 2.07, -0.24]}>
            <boxGeometry args={[1.06, 0.075, 0.075]} />
            <meshStandardMaterial color="#15803d" emissive="#22c55e" emissiveIntensity={0.35} />
          </mesh>
          {/* Live Animated Christmas Monitor (click to upload your own video or image!) */}
          <ChristmasCabinetMonitor position={[0, 2.05, 0]} rotationY={Math.PI} />
        </group>

        {/* Handmade Paper-Craft Christmas Tree Artwork with Twinkling Lights on Back Wall */}
        <PaperWallChristmasTree
          position={[0.72, 1.62, 26.92]}
          lightingMode={lightingMode}
          enabled={hwDecorLightsOn}
        />

        {/* ================================================================= */}
        {/* MAIN-OFFICE-STYLE CHRISTMAS DECORATIONS (No Big Floor Tree!)      */}
        {/* ================================================================= */}

        {/* === MIDDLE WALL DIVIDER & CORNERS DECORATIONS (z = 21.8) === */}
        {/* Twinkling Pine Garland along the Middle Partition Wall Top */}
        <HwFairyLightString
          start={[-2.1, 1.34, 21.8]}
          end={[2.35, 1.34, 21.8]}
          sag={0.07}
          count={24}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={0.4}
          enabled={hwDecorLightsOn}
        />
        {/* Spiral Twinkling Fairy Lights + Garland up the Middle Wall Corner Pole */}
        <HwSpiralPoleLights position={[2.35, 0, 21.8]} height={2.96} lightingMode={lightingMode} enabled={hwDecorLightsOn} />

        {/* Festive Pine + Red Velvet Bow + Baubles at Middle Wall Corners */}
        {/* 1) Aisle-side mid-rail corner */}
        <HwMiddleCornerCluster
          position={[2.35, 1.34, 21.8]}
          lightingMode={lightingMode}
          withHangingBaubles
          enabled={hwDecorLightsOn}
        />
        {/* 2) Aisle-side top ceiling pole corner */}
        <HwMiddleCornerCluster
          position={[2.35, 2.94, 21.8]}
          lightingMode={lightingMode}
          withHangingBaubles
          enabled={hwDecorLightsOn}
        />
        {/* 3) Window-side wall junction corner */}
        <HwMiddleCornerCluster
          position={[-2.04, 1.34, 21.8]}
          rotationY={Math.PI / 2}
          lightingMode={lightingMode}
          withHangingBaubles
          enabled={hwDecorLightsOn}
        />
        {/* 4) Window-side upper corner */}
        <HwMiddleCornerCluster
          position={[-2.04, 2.72, 21.8]}
          rotationY={Math.PI / 2}
          lightingMode={lightingMode}
          withHangingBaubles={false}
          enabled={hwDecorLightsOn}
        />

        {/* Double-sided Festive Wreaths on Middle Partition Wall */}
        <HwWallWreath position={[0.1, 0.84, 21.74]} rotationY={Math.PI} scale={0.78} lightingMode={lightingMode} enabled={hwDecorLightsOn} />
        <HwWallWreath position={[0.1, 0.84, 21.86]} rotationY={0} scale={0.78} lightingMode={lightingMode} enabled={hwDecorLightsOn} />

        {/* Metallic Baubles dangling gently along the Middle Wall Top Rail */}
        <HwHangingBauble position={[-1.35, 1.3, 21.8]} threadLength={0.22} color="#dc2626" radius={0.04} />
        <HwHangingBauble position={[-0.45, 1.3, 21.8]} threadLength={0.26} color="#f5c66b" radius={0.042} />
        <HwHangingBauble position={[0.65, 1.3, 21.8]} threadLength={0.24} color="#dc2626" radius={0.04} />
        <HwHangingBauble position={[1.55, 1.3, 21.8]} threadLength={0.28} color="#f5c66b" radius={0.044} />

        {/* Small Gift Boxes tucked at Middle Wall Corner Base */}
        <HwMiniGift position={[2.22, 0, 22.04]} size={[0.26, 0.22, 0.26]} boxColor="#b91c1c" ribbonColor="#f5c66b" rotationY={0.25} />
        <HwMiniGift position={[2.5, 0, 21.96]} size={[0.2, 0.16, 0.2]} boxColor="#15803d" ribbonColor="#fde047" rotationY={-0.3} />

        {/* === OVERHEAD CEILING FAIRY LIGHT CANOPY (Radiating from Middle Wall Pole!) === */}
        <HwFairyLightString
          start={[2.35, 2.94, 21.8]}
          end={[5.95, 2.8, 18.9]}
          sag={0.28}
          count={16}
          lightingMode={lightingMode}
          withGarland={false}
          phaseOffset={0.5}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[2.35, 2.94, 21.8]}
          end={[5.95, 2.8, 26.7]}
          sag={0.28}
          count={18}
          lightingMode={lightingMode}
          withGarland={false}
          phaseOffset={1.6}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[2.35, 2.94, 21.8]}
          end={[-1.95, 2.8, 18.9]}
          sag={0.26}
          count={16}
          lightingMode={lightingMode}
          withGarland={false}
          phaseOffset={2.7}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[2.35, 2.94, 21.8]}
          end={[-1.95, 2.8, 26.7]}
          sag={0.28}
          count={18}
          lightingMode={lightingMode}
          withGarland={false}
          phaseOffset={3.8}
          enabled={hwDecorLightsOn}
        />

        {/* === LEFT WALL GARLANDS, LIGHTS & WREATHS (x = 6.1, behind Head & Repair Bench) === */}
        <HwFairyLightString
          start={[6.08, 2.7, 18.85]}
          end={[6.08, 2.7, 21.55]}
          sag={0.24}
          count={15}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={0.6}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[6.08, 2.7, 21.55]}
          end={[6.08, 2.7, 24.25]}
          sag={0.24}
          count={15}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={1.9}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[6.08, 2.7, 24.25]}
          end={[6.08, 2.7, 26.85]}
          sag={0.24}
          count={15}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={3.2}
          enabled={hwDecorLightsOn}
        />
        {/* Festive Wall Wreaths on the Left Wall */}
        <HwWallWreath position={[6.1, 2.02, 20.55]} rotationY={-Math.PI / 2} scale={1.05} lightingMode={lightingMode} enabled={hwDecorLightsOn} />
        <HwWallWreath position={[6.1, 2.15, 24.45]} rotationY={-Math.PI / 2} scale={1.05} lightingMode={lightingMode} enabled={hwDecorLightsOn} />

        {/* Subtle Twinkling Fairy Light Trim along the Repair Bench Upper Shelf */}
        <HwFairyLightString
          start={[5.58, 1.24, 23.7]}
          end={[5.58, 1.24, 26.2]}
          sag={0.04}
          count={14}
          lightingMode={lightingMode}
          withGarland={false}
          phaseOffset={2.1}
          enabled={hwDecorLightsOn}
        />

        {/* === BACK WALL SWAGS & GIFT CLUSTER UNDER PAPER TREE (z = 26.88) === */}
        <HwFairyLightString
          start={[-2.0, 2.68, 26.88]}
          end={[0.8, 2.68, 26.88]}
          sag={0.32}
          count={16}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={1.1}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[0.8, 2.68, 26.88]}
          end={[3.5, 2.68, 26.88]}
          sag={0.32}
          count={16}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={2.4}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[3.5, 2.68, 26.88]}
          end={[6.0, 2.68, 26.88]}
          sag={0.32}
          count={16}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={3.7}
          enabled={hwDecorLightsOn}
        />
        {/* Small festive gift boxes tucked neatly under the handmade paper Christmas tree */}
        <HwMiniGift position={[0.45, 0, 26.74]} size={[0.26, 0.22, 0.24]} boxColor="#b91c1c" ribbonColor="#f5c66b" rotationY={0.18} />
        <HwMiniGift position={[0.74, 0, 26.76]} size={[0.22, 0.28, 0.22]} boxColor="#1d4ed8" ribbonColor="#f8fafc" rotationY={-0.12} />
        <HwMiniGift position={[1.0, 0, 26.74]} size={[0.24, 0.18, 0.22]} boxColor="#15803d" ribbonColor="#f5c66b" rotationY={0.28} />

        {/* === RIGHT WINDOW WALL PINE GARLAND + TWINKLING FAIRY LIGHTS (x = -2.02) === */}
        <HwFairyLightString
          start={[-2.02, 2.7, 19.3]}
          end={[-2.02, 2.7, 22.8]}
          sag={0.22}
          count={16}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={0.9}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[-2.02, 2.7, 22.8]}
          end={[-2.02, 2.7, 26.2]}
          sag={0.22}
          count={16}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={2.2}
          enabled={hwDecorLightsOn}
        />

        {/* === FRONT WALL & ENTRANCE DOOR GARLANDS (z = 18.72) === */}
        <HwFairyLightString
          start={[-2.0, 2.28, 18.72]}
          end={[-0.15, 2.28, 18.72]}
          sag={0.16}
          count={12}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={1.8}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[-0.15, 2.7, 18.72]}
          end={[2.95, 2.7, 18.72]}
          sag={0.24}
          count={16}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={0.7}
          enabled={hwDecorLightsOn}
        />
        <HwFairyLightString
          start={[2.95, 2.7, 18.72]}
          end={[6.02, 2.7, 18.72]}
          sag={0.24}
          count={16}
          lightingMode={lightingMode}
          withGarland
          phaseOffset={2.6}
          enabled={hwDecorLightsOn}
        />

        {/* === HANGING CEILING SNOWFLAKES & METALLIC ORNAMENT BAUBLES === */}
        <HwSnowflake position={[0.2, 3.08, 20.2]} threadLength={0.44} scale={1.05} />
        <HwSnowflake position={[3.2, 3.08, 20.5]} threadLength={0.48} scale={0.95} />
        <HwSnowflake position={[4.8, 3.08, 21.9]} threadLength={0.42} scale={1.0} />
        <HwSnowflake position={[0.6, 3.08, 23.4]} threadLength={0.46} scale={1.1} />
        <HwSnowflake position={[3.6, 3.08, 24.0]} threadLength={0.42} scale={1.0} />
        <HwSnowflake position={[1.8, 3.08, 25.6]} threadLength={0.5} scale={1.05} />

        {/* Metallic Red & Gold Ceiling Baubles */}
        <HwHangingBauble position={[1.4, 3.08, 19.8]} threadLength={0.46} color="#dc2626" radius={0.055} />
        <HwHangingBauble position={[4.2, 3.08, 19.9]} threadLength={0.54} color="#f5c66b" radius={0.058} />
        <HwHangingBauble position={[-0.8, 3.08, 21.0]} threadLength={0.5} color="#f5c66b" radius={0.052} />
        <HwHangingBauble position={[3.5, 3.08, 22.3]} threadLength={0.48} color="#dc2626" radius={0.058} />
        <HwHangingBauble position={[4.6, 3.08, 24.8]} threadLength={0.52} color="#f5c66b" radius={0.055} />
        <HwHangingBauble position={[1.0, 3.08, 24.6]} threadLength={0.45} color="#dc2626" radius={0.055} />
        <HwHangingBauble position={[-0.9, 3.08, 25.2]} threadLength={0.5} color="#f5c66b" radius={0.052} />

        {/* Cozy Warm Holiday Lighting inside IT Hardware Side (dims when decoration lights switch is OFF) */}
        <pointLight position={[1.6, 2.55, 20.4]} color="#ffdfa8" intensity={hwDecorLightsOn ? 2.4 : 0.9} distance={9.0} decay={1.6} />
        <pointLight position={[1.8, 2.55, 24.8]} color="#ffe4b5" intensity={hwDecorLightsOn ? 2.6 : 0.9} distance={9.5} decay={1.6} />
        <pointLight position={[2.35, 2.0, 21.8]} color="#ffd58a" intensity={hwDecorLightsOn ? 1.8 : 0} distance={7.0} decay={1.7} />
        <pointLight position={[4.8, 2.4, 22.8]} color="#ffdfa8" intensity={hwDecorLightsOn ? 2.0 : 0.35} distance={8.5} decay={1.6} />
        <pointLight position={[-1.1, 2.1, 23.2]} color="#9ec5ff" intensity={1.1} distance={6.5} decay={1.8} />
      </group>
    </group>
  );
}

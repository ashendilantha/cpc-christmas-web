import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { LightingMode } from '../types';

interface ChristmasDecorProps {
  lightingMode: LightingMode;
  onOpenGreeting: () => void;
}

/** 3D 5-pointed glowing gold star topper */
function StarTopper({ position }: { position: [number, number, number] }) {
  const starRef = useRef<THREE.Mesh>(null);

  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const outerR = 0.16;
    const innerR = 0.068;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  useFrame(({ clock }) => {
    if (starRef.current) {
      starRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.6) * 0.35;
    }
  });

  return (
    <mesh ref={starRef} geometry={starGeo} position={position}>
      <meshStandardMaterial
        color="#ffe899"
        emissive="#ffbe3b"
        emissiveIntensity={2.6}
        metalness={0.4}
        roughness={0.2}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Wrapped Christmas Gift Box (optionally interactive/clickable) */
function GiftBox({
  position,
  rotationY = 0,
  size = [0.32, 0.24, 0.32],
  boxColor = '#9b1c2c',
  ribbonColor = '#eab308',
  interactive = false,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  size?: [number, number, number];
  boxColor?: string;
  ribbonColor?: string;
  interactive?: boolean;
  onClick?: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const [w, h, d] = size;

  useFrame(({ clock }) => {
    if (!groupRef.current || !interactive) return;
    const t = clock.getElapsedTime();
    const targetY = hovered ? 0.045 + Math.sin(t * 4.5) * 0.012 : 0;
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 0.14);
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={
        interactive && onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
      onPointerOver={
        interactive
          ? (e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        interactive
          ? () => {
              setHovered(false);
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      <group ref={groupRef}>
        {/* Main box */}
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={boxColor}
            emissive={interactive ? '#f59e0b' : '#000000'}
            emissiveIntensity={interactive ? (hovered ? 0.45 : 0.08) : 0}
            roughness={0.55}
          />
        </mesh>
        {/* Lid overhang */}
        <mesh position={[0, h - 0.02, 0]} castShadow>
          <boxGeometry args={[w + 0.02, 0.045, d + 0.02]} />
          <meshStandardMaterial color={boxColor} roughness={0.5} />
        </mesh>
        {/* Ribbon wrap X */}
        <mesh position={[0, h / 2 + 0.005, 0]}>
          <boxGeometry args={[w + 0.026, h + 0.012, 0.04]} />
          <meshStandardMaterial
            color={ribbonColor}
            metalness={0.55}
            roughness={0.28}
            emissive={interactive && hovered ? ribbonColor : '#000000'}
            emissiveIntensity={interactive && hovered ? 0.8 : 0}
          />
        </mesh>
        {/* Ribbon wrap Z */}
        <mesh position={[0, h / 2 + 0.005, 0]}>
          <boxGeometry args={[0.04, h + 0.012, d + 0.026]} />
          <meshStandardMaterial
            color={ribbonColor}
            metalness={0.55}
            roughness={0.28}
            emissive={interactive && hovered ? ribbonColor : '#000000'}
            emissiveIntensity={interactive && hovered ? 0.8 : 0}
          />
        </mesh>
        {/* Bow loops */}
        {[-0.045, 0.045].map((bx, i) => (
          <mesh key={i} position={[bx, h + 0.032, 0]} rotation={[0, 0, i === 0 ? 0.45 : -0.45]}>
            <torusGeometry args={[0.036, 0.012, 8, 16]} />
            <meshStandardMaterial color={ribbonColor} metalness={0.55} roughness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Graceful catenary fairy light string with optional pine garland */
function FairyLightString({
  start,
  end,
  sag = 0.25,
  count = 20,
  lightingMode,
  withGarland = true,
  phaseOffset = 0,
}: {
  start: [number, number, number];
  end: [number, number, number];
  sag?: number;
  count?: number;
  lightingMode: LightingMode;
  withGarland?: boolean;
  phaseOffset?: number;
}) {
  const bulbMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const { curveGeo, bulbs } = useMemo(() => {
    const p0 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);

    const tube = new THREE.TubeGeometry(curve, 28, withGarland ? 0.038 : 0.006, 7, false);

    const festiveColors = ['#ffbe55', '#ff4d5a', '#4ade80', '#60a5fa', '#fcd34d'];
    const pts: { pos: THREE.Vector3; festiveColor: string; idx: number }[] = [];
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const pos = curve.getPoint(t);
      pos.y -= withGarland ? 0.035 : 0.015;
      pts.push({
        pos,
        festiveColor: festiveColors[i % festiveColors.length],
        idx: i,
      });
    }
    return { curveGeo: tube, bulbs: pts };
  }, [start, end, sag, count, withGarland]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bulbs.forEach((b, i) => {
      const mat = bulbMatsRef.current[i];
      if (!mat) return;
      if (lightingMode === 'cozy') {
        mat.color.set('#fff1cc');
        mat.emissive.set('#ffb84d');
        const shimmer = 1.65 + Math.sin(t * 2.2 + i * 0.7 + phaseOffset) * 0.45;
        mat.emissiveIntensity = shimmer;
      } else {
        mat.color.set(b.festiveColor);
        mat.emissive.set(b.festiveColor);
        const blink = Math.sin(t * 6.5 + i * 1.15 + phaseOffset) > -0.15 ? 2.8 : 0.25;
        mat.emissiveIntensity = blink;
      }
    });
  });

  return (
    <group>
      {/* Pine garland or dark wire */}
      <mesh geometry={curveGeo}>
        <meshStandardMaterial
          color={withGarland ? '#18422b' : '#24262b'}
          roughness={0.88}
        />
      </mesh>
      {/* Glowing fairy bulbs */}
      {bulbs.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[0.022, 8, 8]} />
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

/** Delicate hanging ceiling snowflake (inspired directly by the real snowflake in photos 13 & 22) */
function HangingSnowflake({
  position,
  threadLength = 0.45,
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
      {/* Thin suspension thread from ceiling */}
      <mesh position={[0, -threadLength / 2, 0]}>
        <cylinderGeometry args={[0.002, 0.002, threadLength, 6]} />
        <meshBasicMaterial color="#cbd5e1" transparent opacity={0.5} />
      </mesh>
      {/* 6-pointed snowflake */}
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

/** Cozy flickering pillar candle */
function Candle({
  position,
  height = 0.14,
  radius = 0.032,
}: {
  position: [number, number, number];
  height?: number;
  radius?: number;
}) {
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!flameRef.current) return;
    const t = clock.getElapsedTime() + position[0] * 7 + position[2] * 3;
    const flicker = 0.9 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
    flameRef.current.scale.set(flicker, 1 + (flicker - 0.9) * 1.4, flicker);
  });

  return (
    <group position={position}>
      {/* Wax body */}
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, height, 14]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.6} />
      </mesh>
      {/* Flickering flame */}
      <mesh ref={flameRef} position={[0, height + 0.025, 0]}>
        <coneGeometry args={[0.012, 0.042, 8]} />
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

/** Gently swaying metallic Christmas bauble hanging from the ceiling */
function HangingBauble({
  position,
  threadLength = 0.48,
  color = '#dc2626',
  radius = 0.056,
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
      ref.current.rotation.z = Math.sin(t * 1.15 + position[0] * 1.7 + position[2]) * 0.055;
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
        {/* Glossy metallic ornament sphere */}
        <mesh castShadow>
          <sphereGeometry args={[radius, 18, 18]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.2}
            metalness={0.74}
            roughness={0.18}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Festive wall-mounted Christmas wreath with red velvet bow & twinkling mini lights */
function WallFestiveWreath({
  position,
  rotationY = 0,
  scale = 1,
  lightingMode,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  lightingMode: LightingMode;
}) {
  const bulbMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const bulbData = useMemo(() => {
    const palette = ['#fde047', '#ff4d5a', '#4ade80', '#60a5fa', '#ffbe55'];
    return Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return {
        x: Math.cos(a) * 0.26,
        y: Math.sin(a) * 0.26,
        festiveColor: palette[i % palette.length],
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bulbData.forEach((b, i) => {
      const mat = bulbMatsRef.current[i];
      if (!mat) return;
      if (lightingMode === 'cozy') {
        mat.color.set('#fff3cc');
        mat.emissive.set('#ffb84d');
        mat.emissiveIntensity = 1.7 + Math.sin(t * 2.4 + i * 0.8) * 0.45;
      } else {
        mat.color.set(b.festiveColor);
        mat.emissive.set(b.festiveColor);
        mat.emissiveIntensity = Math.sin(t * 6.0 + i * 1.1) > -0.15 ? 2.8 : 0.25;
      }
    });
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow>
        <torusGeometry args={[0.26, 0.062, 12, 28]} />
        <meshStandardMaterial color="#165a34" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <torusGeometry args={[0.24, 0.034, 8, 24]} />
        <meshStandardMaterial color="#15803d" roughness={0.8} />
      </mesh>
      {/* Red velvet bow at top */}
      <group position={[0, 0.26, 0.048]}>
        <mesh position={[-0.07, 0.01, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.12, 0.07, 0.032]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
        <mesh position={[0.07, 0.01, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.12, 0.07, 0.032]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <sphereGeometry args={[0.034, 10, 10]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>
        <mesh position={[-0.042, -0.11, -0.005]} rotation={[0, 0, -0.18]}>
          <boxGeometry args={[0.038, 0.16, 0.012]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
        <mesh position={[0.042, -0.11, -0.005]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[0.038, 0.16, 0.012]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.55} />
        </mesh>
      </group>
      {/* Twinkling fairy bulbs around wreath */}
      {bulbData.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, 0.055]}>
          <sphereGeometry args={[0.02, 8, 8]} />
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

/** Glowing warm golden 5-point Christmas star wall accent */
function WallGlowingStar({
  position,
  rotationY = 0,
  scale = 1,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.14 : 0.06;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  return (
    <mesh geometry={starGeo} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <meshStandardMaterial
        color="#fde047"
        emissive="#f59e0b"
        emissiveIntensity={1.85}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Full-size stylized Christmas tree from assets/stylized-christmas-pack */
function HeroStylizedTree({ lightingMode }: { lightingMode: LightingMode }) {
  const { scene } = useGLTF('/models/mini-tree.glb');
  const atlas = useLoader(THREE.TextureLoader, '/models/santa-atlas.png');
  const lightsMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const starMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.flipY = true;
    atlas.needsUpdate = true;

    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const name = mesh.name || '';
        if (name.includes('Star')) {
          const mat = new THREE.MeshStandardMaterial({
            map: atlas,
            emissiveMap: atlas,
            emissive: new THREE.Color('#ffd35c'),
            emissiveIntensity: 2.3,
            roughness: 0.2,
            metalness: 0.35,
            toneMapped: false,
          });
          starMatRef.current = mat;
          mesh.material = mat;
        } else if (name.includes('Lights')) {
          const mat = new THREE.MeshStandardMaterial({
            map: atlas,
            emissiveMap: atlas,
            emissive: new THREE.Color('#ffbe55'),
            emissiveIntensity: 2.0,
            roughness: 0.2,
            toneMapped: false,
          });
          lightsMatRef.current = mat;
          mesh.material = mat;
        } else if (name.includes('Ornaments')) {
          mesh.material = new THREE.MeshStandardMaterial({
            map: atlas,
            roughness: 0.22,
            metalness: 0.45,
            emissiveMap: atlas,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.16,
          });
        } else {
          mesh.material = new THREE.MeshStandardMaterial({
            map: atlas,
            roughness: 0.68,
            metalness: 0.05,
            emissiveMap: atlas,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.08,
          });
        }
      }
    });
  }, [clonedScene, atlas]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (lightsMatRef.current) {
      if (lightingMode === 'cozy') {
        lightsMatRef.current.emissive.set('#ffbe55');
        lightsMatRef.current.emissiveIntensity = 1.9 + Math.sin(t * 2.4) * 0.35;
      } else {
        const hue = (Math.sin(t * 2.2) * 0.5 + 0.5) * 0.16;
        lightsMatRef.current.emissive.setHSL(hue, 0.9, 0.6);
        lightsMatRef.current.emissiveIntensity =
          Math.sin(t * 7.5) > -0.15 ? 2.8 : 0.6;
      }
    }
    if (starMatRef.current) {
      starMatRef.current.emissiveIntensity = 2.2 + Math.sin(t * 2.0) * 0.3;
    }
  });

  // Base mini-tree.glb height is 0.34m -> scale 7.15 gives ~2.43m tall hero tree
  return <primitive object={clonedScene} position={[0, 0.02, 0]} scale={7.15} />;
}

export function ChristmasDecor({ lightingMode, onOpenGreeting }: ChristmasDecorProps) {
  return (
    <group name="christmas-decor">
      {/* === 1. HERO DECORATED CHRISTMAS TREE (back-center-right, in front of dark cabinets) === */}
      <group position={[0.55, 0, -2.4]}>
        {/* Crimson velvet tree skirt */}
        <mesh position={[0, 0.012, 0]} receiveShadow>
          <cylinderGeometry args={[0.85, 0.92, 0.024, 32]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.88} />
        </mesh>
        {/* Gold trim ring on tree skirt */}
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.78, 0.85, 32]} />
          <meshStandardMaterial color="#d4a24c" roughness={0.45} />
        </mesh>

        {/* Detailed Stylized Christmas Tree from assets/stylized-christmas-pack */}
        <HeroStylizedTree lightingMode={lightingMode} />

        {/* Wrapped Gift Boxes under the tree — abundant festive pile with stacked boxes */}
        {/* Hero Clickable Gift Boxes (front row) */}
        <GiftBox
          position={[-0.44, 0.02, 0.52]}
          rotationY={0.35}
          size={[0.36, 0.28, 0.36]}
          boxColor="#9f1239"
          ribbonColor="#facc15"
          interactive
          onClick={onOpenGreeting}
        />
        <GiftBox
          position={[0.45, 0.02, 0.46]}
          rotationY={-0.45}
          size={[0.32, 0.22, 0.28]}
          boxColor="#14532d"
          ribbonColor="#f8fafc"
          interactive
          onClick={onOpenGreeting}
        />
        <GiftBox
          position={[0.05, 0.02, 0.64]}
          rotationY={0.18}
          size={[0.26, 0.18, 0.26]}
          boxColor="#1e3a5f"
          ribbonColor="#f5c26b"
          interactive
          onClick={onOpenGreeting}
        />

        {/* Additional Outer & Mid-Ring Gifts */}
        <GiftBox
          position={[-0.76, 0.02, 0.38]}
          rotationY={0.62}
          size={[0.3, 0.22, 0.26]}
          boxColor="#166534"
          ribbonColor="#f5c26b"
          interactive
          onClick={onOpenGreeting}
        />
        <GiftBox
          position={[-0.24, 0.02, 0.84]}
          rotationY={-0.28}
          size={[0.24, 0.16, 0.22]}
          boxColor="#f5efe6"
          ribbonColor="#b91c1c"
          interactive
          onClick={onOpenGreeting}
        />
        <GiftBox
          position={[0.32, 0.02, 0.82]}
          rotationY={0.42}
          size={[0.25, 0.17, 0.24]}
          boxColor="#b91c1c"
          ribbonColor="#fef3c7"
          interactive
          onClick={onOpenGreeting}
        />
        <GiftBox
          position={[0.76, 0.02, 0.28]}
          rotationY={-0.65}
          size={[0.32, 0.24, 0.28]}
          boxColor="#7c2d12"
          ribbonColor="#facc15"
        />
        <GiftBox
          position={[-0.58, 0.02, 0.02]}
          rotationY={0.7}
          size={[0.28, 0.2, 0.24]}
          boxColor="#f5efe6"
          ribbonColor="#b91c1c"
        />
        <GiftBox
          position={[0.62, 0.02, -0.12]}
          rotationY={-0.25}
          size={[0.3, 0.26, 0.3]}
          boxColor="#b45309"
          ribbonColor="#fef3c7"
        />
        <GiftBox
          position={[-0.86, 0.02, -0.08]}
          rotationY={0.22}
          size={[0.28, 0.24, 0.28]}
          boxColor="#312e81"
          ribbonColor="#e2e8f0"
        />
        <GiftBox
          position={[0.88, 0.02, -0.32]}
          rotationY={0.5}
          size={[0.26, 0.2, 0.26]}
          boxColor="#881337"
          ribbonColor="#f5c26b"
        />
        <GiftBox
          position={[-0.52, 0.02, -0.44]}
          rotationY={-0.4}
          size={[0.3, 0.22, 0.26]}
          boxColor="#065f46"
          ribbonColor="#fcd34d"
        />
        <GiftBox
          position={[0.22, 0.02, -0.5]}
          rotationY={0.3}
          size={[0.28, 0.2, 0.28]}
          boxColor="#991b1b"
          ribbonColor="#f8fafc"
        />

        {/* Cute Stacked Gift Boxes resting cleanly on top of larger boxes */}
        <GiftBox
          position={[-0.43, 0.30, 0.51]}
          rotationY={-0.22}
          size={[0.2, 0.14, 0.2]}
          boxColor="#f5efe6"
          ribbonColor="#059669"
          interactive
          onClick={onOpenGreeting}
        />
        <GiftBox
          position={[0.45, 0.24, 0.45]}
          rotationY={0.3}
          size={[0.18, 0.14, 0.18]}
          boxColor="#d97706"
          ribbonColor="#991b1b"
          interactive
          onClick={onOpenGreeting}
        />
        <GiftBox
          position={[0.76, 0.26, 0.28]}
          rotationY={0.25}
          size={[0.18, 0.13, 0.16]}
          boxColor="#1e3a5f"
          ribbonColor="#f8fafc"
        />
        <GiftBox
          position={[-0.76, 0.24, 0.38]}
          rotationY={-0.18}
          size={[0.17, 0.13, 0.17]}
          boxColor="#9f1239"
          ribbonColor="#fef3c7"
        />
      </group>

      {/* === 2. TWINKLING FAIRY LIGHTS & PINE GARLANDS === */}
      {/* Panoramic window header garland (2 swags) */}
      <FairyLightString
        start={[4.86, 2.72, -3.22]}
        end={[4.86, 2.72, 0.0]}
        sag={0.28}
        count={18}
        lightingMode={lightingMode}
        withGarland
        phaseOffset={0}
      />
      <FairyLightString
        start={[4.86, 2.72, 0.0]}
        end={[4.86, 2.72, 3.22]}
        sag={0.28}
        count={18}
        lightingMode={lightingMode}
        withGarland
        phaseOffset={2.1}
      />

      {/* Back wall festive fairy light swags */}
      <FairyLightString
        start={[-4.5, 2.68, -4.1]}
        end={[-1.5, 2.68, -4.1]}
        sag={0.34}
        count={16}
        lightingMode={lightingMode}
        withGarland={false}
        phaseOffset={1.2}
      />
      <FairyLightString
        start={[-1.5, 2.68, -4.1]}
        end={[1.5, 2.68, -4.1]}
        sag={0.34}
        count={16}
        lightingMode={lightingMode}
        withGarland={false}
        phaseOffset={2.6}
      />
      <FairyLightString
        start={[1.5, 2.68, -4.1]}
        end={[4.5, 2.68, -4.1]}
        sag={0.34}
        count={16}
        lightingMode={lightingMode}
        withGarland={false}
        phaseOffset={4.0}
      />

      {/* Entrance double glass door header garland (inside & outside corridor) */}
      <FairyLightString
        start={[3.0, 2.26, 4.1]}
        end={[4.85, 2.26, 4.1]}
        sag={0.18}
        count={14}
        lightingMode={lightingMode}
        withGarland
        phaseOffset={3.3}
      />
      <FairyLightString
        start={[3.02, 2.28, 4.3]}
        end={[4.82, 2.28, 4.3]}
        sag={0.16}
        count={12}
        lightingMode={lightingMode}
        withGarland
        phaseOffset={1.9}
      />
      {/* Corridor Door 1 festive fairy light swag */}
      <FairyLightString
        start={[3.02, 2.28, 8.28]}
        end={[4.82, 2.28, 8.28]}
        sag={0.15}
        count={12}
        lightingMode={lightingMode}
        withGarland={false}
        phaseOffset={0.6}
      />

      {/* === LEFT WALL CHRISTMAS DECORATIONS (x = -4.92, behind Sir/Madam desks & Tiny Santa) === */}
      {/* 3 Lush Pine Garlands + Twinkling Fairy Light Swags across entire Left Wall */}
      <FairyLightString
        start={[-4.9, 2.72, -4.05]}
        end={[-4.9, 2.72, -1.35]}
        sag={0.28}
        count={16}
        lightingMode={lightingMode}
        withGarland
        phaseOffset={0.5}
      />
      <FairyLightString
        start={[-4.9, 2.72, -1.35]}
        end={[-4.9, 2.72, 1.35]}
        sag={0.28}
        count={16}
        lightingMode={lightingMode}
        withGarland
        phaseOffset={1.9}
      />
      <FairyLightString
        start={[-4.9, 2.72, 1.35]}
        end={[-4.9, 2.72, 4.05]}
        sag={0.28}
        count={16}
        lightingMode={lightingMode}
        withGarland
        phaseOffset={3.4}
      />
      {/* Lit Festive Christmas Wreaths on the Left Wall */}
      <WallFestiveWreath
        position={[-4.91, 2.02, 1.35]}
        rotationY={Math.PI / 2}
        scale={1.08}
        lightingMode={lightingMode}
      />
      <WallFestiveWreath
        position={[-4.91, 2.15, -1.65]}
        rotationY={Math.PI / 2}
        scale={1.08}
        lightingMode={lightingMode}
      />
      {/* Glowing Golden Wall Stars accenting the Left Wall */}
      <WallGlowingStar position={[-4.91, 2.18, -0.15]} rotationY={Math.PI / 2} scale={1.05} />
      <WallGlowingStar position={[-4.91, 2.15, 2.85]} rotationY={Math.PI / 2} scale={0.95} />
      <WallGlowingStar position={[-4.91, 2.18, -3.05]} rotationY={Math.PI / 2} scale={0.95} />
      {/* Hanging Metallic Baubles along the Left Wall Garlands */}
      <HangingBauble position={[-4.86, 2.48, -2.7]} threadLength={0.24} color="#dc2626" radius={0.048} />
      <HangingBauble position={[-4.86, 2.48, 0.0]} threadLength={0.28} color="#f5c66b" radius={0.052} />
      <HangingBauble position={[-4.86, 2.48, 2.7]} threadLength={0.24} color="#dc2626" radius={0.048} />
      {/* Warm Holiday Accent Light along the Left Wall */}
      <pointLight position={[-4.2, 2.35, 0.0]} color="#ffdfa8" intensity={1.4} distance={7.5} decay={1.7} />

      {/* === 3. HANGING CEILING SNOWFLAKES & MANY METALLIC CHRISTMAS BALLS === */}
      <HangingSnowflake position={[-2.4, 3.08, -2.5]} threadLength={0.48} scale={1.1} />
      <HangingSnowflake position={[-0.8, 3.08, -1.2]} threadLength={0.42} scale={0.95} />
      <HangingSnowflake position={[1.7, 3.08, -1.8]} threadLength={0.52} scale={1.15} />
      <HangingSnowflake position={[2.2, 3.08, 0.9]} threadLength={0.44} scale={0.9} />
      <HangingSnowflake position={[-2.2, 3.08, 1.4]} threadLength={0.46} scale={1.0} />

      {/* Many Hanging Metallic Christmas Balls across Main Office Ceiling (clear of projector beam!) */}
      <HangingBauble position={[-3.8, 3.08, -2.9]} threadLength={0.46} color="#dc2626" radius={0.058} />
      <HangingBauble position={[-3.2, 3.08, -0.6]} threadLength={0.56} color="#f5c66b" radius={0.06} />
      <HangingBauble position={[-3.6, 3.08, 1.8]} threadLength={0.44} color="#16a34a" radius={0.055} />
      <HangingBauble position={[-3.4, 3.08, 3.2]} threadLength={0.52} color="#dc2626" radius={0.058} />

      <HangingBauble position={[-1.8, 3.08, -3.1]} threadLength={0.54} color="#f5c66b" radius={0.06} />
      <HangingBauble position={[-1.6, 3.08, -1.5]} threadLength={0.42} color="#dc2626" radius={0.054} />
      <HangingBauble position={[-2.4, 3.08, 0.2]} threadLength={0.58} color="#93c5fd" radius={0.056} />
      <HangingBauble position={[-2.6, 3.08, 2.8]} threadLength={0.48} color="#f5c66b" radius={0.058} />

      <HangingBauble position={[0.2, 3.08, -3.2]} threadLength={0.44} color="#16a34a" radius={0.056} />
      <HangingBauble position={[0.4, 3.08, -1.6]} threadLength={0.54} color="#dc2626" radius={0.06} />
      <HangingBauble position={[0.8, 3.08, -0.2]} threadLength={0.46} color="#f5c66b" radius={0.055} />
      <HangingBauble position={[1.1, 3.08, 2.4]} threadLength={0.5} color="#dc2626" radius={0.058} />

      <HangingBauble position={[2.6, 3.08, -2.9]} threadLength={0.52} color="#dc2626" radius={0.058} />
      <HangingBauble position={[3.2, 3.08, -1.1]} threadLength={0.44} color="#f5c66b" radius={0.056} />
      <HangingBauble position={[3.6, 3.08, 0.4]} threadLength={0.56} color="#16a34a" radius={0.058} />
      <HangingBauble position={[2.8, 3.08, 2.2]} threadLength={0.46} color="#93c5fd" radius={0.055} />
      <HangingBauble position={[3.8, 3.08, 3.1]} threadLength={0.5} color="#f5c66b" radius={0.06} />
      <HangingBauble position={[1.6, 3.08, 3.4]} threadLength={0.42} color="#dc2626" radius={0.054} />

      {/* === 4. WARM FLICKERING CANDLES (window sill & round wood table) === */}
      {/* Window sill candle trio */}
      <Candle position={[4.88, 0.915, -0.45]} height={0.16} radius={0.032} />
      <Candle position={[4.88, 0.915, -0.34]} height={0.11} radius={0.028} />
      <Candle position={[4.88, 0.915, 0.65]} height={0.14} radius={0.03} />

      {/* Round collaboration table candle pair */}
      <Candle position={[0.28, 0.75, 2.82]} height={0.13} radius={0.028} />
      <Candle position={[0.36, 0.75, 2.9]} height={0.09} radius={0.024} />
    </group>
  );
}

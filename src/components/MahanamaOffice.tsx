import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCarpetTexture, createCeilingTexture, createCodeScreenTexture } from '../textures';
import { LightingMode } from '../types';
import { MiniTableTree } from './MiniTableTree';
import { SirCharacter } from './MadamCharacter';

interface MahanamaOfficeProps {
  lightingMode: LightingMode;
}

const ROOM_H = 3.1;

function createMahanamaDeskNameplateTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MR. MAHANAMA', 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function GuestChair({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[
        [-0.22, -0.2],
        [0.22, -0.2],
        [-0.22, 0.2],
        [0.22, 0.2],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.22, lz]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.44, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.06, 0.46]} />
        <meshStandardMaterial color="#1f2937" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.72, -0.21]} castShadow>
        <boxGeometry args={[0.46, 0.44, 0.055]} />
        <meshStandardMaterial color="#1f2937" roughness={0.72} />
      </mesh>
      {[-0.24, 0.24].map((ax, i) => (
        <group key={i} position={[ax, 0.57, 0]}>
          <mesh>
            <boxGeometry args={[0.04, 0.03, 0.38]} />
            <meshStandardMaterial color="#111827" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.07, 0.14]}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.07, -0.14]}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function OfficeSwivelChair({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17]}
            rotation={[0, -a, 0]}
          >
            <boxGeometry args={[0.34, 0.025, 0.035]} />
            <meshStandardMaterial color="#111318" roughness={0.45} metalness={0.5} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.38, 10]} />
        <meshStandardMaterial color="#1f242d" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[0.54, 0.08, 0.5]} />
        <meshStandardMaterial color="#14171f" roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.84, -0.22]} castShadow>
        <boxGeometry args={[0.52, 0.7, 0.07]} />
        <meshStandardMaterial color="#14171f" roughness={0.42} />
      </mesh>
      {[-0.28, 0.28].map((ax, i) => (
        <mesh key={i} position={[ax, 0.61, -0.02]}>
          <boxGeometry args={[0.05, 0.04, 0.36]} />
          <meshStandardMaterial color="#14171f" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function MahanamaFairyLights({
  start,
  end,
  sag = 0.18,
  count = 14,
  lightingMode,
}: {
  start: [number, number, number];
  end: [number, number, number];
  sag?: number;
  count?: number;
  lightingMode: LightingMode;
}) {
  const matsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const { tubeGeo, bulbs } = useMemo(() => {
    const p0 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const tube = new THREE.TubeGeometry(curve, 20, 0.028, 7, false);
    const palette = ['#fde047', '#ff4d5a', '#4ade80', '#60a5fa', '#ffbe55'];
    const pts = [];
    for (let i = 1; i < count; i++) {
      const p = curve.getPoint(i / count);
      p.y -= 0.026;
      pts.push({ pos: p, color: palette[i % palette.length] });
    }
    return { tubeGeo: tube, bulbs: pts };
  }, [start, end, sag, count]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bulbs.forEach((b, i) => {
      const mat = matsRef.current[i];
      if (!mat) return;
      if (lightingMode === 'cozy') {
        mat.color.set('#fff3cc');
        mat.emissive.set('#ffb84d');
        mat.emissiveIntensity = 1.65 + Math.sin(t * 2.2 + i * 0.7) * 0.45;
      } else {
        mat.color.set(b.color);
        mat.emissive.set(b.color);
        mat.emissiveIntensity = Math.sin(t * 6.2 + i * 1.1) > -0.15 ? 2.7 : 0.25;
      }
    });
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial color="#18422b" roughness={0.85} />
      </mesh>
      {bulbs.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[0.019, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => {
              matsRef.current[i] = el;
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

/**
 * Cozy 3D Mr. Mahanama's Office Room located right behind the Hardware Corridor right wall
 * (world x: -0.7 -> 2.85, z: 11.5 -> 15.1).
 *
 * Layout:
 * - Two visitor chairs facing the main desk right inside the door
 * - Executive main table with Mr. Mahanama seated behind it
 * - L-shaped connected side table on his LEFT side with a DUAL-MONITOR (2-monitor) setup!
 */
export function MahanamaOffice({ lightingMode }: MahanamaOfficeProps) {
  const carpetTex = useMemo(() => {
    const t = createCarpetTexture();
    t.repeat.set(3, 3);
    return t;
  }, []);
  const ceilingTex = useMemo(() => {
    const t = createCeilingTexture();
    t.repeat.set(3, 3);
    return t;
  }, []);
  const screenTexLeft = useMemo(() => createCodeScreenTexture(0), []);
  const screenTexRight = useMemo(() => createCodeScreenTexture(2), []);
  const nameplateTex = useMemo(() => createMahanamaDeskNameplateTex(), []);

  return (
    <group name="mahanama-office">
      {/* === ROOM SHELL (x: -0.7 -> 2.85, z: 11.5 -> 15.1) === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.075, 0.002, 13.3]} receiveShadow>
        <planeGeometry args={[3.55, 3.6]} />
        <meshStandardMaterial map={carpetTex} roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[1.075, ROOM_H, 13.3]}>
        <planeGeometry args={[3.55, 3.6]} />
        <meshStandardMaterial map={ceilingTex} roughness={0.88} />
      </mesh>
      {/* Recessed LED ceiling light */}
      <group position={[1.08, ROOM_H - 0.015, 13.3]}>
        <mesh>
          <boxGeometry args={[0.9, 0.03, 0.56]} />
          <meshStandardMaterial color="#adb4be" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.016, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.82, 0.48]} />
          <meshStandardMaterial color="#fff7e6" emissive="#ffe4b5" emissiveIntensity={0.7} />
        </mesh>
      </group>

      {/* Back wall behind Mr. Mahanama (x = -0.7) */}
      <mesh position={[-0.7, ROOM_H / 2, 13.3]} receiveShadow>
        <boxGeometry args={[0.14, ROOM_H, 3.6]} />
        <meshStandardMaterial color="#e6e2db" roughness={0.88} />
      </mesh>
      {/* Side wall along z = 11.5 */}
      <mesh position={[1.075, ROOM_H / 2, 11.5]} receiveShadow>
        <boxGeometry args={[3.55, ROOM_H, 0.14]} />
        <meshStandardMaterial color="#e6e2db" roughness={0.88} />
      </mesh>
      {/* Side wall along z = 15.1 */}
      <mesh position={[1.075, ROOM_H / 2, 15.1]} receiveShadow>
        <boxGeometry args={[3.55, ROOM_H, 0.14]} />
        <meshStandardMaterial color="#e6e2db" roughness={0.88} />
      </mesh>
      {/* Baseboards */}
      <mesh position={[-0.62, 0.055, 13.3]}>
        <boxGeometry args={[0.02, 0.11, 3.55]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>
      <mesh position={[1.075, 0.055, 11.58]}>
        <boxGeometry args={[3.5, 0.11, 0.02]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>
      <mesh position={[1.075, 0.055, 15.02]}>
        <boxGeometry args={[3.5, 0.11, 0.02]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>

      {/* === L-SHAPED EXECUTIVE DESK SYSTEM === */}
      {/* 1) MAIN TABLE (x: 0.43 -> 1.21, z: 12.52 -> 14.08) */}
      <group position={[0.82, 0, 13.3]}>
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.04, 1.56]} />
          <meshStandardMaterial color="#784b26" roughness={0.48} />
        </mesh>
        <mesh position={[0.32, 0.38, 0]} castShadow>
          <boxGeometry args={[0.03, 0.66, 1.48]} />
          <meshStandardMaterial color="#603b1d" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.36, 0.74]} castShadow>
          <boxGeometry args={[0.72, 0.72, 0.04]} />
          <meshStandardMaterial color="#653d1e" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.36, -0.74]} castShadow>
          <boxGeometry args={[0.72, 0.72, 0.04]} />
          <meshStandardMaterial color="#653d1e" roughness={0.55} />
        </mesh>
        {/* Under-desk 3-drawer pedestal */}
        <group position={[-0.08, 0.36, 0.52]}>
          <mesh castShadow>
            <boxGeometry args={[0.52, 0.68, 0.38]} />
            <meshStandardMaterial color="#583418" roughness={0.55} />
          </mesh>
          {[-0.2, 0, 0.2].map((dy, i) => (
            <mesh key={i} position={[-0.265, dy, 0]}>
              <boxGeometry args={[0.015, 0.025, 0.14]} />
              <meshStandardMaterial color="#d4a64a" metalness={0.75} roughness={0.25} />
            </mesh>
          ))}
        </group>

        {/* Gold "MR. MAHANAMA" Desk Nameplate facing Visitor Chairs */}
        <mesh position={[0.28, 0.785, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[0.3, 0.072, 0.032]} />
          <meshStandardMaterial map={nameplateTex} roughness={0.32} metalness={0.3} />
        </mesh>

        {/* Desk blotter, notebook, files & pen cup */}
        <mesh position={[-0.12, 0.753, 0]}>
          <boxGeometry args={[0.38, 0.006, 0.6]} />
          <meshStandardMaterial color="#181c24" roughness={0.6} />
        </mesh>
        <mesh position={[-0.12, 0.758, 0.02]}>
          <boxGeometry args={[0.21, 0.005, 0.28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </mesh>
        {/* Stack of office files */}
        <group position={[0.12, 0.75, 0.48]}>
          {[
            { y: 0.014, color: '#1d4ed8', rot: 0.03 },
            { y: 0.04, color: '#f8fafc', rot: -0.02 },
            { y: 0.066, color: '#15803d', rot: 0.04 },
          ].map((s, i) => (
            <mesh key={i} position={[0, s.y, 0]} rotation={[0, s.rot, 0]} castShadow>
              <boxGeometry args={[0.24, 0.022, 0.32]} />
              <meshStandardMaterial color={s.color} roughness={0.72} />
            </mesh>
          ))}
        </group>
        {/* Pen cup */}
        <group position={[0.14, 0.75, -0.34]}>
          <mesh position={[0, 0.055, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.036, 0.11, 14]} />
            <meshStandardMaterial color="#1e2430" metalness={0.55} roughness={0.35} />
          </mesh>
          {['#2563eb', '#dc2626', '#eab308'].map((col, i) => (
            <mesh key={i} position={[(i - 1) * 0.012, 0.115, 0]} rotation={[0.1, 0, (i - 1) * 0.14]}>
              <cylinderGeometry args={[0.0048, 0.0048, 0.14, 8]} />
              <meshStandardMaterial color={col} roughness={0.35} />
            </mesh>
          ))}
        </group>
        {/* Mini tabletop Christmas tree on main desk corner */}
        <MiniTableTree position={[0.14, 0.75, -0.58]} rotationY={0.4} scale={0.82} />
      </group>

      {/* 2) L-SHAPED CONNECTED SIDE RETURN TABLE ON MR. MAHANAMA'S LEFT SIDE (z: 12.18 -> 12.82, x: -0.48 -> 0.43) */}
      <group position={[-0.02, 0, 12.5]}>
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.04, 0.64]} />
          <meshStandardMaterial color="#784b26" roughness={0.48} />
        </mesh>
        <mesh position={[-0.44, 0.36, 0]} castShadow>
          <boxGeometry args={[0.04, 0.72, 0.6]} />
          <meshStandardMaterial color="#653d1e" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.38, -0.29]}>
          <boxGeometry args={[0.88, 0.66, 0.03]} />
          <meshStandardMaterial color="#603b1d" roughness={0.58} />
        </mesh>

        {/* === DUAL-MONITOR SETUP (2 Widescreen Monitors side-by-side on L-shaped left table!) === */}
        {/* Monitor 1 (Left) */}
        <group position={[-0.22, 0.75, -0.09]} rotation={[0, 0.18, 0]}>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.16, 0.018, 0.12]} />
            <meshStandardMaterial color="#1a1d24" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.095, -0.02]}>
            <boxGeometry args={[0.035, 0.15, 0.026]} />
            <meshStandardMaterial color="#1a1d24" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.26, 0]} castShadow>
            <boxGeometry args={[0.42, 0.27, 0.028]} />
            <meshStandardMaterial color="#14171d" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.26, 0.016]}>
            <planeGeometry args={[0.385, 0.235]} />
            <meshBasicMaterial map={screenTexLeft} toneMapped={false} />
          </mesh>
        </group>

        {/* Monitor 2 (Right) */}
        <group position={[0.21, 0.75, -0.09]} rotation={[0, -0.18, 0]}>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.16, 0.018, 0.12]} />
            <meshStandardMaterial color="#1a1d24" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.095, -0.02]}>
            <boxGeometry args={[0.035, 0.15, 0.026]} />
            <meshStandardMaterial color="#1a1d24" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.26, 0]} castShadow>
            <boxGeometry args={[0.42, 0.27, 0.028]} />
            <meshStandardMaterial color="#14171d" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.26, 0.016]}>
            <planeGeometry args={[0.385, 0.235]} />
            <meshBasicMaterial map={screenTexRight} toneMapped={false} />
          </mesh>
        </group>

        {/* Keyboard & Mouse centered in front of Dual Monitors */}
        <mesh position={[-0.02, 0.76, 0.17]}>
          <boxGeometry args={[0.4, 0.016, 0.13]} />
          <meshStandardMaterial color="#1f242d" roughness={0.5} />
        </mesh>
        <mesh position={[0.25, 0.76, 0.17]}>
          <boxGeometry args={[0.055, 0.022, 0.09]} />
          <meshStandardMaterial color="#1f242d" roughness={0.45} />
        </mesh>
      </group>

      {/* === MR. MAHANAMA SEATED BEHIND MAIN TABLE === */}
      <OfficeSwivelChair position={[0.08, 0, 13.3]} rotationY={Math.PI / 2} />
      <SirCharacter
        position={[0.14, 0, 13.3]}
        rotationY={Math.PI / 2}
        outfitColor="#dbeafe"
        hoverOutfitColor="#eff6ff"
        lowerColor="#1e293b"
      />

      {/* === TWO VISITOR CHAIRS FACING MAIN TABLE === */}
      <GuestChair position={[1.74, 0, 12.9]} rotationY={-Math.PI / 2} />
      <GuestChair position={[1.74, 0, 13.72]} rotationY={-Math.PI / 2} />

      {/* === BACK-WALL FILE CABINET === */}
      <group position={[-0.42, 0, 14.42]}>
        <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 1.7, 0.94]} />
          <meshStandardMaterial color="#4a2e19" roughness={0.62} />
        </mesh>
      </group>

      {/* === COZY CHRISTMAS FAIRY LIGHTS & LIGHTING === */}
      <MahanamaFairyLights
        start={[-0.6, 2.66, 11.65]}
        end={[-0.6, 2.66, 14.95]}
        sag={0.24}
        count={16}
        lightingMode={lightingMode}
      />
      <MahanamaFairyLights
        start={[-0.55, 2.66, 11.6]}
        end={[2.7, 2.66, 11.6]}
        sag={0.22}
        count={15}
        lightingMode={lightingMode}
      />
      <MahanamaFairyLights
        start={[-0.55, 2.66, 14.98]}
        end={[2.7, 2.66, 14.98]}
        sag={0.22}
        count={15}
        lightingMode={lightingMode}
      />

      <pointLight position={[1.1, 2.55, 13.3]} color="#ffe4b5" intensity={2.4} distance={7.5} decay={1.6} />
      <pointLight position={[0.3, 1.65, 12.5]} color="#ffd58a" intensity={1.1} distance={4.5} decay={1.8} />
    </group>
  );
}

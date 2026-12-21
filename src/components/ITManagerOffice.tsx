import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCarpetTexture, createCeilingTexture, createCodeScreenTexture } from '../textures';
import { LightingMode } from '../types';
import { MiniTableTree } from './MiniTableTree';
import { SirCharacter } from './MadamCharacter';

interface ITManagerOfficeProps {
  lightingMode: LightingMode;
}

const ROOM_H = 3.1;

function createDeskNameplateTex(): THREE.CanvasTexture {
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
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('IT MANAGER', 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cozy visitor / guest office chair */
function VisitorChair({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Chrome sled / 4-leg frame */}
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
      {/* Cushioned seat */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.06, 0.46]} />
        <meshStandardMaterial color="#1f2937" roughness={0.72} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.72, -0.21]} castShadow>
        <boxGeometry args={[0.46, 0.44, 0.055]} />
        <meshStandardMaterial color="#1f2937" roughness={0.72} />
      </mesh>
      {/* Armrests */}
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

/** High-back executive leather swivel chair for the IT Manager */
function ExecutiveChair({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 5-star caster base */}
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
      {/* Thick executive leather seat */}
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[0.56, 0.085, 0.52]} />
        <meshStandardMaterial color="#14171f" roughness={0.42} />
      </mesh>
      {/* Tall leather backrest with headrest bolster */}
      <mesh position={[0, 0.86, -0.23]} castShadow>
        <boxGeometry args={[0.54, 0.74, 0.075]} />
        <meshStandardMaterial color="#14171f" roughness={0.42} />
      </mesh>
      <mesh position={[0, 1.24, -0.21]}>
        <boxGeometry args={[0.38, 0.14, 0.08]} />
        <meshStandardMaterial color="#1c202b" roughness={0.38} />
      </mesh>
      {/* Padded armrests */}
      {[-0.29, 0.29].map((ax, i) => (
        <mesh key={i} position={[ax, 0.62, -0.02]}>
          <boxGeometry args={[0.055, 0.04, 0.38]} />
          <meshStandardMaterial color="#14171f" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

/** Twinkling wall fairy light string for the IT Manager's Office */
function MgrFairyLights({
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
 * Small, cozy 3D IT Manager's Office room located right behind the IT Manager door
 * on the left side of the entrance corridor (world x: -0.7 -> 2.9, z: 4.3 -> 7.9).
 *
 * Layout:
 * - Two visitor chairs facing the main desk right inside the door
 * - Executive main table with IT Manager seated behind it
 * - L-shaped connected side table on the Manager's LEFT side with desktop monitor
 * - Many neatly arranged office files/binders, pen cup + pens, and official rubber seals + ink pad
 */
export function ITManagerOffice({ lightingMode }: ITManagerOfficeProps) {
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
  const monitorTex = useMemo(() => createCodeScreenTexture(1), []);
  const nameplateTex = useMemo(() => createDeskNameplateTex(), []);

  return (
    <group name="it-manager-office">
      {/* === ROOM SHELL (3.6m x 3.6m: x = -0.7 -> 2.9, z = 4.3 -> 7.9) === */}
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.1, 0.002, 6.1]} receiveShadow>
        <planeGeometry args={[3.6, 3.6]} />
        <meshStandardMaterial map={carpetTex} roughness={0.9} />
      </mesh>
      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[1.1, ROOM_H, 6.1]}>
        <planeGeometry args={[3.6, 3.6]} />
        <meshStandardMaterial map={ceilingTex} roughness={0.88} />
      </mesh>
      {/* Ceiling recessed LED light panel */}
      <group position={[1.1, ROOM_H - 0.015, 6.1]}>
        <mesh>
          <boxGeometry args={[0.92, 0.03, 0.56]} />
          <meshStandardMaterial color="#adb4be" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.016, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.84, 0.48]} />
          <meshStandardMaterial color="#fff7e6" emissive="#ffe4b5" emissiveIntensity={0.7} />
        </mesh>
      </group>

      {/* Back wall behind Manager (x = -0.7) */}
      <mesh position={[-0.7, ROOM_H / 2, 6.1]} receiveShadow>
        <boxGeometry args={[0.14, ROOM_H, 3.6]} />
        <meshStandardMaterial color="#e6e2db" roughness={0.88} />
      </mesh>
      {/* Side wall along z = 4.3 (separating from Main Office front wall z = 4.2) */}
      <mesh position={[1.1, ROOM_H / 2, 4.32]} receiveShadow>
        <boxGeometry args={[3.6, ROOM_H, 0.12]} />
        <meshStandardMaterial color="#e6e2db" roughness={0.88} />
      </mesh>
      {/* Side wall along z = 7.9 */}
      <mesh position={[1.1, ROOM_H / 2, 7.9]} receiveShadow>
        <boxGeometry args={[3.6, ROOM_H, 0.14]} />
        <meshStandardMaterial color="#e6e2db" roughness={0.88} />
      </mesh>
      {/* Dark skirting baseboards */}
      <mesh position={[-0.62, 0.055, 6.1]}>
        <boxGeometry args={[0.02, 0.11, 3.55]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>
      <mesh position={[1.1, 0.055, 4.39]}>
        <boxGeometry args={[3.55, 0.11, 0.02]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>
      <mesh position={[1.1, 0.055, 7.82]}>
        <boxGeometry args={[3.55, 0.11, 0.02]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>

      {/* === L-SHAPED EXECUTIVE DESK SYSTEM === */}
      {/* 1) MAIN EXECUTIVE TABLE (x: 0.43 -> 1.21, z: 5.37 -> 6.93, height 0.75) */}
      <group position={[0.82, 0, 6.15]}>
        {/* Main walnut tabletop */}
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.04, 1.56]} />
          <meshStandardMaterial color="#6e4322" roughness={0.48} />
        </mesh>
        {/* Front visitor-side modesty panel */}
        <mesh position={[0.32, 0.38, 0]} castShadow>
          <boxGeometry args={[0.03, 0.66, 1.48]} />
          <meshStandardMaterial color="#583419" roughness={0.58} />
        </mesh>
        {/* Side support leg panels */}
        <mesh position={[0, 0.36, 0.74]} castShadow>
          <boxGeometry args={[0.72, 0.72, 0.04]} />
          <meshStandardMaterial color="#5c361a" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.36, -0.74]} castShadow>
          <boxGeometry args={[0.72, 0.72, 0.04]} />
          <meshStandardMaterial color="#5c361a" roughness={0.55} />
        </mesh>
        {/* Under-desk 3-drawer executive pedestal on right side (z = +0.52) */}
        <group position={[-0.08, 0.36, 0.52]}>
          <mesh castShadow>
            <boxGeometry args={[0.52, 0.68, 0.38]} />
            <meshStandardMaterial color="#522f15" roughness={0.55} />
          </mesh>
          {[-0.2, 0, 0.2].map((dy, i) => (
            <mesh key={i} position={[-0.265, dy, 0]}>
              <boxGeometry args={[0.015, 0.025, 0.14]} />
              <meshStandardMaterial color="#d4a64a" metalness={0.75} roughness={0.25} />
            </mesh>
          ))}
        </group>

        {/* Dark Leather Desk Blotter Pad in front of IT Manager */}
        <mesh position={[-0.12, 0.753, 0]}>
          <boxGeometry args={[0.38, 0.006, 0.62]} />
          <meshStandardMaterial color="#181c24" roughness={0.6} />
        </mesh>
        {/* Open Document Paper on Desk Pad */}
        <mesh position={[-0.12, 0.758, 0.02]} rotation={[0, 0.06, 0]}>
          <boxGeometry args={[0.21, 0.004, 0.29]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </mesh>
        {/* Signing pen resting on document */}
        <mesh position={[-0.08, 0.766, 0.14]} rotation={[0, 0.45, Math.PI / 2]}>
          <cylinderGeometry args={[0.005, 0.005, 0.14, 8]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.5} roughness={0.3} />
        </mesh>

        {/* Gold "IT MANAGER" Desk Nameplate facing Visitor Chairs (+X) */}
        <mesh position={[0.28, 0.785, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[0.28, 0.072, 0.032]} />
          <meshStandardMaterial map={nameplateTex} roughness={0.32} metalness={0.3} />
        </mesh>

        {/* === MANY NEATLY ORGANIZED FILES & BINDERS ON MAIN TABLE === */}
        {/* 1) Upright Ring-Binder File Organizer Rack (right-front corner) */}
        <group position={[0.14, 0.75, 0.56]}>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.28, 0.02, 0.34]} />
            <meshStandardMaterial color="#1f2937" roughness={0.6} />
          </mesh>
          {[
            { z: -0.12, color: '#b91c1c', h: 0.29 },
            { z: -0.06, color: '#15803d', h: 0.31 },
            { z: 0.0, color: '#1d4ed8', h: 0.28 },
            { z: 0.06, color: '#ca8a04', h: 0.3 },
            { z: 0.12, color: '#334155', h: 0.27 },
          ].map((f, i) => (
            <group key={i} position={[0, f.h / 2 + 0.015, f.z]}>
              <mesh castShadow>
                <boxGeometry args={[0.24, f.h, 0.048]} />
                <meshStandardMaterial color={f.color} roughness={0.62} />
              </mesh>
              {/* White spine label */}
              <mesh position={[0.122, 0.05, 0]}>
                <boxGeometry args={[0.004, 0.06, 0.034]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.8} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 2) Flat Stack of Office Files & Folders (left-front of main table) */}
        <group position={[0.12, 0.75, -0.48]}>
          {[
            { y: 0.015, color: '#1e3a8a', rot: 0.02 },
            { y: 0.045, color: '#f8fafc', rot: -0.03 },
            { y: 0.072, color: '#166534', rot: 0.04 },
            { y: 0.1, color: '#b91c1c', rot: -0.02 },
            { y: 0.125, color: '#fef3c7', rot: 0.05 },
          ].map((s, i) => (
            <mesh key={i} position={[0, s.y, 0]} rotation={[0, s.rot, 0]} castShadow>
              <boxGeometry args={[0.25, 0.024, 0.33]} />
              <meshStandardMaterial color={s.color} roughness={0.72} />
            </mesh>
          ))}
        </group>

        {/* 3) Second Stack of Pending Signature Files near Manager's Right Hand */}
        <group position={[-0.14, 0.75, 0.48]}>
          {[
            { y: 0.014, color: '#eab308', rot: -0.04 },
            { y: 0.04, color: '#f1f5f9', rot: 0.03 },
            { y: 0.066, color: '#0369a1', rot: -0.02 },
          ].map((s, i) => (
            <mesh key={i} position={[0, s.y, 0]} rotation={[0, s.rot, 0]} castShadow>
              <boxGeometry args={[0.24, 0.022, 0.31]} />
              <meshStandardMaterial color={s.color} roughness={0.72} />
            </mesh>
          ))}
        </group>

        {/* === PEN HOLDER CUP WITH MULTIPLE PENS === */}
        <group position={[0.16, 0.75, 0.24]}>
          <mesh position={[0, 0.055, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.038, 0.11, 14]} />
            <meshStandardMaterial color="#1e2430" metalness={0.55} roughness={0.35} />
          </mesh>
          {[
            { pos: [-0.012, 0.115, 0.01], rot: [0.14, 0, 0.12], color: '#2563eb' },
            { pos: [0.014, 0.12, -0.01], rot: [-0.12, 0, -0.15], color: '#dc2626' },
            { pos: [0, 0.118, -0.014], rot: [-0.16, 0, 0.04], color: '#111827' },
            { pos: [-0.014, 0.112, -0.008], rot: [0.08, 0, 0.18], color: '#eab308' },
            { pos: [0.01, 0.116, 0.014], rot: [0.16, 0, -0.1], color: '#16a34a' },
          ].map((pen, i) => (
            <mesh
              key={i}
              position={pen.pos as [number, number, number]}
              rotation={pen.rot as [number, number, number]}
            >
              <cylinderGeometry args={[0.0048, 0.0048, 0.14, 8]} />
              <meshStandardMaterial color={pen.color} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* === OFFICIAL OFFICE SEALS / RUBBER STAMPS & INK STAMP PAD === */}
        <group position={[0.04, 0.75, -0.22]}>
          {/* Open Blue/Navy Ink Stamp Pad */}
          <mesh position={[-0.08, 0.01, 0]} castShadow>
            <boxGeometry args={[0.11, 0.02, 0.075]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.08, 0.021, 0]}>
            <boxGeometry args={[0.092, 0.005, 0.058]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.85} />
          </mesh>

          {/* 1) Round Wooden Official Seal Stamp */}
          <group position={[0.05, 0, -0.04]}>
            <mesh position={[0, 0.012, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.034, 0.022, 16]} />
              <meshStandardMaterial color="#7c4a24" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.048, 0]} castShadow>
              <cylinderGeometry args={[0.01, 0.014, 0.055, 12]} />
              <meshStandardMaterial color="#8c5429" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.082, 0]} castShadow>
              <sphereGeometry args={[0.021, 12, 12]} />
              <meshStandardMaterial color="#8c5429" roughness={0.48} />
            </mesh>
          </group>

          {/* 2) Rectangular Self-Inking Executive Seal Stamp */}
          <group position={[0.06, 0, 0.055]} rotation={[0, 0.15, 0]}>
            <mesh position={[0, 0.038, 0]} castShadow>
              <boxGeometry args={[0.078, 0.076, 0.042]} />
              <meshStandardMaterial color="#111827" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.056, 0.022]}>
              <boxGeometry args={[0.062, 0.022, 0.004]} />
              <meshStandardMaterial color="#dc2626" roughness={0.4} />
            </mesh>
          </group>

          {/* 3) Classic Rectangular Wooden Official Seal */}
          <group position={[-0.04, 0, -0.095]} rotation={[0, -0.25, 0]}>
            <mesh position={[0, 0.012, 0]} castShadow>
              <boxGeometry args={[0.075, 0.022, 0.034]} />
              <meshStandardMaterial color="#6b3e1d" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.045, 0]} castShadow>
              <cylinderGeometry args={[0.01, 0.012, 0.048, 10]} />
              <meshStandardMaterial color="#7c4a24" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.074, 0]}>
              <sphereGeometry args={[0.018, 10, 10]} />
              <meshStandardMaterial color="#7c4a24" roughness={0.5} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 2) L-SHAPED CONNECTED SIDE RETURN TABLE ON MANAGER'S LEFT SIDE (z = 5.05 -> 5.65, x = -0.42 -> 0.43) */}
      <group position={[0.01, 0, 5.35]}>
        {/* Walnut return tabletop flush with main desk at y = 0.73 */}
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.86, 0.04, 0.6]} />
          <meshStandardMaterial color="#6e4322" roughness={0.48} />
        </mesh>
        {/* Outer left support panel & back modesty panel */}
        <mesh position={[-0.4, 0.36, 0]} castShadow>
          <boxGeometry args={[0.04, 0.72, 0.56]} />
          <meshStandardMaterial color="#5c361a" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.38, -0.27]}>
          <boxGeometry args={[0.82, 0.66, 0.03]} />
          <meshStandardMaterial color="#583419" roughness={0.58} />
        </mesh>

        {/* Desktop Monitor on the L-Shaped Side Table (angled toward Manager) */}
        <group position={[0.02, 0.75, -0.06]} rotation={[0, 0.22, 0]}>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.2, 0.02, 0.14]} />
            <meshStandardMaterial color="#1a1d24" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.1, -0.02]}>
            <boxGeometry args={[0.04, 0.16, 0.03]} />
            <meshStandardMaterial color="#1a1d24" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[0.56, 0.34, 0.03]} />
            <meshStandardMaterial color="#14171d" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, 0.018]}>
            <planeGeometry args={[0.52, 0.3]} />
            <meshBasicMaterial map={monitorTex} toneMapped={false} />
          </mesh>
        </group>

        {/* Keyboard & Mouse on Side Table */}
        <mesh position={[0.04, 0.76, 0.16]} rotation={[0, 0.16, 0]}>
          <boxGeometry args={[0.38, 0.016, 0.13]} />
          <meshStandardMaterial color="#1f242d" roughness={0.5} />
        </mesh>
        <mesh position={[0.28, 0.76, 0.17]}>
          <boxGeometry args={[0.055, 0.022, 0.09]} />
          <meshStandardMaterial color="#1f242d" roughness={0.45} />
        </mesh>

        {/* Mini Festive Christmas Tree on Side Table corner */}
        <MiniTableTree position={[-0.28, 0.75, -0.14]} rotationY={0.4} scale={0.85} />
      </group>

      {/* === IT MANAGER SEATED IN EXECUTIVE CHAIR BEHIND MAIN TABLE === */}
      <ExecutiveChair position={[0.08, 0, 6.15]} rotationY={Math.PI / 2} />
      <SirCharacter
        position={[0.14, 0, 6.15]}
        rotationY={Math.PI / 2}
        outfitColor="#1e293b"
        hoverOutfitColor="#334155"
        lowerColor="#0f172a"
      />

      {/* === TWO VISITOR CHAIRS FOR GUESTS / STRANGERS RIGHT INSIDE THE DOOR === */}
      <VisitorChair position={[1.76, 0, 5.75]} rotationY={-Math.PI / 2} />
      <VisitorChair position={[1.76, 0, 6.58]} rotationY={-Math.PI / 2} />

      {/* === BACK-WALL SLIM FILE CABINET & FESTIVE TROPHY === */}
      <group position={[-0.42, 0, 7.22]}>
        <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 1.7, 0.96]} />
          <meshStandardMaterial color="#4a2e19" roughness={0.62} />
        </mesh>
        {/* Binders on top of cabinet */}
        {[-0.28, -0.2, -0.12].map((bz, i) => (
          <mesh key={i} position={[0, 1.84, bz]} castShadow>
            <boxGeometry args={[0.24, 0.28, 0.055]} />
            <meshStandardMaterial color={['#b91c1c', '#15803d', '#1d4ed8'][i]} roughness={0.65} />
          </mesh>
        ))}
        {/* Golden CTF Star Trophy */}
        <group position={[0.02, 1.7, 0.22]}>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.14, 0.06, 0.14]} />
            <meshStandardMaterial color="#181c24" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.032, 0.14, 14]} />
            <meshStandardMaterial color="#f5c66b" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* === COZY CHRISTMAS DECORATIONS & WARM LIGHTING === */}
      <MgrFairyLights
        start={[-0.6, 2.66, 4.45]}
        end={[-0.6, 2.66, 7.75]}
        sag={0.24}
        count={16}
        lightingMode={lightingMode}
      />
      <MgrFairyLights
        start={[-0.55, 2.66, 4.42]}
        end={[2.75, 2.66, 4.42]}
        sag={0.22}
        count={15}
        lightingMode={lightingMode}
      />
      <MgrFairyLights
        start={[-0.55, 2.66, 7.78]}
        end={[2.75, 2.66, 7.78]}
        sag={0.22}
        count={15}
        lightingMode={lightingMode}
      />

      {/* Warm executive interior lighting */}
      <pointLight position={[1.1, 2.55, 6.1]} color="#ffe4b5" intensity={2.4} distance={7.5} decay={1.6} />
      <pointLight position={[0.5, 1.65, 5.4]} color="#ffd58a" intensity={1.1} distance={4.5} decay={1.8} />
    </group>
  );
}

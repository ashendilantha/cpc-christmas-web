import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createCarpetTexture,
  createCeilingTexture,
  createITManagerSignTexture,
} from '../textures';
import { LightingMode } from '../types';
import { IT_MANAGER_PIN } from './TerminalApp';
import { DoorPinKeypad3D } from './DoorPinKeypad3D';

const ROOM_W = 10;
const ROOM_D = 8.4;
const ROOM_H = 3.1;

// Corridor spans along the right side of the office (x: 2.9 -> 5.0, z: 4.2 -> 11.2)
// matching the exact alignment in the reference photos where the double doors open
// right next to the panoramic window wall.
const CORR_MIN_X = 2.9;
const CORR_MAX_X = 5.0;
const CORR_WIDTH = CORR_MAX_X - CORR_MIN_X; // 2.1m
const CORR_CENTER_X = (CORR_MIN_X + CORR_MAX_X) / 2; // 3.95
const CORR_START_Z = ROOM_D / 2; // 4.2 (Door 2 — Double Doors)
const CORR_DOOR1_Z = 8.2; // Door 1 — Single Glass Corridor Door
const CORR_END_Z = 11.4;
const CORR_LEN = CORR_END_Z - CORR_START_Z; // 7.2m

interface OfficeRoomProps {
  door1Target: number; // 0 = closed, 1 = open
  door2Target: number; // 0 = closed, 1 = open
  itManagerDoorTarget: number; // 0 = closed, 1 = open
  itManagerUnlocked: boolean;
  keypadKeyboardActive: boolean;
  lightingMode: LightingMode;
  onToggleLighting: () => void;
  onMainExitDoorClick: () => void;
  onEnterHardwareSide: () => void;
  onItManagerDoorClick: () => void;
  onItManagerUnlock: () => void;
}

/** 3D fluffy pine-tinsel Christmas wreath matching assets/ring.jpeg */
function ChristmasWreath({
  position,
  rotationY = 0,
  scale = 1,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const tufts = useMemo(() => {
    const items: {
      x: number;
      y: number;
      z: number;
      rotZ: number;
      color: string;
      s: number;
    }[] = [];
    const count = 28;
    const radius = 0.19;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const jitterR = radius + ((i % 3) - 1) * 0.012;
      items.push({
        x: Math.cos(a) * jitterR,
        y: Math.sin(a) * jitterR,
        z: ((i % 2) - 0.5) * 0.015,
        rotZ: a + Math.PI / 2,
        color: i % 3 === 0 ? '#2b8a2e' : i % 3 === 1 ? '#114d1c' : '#0c2e13',
        s: 0.042 + (i % 2) * 0.01,
      });
    }
    return items;
  }, []);

  const sparkles = useMemo(() => {
    const pts: [number, number, number][] = [];
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.2;
      pts.push([Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.036]);
    }
    return pts;
  }, []);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Core dark pine torus */}
      <mesh castShadow>
        <torusGeometry args={[0.19, 0.038, 10, 28]} />
        <meshStandardMaterial color="#0f3d18" roughness={0.85} />
      </mesh>

      {/* Fluffy layered two-tone green tinsel tufts */}
      {tufts.map((t, idx) => (
        <mesh
          key={idx}
          position={[t.x, t.y, t.z]}
          rotation={[0.2, 0, t.rotZ]}
          castShadow
        >
          <dodecahedronGeometry args={[t.s, 0]} />
          <meshStandardMaterial color={t.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Subtle silver shimmer tips like the tinsel wreath */}
      {sparkles.map(([sx, sy, sz], i) => (
        <mesh key={i} position={[sx, sy, sz]}>
          <sphereGeometry args={[0.008, 6, 6]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive="#f8fafc"
            emissiveIntensity={0.65}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      ))}

      {/* Bright Crimson Red Velvet Bow at top with Gold Center Knot */}
      <group position={[0, 0.185, 0.042]}>
        {/* Left & Right bow loops */}
        <mesh position={[-0.042, 0.012, 0]} rotation={[0, 0.25, 0.35]} castShadow>
          <boxGeometry args={[0.072, 0.048, 0.024]} />
          <meshStandardMaterial color="#c8102e" roughness={0.55} />
        </mesh>
        <mesh position={[0.042, 0.012, 0]} rotation={[0, -0.25, -0.35]} castShadow>
          <boxGeometry args={[0.072, 0.048, 0.024]} />
          <meshStandardMaterial color="#c8102e" roughness={0.55} />
        </mesh>
        {/* Ribbon tails hanging down */}
        <mesh position={[-0.024, -0.038, -0.004]} rotation={[0, 0, -0.22]} castShadow>
          <boxGeometry args={[0.026, 0.075, 0.012]} />
          <meshStandardMaterial color="#b00e28" roughness={0.6} />
        </mesh>
        <mesh position={[0.024, -0.038, -0.004]} rotation={[0, 0, 0.22]} castShadow>
          <boxGeometry args={[0.026, 0.075, 0.012]} />
          <meshStandardMaterial color="#b00e28" roughness={0.6} />
        </mesh>
        {/* Gold center knot */}
        <mesh position={[0, 0.005, 0.014]}>
          <sphereGeometry args={[0.015, 10, 10]} />
          <meshStandardMaterial color="#f5c66b" metalness={0.75} roughness={0.22} />
        </mesh>
      </group>
    </group>
  );
}

export function OfficeRoom({
  door1Target,
  door2Target,
  itManagerDoorTarget,
  itManagerUnlocked,
  keypadKeyboardActive,
  lightingMode,
  onToggleLighting,
  onMainExitDoorClick,
  onEnterHardwareSide,
  onItManagerDoorClick,
  onItManagerUnlock,
}: OfficeRoomProps) {
  const carpetTex = useMemo(() => createCarpetTexture(), []);
  const ceilingTex = useMemo(() => createCeilingTexture(), []);
  const itManagerSignTex = useMemo(() => createITManagerSignTexture(), []);
  const [switchHovered, setSwitchHovered] = useState(false);
  const [blindsOpen, setBlindsOpen] = useState(true);
  const [cordHovered, setCordHovered] = useState(false);

  // Refs for animated vertical blinds & pull cord
  const blindRefs = useRef<(THREE.Mesh | null)[]>([]);
  const blindsProgressRef = useRef(1); // 1 = open, 0 = closed
  const cordTugRef = useRef(0);
  const cordHandleRef = useRef<THREE.Group>(null);

  // Corridor carpet & ceiling textures with proportional repeat
  const corrCarpetTex = useMemo(() => {
    const tex = createCarpetTexture();
    tex.repeat.set(2, 7);
    return tex;
  }, []);
  const corrCeilingTex = useMemo(() => {
    const tex = createCeilingTexture();
    tex.repeat.set(2.5, 8.5);
    return tex;
  }, []);

  // Animated door hinge refs
  const door1HingeRef = useRef<THREE.Group>(null);
  const door2LeftHingeRef = useRef<THREE.Group>(null);
  const door2RightHingeRef = useRef<THREE.Group>(null);
  const itDoorHingeRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 3.8);
    // Door 1 (single corridor door): hinged on the RIGHT jamb (x = 4.78), swings inward toward -z
    if (door1HingeRef.current) {
      const targetAngle = -door1Target * (Math.PI * 0.49);
      door1HingeRef.current.rotation.y = THREE.MathUtils.lerp(
        door1HingeRef.current.rotation.y,
        targetAngle,
        speed
      );
    }
    // Door 2 (double office doors): left leaf hinged at left jamb, right leaf hinged at right jamb,
    // both swinging inward into the office (-z)
    if (door2LeftHingeRef.current) {
      const targetLeft = door2Target * (Math.PI * 0.5);
      door2LeftHingeRef.current.rotation.y = THREE.MathUtils.lerp(
        door2LeftHingeRef.current.rotation.y,
        targetLeft,
        speed
      );
    }
    if (door2RightHingeRef.current) {
      const targetRight = -door2Target * (Math.PI * 0.5);
      door2RightHingeRef.current.rotation.y = THREE.MathUtils.lerp(
        door2RightHingeRef.current.rotation.y,
        targetRight,
        speed
      );
    }
    // IT Manager side door (swings inward into the IT Manager room, -x)
    if (itDoorHingeRef.current) {
      const targetIt = itManagerDoorTarget * (Math.PI * 0.48);
      itDoorHingeRef.current.rotation.y = THREE.MathUtils.lerp(
        itDoorHingeRef.current.rotation.y,
        targetIt,
        speed
      );
    }
    // Smoothly animate vertical blinds (twist + slide open/closed)
    const targetBlinds = blindsOpen ? 1 : 0;
    blindsProgressRef.current = THREE.MathUtils.lerp(
      blindsProgressRef.current,
      targetBlinds,
      Math.min(1, delta * 3.2)
    );
    const p = blindsProgressRef.current;
    // First rotate slats edge-on, then slide them toward the left & right window edges
    const rotProgress = THREE.MathUtils.clamp(p * 1.6, 0, 1);
    const slideProgress = THREE.MathUtils.clamp((p - 0.15) / 0.85, 0, 1);

    blinds.forEach((slat, i) => {
      const mesh = blindRefs.current[i];
      if (!mesh) return;
      mesh.position.z = THREE.MathUtils.lerp(slat.closedZ, slat.openZ, slideProgress);
      mesh.rotation.y = THREE.MathUtils.lerp(0, slat.openRotY, rotProgress);
    });

    // Subtle springy tug animation on the pull-cord handle
    if (cordTugRef.current > 0.001) {
      cordTugRef.current = THREE.MathUtils.lerp(cordTugRef.current, 0, Math.min(1, delta * 8));
    }
    if (cordHandleRef.current) {
      cordHandleRef.current.position.y = 1.24 - cordTugRef.current * 0.14;
    }
  });

  // Full 54-slat vertical blinds along the right panoramic window (z from -3.22 to +3.10)
  // Smoothly closes completely across the window or twists & stacks neatly to both ends when open.
  const blinds = useMemo(() => {
    const count = 54;
    const half = count / 2;
    const slats: {
      closedZ: number;
      openZ: number;
      isRed: boolean;
      openRotY: number;
    }[] = [];

    for (let i = 0; i < count; i++) {
      const closedZ = -3.2 + (i / (count - 1)) * 6.32;
      const isLeftHalf = i < half;
      // Stack neatly toward left (-3.22 -> -2.25) and right (+2.15 -> +3.12) when open
      const openZ = isLeftHalf
        ? -3.22 + (i / (half - 1)) * 0.96
        : 2.16 + ((i - half) / (half - 1)) * 0.96;

      slats.push({
        closedZ,
        openZ,
        isRed: i % 6 === 2,
        openRotY: isLeftHalf ? 1.38 : -1.38,
      });
    }
    return slats;
  }, []);

  // Ceiling recessed metallic louver troffer positions
  const troffers: [number, number][] = [
    [-3.1, -2.4],
    [0.0, -2.4],
    [3.0, -2.4],
    [-3.1, 0.2],
    [0.0, 0.2],
    [3.0, 0.2],
    [-3.1, 2.5],
    [0.0, 2.5],
    [3.0, 2.5],
  ];

  // Round white HVAC ceiling diffusers
  const diffusers: [number, number][] = [
    [-1.6, -1.2],
    [1.6, -1.2],
    [-1.6, 1.8],
    [1.6, 1.8],
  ];

  return (
    <group name="office-room">
      {/* === MAIN OFFICE ROOM === */}
      {/* Floor — dark grey patterned office carpet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial map={carpetTex} roughness={0.92} metalness={0.04} />
      </mesh>

      {/* Ceiling — acoustic grid drop ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, ROOM_H, 0]}>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial map={ceilingTex} roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Ceiling recessed louver fluorescent troffers */}
      {troffers.map(([tx, tz], i) => (
        <group key={i} position={[tx, ROOM_H - 0.015, tz]}>
          <mesh>
            <boxGeometry args={[0.92, 0.03, 0.52]} />
            <meshStandardMaterial color="#adb4be" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.016, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.84, 0.44]} />
            <meshStandardMaterial
              color="#cfd7e6"
              emissive="#8da4c8"
              emissiveIntensity={0.08}
              roughness={0.3}
            />
          </mesh>
          {[-0.28, -0.14, 0, 0.14, 0.28].map((rx, j) => (
            <mesh key={j} position={[rx, -0.018, 0]}>
              <boxGeometry args={[0.012, 0.015, 0.44]} />
              <meshStandardMaterial color="#9aa3b0" metalness={0.75} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Round HVAC ceiling diffusers */}
      {diffusers.map(([dx, dz], i) => (
        <group key={i} position={[dx, ROOM_H - 0.015, dz]}>
          <mesh>
            <cylinderGeometry args={[0.22, 0.24, 0.03, 24]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.018, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.02, 20]} />
            <meshStandardMaterial color="#374151" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.024, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.02, 16]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Back Wall (z = -ROOM_D/2) */}
      <mesh position={[0, ROOM_H / 2, -ROOM_D / 2]} receiveShadow>
        <boxGeometry args={[ROOM_W, ROOM_H, 0.14]} />
        <meshStandardMaterial color="#e4e2df" roughness={0.88} />
      </mesh>
      {/* Back-left structural corner pillar */}
      <mesh position={[-3.35, ROOM_H / 2, -ROOM_D / 2 + 0.14]} castShadow receiveShadow>
        <boxGeometry args={[0.38, ROOM_H, 0.28]} />
        <meshStandardMaterial color="#e1dfdc" roughness={0.88} />
      </mesh>

      {/* Left Wall (x = -ROOM_W/2) */}
      <mesh position={[-ROOM_W / 2, ROOM_H / 2, 0]} receiveShadow>
        <boxGeometry args={[0.14, ROOM_H, ROOM_D]} />
        <meshStandardMaterial color="#e4e2df" roughness={0.88} />
      </mesh>

      {/* Black skirting baseboards (back & left walls) */}
      <mesh position={[0, 0.055, -ROOM_D / 2 + 0.08]}>
        <boxGeometry args={[ROOM_W, 0.11, 0.025]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>
      <mesh position={[-ROOM_W / 2 + 0.08, 0.055, 0]}>
        <boxGeometry args={[0.025, 0.11, ROOM_D]} />
        <meshStandardMaterial color="#18191c" roughness={0.6} />
      </mesh>

      {/* Right Wall (x = +ROOM_W/2) with Panoramic Window Cutout */}
      <group position={[ROOM_W / 2, 0, 0]}>
        <mesh position={[0, 0.44, 0]} receiveShadow>
          <boxGeometry args={[0.18, 0.88, ROOM_D]} />
          <meshStandardMaterial color="#e2e0dd" roughness={0.88} />
        </mesh>
        <mesh position={[-0.1, 0.055, 0]}>
          <boxGeometry args={[0.025, 0.11, ROOM_D]} />
          <meshStandardMaterial color="#18191c" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.925, 0]} receiveShadow>
          <boxGeometry args={[0.18, 0.35, ROOM_D]} />
          <meshStandardMaterial color="#e2e0dd" roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.815, -3.75]} receiveShadow>
          <boxGeometry args={[0.18, 1.87, 0.9]} />
          <meshStandardMaterial color="#e2e0dd" roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.815, 3.75]} receiveShadow>
          <boxGeometry args={[0.18, 1.87, 0.9]} />
          <meshStandardMaterial color="#e2e0dd" roughness={0.88} />
        </mesh>

        {/* Window sill ledge */}
        <mesh position={[-0.08, 0.89, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.32, 0.05, 6.7]} />
          <meshStandardMaterial color="#eceae7" roughness={0.55} />
        </mesh>

        {/* Window aluminum mullions */}
        {[-3.28, -1.1, 1.1, 3.28].map((mz, idx) => (
          <mesh key={idx} position={[0.04, 1.815, mz]}>
            <boxGeometry args={[0.06, 1.87, 0.06]} />
            <meshStandardMaterial color="#d4d8de" metalness={0.35} roughness={0.4} />
          </mesh>
        ))}

        {/* Panoramic glass pane */}
        <mesh position={[0.05, 1.815, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[6.6, 1.86]} />
          <meshPhysicalMaterial
            color="#a7c8f2"
            transparent
            opacity={0.14}
            roughness={0.08}
            metalness={0.1}
            reflectivity={0.6}
          />
        </mesh>

        {/* Vertical Blinds Rail */}
        <mesh position={[-0.08, 2.73, 0]}>
          <boxGeometry args={[0.06, 0.05, 6.62]} />
          <meshStandardMaterial color="#e6e7ea" roughness={0.5} />
        </mesh>

        {/* Signature Light-Grey & Burgundy-Red Animated Vertical Blinds */}
        {blinds.map((slat, i) => (
          <mesh
            key={i}
            ref={(el) => {
              blindRefs.current[i] = el;
            }}
            position={[-0.08, 1.81, slat.openZ]}
            rotation={[0, slat.openRotY, 0]}
            castShadow
          >
            <boxGeometry args={[0.008, 1.8, 0.125]} />
            <meshStandardMaterial
              color={slat.isRed ? '#8f3028' : '#d5d9df'}
              roughness={0.78}
            />
          </mesh>
        ))}

        {/* Interactive Blind Pull-Cord Wire & Weighted Handle on the Right Side of the Window */}
        <group
          position={[-0.12, 0, 3.24]}
          onClick={(e) => {
            e.stopPropagation();
            cordTugRef.current = 1;
            setBlindsOpen((prev) => !prev);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setCordHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setCordHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Invisible generous hit cylinder for effortless clicking */}
          <mesh position={[0, 1.96, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 1.6, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>

          {/* Double vertical pull-cord wires hanging from top rail */}
          {[-0.012, 0.012].map((cz, idx) => (
            <mesh key={idx} position={[0, 1.99, cz]}>
              <cylinderGeometry args={[0.0035, 0.0035, 1.48, 8]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.4} />
            </mesh>
          ))}

          {/* Tiny beads along the pull-cord chain */}
          {Array.from({ length: 14 }, (_, b) => (
            <mesh key={b} position={[0, 1.35 + b * 0.095, -0.012]}>
              <sphereGeometry args={[0.007, 6, 6]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
            </mesh>
          ))}

          {/* Weighted Pull Handle / Tassel at bottom (tugs down when clicked!) */}
          <group ref={cordHandleRef} position={[0, 1.24, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.018, 0.024, 0.11, 14]} />
              <meshStandardMaterial
                color={cordHovered ? '#fef3c7' : '#f1f3f6'}
                emissive={cordHovered ? '#f5c66b' : '#ffffff'}
                emissiveIntensity={cordHovered ? 0.85 : 0.12}
                roughness={0.35}
              />
            </mesh>
            {/* Subtle glowing gold ring on tassel so users easily spot it */}
            <mesh position={[0, 0.032, 0]}>
              <torusGeometry args={[0.02, 0.0045, 8, 16]} />
              <meshStandardMaterial
                color="#f5c66b"
                emissive="#f5c66b"
                emissiveIntensity={cordHovered ? 2.4 : 1.1}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* === FRONT WALL (z = +4.2) — Solid White Wall + Right-Aligned Double Entrance Doors === */}
      <group position={[0, 0, ROOM_D / 2]}>
        {/* Left solid white wall section (x: -5.0 -> +2.95) */}
        <mesh position={[-1.025, ROOM_H / 2, 0]} receiveShadow>
          <boxGeometry args={[7.95, ROOM_H, 0.14]} />
          <meshStandardMaterial color="#e4e2df" roughness={0.88} />
        </mesh>
        {/* Matching black skirting baseboard on inside face */}
        <mesh position={[-1.025, 0.055, -0.08]}>
          <boxGeometry args={[7.95, 0.11, 0.025]} />
          <meshStandardMaterial color="#18191c" roughness={0.6} />
        </mesh>

        {/* Interactive 3D Wall Light Switch beside the Entrance Door (toggles Festive Blink) */}
        <group
          position={[2.68, 1.32, -0.085]}
          onClick={(e) => {
            e.stopPropagation();
            onToggleLighting();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setSwitchHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setSwitchHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Switch faceplate */}
          <mesh castShadow>
            <boxGeometry args={[0.11, 0.145, 0.018]} />
            <meshStandardMaterial
              color={switchHovered ? '#ffffff' : '#f1f3f5'}
              roughness={0.35}
            />
          </mesh>
          {/* Recessed inner bezel */}
          <mesh position={[0, -0.005, -0.008]}>
            <boxGeometry args={[0.052, 0.072, 0.008]} />
            <meshStandardMaterial color="#cfd4dc" roughness={0.45} />
          </mesh>
          {/* Tilting rocker paddle (tilts up when Festive Blink is ON, down when OFF) */}
          <mesh
            position={[0, -0.005, -0.016]}
            rotation={[lightingMode === 'festive' ? -0.26 : 0.26, 0, 0]}
          >
            <boxGeometry args={[0.042, 0.062, 0.014]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive={switchHovered ? '#f5c66b' : '#000000'}
              emissiveIntensity={switchHovered ? 0.35 : 0}
              roughness={0.3}
            />
          </mesh>
          {/* Glowing indicator LED above rocker (bright warm gold/red = Festive Blink ON) */}
          <mesh position={[0, 0.048, -0.012]}>
            <sphereGeometry args={[0.0075, 10, 10]} />
            <meshStandardMaterial
              color={lightingMode === 'festive' ? '#ffbe44' : '#64748b'}
              emissive={lightingMode === 'festive' ? '#ff9922' : '#334155'}
              emissiveIntensity={lightingMode === 'festive' ? 2.6 : 0.4}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* DOOR 2: Clickable Double Glass Entrance Doors aligned with corridor (x: 3.05 -> 4.75) */}
        <group
          onClick={(e) => {
            e.stopPropagation();
            onMainExitDoorClick();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Left & right jamb pillars */}
          <mesh position={[3.0, ROOM_H / 2, 0]}>
            <boxGeometry args={[0.14, ROOM_H, 0.12]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          <mesh position={[4.86, ROOM_H / 2, 0]}>
            <boxGeometry args={[0.24, ROOM_H, 0.12]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          {/* Header transom beam above double doors */}
          <mesh position={[3.92, 2.24, 0]}>
            <boxGeometry args={[1.86, 0.09, 0.1]} />
            <meshStandardMaterial color="#f0f1f3" roughness={0.45} />
          </mesh>
          {/* Transom glass above double doors */}
          <mesh position={[3.92, 2.66, 0]}>
            <planeGeometry args={[1.76, 0.76]} />
            <meshPhysicalMaterial
              color="#d2e0f0"
              transparent
              opacity={0.18}
              roughness={0.1}
              side={2}
            />
          </mesh>

          {/* Left Door Leaf — hinged at x = 3.07 */}
          <group ref={door2LeftHingeRef} position={[3.07, 0, 0]}>
            <group position={[0.42, 0, 0]}>
              <mesh position={[-0.39, 1.1, 0]}>
                <boxGeometry args={[0.065, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              <mesh position={[0.39, 1.1, 0]}>
                <boxGeometry args={[0.065, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              {[0.06, 0.62, 1.16, 1.7, 2.16].map((ry, j) => (
                <mesh key={j} position={[0, ry, 0]}>
                  <boxGeometry args={[0.84, 0.06, 0.055]} />
                  <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
                </mesh>
              ))}
              <mesh position={[0, 1.11, 0]}>
                <planeGeometry args={[0.74, 2.04]} />
                <meshPhysicalMaterial
                  color="#d2e0f0"
                  transparent
                  opacity={0.2}
                  roughness={0.1}
                  side={2}
                />
              </mesh>
              {/* White rectangular handle (both sides) */}
              <mesh position={[0.34, 1.04, 0]}>
                <boxGeometry args={[0.075, 0.18, 0.12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.35} />
              </mesh>
              {/* Christmas Wreath on Door 2 Left Leaf */}
              <ChristmasWreath position={[0, 1.43, 0.036]} scale={0.82} />
            </group>
          </group>

          {/* Right Door Leaf — hinged at x = 4.77 */}
          <group ref={door2RightHingeRef} position={[4.77, 0, 0]}>
            <group position={[-0.42, 0, 0]}>
              <mesh position={[-0.39, 1.1, 0]}>
                <boxGeometry args={[0.065, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              <mesh position={[0.39, 1.1, 0]}>
                <boxGeometry args={[0.065, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              {[0.06, 0.62, 1.16, 1.7, 2.16].map((ry, j) => (
                <mesh key={j} position={[0, ry, 0]}>
                  <boxGeometry args={[0.84, 0.06, 0.055]} />
                  <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
                </mesh>
              ))}
              <mesh position={[0, 1.11, 0]}>
                <planeGeometry args={[0.74, 2.04]} />
                <meshPhysicalMaterial
                  color="#d2e0f0"
                  transparent
                  opacity={0.2}
                  roughness={0.1}
                  side={2}
                />
              </mesh>
              {/* White rectangular handle (both sides) */}
              <mesh position={[-0.34, 1.04, 0]}>
                <boxGeometry args={[0.075, 0.18, 0.12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.35} />
              </mesh>
              {/* Christmas Wreath on Door 2 Right Leaf */}
              <ChristmasWreath position={[0, 1.43, 0.036]} scale={0.82} />
            </group>
          </group>
        </group>
      </group>

      {/* === ENTRANCE CORRIDOR (z: 4.2 -> 11.4, x: 2.9 -> 5.0) matching photos 1–8 === */}
      <group name="entrance-corridor">
        {/* Corridor Carpet Floor */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[CORR_CENTER_X, 0, CORR_START_Z + CORR_LEN / 2]}
          receiveShadow
        >
          <planeGeometry args={[CORR_WIDTH, CORR_LEN]} />
          <meshStandardMaterial map={corrCarpetTex} roughness={0.92} metalness={0.04} />
        </mesh>

        {/* Corridor Acoustic Grid Ceiling */}
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[CORR_CENTER_X, ROOM_H, CORR_START_Z + CORR_LEN / 2]}
        >
          <planeGeometry args={[CORR_WIDTH, CORR_LEN]} />
          <meshStandardMaterial map={corrCeilingTex} roughness={0.9} metalness={0.05} />
        </mesh>

        {/* Corridor Ceiling Troffer Lights */}
        {[5.8, 9.4].map((tz, i) => (
          <group key={i} position={[CORR_CENTER_X, ROOM_H - 0.015, tz]}>
            <mesh>
              <boxGeometry args={[0.82, 0.03, 0.56]} />
              <meshStandardMaterial color="#adb4be" metalness={0.65} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.016, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.74, 0.48]} />
              <meshStandardMaterial
                color="#e2e8f0"
                emissive="#ffdfaa"
                emissiveIntensity={0.45}
                roughness={0.3}
              />
            </mesh>
          </group>
        ))}

        {/* Corridor Right Solid White Wall (x = 5.0) */}
        <mesh position={[CORR_MAX_X, ROOM_H / 2, CORR_START_Z + CORR_LEN / 2]} receiveShadow>
          <boxGeometry args={[0.14, ROOM_H, CORR_LEN]} />
          <meshStandardMaterial color="#e4e2df" roughness={0.88} />
        </mesh>
        {/* Black Baseboard on Right Corridor Wall */}
        <mesh position={[CORR_MAX_X - 0.08, 0.055, CORR_START_Z + CORR_LEN / 2]}>
          <boxGeometry args={[0.025, 0.11, CORR_LEN]} />
          <meshStandardMaterial color="#18191c" roughness={0.6} />
        </mesh>

        {/* Small White Wall Light Switch right before Door 1 (photos 3 & 4) */}
        <mesh position={[CORR_MAX_X - 0.08, 1.28, CORR_DOOR1_Z + 0.55]}>
          <boxGeometry args={[0.03, 0.09, 0.09]} />
          <meshStandardMaterial color="#f5f5f4" roughness={0.4} />
        </mesh>

        {/* Security CCTV Camera mounted top-right before Door 2 (photo 5) */}
        <group position={[CORR_MAX_X - 0.12, ROOM_H - 0.22, CORR_START_Z + 0.45]}>
          <mesh position={[0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.12, 10]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.4} />
          </mesh>
          <mesh position={[-0.08, -0.04, 0.06]} rotation={[0.35, -0.5, 0]}>
            <boxGeometry args={[0.08, 0.07, 0.2]} />
            <meshStandardMaterial color="#f3f4f6" roughness={0.35} />
          </mesh>
          <mesh position={[-0.12, -0.07, 0.14]} rotation={[0.35, -0.5, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.03, 12]} />
            <meshStandardMaterial color="#111827" roughness={0.2} />
          </mesh>
        </group>

        {/* Corridor Left White-Framed Glass Partition Wall (x = 2.9, matching photos 1–5) */}
        <group position={[CORR_MIN_X, 0, CORR_START_Z + CORR_LEN / 2]}>
          {/* Horizontal white rails */}
          {[0.05, 0.72, 1.4, 2.22, 3.05].map((ry, i) => (
            <mesh key={i} position={[0, ry, 0]}>
              <boxGeometry args={[0.08, 0.075, CORR_LEN]} />
              <meshStandardMaterial color="#eff1f3" roughness={0.45} />
            </mesh>
          ))}
          {/* Vertical white mullions */}
          {[-3.4, -2.2, -1.0, 0.2, 1.4, 2.6, 3.5].map((mz, i) => (
            <mesh key={i} position={[0, ROOM_H / 2, mz]}>
              <boxGeometry args={[0.08, ROOM_H, 0.075]} />
              <meshStandardMaterial color="#eff1f3" roughness={0.45} />
            </mesh>
          ))}
          {/* Partition glass */}
          <mesh rotation={[0, Math.PI / 2, 0]} position={[0, ROOM_H / 2, 0]}>
            <planeGeometry args={[CORR_LEN, ROOM_H - 0.14]} />
            <meshPhysicalMaterial
              color="#c8d9ec"
              transparent
              opacity={0.22}
              roughness={0.12}
              side={2}
            />
          </mesh>
        </group>

        {/* === IT MANAGER OFFICE DOOR on Left Corridor Wall (x = 2.9, z = 6.2) === */}
        <group position={[CORR_MIN_X + 0.02, 0, 6.2]}>
          {/* Door Frame Jambs */}
          <mesh position={[0, 1.12, -0.52]}>
            <boxGeometry args={[0.1, 2.24, 0.08]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.12, 0.52]}>
            <boxGeometry args={[0.1, 2.24, 0.08]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>

          {/* Interactive 3D Electronic PIN Code Keypad Machine right beside IT Manager Door */}
          <DoorPinKeypad3D
            position={[0.04, 1.32, 0.68]}
            expectedPin={IT_MANAGER_PIN}
            unlocked={itManagerUnlocked}
            keyboardActive={keypadKeyboardActive}
            onUnlock={onItManagerUnlock}
          />

          {/* Clickable White-Framed Glass Door Leaf — hinged at z = -0.48 */}
          <group
            ref={itDoorHingeRef}
            position={[0, 0, -0.48]}
            onClick={(e) => {
              e.stopPropagation();
              onItManagerDoorClick();
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <group position={[0, 0, 0.48]}>
              {/* Vertical door stiles */}
              <mesh position={[0, 1.1, -0.44]}>
                <boxGeometry args={[0.06, 2.2, 0.07]} />
                <meshStandardMaterial color="#f4f5f7" roughness={0.38} />
              </mesh>
              <mesh position={[0, 1.1, 0.44]}>
                <boxGeometry args={[0.06, 2.2, 0.07]} />
                <meshStandardMaterial color="#f4f5f7" roughness={0.38} />
              </mesh>
              {/* 4 Horizontal muntin rails matching corridor door style */}
              {[0.06, 0.62, 1.16, 1.7, 2.16].map((ry, j) => (
                <mesh key={j} position={[0, ry, 0]}>
                  <boxGeometry args={[0.06, 0.06, 0.94]} />
                  <meshStandardMaterial color="#f4f5f7" roughness={0.38} />
                </mesh>
              ))}
              {/* Door glass pane */}
              <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 1.11, 0]}>
                <planeGeometry args={[0.84, 2.04]} />
                <meshPhysicalMaterial
                  color="#d2e0f0"
                  transparent
                  opacity={0.26}
                  roughness={0.14}
                  side={2}
                />
              </mesh>
              {/* White rectangular door handle on corridor side */}
              <mesh position={[0.05, 1.04, 0.37]}>
                <boxGeometry args={[0.08, 0.19, 0.075]} />
                <meshStandardMaterial color="#ffffff" roughness={0.35} />
              </mesh>
              {/* "IT MANAGER" Gold-Bordered Office Nameplate Plaque */}
              <mesh position={[0.04, 1.44, 0]} rotation={[0, Math.PI / 2, 0]}>
                <boxGeometry args={[0.42, 0.16, 0.014]} />
                <meshStandardMaterial
                  map={itManagerSignTex}
                  roughness={0.35}
                  metalness={0.2}
                />
              </mesh>
              {/* Christmas Wreath on IT Manager Door */}
              <ChristmasWreath
                position={[0.042, 1.9, 0]}
                rotationY={Math.PI / 2}
                scale={0.76}
              />
            </group>
          </group>

          {/* Subtle warm desk glow inside the IT Manager room */}
          <pointLight
            position={[-0.75, 1.5, 0]}
            color="#ffcf8c"
            intensity={0.9}
            distance={3.6}
            decay={2}
          />
        </group>

        {/* Corridor continues seamlessly into Hardware Corridor at z = 11.4 */}

        {/* === DOOR 1: First Single Wide White-Framed Glass Door (z = 8.2, photos 1–4) === */}
        <group position={[0, 0, CORR_DOOR1_Z]}>
          {/* Frame jambs & transom header */}
          <mesh position={[3.0, ROOM_H / 2, 0]}>
            <boxGeometry args={[0.12, ROOM_H, 0.1]} />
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
          {/* Transom glass */}
          <mesh position={[3.92, 2.66, 0]}>
            <planeGeometry args={[1.76, 0.76]} />
            <meshPhysicalMaterial
              color="#d2e0f0"
              transparent
              opacity={0.18}
              roughness={0.1}
              side={2}
            />
          </mesh>

          {/* Single Glass Door Leaf — hinged on RIGHT jamb (x = 4.76), swings inward (-z) */}
          <group
            ref={door1HingeRef}
            position={[4.76, 0, 0]}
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
            <group position={[-0.84, 0, 0]}>
              {/* Left & right stiles */}
              <mesh position={[-0.81, 1.1, 0]}>
                <boxGeometry args={[0.07, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              <mesh position={[0.81, 1.1, 0]}>
                <boxGeometry args={[0.07, 2.2, 0.055]} />
                <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
              </mesh>
              {/* 4 horizontal white muntin bars matching photos 1–4 */}
              {[0.06, 0.62, 1.16, 1.7, 2.16].map((ry, j) => (
                <mesh key={j} position={[0, ry, 0]}>
                  <boxGeometry args={[1.66, 0.06, 0.055]} />
                  <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
                </mesh>
              ))}
              {/* Door glass */}
              <mesh position={[0, 1.11, 0]}>
                <planeGeometry args={[1.56, 2.04]} />
                <meshPhysicalMaterial
                  color="#d2e0f0"
                  transparent
                  opacity={0.18}
                  roughness={0.1}
                  side={2}
                />
              </mesh>
              {/* White push handle on left side (photos 1–4) */}
              <mesh position={[-0.75, 1.04, 0]}>
                <boxGeometry args={[0.08, 0.19, 0.12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.35} />
              </mesh>
              {/* Christmas Wreath on Door 1 */}
              <ChristmasWreath position={[0, 1.44, 0.038]} scale={1.05} />
            </group>
          </group>
        </group>

        {/* Warm corridor point lights so the hallway feels inviting & cozy */}
        <pointLight position={[CORR_CENTER_X, 2.55, 9.6]} color="#ffe1b0" intensity={1.6} distance={6.5} decay={1.8} />
        <pointLight position={[CORR_CENTER_X, 2.55, 6.2]} color="#ffdfa8" intensity={1.6} distance={6.5} decay={1.8} />
      </group>
    </group>
  );
}

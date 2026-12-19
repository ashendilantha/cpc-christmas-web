import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCodeScreenTexture, createGreetingCardTexture } from '../textures';
import { MadamCharacter, SirCharacter } from './MadamCharacter';
import { TinySanta, TinyElf, StylizedSnowman } from './TinySanta';
import { MiniTableTree } from './MiniTableTree';
import { InteractiveLaptop } from './InteractiveLaptop';
import { VintageRadio } from './VintageRadio';

interface OfficeFurnitureProps {
  onOpenGreeting: () => void;
  hdmiConnected: boolean;
  onHdmiChange: (connected: boolean) => void;
  onDraggingCableChange: (dragging: boolean) => void;
  onOpenLaptop: () => void;
  radioPlaying: boolean;
  radioTrackIdx: number;
  radioVolume: number;
  onRadioTogglePlayPause: () => void;
  onRadioStop: () => void;
  onRadioNext: () => void;
  onRadioVolumeChange: (delta: number) => void;
}

/** Reusable sleek office swivel chair */
function OfficeChair({
  position,
  rotationY = 0,
  seatColor = '#1c1f24',
  sledBase = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  seatColor?: string;
  sledBase?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Seat cushion */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.07, 0.44]} />
        <meshStandardMaterial color={seatColor} roughness={0.78} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.74, -0.2]} rotation={[-0.1, 0, 0]} castShadow>
        <boxGeometry args={[0.44, 0.48, 0.06]} />
        <meshStandardMaterial color={seatColor} roughness={0.78} />
      </mesh>
      {/* Armrests */}
      {[-0.24, 0.24].map((ax, i) => (
        <group key={i} position={[ax, 0.56, -0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.04, 0.035, 0.3]} />
            <meshStandardMaterial color="#141619" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.07, 0.06]}>
            <boxGeometry args={[0.03, 0.14, 0.03]} />
            <meshStandardMaterial color="#141619" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {sledBase ? (
        <group>
          {/* Sled visitor chair metal frame */}
          {[-0.21, 0.21].map((lx, i) => (
            <group key={i}>
              <mesh position={[lx, 0.22, 0.15]}>
                <boxGeometry args={[0.025, 0.44, 0.025]} />
                <meshStandardMaterial color="#1a1c20" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[lx, 0.015, 0]}>
                <boxGeometry args={[0.025, 0.025, 0.44]} />
                <meshStandardMaterial color="#1a1c20" metalness={0.5} roughness={0.4} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.015, -0.21]}>
            <boxGeometry args={[0.44, 0.025, 0.025]} />
            <meshStandardMaterial color="#1a1c20" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      ) : (
        <group>
          {/* Hydraulic stem */}
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.36, 12]} />
            <meshStandardMaterial color="#16181c" metalness={0.5} roughness={0.4} />
          </mesh>
          {/* 5-star caster base */}
          {[0, 1, 2, 3, 4].map((idx) => {
            const angle = (idx * Math.PI * 2) / 5;
            return (
              <group key={idx} rotation={[0, angle, 0]}>
                <mesh position={[0, 0.07, 0.14]} rotation={[0.15, 0, 0]}>
                  <boxGeometry args={[0.03, 0.025, 0.28]} />
                  <meshStandardMaterial color="#181a1e" roughness={0.5} />
                </mesh>
                <mesh position={[0, 0.03, 0.26]}>
                  <cylinderGeometry args={[0.024, 0.024, 0.025, 10]} />
                  <meshStandardMaterial color="#101214" roughness={0.6} />
                </mesh>
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}

/** Reusable rectangular grey-and-white office desk matching the reference photos */
function OfficeDesk({
  position,
  rotationY = 0,
  width = 1.4,
  depth = 0.74,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Tabletop (light grey/white laminate with dark trim) */}
      <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.035, depth]} />
        <meshStandardMaterial color="#d9dde2" roughness={0.48} />
      </mesh>
      {/* Side panels */}
      {[-width / 2 + 0.03, width / 2 - 0.03].map((sx, i) => (
        <mesh key={i} position={[sx, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.03, 0.72, depth - 0.04]} />
          <meshStandardMaterial color="#c4c8ce" roughness={0.65} />
        </mesh>
      ))}
      {/* Back modesty panel */}
      <mesh position={[0, 0.48, -depth / 2 + 0.04]} receiveShadow>
        <boxGeometry args={[width - 0.08, 0.44, 0.025]} />
        <meshStandardMaterial color="#b8bcc3" roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Open developer laptop with glowing code screen */
function Laptop({
  position,
  rotationY = 0,
  screenTex,
  bodyColor = '#2b2f38',
}: {
  position: [number, number, number];
  rotationY?: number;
  screenTex: THREE.CanvasTexture;
  bodyColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base */}
      <mesh position={[0, 0.009, 0]} castShadow>
        <boxGeometry args={[0.34, 0.016, 0.23]} />
        <meshStandardMaterial color={bodyColor} metalness={0.45} roughness={0.35} />
      </mesh>
      {/* Screen lid */}
      <group position={[0, 0.018, -0.11]} rotation={[-0.22, 0, 0]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <boxGeometry args={[0.34, 0.22, 0.01]} />
          <meshStandardMaterial color={bodyColor} metalness={0.45} roughness={0.35} />
        </mesh>
        {/* Glowing code display */}
        <mesh position={[0, 0.11, 0.006]}>
          <planeGeometry args={[0.315, 0.195]} />
          <meshStandardMaterial
            map={screenTex}
            emissiveMap={screenTex}
            emissive="#ffffff"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Desktop monitor on stand */
function DesktopMonitor({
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
      {/* Base */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[0.24, 0.018, 0.18]} />
        <meshStandardMaterial color="#181a1f" roughness={0.45} />
      </mesh>
      {/* Neck */}
      <mesh position={[0, 0.12, -0.04]}>
        <boxGeometry args={[0.045, 0.22, 0.03]} />
        <meshStandardMaterial color="#181a1f" roughness={0.45} />
      </mesh>
      {/* Display bezel */}
      <mesh position={[0, 0.31, -0.02]} castShadow>
        <boxGeometry args={[0.56, 0.34, 0.025]} />
        <meshStandardMaterial color="#15171b" roughness={0.4} />
      </mesh>
      {/* Glowing screen */}
      <mesh position={[0, 0.31, -0.006]}>
        <planeGeometry args={[0.52, 0.3]} />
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

/** Warm cozy brass-and-cream desk lamp */
function DeskLamp({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base */}
      <mesh position={[0, 0.018, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.09, 0.035, 20]} />
        <meshStandardMaterial color="#b48a4e" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Stem */}
      <mesh position={[0, 0.18, -0.02]} rotation={[0.14, 0, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.34, 10]} />
        <meshStandardMaterial color="#b48a4e" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Lamp shade */}
      <mesh position={[0, 0.33, 0.04]} rotation={[0.35, 0, 0]} castShadow>
        <coneGeometry args={[0.11, 0.13, 20, 1, true]} />
        <meshStandardMaterial
          color="#2c4a3e"
          emissive="#ffae52"
          emissiveIntensity={0.18}
          roughness={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Glowing warm bulb */}
      <mesh position={[0, 0.3, 0.045]}>
        <sphereGeometry args={[0.036, 14, 14]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffbb55"
          emissiveIntensity={2.8}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Gently oscillating grey pedestal standing fan from reference photos */
function PedestalFan({ position }: { position: [number, number, number] }) {
  const headRef = useRef<THREE.Group>(null);
  const bladesRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.45) * 0.55 - 0.6;
    }
    if (bladesRef.current) {
      bladesRef.current.rotation.z = t * 5.5;
    }
  });

  return (
    <group position={position}>
      {/* Round weighted base */}
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.23, 0.05, 24]} />
        <meshStandardMaterial color="#8d9196" roughness={0.55} />
      </mesh>
      {/* Stand pole */}
      <mesh position={[0, 0.58, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 1.12, 12]} />
        <meshStandardMaterial color="#7d8187" metalness={0.45} roughness={0.4} />
      </mesh>
      {/* Oscillating fan head */}
      <group ref={headRef} position={[0, 1.15, 0]}>
        {/* Motor housing */}
        <mesh position={[0, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.045, 0.14, 14]} />
          <meshStandardMaterial color="#8c9096" roughness={0.5} />
        </mesh>
        {/* Outer cage ring */}
        <mesh position={[0, 0, 0.03]}>
          <torusGeometry args={[0.21, 0.01, 10, 28]} />
          <meshStandardMaterial color="#a4a8ae" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* Spinning blades */}
        <group ref={bladesRef} position={[0, 0, 0.02]}>
          {[0, 1, 2].map((b) => (
            <mesh key={b} rotation={[0, 0, (b * Math.PI * 2) / 3]} position={[0, 0, 0]}>
              <boxGeometry args={[0.055, 0.34, 0.008]} />
              <meshStandardMaterial color="#676b72" roughness={0.45} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Interactive standing Christmas greeting card on the window desk */
function ClickableHolidayCard({
  position,
  rotationY = 0,
  onOpenGreeting,
}: {
  position: [number, number, number];
  rotationY?: number;
  onOpenGreeting: () => void;
}) {
  const cardTex = useMemo(() => createGreetingCardTexture(), []);
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const targetY = hovered ? 0.035 + Math.sin(t * 4) * 0.008 : 0;
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 0.12);
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onOpenGreeting();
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
      <group ref={groupRef}>
        {/* Front face of folded card */}
        <mesh position={[0, 0.11, 0.035]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.16, 0.22, 0.008]} />
          <meshStandardMaterial
            map={cardTex}
            emissive="#f6c453"
            emissiveIntensity={hovered ? 0.55 : 0.14}
            roughness={0.4}
          />
        </mesh>
        {/* Back support flap */}
        <mesh position={[0, 0.11, -0.035]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.16, 0.22, 0.008]} />
          <meshStandardMaterial color="#f5e6d3" roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
}

export function OfficeFurniture({
  onOpenGreeting,
  hdmiConnected,
  onHdmiChange,
  onDraggingCableChange,
  onOpenLaptop,
  radioPlaying,
  radioTrackIdx,
  radioVolume,
  onRadioTogglePlayPause,
  onRadioStop,
  onRadioNext,
  onRadioVolumeChange,
}: OfficeFurnitureProps) {
  const screenTex0 = useMemo(() => createCodeScreenTexture(0), []);
  const screenTex1 = useMemo(() => createCodeScreenTexture(1), []);
  const screenTex2 = useMemo(() => createCodeScreenTexture(2), []);

  // Bookcase binder colors
  const binders = useMemo(
    () => [
      '#e5e7eb', '#1f2937', '#e5e7eb', '#d1d5db', '#991b1b', '#1e3a5f',
      '#e5e7eb', '#111827', '#f3f4f6', '#374151', '#d1d5db',
    ],
    []
  );

  return (
    <group name="office-furniture">
      {/* === 1. BACK-LEFT BOOKCASE, ARTWORK & FILING CABINET (photos 13, 20, 22) === */}
      <group position={[-4.35, 0, -3.72]}>
        {/* Dark charcoal bookcase frame */}
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 1.84, 0.42]} />
          <meshStandardMaterial color="#23252a" roughness={0.75} />
        </mesh>
        {/* Shelves with ring binders */}
        {[0.38, 0.86, 1.34].map((sy, shelfIdx) => (
          <group key={shelfIdx} position={[0, sy, 0.06]}>
            {binders.map((color, bi) => (
              <mesh key={bi} position={[-0.38 + bi * 0.075, 0.14, 0]} castShadow>
                <boxGeometry args={[0.055, 0.28, 0.26]} />
                <meshStandardMaterial color={color} roughness={0.65} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Yellow cloth drape on top */}
        <mesh position={[0.05, 1.855, 0.04]}>
          <boxGeometry args={[0.42, 0.03, 0.34]} />
          <meshStandardMaterial color="#eab308" roughness={0.85} />
        </mesh>
        {/* Tiny stylized Elf from stylized-christmas-pack perched on the cupboard */}
        <TinyElf position={[0.02, 1.87, 0.04]} rotationY={0.45} scale={1} />
      </group>

      {/* Framed golden wall artwork next to bookcase */}
      <group position={[-3.55, 1.62, -4.11]}>
        <mesh castShadow>
          <boxGeometry args={[0.42, 0.56, 0.03]} />
          <meshStandardMaterial color="#1f2024" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.34, 0.48]} />
          <meshStandardMaterial color="#3d3422" emissive="#c49a3a" emissiveIntensity={0.2} roughness={0.5} />
        </mesh>
      </group>

      {/* Tall grey metal filing cabinet on left wall */}
      <group position={[-4.68, 0, -2.15]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 1.44, 0.92]} />
          <meshStandardMaterial color="#9fa4ac" metalness={0.35} roughness={0.55} />
        </mesh>
        {[0.25, 0.62, 0.99, 1.3].map((dy, i) => (
          <mesh key={i} position={[0.245, dy, 0]}>
            <boxGeometry args={[0.02, 0.025, 0.22]} />
            <meshStandardMaterial color="#4b5563" metalness={0.6} roughness={0.3} />
          </mesh>
        ))}
        {/* Tiny stylized Santa figurine from stylized-christmas-pack standing on top */}
        <TinySanta position={[0, 1.44, 0]} rotationY={Math.PI / 2} scale={1} />
      </group>

      {/* Cheerful Snowman from stylized-christmas-pack in the open back-left floor area */}
      <StylizedSnowman position={[-3.25, 0, -2.55]} rotationY={0.55} scale={1} />

      {/* === 2. BACK-WALL DARK CHARCOAL MODULAR CABINET PARTITIONS (photos 13, 18, 20, 22) === */}
      <group position={[-0.4, 0, -3.62]}>
        <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 1.36, 0.58]} />
          <meshStandardMaterial color="#1d1f23" roughness={0.68} />
        </mesh>
        {/* Subtle vertical divider ridges */}
        {[-1.5, -0.45, 0.65, 1.65].map((dx, i) => (
          <mesh key={i} position={[dx, 0.72, 0.28]}>
            <boxGeometry args={[0.04, 1.42, 0.06]} />
            <meshStandardMaterial color="#14161a" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* === 3. ROUND LIGHT-WOOD COLLABORATION TABLE (next to printer, left of entrance door) === */}
      <group position={[0.25, 0, 2.85]}>
        {/* Warm oak circular tabletop */}
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.84, 0.84, 0.04, 32]} />
          <meshStandardMaterial color="#cfa068" roughness={0.55} />
        </mesh>
        {/* Cross wooden pedestal legs */}
        <mesh position={[0, 0.36, 0]} castShadow>
          <boxGeometry args={[0.06, 0.72, 0.86]} />
          <meshStandardMaterial color="#bc8c54" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <boxGeometry args={[0.86, 0.72, 0.06]} />
          <meshStandardMaterial color="#bc8c54" roughness={0.62} />
        </mesh>

        {/* Laptops on round table */}
        <Laptop position={[-0.36, 0.75, -0.15]} rotationY={1.1} screenTex={screenTex0} bodyColor="#373c46" />
        <Laptop position={[0.12, 0.75, 0.34]} rotationY={-2.8} screenTex={screenTex1} bodyColor="#c6cbd2" />
        <Laptop position={[0.25, 0.75, -0.32]} rotationY={-0.65} screenTex={screenTex2} bodyColor="#232730" />

        {/* Small coffee mug */}
        <mesh position={[-0.08, 0.8, 0.04]} castShadow>
          <cylinderGeometry args={[0.04, 0.036, 0.095, 14]} />
          <meshStandardMaterial color="#991b1b" roughness={0.35} />
        </mesh>

        {/* Mini tabletop Christmas tree centerpiece */}
        <MiniTableTree position={[-0.12, 0.75, -0.22]} rotationY={0.4} scale={0.92} />

        {/* Blue & black swivel chairs around round table */}
        <OfficeChair position={[-1.08, 0, -0.25]} rotationY={1.3} seatColor="#263f6b" />
        <OfficeChair position={[0.15, 0, 1.08]} rotationY={3.0} seatColor="#263f6b" />
        <OfficeChair position={[1.02, 0, 0.15]} rotationY={-1.7} seatColor="#1d2026" />
        <OfficeChair position={[-0.25, 0, -1.05]} rotationY={0.25} seatColor="#1d2026" />
      </group>

      {/* Large Office Photocopier / Printer — immediately left of entrance door inside the office */}
      <group position={[2.25, 0, 3.62]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.92, 0.66]} />
          <meshStandardMaterial color="#d8dce2" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[0.7, 0.06, 0.64]} />
          <meshStandardMaterial color="#2c3038" roughness={0.5} />
        </mesh>
        {/* Glowing green ready LED */}
        <mesh position={[0.365, 0.88, 0.18]}>
          <boxGeometry args={[0.01, 0.03, 0.06]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={2.0} toneMapped={false} />
        </mesh>
      </group>

      {/* === 4. LEFT-WALL WORKSTATION DESKS (facing 180° out into the room) === */}
      {/* Table 1 — Madam in the black chair facing into the office */}
      <group position={[-3.45, 0, 0.35]} rotation={[0, Math.PI / 2, 0]}>
        <OfficeDesk position={[0, 0, 0]} rotationY={Math.PI} width={1.5} depth={0.74} />
        <DesktopMonitor position={[0.22, 0.75, 0.14]} rotationY={Math.PI + 0.12} screenTex={screenTex2} />
        {/* Small potted plant on desk */}
        <group position={[-0.48, 0.75, 0.08]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.048, 0.12, 12]} />
            <meshStandardMaterial color="#b45309" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <dodecahedronGeometry args={[0.095, 0]} />
            <meshStandardMaterial color="#2f6f44" roughness={0.8} />
          </mesh>
        </group>
        {/* Notebook */}
        <mesh position={[-0.2, 0.755, -0.14]} rotation={[0, -0.1, 0]} receiveShadow>
          <boxGeometry args={[0.28, 0.015, 0.2]} />
          <meshStandardMaterial color="#f3f4f6" roughness={0.8} />
        </mesh>
        {/* Mini tabletop Christmas tree on corner */}
        <MiniTableTree position={[0.56, 0.75, 0.18]} rotationY={0.3} scale={0.95} />
        <OfficeChair position={[0.08, 0, -0.78]} rotationY={0} seatColor="#1c1f24" />
        {/* Madam seated in the black chair facing into the room — click for "Merry Christmas!" */}
        <MadamCharacter
          position={[0.08, 0, -0.72]}
          rotationY={0}
          outfitColor="#146b53"
          hoverOutfitColor="#1b8568"
          lowerColor="#0d4a3a"
        />
      </group>

      {/* Table 2 — Sir in the blue chair facing into the office */}
      <group position={[-3.45, 0, 2.05]} rotation={[0, Math.PI / 2, 0]}>
        <OfficeDesk position={[0, 0, 0]} rotationY={Math.PI} width={1.5} depth={0.74} />
        <DesktopMonitor position={[-0.22, 0.75, 0.14]} rotationY={Math.PI - 0.1} screenTex={screenTex0} />
        <Laptop position={[0.32, 0.75, -0.06]} rotationY={Math.PI + 0.35} screenTex={screenTex1} bodyColor="#c6cbd2" />
        {/* Warm brass desk lamp */}
        <DeskLamp position={[-0.56, 0.75, 0.14]} rotationY={Math.PI - 0.5} />
        {/* Festive mug */}
        <mesh position={[0.08, 0.795, -0.18]} castShadow>
          <cylinderGeometry args={[0.038, 0.035, 0.095, 14]} />
          <meshStandardMaterial color="#991b1b" roughness={0.35} />
        </mesh>
        {/* Mini tabletop Christmas tree on corner */}
        <MiniTableTree position={[0.56, 0.75, 0.2]} rotationY={-0.5} scale={0.95} />
        <OfficeChair position={[-0.05, 0, -0.78]} rotationY={0} seatColor="#263f6b" />
        {/* Sir seated in the blue chair facing into the room — click for "Merry Christmas!" */}
        <SirCharacter position={[-0.05, 0, -0.72]} rotationY={0} />
      </group>

      {/* === 5. CENTER ISLAND WORKSTATIONS (photos 13, 18, 20, 22) === */}
      <group position={[-0.45, 0, 0.1]}>
        {/* Two grey/white desks pushed back-to-back */}
        <OfficeDesk position={[0, 0, -0.38]} width={1.45} depth={0.74} />
        <OfficeDesk position={[0, 0, 0.38]} rotationY={Math.PI} width={1.45} depth={0.74} />

        {/* Interactive Developer Laptop (clickable Windows desktop + draggable 3D HDMI cable!) */}
        <InteractiveLaptop
          position={[-0.32, 0.75, 0.28]}
          rotationY={0.12}
          hdmiConnected={hdmiConnected}
          onHdmiChange={onHdmiChange}
          onDraggingChange={onDraggingCableChange}
          onOpenLaptop={onOpenLaptop}
        />
        <Laptop position={[0.28, 0.75, -0.25]} rotationY={Math.PI - 0.1} screenTex={screenTex1} bodyColor="#cfd4dc" />

        {/* Silver water thermos (from photo 20!) */}
        <mesh position={[0.42, 0.87, 0.25]} castShadow>
          <cylinderGeometry args={[0.038, 0.038, 0.24, 16]} />
          <meshStandardMaterial color="#b9c2cc" metalness={0.55} roughness={0.3} />
        </mesh>

        {/* Warm glowing brass desk lamp */}
        <DeskLamp position={[-0.56, 0.75, -0.18]} rotationY={0.8} />

        {/* Mini tabletop Christmas trees on both center island desks */}
        <MiniTableTree position={[-0.54, 0.75, -0.56]} rotationY={0.25} scale={0.9} />
        <MiniTableTree position={[0.54, 0.75, 0.56]} rotationY={-0.6} scale={0.9} />

        {/* Black laptop backpack resting on floor beside desk (from photos 13, 18) */}
        <mesh position={[0.35, 0.22, 0.92]} rotation={[0.08, -0.25, 0]} castShadow>
          <boxGeometry args={[0.3, 0.44, 0.18]} />
          <meshStandardMaterial color="#1f2228" roughness={0.85} />
        </mesh>

        {/* Chairs */}
        <OfficeChair position={[-0.35, 0, 1.05]} rotationY={Math.PI} seatColor="#1b1e24" />
        <OfficeChair position={[0.3, 0, -1.05]} rotationY={0} seatColor="#1b1e24" />
      </group>

      {/* === 6. BACK-RIGHT MANAGER WORKSTATION (photos 10, 11, 12, 19) === */}
      <group position={[2.85, 0, -1.95]}>
        <OfficeDesk position={[0, 0, 0]} width={1.55} depth={0.76} />
        <DesktopMonitor position={[-0.1, 0.75, -0.05]} rotationY={Math.PI} screenTex={screenTex1} />
        {/* Mini tabletop Christmas tree on Madam's manager desk */}
        <MiniTableTree position={[0.56, 0.75, -0.12]} rotationY={0.2} scale={0.98} />
        {/* Under-desk drawer pedestal on right side */}
        <mesh position={[1.02, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.68, 0.56]} />
          <meshStandardMaterial color="#cfd3d9" roughness={0.55} />
        </mesh>
        {/* Two black sled-base visitor chairs in front (matching photos 10-12) */}
        <OfficeChair position={[-0.4, 0, 0.76]} rotationY={Math.PI} seatColor="#191b20" sledBase />
        <OfficeChair position={[0.38, 0, 0.76]} rotationY={Math.PI} seatColor="#191b20" sledBase />
        {/* Executive swivel chair behind */}
        <OfficeChair position={[0.0, 0, -0.74]} rotationY={0} seatColor="#191b20" />
        {/* Madam seated at her manager desk — click for a "Merry Christmas!" speech cloud */}
        <MadamCharacter position={[0.0, 0, -0.68]} rotationY={0} />
      </group>

      {/* === 8. FRONT-RIGHT WINDOW-SIDE DESK (photos 10, 11, 12, 19) === */}
      <group position={[3.95, 0, 1.35]}>
        <OfficeDesk position={[0, 0, 0]} rotationY={Math.PI / 2} width={1.6} depth={0.82} />

        {/* Custom 3D Vintage Christmas Radio with physical clickable buttons on the window desk */}
        <VintageRadio
          position={[-0.1, 0.75, -0.22]}
          rotationY={-Math.PI / 2 - 0.18}
          scale={0.78}
          isPlaying={radioPlaying}
          trackIdx={radioTrackIdx}
          volume={radioVolume}
          onTogglePlayPause={onRadioTogglePlayPause}
          onStop={onRadioStop}
          onNext={onRadioNext}
          onVolumeChange={onRadioVolumeChange}
        />

        {/* Grey document letter trays with papers (from photo 19) */}
        <group position={[0.04, 0.755, 0.42]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.055, 0.24]} />
            <meshStandardMaterial color="#6b7280" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.032, 0]}>
            <boxGeometry args={[0.28, 0.015, 0.2]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.8} />
          </mesh>
        </group>

        {/* Coffee mugs & thermos near window edge (from photo 19) */}
        <mesh position={[0.24, 0.85, -0.15]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 0.22, 14]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} />
        </mesh>
        <mesh position={[0.18, 0.795, -0.02]} castShadow>
          <cylinderGeometry args={[0.04, 0.036, 0.095, 14]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>

        {/* Warm cozy desk lamp */}
        <DeskLamp position={[0.2, 0.75, -0.58]} rotationY={-2.2} />

        {/* Mini tabletop Christmas tree on window-side desk */}
        <MiniTableTree position={[-0.22, 0.75, -0.58]} rotationY={-0.8} scale={0.9} />

        {/* Clickable Festive Christmas Card! */}
        <ClickableHolidayCard
          position={[-0.12, 0.75, 0.08]}
          rotationY={-1.1}
          onOpenGreeting={onOpenGreeting}
        />

        {/* Signature Brown-Seat Rolling Chair (from photos 10, 11, 12) */}
        <OfficeChair position={[-0.82, 0, 0.22]} rotationY={1.35} seatColor="#5c382c" />
      </group>
    </group>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHRISTMAS_SONGS } from '../christmasRadioAudio';

interface VintageRadioProps {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  isPlaying: boolean;
  trackIdx: number;
  volume: number;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onNext: () => void;
  onVolumeChange: (delta: number) => void;
}

/** Creates a crisp icon texture for a 3D physical radio button cap */
function createButtonIconTexture(symbol: string, bg: string, fg: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  ctx.fillStyle = fg;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, size / 2, size / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Single tactile clickable 3D button mounted on the radio front panel */
function Radio3DButton({
  position,
  symbol,
  bg,
  fg = '#ffffff',
  glowColor,
  active = false,
  onPress,
}: {
  position: [number, number, number];
  symbol: string;
  bg: string;
  fg?: string;
  glowColor: string;
  active?: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const pressRef = useRef(0);
  const capRef = useRef<THREE.Mesh>(null);

  const iconTex = useMemo(
    () => createButtonIconTexture(symbol, bg, fg),
    [symbol, bg, fg]
  );

  useFrame((_, delta) => {
    if (pressRef.current > 0.001) {
      pressRef.current = THREE.MathUtils.lerp(pressRef.current, 0, Math.min(1, delta * 14));
    }
    if (capRef.current) {
      capRef.current.position.z = 0.01 - pressRef.current * 0.007;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        pressRef.current = 1;
        onPress();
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
      {/* Button socket bezel */}
      <mesh>
        <boxGeometry args={[0.044, 0.036, 0.012]} />
        <meshStandardMaterial color="#181b22" roughness={0.5} />
      </mesh>
      {/* Tactile protruding button cap */}
      <mesh ref={capRef} position={[0, 0, 0.01]}>
        <boxGeometry args={[0.038, 0.03, 0.014]} />
        <meshStandardMaterial
          map={iconTex}
          emissive={hovered || active ? glowColor : '#000000'}
          emissiveIntensity={hovered ? 0.65 : active ? 0.35 : 0}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

export function VintageRadio({
  position,
  rotationY = 0,
  scale = 1,
  isPlaying,
  trackIdx,
  volume,
  onTogglePlayPause,
  onStop,
  onNext,
  onVolumeChange,
}: VintageRadioProps) {
  const speakerRef = useRef<THREE.Mesh>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live glowing vintage OLED/dial display texture on the radio face
  const displayTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 176;
    displayCanvasRef.current = canvas;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;

    // Warm dark vintage tuner screen background
    ctx.fillStyle = isPlaying ? '#1b1409' : '#10131a';
    ctx.fillRect(0, 0, w, h);

    // Subtle amber screen border
    ctx.strokeStyle = isPlaying ? '#f5c66b' : '#475569';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Status pill
    ctx.fillStyle = isPlaying ? '#4ade80' : '#94a3b8';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(isPlaying ? '● PLAYING' : '○ PAUSED / OFF', 22, 42);

    // Volume % readout on top right
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'right';
    ctx.fillText(`VOL ${Math.round(volume * 100)}%`, w - 22, 42);

    // Song title
    const title = CHRISTMAS_SONGS[trackIdx]?.title ?? 'Christmas Radio';
    ctx.fillStyle = isPlaying ? '#fff7e0' : '#cbd5e1';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`♪ ${title}`, 22, 102);

    // Volume bar at bottom
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(22, 130, w - 44, 18);
    ctx.fillStyle = isPlaying ? '#f59e0b' : '#64748b';
    ctx.fillRect(22, 130, Math.max(0, (w - 44) * volume), 18);

    displayTex.needsUpdate = true;
  }, [isPlaying, trackIdx, volume, displayTex]);

  useFrame(({ clock }) => {
    if (!speakerRef.current) return;
    const t = clock.getElapsedTime();
    const pulse = isPlaying ? 1 + Math.sin(t * 11) * 0.02 : 1;
    speakerRef.current.scale.set(pulse, pulse, 1);
  });

  // Radio cabinet dimensions: 0.40m wide x 0.23m tall x 0.17m deep
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Rubber Feet */}
      {[
        [-0.16, 0.008, -0.06],
        [0.16, 0.008, -0.06],
        [-0.16, 0.008, 0.06],
        [0.16, 0.008, 0.06],
      ].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]}>
          <cylinderGeometry args={[0.016, 0.018, 0.016, 12]} />
          <meshStandardMaterial color="#18191d" roughness={0.8} />
        </mesh>
      ))}

      {/* Main Warm Walnut Wood Radio Cabinet */}
      <mesh position={[0, 0.125, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.22, 0.17]} />
        <meshStandardMaterial color="#5c3520" roughness={0.62} metalness={0.08} />
      </mesh>

      {/* Brushed Champagne Gold Front Rim Frame */}
      <mesh position={[0, 0.125, 0.082]}>
        <boxGeometry args={[0.378, 0.198, 0.012]} />
        <meshStandardMaterial color="#d4a24c" metalness={0.65} roughness={0.32} />
      </mesh>
      {/* Dark recessed front face plate */}
      <mesh position={[0, 0.125, 0.086]}>
        <boxGeometry args={[0.36, 0.18, 0.008]} />
        <meshStandardMaterial color="#1f232c" roughness={0.5} />
      </mesh>

      {/* Top Carrying Handle (Brushed Brass) */}
      <group position={[0, 0.255, 0]}>
        <mesh position={[-0.11, -0.01, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.032, 10]} />
          <meshStandardMaterial color="#d4a24c" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0.11, -0.01, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.032, 10]} />
          <meshStandardMaterial color="#d4a24c" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.008, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.23, 12]} />
          <meshStandardMaterial color="#b4853b" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* Telescoping Chrome Antenna on Top-Right Back */}
      <group position={[0.15, 0.235, -0.05]} rotation={[0, 0, -0.26]}>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.003, 0.0055, 0.28, 10]} />
          <meshStandardMaterial color="#d4d8e0" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.285, 0]}>
          <sphereGeometry args={[0.0075, 10, 10]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Left Side: Warm Vintage Speaker Grille (pulses gently when playing!) */}
      <group position={[-0.105, 0.125, 0.092]}>
        <mesh ref={speakerRef}>
          <boxGeometry args={[0.125, 0.152, 0.006]} />
          <meshStandardMaterial color="#362a20" roughness={0.88} />
        </mesh>
        {/* Horizontal gold speaker louvre bars */}
        {[-0.052, -0.026, 0, 0.026, 0.052].map((gy, i) => (
          <mesh key={i} position={[0, gy, 0.005]}>
            <boxGeometry args={[0.118, 0.006, 0.005]} />
            <meshStandardMaterial color="#c99c4a" metalness={0.65} roughness={0.32} />
          </mesh>
        ))}
      </group>

      {/* Right Top: Live Glowing Vintage Tuner / Track / Volume Display */}
      <mesh position={[0.068, 0.165, 0.092]}>
        <planeGeometry args={[0.195, 0.068]} />
        <meshStandardMaterial
          map={displayTex}
          emissiveMap={displayTex}
          emissive="#ffffff"
          emissiveIntensity={isPlaying ? 0.95 : 0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Right Bottom: 5 Physical Tactile 3D Radio Control Buttons! */}
      {/* Row 1: Play/Pause, Stop, Next Song */}
      <Radio3DButton
        position={[0.0, 0.102, 0.092]}
        symbol={isPlaying ? '⏸' : '▶'}
        bg={isPlaying ? '#15803d' : '#1e3a5f'}
        glowColor="#22c55e"
        active={isPlaying}
        onPress={onTogglePlayPause}
      />
      <Radio3DButton
        position={[0.062, 0.102, 0.092]}
        symbol="■"
        bg="#7f1d1d"
        glowColor="#ef4444"
        onPress={onStop}
      />
      <Radio3DButton
        position={[0.124, 0.102, 0.092]}
        symbol="⏭"
        bg="#854d0e"
        glowColor="#f59e0b"
        onPress={onNext}
      />

      {/* Row 2: Volume Down (-) and Volume Up (+) */}
      <Radio3DButton
        position={[0.031, 0.058, 0.092]}
        symbol="−"
        bg="#334155"
        glowColor="#93c5fd"
        onPress={() => onVolumeChange(-0.1)}
      />
      <Radio3DButton
        position={[0.093, 0.058, 0.092]}
        symbol="+"
        bg="#334155"
        glowColor="#93c5fd"
        onPress={() => onVolumeChange(0.1)}
      />

      {/* Subtle warm radio dial light spill when playing */}
      {isPlaying && (
        <pointLight
          position={[0.06, 0.16, 0.22]}
          color="#ffbe6b"
          intensity={0.55}
          distance={1.6}
          decay={2}
        />
      )}
    </group>
  );
}

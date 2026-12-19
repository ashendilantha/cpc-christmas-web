import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';

export const STICKER_COUNT = 26;
export const STICKER_URLS = Array.from(
  { length: STICKER_COUNT },
  (_, i) => `/stickers/sticker-${String(i + 1).padStart(2, '0')}.jpg`
);

interface StickerStripeProps {
  onSelectSticker: (index: number) => void;
}

interface HangingStickerProps {
  position: [number, number, number];
  rotationY: number;
  texture: THREE.Texture;
  index: number;
  onSelect: (index: number) => void;
}

function HangingSticker({
  position,
  rotationY,
  texture,
  index,
  onSelect,
}: HangingStickerProps) {
  const [hovered, setHovered] = useState(false);
  const swingRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!swingRef.current) return;
    const t = clock.getElapsedTime();
    // Subtle natural indoor breeze sway
    swingRef.current.rotation.z = Math.sin(t * 1.15 + index * 0.9) * 0.032;
    swingRef.current.rotation.x = Math.cos(t * 0.85 + index * 0.7) * 0.02;
    const targetScale = hovered ? 1.12 : 1.0;
    swingRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      0.16
    );
  });

  const cardW = 0.28;
  const cardH = 0.37;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group
        ref={swingRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(index);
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
        {/* Tiny gold clothespin clip gripping the festive stripe */}
        <mesh position={[0, 0.012, 0]} castShadow>
          <boxGeometry args={[0.022, 0.042, 0.022]} />
          <meshStandardMaterial color="#e5b961" metalness={0.6} roughness={0.3} />
        </mesh>

        {/* Crisp white sticker backing card */}
        <mesh position={[0, -cardH / 2 - 0.008, 0]} castShadow>
          <boxGeometry args={[cardW + 0.022, cardH + 0.026, 0.008]} />
          <meshStandardMaterial
            color={hovered ? '#fffdf5' : '#f8f6f0'}
            emissive={hovered ? '#f5c66b' : '#ffffff'}
            emissiveIntensity={hovered ? 0.35 : 0.06}
            roughness={0.45}
          />
        </mesh>

        {/* Front high-res crisp sticker artwork */}
        <mesh position={[0, -cardH / 2 - 0.008, 0.005]}>
          <planeGeometry args={[cardW, cardH]} />
          <meshStandardMaterial
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={hovered ? 0.52 : 0.32}
            roughness={0.35}
            metalness={0.02}
          />
        </mesh>

        {/* Back side artwork too so it looks clean from behind */}
        <mesh position={[0, -cardH / 2 - 0.008, -0.005]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[cardW, cardH]} />
          <meshStandardMaterial
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={0.22}
            roughness={0.4}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Single catenary festive sticker stripe from start -> end */
function StripeRun({
  start,
  end,
  sag,
  textures,
  startIndex,
  onSelectSticker,
}: {
  start: [number, number, number];
  end: [number, number, number];
  sag: number;
  textures: THREE.Texture[];
  startIndex: number;
  onSelectSticker: (index: number) => void;
}) {
  const { tubeGeo, items } = useMemo(() => {
    const p0 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const geo = new THREE.TubeGeometry(curve, 36, 0.007, 8, false);

    // Direction angle so stickers hang nicely aligned along the string facing forward into the room
    const dx = end[0] - start[0];
    const dz = end[2] - start[2];
    const tangentAngle = Math.atan2(dz, dx);
    // Perpendicular facing toward +z
    const faceAngle = -tangentAngle;
    const clampedFaceAngle =
      Math.cos(faceAngle) < 0 ? faceAngle + Math.PI : faceAngle;

    const count = textures.length;
    const pts: { pos: [number, number, number]; rotY: number; idx: number }[] = [];
    for (let i = 0; i < count; i++) {
      // Leave small margin at tree top & wall anchor
      const u = 0.07 + (i / (count - 1)) * 0.87;
      const p = curve.getPoint(u);
      pts.push({
        pos: [p.x, p.y, p.z],
        rotY: clampedFaceAngle,
        idx: startIndex + i,
      });
    }
    return { tubeGeo: geo, items: pts };
  }, [start, end, sag, textures.length, startIndex]);

  return (
    <group>
      {/* Festive golden ribbon stripe */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color="#f3c969"
          emissive="#d99a2b"
          emissiveIntensity={0.45}
          metalness={0.5}
          roughness={0.3}
        />
      </mesh>
      {items.map((item, i) => (
        <HangingSticker
          key={item.idx}
          position={item.pos}
          rotationY={item.rotY}
          texture={textures[i]}
          index={item.idx}
          onSelect={onSelectSticker}
        />
      ))}
    </group>
  );
}

export function StickerStripe({ onSelectSticker }: StickerStripeProps) {
  const textures = useLoader(THREE.TextureLoader, STICKER_URLS);

  // Configure max anisotropy & crisp filtering so zoomed-in stickers look razor-sharp
  useEffect(() => {
    textures.forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 16;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
    });
  }, [textures]);

  const leftTextures = useMemo(() => textures.slice(0, 14), [textures]);
  const rightTextures = useMemo(() => textures.slice(14, 26), [textures]);

  return (
    <group name="christmas-sticker-stripes">
      {/* Left Sticker Stripe: Christmas Tree Top -> Back-Left Wall (14 stickers) */}
      <StripeRun
        start={[0.55, 2.24, -2.4]}
        end={[-4.65, 2.34, -3.96]}
        sag={0.26}
        textures={leftTextures}
        startIndex={0}
        onSelectSticker={onSelectSticker}
      />

      {/* Right Sticker Stripe: Christmas Tree Top -> Back-Right Wall (12 stickers) */}
      <StripeRun
        start={[0.55, 2.24, -2.4]}
        end={[4.72, 2.34, -3.96]}
        sag={0.22}
        textures={rightTextures}
        startIndex={14}
        onSelectSticker={onSelectSticker}
      />
    </group>
  );
}

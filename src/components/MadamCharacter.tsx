import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

interface CharacterProps {
  position: [number, number, number];
  rotationY?: number;
  outfitColor?: string;
  hoverOutfitColor?: string;
  lowerColor?: string;
}

/** Shared attached fluffy speech cloud ("Merry Christmas!") */
function MerryChristmasCloud({ onClose }: { onClose: () => void }) {
  return (
    <Html
      position={[0, 1.56, 0.08]}
      center
      distanceFactor={5.2}
      zIndexRange={[15, 0]}
    >
      <div
        className="madam-cloud-wrapper"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        role="status"
        aria-live="polite"
        title="Click to close"
      >
        <div className="madam-cloud">
          <span className="madam-cloud-sparkle" aria-hidden="true">
            ✦
          </span>
          <span className="madam-cloud-text">Merry Christmas!</span>
          <span className="madam-cloud-sparkle" aria-hidden="true">
            ✦
          </span>
        </div>
        <div className="madam-cloud-dot dot-lg" aria-hidden="true" />
        <div className="madam-cloud-dot dot-sm" aria-hidden="true" />
      </div>
    </Html>
  );
}

export function MadamCharacter({
  position,
  rotationY = 0,
  outfitColor = '#8b1c2e',
  hoverOutfitColor = '#a92238',
  lowerColor = '#581220',
}: CharacterProps) {
  const [hovered, setHovered] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(t * 1.8) * 0.006;
    }

    if (headRef.current) {
      const targetRotX = speaking ? Math.sin(t * 4.2) * 0.07 : Math.sin(t * 0.9) * 0.025;
      const targetRotZ = speaking ? 0.08 + Math.sin(t * 2.5) * 0.04 : 0;
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetRotX, 0.1);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, targetRotZ, 0.1);
    }

    if (rightArmRef.current) {
      const targetRotX = speaking ? -1.45 : -0.55;
      const targetRotZ = speaking ? -0.35 + Math.sin(t * 7.5) * 0.25 : -0.12;
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.x,
        targetRotX,
        0.12
      );
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.z,
        targetRotZ,
        0.12
      );
    }
  });

  const activeOutfit = hovered ? hoverOutfitColor : outfitColor;

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setSpeaking((prev) => !prev);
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
      {/* Seated Hips & Legs */}
      <mesh position={[0, 0.54, 0.02]} castShadow>
        <boxGeometry args={[0.32, 0.12, 0.28]} />
        <meshStandardMaterial color={lowerColor} roughness={0.78} />
      </mesh>
      {[-0.09, 0.09].map((lx, i) => (
        <group key={i} position={[lx, 0.51, 0.18]}>
          <mesh castShadow>
            <boxGeometry args={[0.11, 0.1, 0.3]} />
            <meshStandardMaterial color={lowerColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.2, 0.13]} castShadow>
            <boxGeometry args={[0.095, 0.36, 0.1]} />
            <meshStandardMaterial color={lowerColor} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Upper Body */}
      <group ref={torsoRef}>
        <mesh position={[0, 0.78, 0]} castShadow>
          <cylinderGeometry args={[0.135, 0.165, 0.4, 16]} />
          <meshStandardMaterial
            color={activeOutfit}
            emissive={hovered ? '#f59e0b' : '#000000'}
            emissiveIntensity={hovered ? 0.14 : 0}
            roughness={0.7}
          />
        </mesh>

        {/* Gold-Trimmed Saree Pallu / Shawl Drape */}
        <mesh position={[0.02, 0.8, 0.085]} rotation={[0.12, 0, -0.58]} castShadow>
          <boxGeometry args={[0.12, 0.38, 0.035]} />
          <meshStandardMaterial color="#d4a24c" metalness={0.25} roughness={0.55} />
        </mesh>

        {/* Neck */}
        <mesh position={[0, 1.01, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.052, 0.09, 12]} />
          <meshStandardMaterial color="#c68e67" roughness={0.65} />
        </mesh>

        {/* Left Arm */}
        <group position={[0.175, 0.91, 0.02]} rotation={[-0.65, 0, 0.15]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.036, 0.28, 12]} />
            <meshStandardMaterial color={activeOutfit} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.28, 0.08]} rotation={[-0.75, 0, 0]} castShadow>
            <cylinderGeometry args={[0.033, 0.028, 0.22, 10]} />
            <meshStandardMaterial color="#c68e67" roughness={0.65} />
          </mesh>
        </group>

        {/* Right Arm (waves when clicked) */}
        <group ref={rightArmRef} position={[-0.175, 0.91, 0.02]} rotation={[-0.55, 0, -0.12]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.036, 0.28, 12]} />
            <meshStandardMaterial color={activeOutfit} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.3, 0.03]} castShadow>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshStandardMaterial color="#c68e67" roughness={0.65} />
          </mesh>
        </group>

        {/* Head */}
        <group ref={headRef} position={[0, 1.13, 0.01]}>
          <mesh castShadow>
            <sphereGeometry args={[0.115, 20, 20]} />
            <meshStandardMaterial color="#c68e67" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.03, -0.02]} castShadow>
            <sphereGeometry args={[0.122, 18, 18]} />
            <meshStandardMaterial color="#181516" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.02, -0.125]} castShadow>
            <sphereGeometry args={[0.068, 14, 14]} />
            <meshStandardMaterial color="#181516" roughness={0.75} />
          </mesh>
          {[-0.085, 0.085].map((hx, i) => (
            <mesh key={i} position={[hx, -0.02, -0.01]}>
              <boxGeometry args={[0.045, 0.14, 0.09]} />
              <meshStandardMaterial color="#181516" roughness={0.75} />
            </mesh>
          ))}
          {[-0.042, 0.042].map((ex, i) => (
            <mesh key={i} position={[ex, 0.015, 0.105]}>
              <sphereGeometry args={[0.013, 10, 10]} />
              <meshStandardMaterial color="#111114" roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[0, -0.032, 0.106]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.022, 0.0045, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#7f2b2b" roughness={0.5} />
          </mesh>
          {[-0.112, 0.112].map((ex, i) => (
            <mesh key={i} position={[ex, -0.025, 0.01]}>
              <sphereGeometry args={[0.012, 10, 10]} />
              <meshStandardMaterial color="#f5c66b" metalness={0.7} roughness={0.25} />
            </mesh>
          ))}
        </group>
      </group>

      {speaking && <MerryChristmasCloud onClose={() => setSpeaking(false)} />}
    </group>
  );
}

export function SirCharacter({
  position,
  rotationY = 0,
  outfitColor = '#dde5f0',
  hoverOutfitColor = '#edf2fa',
  lowerColor = '#252932',
}: CharacterProps) {
  const [hovered, setHovered] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + 1.2;

    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(t * 1.7) * 0.006;
    }

    if (headRef.current) {
      const targetRotX = speaking ? Math.sin(t * 4.2) * 0.07 : Math.sin(t * 0.85) * 0.025;
      const targetRotZ = speaking ? -0.07 + Math.sin(t * 2.5) * 0.04 : 0;
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetRotX, 0.1);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, targetRotZ, 0.1);
    }

    if (rightArmRef.current) {
      const targetRotX = speaking ? -1.48 : -0.58;
      const targetRotZ = speaking ? -0.35 + Math.sin(t * 7.5) * 0.25 : -0.1;
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.x,
        targetRotX,
        0.12
      );
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.z,
        targetRotZ,
        0.12
      );
    }
  });

  const activeShirt = hovered ? hoverOutfitColor : outfitColor;

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setSpeaking((prev) => !prev);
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
      {/* Seated Hips & Dark Office Trousers */}
      <mesh position={[0, 0.54, 0.02]} castShadow>
        <boxGeometry args={[0.34, 0.12, 0.28]} />
        <meshStandardMaterial color={lowerColor} roughness={0.78} />
      </mesh>
      {[-0.095, 0.095].map((lx, i) => (
        <group key={i} position={[lx, 0.51, 0.18]}>
          <mesh castShadow>
            <boxGeometry args={[0.115, 0.1, 0.31]} />
            <meshStandardMaterial color={lowerColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.2, 0.13]} castShadow>
            <boxGeometry args={[0.1, 0.36, 0.1]} />
            <meshStandardMaterial color={lowerColor} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Upper Body */}
      <group ref={torsoRef}>
        {/* Crisp Formal Shirt Torso */}
        <mesh position={[0, 0.79, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.175, 0.42, 16]} />
          <meshStandardMaterial
            color={activeShirt}
            emissive={hovered ? '#f59e0b' : '#000000'}
            emissiveIntensity={hovered ? 0.12 : 0}
            roughness={0.68}
          />
        </mesh>

        {/* Festive Crimson Tie */}
        <mesh position={[0, 0.8, 0.165]} castShadow>
          <boxGeometry args={[0.042, 0.28, 0.015]} />
          <meshStandardMaterial color="#991b1b" roughness={0.55} />
        </mesh>

        {/* Neck */}
        <mesh position={[0, 1.03, 0]} castShadow>
          <cylinderGeometry args={[0.048, 0.056, 0.09, 12]} />
          <meshStandardMaterial color="#be8760" roughness={0.65} />
        </mesh>

        {/* Left Arm */}
        <group position={[0.195, 0.92, 0.02]} rotation={[-0.65, 0, 0.14]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <cylinderGeometry args={[0.046, 0.04, 0.28, 12]} />
            <meshStandardMaterial color={activeShirt} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.28, 0.08]} rotation={[-0.75, 0, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.03, 0.22, 10]} />
            <meshStandardMaterial color="#be8760" roughness={0.65} />
          </mesh>
        </group>

        {/* Right Arm (waves warmly when clicked) */}
        <group ref={rightArmRef} position={[-0.195, 0.92, 0.02]} rotation={[-0.58, 0, -0.1]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <cylinderGeometry args={[0.046, 0.04, 0.28, 12]} />
            <meshStandardMaterial color={activeShirt} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.3, 0.03]} castShadow>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshStandardMaterial color="#be8760" roughness={0.65} />
          </mesh>
        </group>

        {/* Head */}
        <group ref={headRef} position={[0, 1.15, 0.01]}>
          <mesh castShadow>
            <sphereGeometry args={[0.118, 20, 20]} />
            <meshStandardMaterial color="#be8760" roughness={0.62} />
          </mesh>
          {/* Short neat dark hair */}
          <mesh position={[0, 0.045, -0.015]} castShadow>
            <sphereGeometry args={[0.122, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#19181b" roughness={0.78} />
          </mesh>
          {/* Eyes & subtle dark glasses frames */}
          {[-0.042, 0.042].map((ex, i) => (
            <group key={i} position={[ex, 0.015, 0.108]}>
              <mesh>
                <sphereGeometry args={[0.012, 10, 10]} />
                <meshStandardMaterial color="#111114" roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, 0.008]}>
                <torusGeometry args={[0.022, 0.0035, 8, 16]} />
                <meshStandardMaterial color="#1f242d" metalness={0.5} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {/* Glasses bridge */}
          <mesh position={[0, 0.015, 0.116]}>
            <boxGeometry args={[0.04, 0.005, 0.005]} />
            <meshStandardMaterial color="#1f242d" metalness={0.5} roughness={0.3} />
          </mesh>
          {/* Friendly smile */}
          <mesh position={[0, -0.036, 0.108]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.022, 0.0045, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#6b2e26" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {speaking && <MerryChristmasCloud onClose={() => setSpeaking(false)} />}
    </group>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface TinySantaProps {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}

interface FestiveFigurineProps {
  modelUrl: string;
  lightY?: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}

function FestiveFigurine({
  modelUrl,
  lightY = 0.52,
  position,
  rotationY = Math.PI / 2,
  scale = 1,
}: FestiveFigurineProps) {
  const { scene } = useGLTF(modelUrl);
  const atlas = useLoader(THREE.TextureLoader, '/models/santa-atlas.png');

  const [hovered, setHovered] = useState(false);
  const [cheering, setCheering] = useState(false);
  const figRef = useRef<THREE.Group>(null);
  const cheerTimeRef = useRef(0);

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
        mesh.material = new THREE.MeshStandardMaterial({
          map: atlas,
          roughness: 0.55,
          metalness: 0.08,
          emissiveMap: atlas,
          emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.14,
        });
      }
    });
  }, [clonedScene, atlas]);

  useFrame(({ clock }, delta) => {
    if (!figRef.current) return;
    const t = clock.getElapsedTime();

    if (cheering) {
      cheerTimeRef.current += delta;
      const hop = Math.abs(Math.sin(cheerTimeRef.current * 7.5)) * 0.055;
      figRef.current.position.y = hop;
      figRef.current.rotation.z = Math.sin(cheerTimeRef.current * 9) * 0.08;
    } else {
      figRef.current.position.y = THREE.MathUtils.lerp(
        figRef.current.position.y,
        hovered ? 0.015 : 0,
        0.12
      );
      figRef.current.rotation.z = Math.sin(t * 1.4) * 0.025;
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        cheerTimeRef.current = 0;
        setCheering((prev) => !prev);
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
      <group ref={figRef}>
        <primitive object={clonedScene} />
      </group>

      <pointLight
        position={[0, lightY, 0.35]}
        color="#ffd28a"
        intensity={0.75}
        distance={2.6}
        decay={2}
      />
    </group>
  );
}

export function TinySanta(props: TinySantaProps) {
  return <FestiveFigurine modelUrl="/models/santa.glb" {...props} />;
}

export function TinyElf(props: TinySantaProps) {
  return <FestiveFigurine modelUrl="/models/elf.glb" {...props} />;
}

export function StylizedSnowman(props: TinySantaProps) {
  return (
    <FestiveFigurine
      modelUrl="/models/snowman.glb"
      lightY={1.25}
      {...props}
    />
  );
}

useGLTF.preload('/models/santa.glb');
useGLTF.preload('/models/elf.glb');
useGLTF.preload('/models/snowman.glb');

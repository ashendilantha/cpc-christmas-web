import { useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface MiniTableTreeProps {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}

export function MiniTableTree({
  position,
  rotationY = 0,
  scale = 1,
}: MiniTableTreeProps) {
  const { scene } = useGLTF('/models/mini-tree.glb');
  const atlas = useLoader(THREE.TextureLoader, '/models/santa-atlas.png');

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
        if (name.includes('Star') || name.includes('Lights')) {
          mesh.material = new THREE.MeshStandardMaterial({
            map: atlas,
            emissiveMap: atlas,
            emissive: new THREE.Color('#ffcf66'),
            emissiveIntensity: name.includes('Star') ? 1.85 : 1.5,
            roughness: 0.25,
            metalness: 0.2,
            toneMapped: false,
          });
        } else if (name.includes('Ornaments')) {
          mesh.material = new THREE.MeshStandardMaterial({
            map: atlas,
            roughness: 0.26,
            metalness: 0.4,
            emissiveMap: atlas,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.14,
          });
        } else {
          mesh.material = new THREE.MeshStandardMaterial({
            map: atlas,
            roughness: 0.68,
            metalness: 0.05,
            emissiveMap: atlas,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.1,
          });
        }
      }
    });
  }, [clonedScene, atlas]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={clonedScene} />
    </group>
  );
}

useGLTF.preload('/models/mini-tree.glb');

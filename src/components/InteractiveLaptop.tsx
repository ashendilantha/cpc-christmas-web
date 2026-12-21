import { useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface InteractiveLaptopProps {
  position: [number, number, number];
  rotationY?: number;
  hdmiConnected: boolean;
  onHdmiChange: (connected: boolean) => void;
  onDraggingChange: (dragging: boolean) => void;
  onOpenLaptop: () => void;
}

/** Procedural miniature Windows 11 desktop texture with CPC Christmas wallpaper */
function createWindowsDesktopTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const drawOverlay = () => {
    // Desktop icons on left
    const icons = [
      { label: 'This PC', color: '#60a5fa' },
      { label: 'Recycle Bin', color: '#cbd5e1' },
      { label: 'Media Player', color: '#f59e0b' },
      { label: 'Card Maker', color: '#fb7185' },
      { label: 'Terminal', color: '#4ade80' },
    ];
    icons.forEach((ic, i) => {
      const y = 14 + i * 50;
      ctx.fillStyle = ic.color;
      ctx.fillRect(18, y, 22, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(ic.label, 12, y + 30);
    });

    // Bottom frosted Windows taskbar
    ctx.fillStyle = 'rgba(12, 18, 32, 0.86)';
    ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(w / 2 - 44, h - 20, 13, 13);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(w / 2 - 22, h - 20, 13, 13);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(w / 2, h - 20, 13, 13);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(w / 2 + 22, h - 20, 13, 13);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px sans-serif';
    ctx.fillText('10:55 AM', w - 58, h - 9);
  };

  // Initial dark crimson-navy fallback before wallpaper finishes loading
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#4a0d16');
  grad.addColorStop(1, '#0c1f3d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  drawOverlay();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const img = new Image();
  img.onload = () => {
    ctx.drawImage(img, 0, 0, w, h);
    drawOverlay();
    tex.needsUpdate = true;
  };
  img.src = '/cpc-wallpaper.jpg';

  return tex;
}

// Local coordinates inside InteractiveLaptop group:
// Laptop sits at [0, 0, 0], width 0.34 (x: -0.17 .. +0.17), depth 0.23
const PORT_POS = new THREE.Vector3(-0.185, 0.014, 0.02);
const REST_PLUG_POS = new THREE.Vector3(-0.34, 0.018, 0.14);
const CABLE_ANCHOR = new THREE.Vector3(-0.48, 0.012, -0.34);

export function InteractiveLaptop({
  position,
  rotationY = 0,
  hdmiConnected,
  onHdmiChange,
  onDraggingChange,
  onOpenLaptop,
}: InteractiveLaptopProps) {
  const desktopTex = useMemo(() => createWindowsDesktopTexture(), []);
  const [laptopHovered, setLaptopHovered] = useState(false);
  const [plugHovered, setPlugHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [nearPort, setNearPort] = useState(false);

  const groupRef = useRef<THREE.Group>(null);
  const plugPosRef = useRef<THREE.Vector3>(
    (hdmiConnected ? PORT_POS : REST_PLUG_POS).clone()
  );
  const plugMeshRef = useRef<THREE.Group>(null);
  const cableMeshRef = useRef<THREE.Mesh>(null);
  const dragMovedRef = useRef(false);

  // Keep plug synced when hdmiConnected changes externally
  useFrame(() => {
    const target = isDragging
      ? plugPosRef.current
      : hdmiConnected
        ? PORT_POS
        : REST_PLUG_POS;

    if (!isDragging) {
      plugPosRef.current.lerp(target, 0.2);
    }

    if (plugMeshRef.current) {
      plugMeshRef.current.position.copy(plugPosRef.current);
      // Point connector cleanly into the left-side HDMI port when near/connected
      const rotTarget = hdmiConnected || nearPort ? 0 : 0.45;
      plugMeshRef.current.rotation.y = THREE.MathUtils.lerp(
        plugMeshRef.current.rotation.y,
        rotTarget,
        0.2
      );
    }

    // Rebuild flexible 3D HDMI cable curve from desk anchor to live plug tail
    if (cableMeshRef.current) {
      const tail = plugPosRef.current.clone().add(new THREE.Vector3(-0.045, 0, 0.01));
      const mid = CABLE_ANCHOR.clone().lerp(tail, 0.5);
      mid.x -= 0.08;
      mid.y = 0.015;
      const curve = new THREE.QuadraticBezierCurve3(CABLE_ANCHOR, mid, tail);
      const newGeo = new THREE.TubeGeometry(curve, 20, 0.0065, 8, false);
      cableMeshRef.current.geometry.dispose();
      cableMeshRef.current.geometry = newGeo;
    }
  });

  const handlePlugPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);
    setIsDragging(true);
    dragMovedRef.current = false;
    onDraggingChange(true);
    document.body.style.cursor = 'grabbing';
  };

  const handlePlanePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDragging || !groupRef.current) return;
    e.stopPropagation();
    dragMovedRef.current = true;
    // Convert hit point into laptop-local space
    const localPt = groupRef.current.worldToLocal(e.point.clone());
    localPt.x = THREE.MathUtils.clamp(localPt.x, -0.52, -0.17);
    localPt.y = 0.016;
    localPt.z = THREE.MathUtils.clamp(localPt.z, -0.25, 0.28);
    plugPosRef.current.copy(localPt);

    const dist = localPt.distanceTo(PORT_POS);
    setNearPort(dist < 0.095);
  };

  const finishDrag = (e?: ThreeEvent<PointerEvent>) => {
    if (!isDragging) return;
    e?.stopPropagation();
    setIsDragging(false);
    onDraggingChange(false);
    document.body.style.cursor = 'auto';

    if (!dragMovedRef.current) {
      // Quick click fallback toggles plug in/out smoothly
      onHdmiChange(!hdmiConnected);
      setNearPort(false);
      return;
    }

    const dist = plugPosRef.current.distanceTo(PORT_POS);
    const shouldConnect = dist < 0.1;
    onHdmiChange(shouldConnect);
    setNearPort(false);
  };

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]}>
      {/* === INTERACTIVE LAPTOP BODY === */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onOpenLaptop();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setLaptopHovered(true);
          if (!isDragging) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setLaptopHovered(false);
          if (!isDragging) document.body.style.cursor = 'auto';
        }}
      >
        {/* Base chassis */}
        <mesh position={[0, 0.009, 0]} castShadow>
          <boxGeometry args={[0.34, 0.018, 0.23]} />
          <meshStandardMaterial color="#1f232b" metalness={0.5} roughness={0.32} />
        </mesh>

        {/* Left-side HDMI Port Slot (glows subtly when dragging plug near it!) */}
        <group position={[-0.172, 0.011, 0.02]}>
          <mesh>
            <boxGeometry args={[0.008, 0.008, 0.026]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive={
                hdmiConnected
                  ? '#22c55e'
                  : isDragging || nearPort
                    ? '#f5c66b'
                    : '#38bdf8'
              }
              emissiveIntensity={isDragging || nearPort ? 2.4 : hdmiConnected ? 1.2 : 0.45}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Screen lid */}
        <group position={[0, 0.018, -0.11]} rotation={[-0.22, 0, 0]}>
          <mesh position={[0, 0.11, 0]} castShadow>
            <boxGeometry args={[0.34, 0.22, 0.01]} />
            <meshStandardMaterial color="#1f232b" metalness={0.5} roughness={0.32} />
          </mesh>
          {/* Glowing Windows Desktop Display */}
          <mesh position={[0, 0.11, 0.006]}>
            <planeGeometry args={[0.315, 0.195]} />
            <meshStandardMaterial
              map={desktopTex}
              emissiveMap={desktopTex}
              emissive="#ffffff"
              emissiveIntensity={laptopHovered ? 0.95 : 0.7}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* === FLEXIBLE 3D HDMI CABLE ON DESK === */}
      {/* Cable grommet anchor at back-left of desk */}
      <mesh position={CABLE_ANCHOR}>
        <cylinderGeometry args={[0.016, 0.018, 0.012, 12]} />
        <meshStandardMaterial color="#181a20" roughness={0.6} />
      </mesh>
      {/* Dynamic curved cable body */}
      <mesh ref={cableMeshRef} castShadow>
        <bufferGeometry />
        <meshStandardMaterial color="#181b22" roughness={0.55} metalness={0.2} />
      </mesh>

      {/* === DRAGGABLE 3D HDMI CONNECTOR PLUG === */}
      <group
        ref={plugMeshRef}
        position={REST_PLUG_POS}
        onPointerDown={handlePlugPointerDown}
        onPointerUp={finishDrag}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPlugHovered(true);
          if (!isDragging) document.body.style.cursor = 'grab';
        }}
        onPointerOut={() => {
          setPlugHovered(false);
          if (!isDragging) document.body.style.cursor = 'auto';
        }}
      >
        {/* Generous invisible grab sphere for easy mouse drag */}
        <mesh>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {/* Black rubberized HDMI plug grip */}
        <mesh position={[-0.022, 0, 0]} castShadow>
          <boxGeometry args={[0.044, 0.016, 0.026]} />
          <meshStandardMaterial
            color={plugHovered || isDragging ? '#2b3140' : '#181b22'}
            emissive={hdmiConnected ? '#22c55e' : plugHovered || isDragging ? '#f5c66b' : '#000000'}
            emissiveIntensity={plugHovered || isDragging ? 0.6 : hdmiConnected ? 0.35 : 0}
            roughness={0.45}
          />
        </mesh>
        {/* Gold-plated HDMI metal tip */}
        <mesh position={[0.008, 0, 0]} castShadow>
          <boxGeometry args={[0.018, 0.009, 0.02]} />
          <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Tiny status ring on plug */}
        <mesh position={[-0.036, 0.009, 0]}>
          <boxGeometry args={[0.008, 0.003, 0.018]} />
          <meshStandardMaterial
            color={hdmiConnected ? '#4ade80' : '#f5c66b'}
            emissive={hdmiConnected ? '#22c55e' : '#f59e0b'}
            emissiveIntensity={1.8}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Invisible Desk Drag Plane active ONLY while dragging the HDMI plug */}
      {isDragging && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[-0.3, 0.016, 0]}
          onPointerMove={handlePlanePointerMove}
          onPointerUp={finishDrag}
          onPointerLeave={finishDrag}
        >
          <planeGeometry args={[1.6, 1.4]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface CeilingProjectorProps {
  deployed: boolean;
  onToggleDeploy: () => void;
  hdmiConnected: boolean;
  laptopOpen: boolean;
  videoUrl: string | null;
  isPlaying: boolean;
  isMuted: boolean;
  videoSeek: { time: number; seq: number };
  sharedVideoTimeRef: MutableRefObject<number>;
  onTogglePlay: () => void;
}

/** Realistic projector blue screen shown when HDMI cable is NOT plugged into the laptop */
function createNoSignalScreenTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 576;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#0a2159');
  grad.addColorStop(1, '#07153a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle top-left source OSD badge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(36, 32, 165, 42);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HDMI 1', 56, 61);

  // Center "NO SIGNAL" OSD box
  ctx.fillStyle = 'rgba(5, 12, 32, 0.72)';
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.65)';
  ctx.lineWidth = 3;
  ctx.fillRect(w / 2 - 260, h / 2 - 92, 520, 184);
  ctx.strokeRect(w / 2 - 260, h / 2 - 92, 520, 184);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NO SIGNAL', w / 2, h / 2 - 12);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '500 22px sans-serif';
  ctx.fillText('Drag the HDMI cable into the laptop port', w / 2, h / 2 + 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Mirrored Windows 11 desktop texture shown when HDMI IS connected before a video is playing */
function createStandbyScreenTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 576;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#0f2547');
  grad.addColorStop(0.5, '#1d4ed8');
  grad.addColorStop(1, '#0d1b36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Center soft blue bloom
  const rad = ctx.createRadialGradient(w * 0.55, h * 0.45, 20, w * 0.55, h * 0.45, 290);
  rad.addColorStop(0, 'rgba(96, 165, 250, 0.75)');
  rad.addColorStop(0.6, 'rgba(37, 99, 235, 0.25)');
  rad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // Desktop icons on left
  const icons = [
    { label: 'This PC', color: '#60a5fa' },
    { label: 'Recycle Bin', color: '#cbd5e1' },
    { label: 'Media Player', color: '#f59e0b' },
    { label: 'Holiday Notes', color: '#34d399' },
  ];
  icons.forEach((ic, i) => {
    const y = 38 + i * 96;
    ctx.fillStyle = ic.color;
    ctx.fillRect(42, y, 46, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ic.label, 65, y + 60);
  });

  // HDMI 1 Connected badge
  ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
  ctx.lineWidth = 2;
  ctx.fillRect(w - 280, 28, 244, 42);
  ctx.strokeRect(w - 280, 28, 244, 42);
  ctx.fillStyle = '#d1fae5';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HDMI 1 • CONNECTED', w - 158, 56);

  // Center prompt
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.fillRect(w / 2 - 250, h / 2 - 58, 500, 116);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('Laptop Connected via HDMI', w / 2, h / 2 - 10);
  ctx.fillStyle = '#fde68a';
  ctx.font = '500 19px sans-serif';
  ctx.fillText('Click the laptop & play a video in Media Player', w / 2, h / 2 + 28);

  // Taskbar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(0, h - 46, w, 46);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(w / 2 - 56, h - 34, 22, 22);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(w / 2 - 22, h - 34, 22, 22);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(w / 2 + 12, h - 34, 22, 22);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(w / 2 + 46, h - 34, 22, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft linear fade texture so the pyramid beam glows brightly at the lens and fades softly toward the wall */
function createBeamGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  // Top (v = 1, apex at projector lens) -> bright glow
  grad.addColorStop(0.0, 'rgba(220, 240, 255, 0.95)');
  grad.addColorStop(0.25, 'rgba(215, 236, 255, 0.52)');
  grad.addColorStop(0.7, 'rgba(210, 234, 255, 0.18)');
  // Bottom (v = 0, base at wall screen corners) -> soft fade
  grad.addColorStop(1.0, 'rgba(210, 234, 255, 0.04)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(canvas);
}

/** Builds an exact 4-sided rectangular pyramid BufferGeometry from the projector lens apex to the 4 screen corners */
function createPyramidBeamGeometry(
  apex: [number, number, number],
  screenCenter: [number, number, number],
  screenW: number,
  screenH: number
): THREE.BufferGeometry {
  const [ax, ay, az] = apex;
  const [cx, cy, cz] = screenCenter;
  const hw = screenW / 2;
  const hh = screenH / 2;

  const tl: [number, number, number] = [cx - hw, cy + hh, cz];
  const tr: [number, number, number] = [cx + hw, cy + hh, cz];
  const br: [number, number, number] = [cx + hw, cy - hh, cz];
  const bl: [number, number, number] = [cx - hw, cy - hh, cz];

  // 4 triangular side faces of the pyramid (apex -> 2 adjacent screen corners)
  const positions = new Float32Array([
    // Top face
    ax, ay, az,  ...tl,  ...tr,
    // Right face
    ax, ay, az,  ...tr,  ...br,
    // Bottom face
    ax, ay, az,  ...br,  ...bl,
    // Left face
    ax, ay, az,  ...bl,  ...tl,
  ]);

  // UV v = 1 at apex (lens), v = 0 at screen edges
  const uvs = new Float32Array([
    0.5, 1,  0, 0,  1, 0,
    0.5, 1,  0, 0,  1, 0,
    0.5, 1,  0, 0,  1, 0,
    0.5, 1,  0, 0,  1, 0,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function CeilingProjector({
  deployed,
  onToggleDeploy,
  hdmiConnected,
  laptopOpen,
  videoUrl,
  isPlaying,
  isMuted,
  videoSeek,
  sharedVideoTimeRef,
  onTogglePlay,
}: CeilingProjectorProps) {
  const dropGroupRef = useRef<THREE.Group>(null);
  const poleRef = useRef<THREE.Mesh>(null);
  const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const screenMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null);
  const [btnHovered, setBtnHovered] = useState(false);
  const [dropProgress, setDropProgress] = useState(0);
  const progressRef = useRef(0);

  const noSignalTex = useMemo(() => createNoSignalScreenTexture(), []);
  const standbyTex = useMemo(() => createStandbyScreenTexture(), []);
  const beamGradTex = useMemo(() => createBeamGradientTexture(), []);

  // Projector anchored above center-left pointing straight at the clean front white wall (z = +4.10)
  const projX = -1.75;
  const projZ = 1.6;
  const wallZ = 4.1;
  const deployedY = 2.98 - 0.56; // 2.42m

  // Exact 4-sided pyramid geometry: pointed tip at lens -> 4 corners of 2.56 x 1.44 wall screen
  const pyramidBeamGeo = useMemo(
    () =>
      createPyramidBeamGeometry(
        [projX + 0.06, deployedY, projZ + 0.206],
        [projX, 1.98, wallZ],
        2.56,
        1.44
      ),
    [projX, deployedY, projZ, wallZ]
  );

  // Create and manage HTMLVideoElement + THREE.VideoTexture when a video is uploaded
  useEffect(() => {
    if (!videoUrl) {
      if (videoElRef.current) {
        videoElRef.current.pause();
        videoElRef.current.src = '';
        videoElRef.current = null;
      }
      setVideoTexture((prev) => {
        prev?.dispose();
        return null;
      });
      return;
    }

    const video = document.createElement('video');
    video.src = videoUrl;
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.playsInline = true;
    video.muted = isMuted;
    video.preload = 'auto';
    videoElRef.current = video;

    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    setVideoTexture(tex);

    if (isPlaying) {
      video.play().catch(() => {
        // Fallback: if browser blocks unmuted autoplay, mute and play
        video.muted = true;
        video.play().catch(() => {});
      });
    }

    return () => {
      video.pause();
      video.src = '';
      tex.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrl]);

  // Sync play/pause & mute state (mute wall video while laptop modal is open to avoid double audio)
  useEffect(() => {
    const video = videoElRef.current;
    if (!video) return;
    video.muted = isMuted || laptopOpen;
    // Sync to shared playback time when stepping back from laptop
    if (!laptopOpen && Math.abs(video.currentTime - sharedVideoTimeRef.current) > 0.35) {
      try {
        video.currentTime = sharedVideoTimeRef.current;
      } catch {
        // Ignore if metadata not loaded yet
      }
    }
    if (deployed && hdmiConnected && isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isPlaying, isMuted, deployed, hdmiConnected, laptopOpen, sharedVideoTimeRef]);

  // Immediately seek projector video whenever user scrubs / skips forward or backward on laptop
  useEffect(() => {
    const video = videoElRef.current;
    if (!video || videoSeek.seq === 0) return;
    try {
      const clamped =
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.min(videoSeek.time, video.duration)
          : videoSeek.time;
      video.currentTime = Math.max(0, clamped);
    } catch {
      // Ignore if metadata not ready
    }
  }, [videoSeek]);

  // Keep sharedVideoTimeRef updated while projector is playing independently (laptop closed)
  useEffect(() => {
    const video = videoElRef.current;
    if (!video) return;
    const onTimeUpdate = () => {
      if (!laptopOpen) {
        sharedVideoTimeRef.current = video.currentTime;
      }
    };
    video.addEventListener('timeupdate', onTimeUpdate);
    return () => video.removeEventListener('timeupdate', onTimeUpdate);
  }, [videoUrl, laptopOpen, sharedVideoTimeRef]);

  // Animate motorized projector drop-down & light beam fade-in
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = deployed ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, dt * 3.2);

    // Sync state only when crossing visibility threshold for clean pointer events
    if ((progressRef.current > 0.15) !== (dropProgress > 0.15)) {
      setDropProgress(progressRef.current);
    }

    const dropDist = 0.56 * progressRef.current;

    if (dropGroupRef.current) {
      dropGroupRef.current.position.y = 2.98 - dropDist;
    }
    if (poleRef.current) {
      const poleH = Math.max(0.05, dropDist + 0.08);
      poleRef.current.scale.y = poleH;
      poleRef.current.position.y = 3.06 - poleH / 2;
    }

    const beamOpacity = THREE.MathUtils.clamp((progressRef.current - 0.55) / 0.45, 0, 1);
    if (beamMatRef.current) {
      beamMatRef.current.opacity = beamOpacity * 0.22;
    }
    if (screenMatRef.current) {
      screenMatRef.current.opacity = beamOpacity;
    }
  });

  // Real-world signal routing:
  // - No HDMI plugged in -> "NO SIGNAL — HDMI 1"
  // - HDMI plugged in + video loaded -> live video projection
  // - HDMI plugged in + no video -> mirrored Windows desktop
  const activeMap = !hdmiConnected
    ? noSignalTex
    : videoTexture ?? standbyTex;

  return (
    <group name="ceiling-projector-system">
      {/* Recessed Ceiling Mount Plate */}
      <mesh position={[projX, 3.085, projZ]}>
        <boxGeometry args={[0.42, 0.03, 0.42]} />
        <meshStandardMaterial color="#d4d7dc" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* Motorized Telescoping Pole */}
      <mesh ref={poleRef} position={[projX, 3.02, projZ]}>
        <cylinderGeometry args={[0.022, 0.022, 1, 14]} />
        <meshStandardMaterial color="#b4b9c2" metalness={0.75} roughness={0.28} />
      </mesh>

      {/* Drop-Down Projector Body */}
      <group ref={dropGroupRef} position={[projX, 2.98, projZ]}>
        {/* Main sleek white chassis */}
        <mesh castShadow>
          <boxGeometry args={[0.36, 0.11, 0.32]} />
          <meshStandardMaterial color="#f1f3f6" roughness={0.35} metalness={0.15} />
        </mesh>
        {/* Dark front lens bezel facing +z (toward front white wall) */}
        <mesh position={[0, 0, 0.162]}>
          <boxGeometry args={[0.32, 0.085, 0.015]} />
          <meshStandardMaterial color="#1f242d" roughness={0.4} />
        </mesh>
        {/* Lens barrel */}
        <mesh position={[0.06, 0, 0.185]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.04, 0.04, 20]} />
          <meshStandardMaterial color="#11141a" metalness={0.7} roughness={0.25} />
        </mesh>
        {/* Glowing projector lens glass */}
        <mesh position={[0.06, 0, 0.206]}>
          <circleGeometry args={[0.03, 20]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive={deployed ? '#bfe4ff' : '#000000'}
            emissiveIntensity={deployed ? 2.6 : 0}
            toneMapped={false}
          />
        </mesh>
        {/* Status LED */}
        <mesh position={[-0.12, 0.02, 0.172]}>
          <sphereGeometry args={[0.008, 10, 10]} />
          <meshStandardMaterial
            color={deployed ? '#22c55e' : '#ef4444'}
            emissive={deployed ? '#22c55e' : '#ef4444'}
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>

        {/* Physical 3D On/Off Power Button on the underside of the projector */}
        <group
          position={[0, -0.058, 0.01]}
          onClick={(e) => {
            e.stopPropagation();
            onToggleDeploy();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setBtnHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setBtnHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Outer dark metallic button bezel */}
          <mesh>
            <cylinderGeometry args={[0.056, 0.06, 0.018, 24]} />
            <meshStandardMaterial color="#1f242d" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Glowing illuminated ring (green = ON, red = OFF) */}
          <mesh position={[0, -0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.036, 0.006, 10, 24]} />
            <meshStandardMaterial
              color={deployed ? '#4ade80' : '#f87171'}
              emissive={deployed ? '#22c55e' : '#ef4444'}
              emissiveIntensity={btnHovered ? 3.2 : 2.1}
              toneMapped={false}
            />
          </mesh>
          {/* Center tactile power cap */}
          <mesh position={[0, -0.012, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.012, 20]} />
            <meshStandardMaterial
              color={deployed ? '#166534' : '#7f1d1d'}
              emissive={deployed ? '#22c55e' : '#ef4444'}
              emissiveIntensity={btnHovered ? 1.4 : 0.7}
              roughness={0.3}
            />
          </mesh>
        </group>
      </group>

      {/* Exact 4-Sided Pyramid Light Beam: pointed tip at projector lens -> 4 screen corners */}
      <mesh geometry={pyramidBeamGeo}>
        <meshBasicMaterial
          ref={beamMatRef}
          map={beamGradTex}
          color="#d9ecff"
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Projected 16:9 Video Screen directly on the Free Front White Wall (z = 4.10) */}
      <group position={[projX, 1.98, wallZ]} rotation={[0, Math.PI, 0]}>
        <mesh
          onClick={
            deployed && videoUrl
              ? (e) => {
                  e.stopPropagation();
                  onTogglePlay();
                }
              : undefined
          }
          onPointerOver={
            deployed && videoUrl
              ? (e) => {
                  e.stopPropagation();
                  document.body.style.cursor = 'pointer';
                }
              : undefined
          }
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <planeGeometry args={[2.56, 1.44]} />
          <meshBasicMaterial
            ref={screenMatRef}
            map={activeMap}
            transparent
            opacity={0}
            toneMapped={false}
          />
        </mesh>

        {/* Subtle wall light bounce when projector is active */}
        {deployed && (
          <pointLight
            position={[0, 0, 0.55]}
            color="#d6e8ff"
            intensity={1.1}
            distance={4.2}
            decay={2}
          />
        )}
      </group>
    </group>
  );
}

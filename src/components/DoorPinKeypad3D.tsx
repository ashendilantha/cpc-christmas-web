import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'];

function createKeyLabelTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = label === 'C' ? '#7f1d1d' : label === '←' ? '#1e3a5f' : '#1e293b';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 58, 58);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 32, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Interactive 3D Electronic PIN Code Machine with live LCD (* masked) & 12 clickable 3D keys */
export function DoorPinKeypad3D({
  position,
  expectedPin,
  unlocked,
  keyboardActive,
  onUnlock,
}: {
  position: [number, number, number];
  expectedPin: string;
  unlocked: boolean;
  keyboardActive: boolean;
  onUnlock: () => void;
}) {
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'granted'>(
    unlocked ? 'granted' : 'idle'
  );
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const lcdCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lcdTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    lcdCanvasRef.current = canvas;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const keyTextures = useMemo(() => {
    const map: Record<string, THREE.CanvasTexture> = {};
    KEYPAD_KEYS.forEach((k) => {
      map[k] = createKeyLabelTexture(k);
    });
    return map;
  }, []);

  useEffect(() => {
    if (unlocked) {
      setStatus('granted');
    } else {
      setDigits('');
      setStatus('idle');
    }
  }, [unlocked]);

  useEffect(() => {
    const canvas = lcdCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const bg =
      status === 'granted'
        ? '#052e16'
        : status === 'error'
          ? '#450a0a'
          : '#061529';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 96);

    ctx.strokeStyle =
      status === 'granted'
        ? '#4ade80'
        : status === 'error'
          ? '#f87171'
          : '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 88);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (status === 'granted') {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('UNLOCKED', 128, 36);
      ctx.fillStyle = '#bbf7d0';
      ctx.font = '600 16px sans-serif';
      ctx.fillText('ACCESS GRANTED', 128, 68);
    } else if (status === 'error') {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('WRONG PIN', 128, 36);
      ctx.fillStyle = '#fecaca';
      ctx.font = '600 15px sans-serif';
      ctx.fillText('TRY AGAIN', 128, 68);
    } else {
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('ENTER 4-DIGIT PIN', 128, 28);

      const slots = [0, 1, 2, 3]
        .map((i) => (digits[i] ? '*' : '_'))
        .join('  ');
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 34px monospace';
      ctx.fillText(slots, 128, 66);
    }

    lcdTex.needsUpdate = true;
  }, [digits, status, lcdTex]);

  const handleKeyPress = (key: string) => {
    if (status === 'granted') return;
    setPressedKey(key);
    window.setTimeout(() => setPressedKey((prev) => (prev === key ? null : prev)), 130);

    if (key === 'C') {
      setDigits('');
      setStatus('idle');
      return;
    }
    if (key === '←') {
      setDigits((prev) => prev.slice(0, -1));
      setStatus('idle');
      return;
    }
    if (digits.length >= 4) return;
    const next = digits + key;
    setDigits(next);
    setStatus('idle');

    if (next.length === 4) {
      if (next === expectedPin) {
        setStatus('granted');
        window.setTimeout(() => {
          onUnlock();
        }, 650);
      } else {
        setStatus('error');
        window.setTimeout(() => {
          setDigits('');
          setStatus('idle');
        }, 900);
      }
    }
  };

  useEffect(() => {
    if (!keyboardActive || status === 'granted') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleKeyPress('←');
      } else if (e.key === 'Escape') {
        handleKeyPress('C');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const ledColor = status === 'granted' ? '#4ade80' : status === 'error' ? '#ef4444' : '#f87171';

  return (
    <group position={position}>
      {/* Sleek Dark Metallic Keypad Machine Housing (faces +X into corridor) */}
      <mesh castShadow>
        <boxGeometry args={[0.042, 0.31, 0.19]} />
        <meshStandardMaterial color="#111827" metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[0.018, 0, 0]}>
        <boxGeometry args={[0.01, 0.295, 0.175]} />
        <meshStandardMaterial color="#1f2937" metalness={0.45} roughness={0.4} />
      </mesh>

      {/* Glowing Status LED */}
      <mesh position={[0.025, 0.128, -0.064]}>
        <sphereGeometry args={[0.01, 12, 12]} />
        <meshStandardMaterial
          color={ledColor}
          emissive={ledColor}
          emissiveIntensity={2.8}
          toneMapped={false}
        />
      </mesh>

      {/* Live 3D LCD Screen Display */}
      <mesh position={[0.025, 0.088, 0.004]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.145, 0.056]} />
        <meshBasicMaterial map={lcdTex} toneMapped={false} />
      </mesh>

      {/* 12 Individually Clickable 3D Physical Keypad Buttons */}
      {KEYPAD_KEYS.map((label, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        const kz = (1 - col) * 0.048;
        const ky = 0.025 - row * 0.044;
        const isHov = hoveredKey === label;
        const isPressed = pressedKey === label;

        return (
          <group
            key={label}
            position={[isPressed ? 0.022 : 0.027, ky, kz]}
            onClick={(e) => {
              e.stopPropagation();
              handleKeyPress(label);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredKey(label);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHoveredKey((prev) => (prev === label ? null : prev));
              document.body.style.cursor = 'auto';
            }}
          >
            <mesh castShadow>
              <boxGeometry args={[0.014, 0.036, 0.038]} />
              <meshStandardMaterial
                color={isHov ? '#f5c66b' : '#334155'}
                emissive={isHov ? '#f5c66b' : '#000000'}
                emissiveIntensity={isHov ? 0.45 : 0}
                roughness={0.35}
              />
            </mesh>
            <mesh position={[0.008, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.034, 0.032]} />
              <meshBasicMaterial map={keyTextures[label]} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

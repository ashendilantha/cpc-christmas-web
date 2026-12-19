import * as THREE from 'three';

/**
 * Generates the dark grey patterned modular carpet tile texture
 * seen across the entire office floor in the reference photos.
 */
export function createCarpetTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base charcoal grey
  ctx.fillStyle = '#3b3e42';
  ctx.fillRect(0, 0, size, size);

  // Subtle ribbed weave lines
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, 2);
  }

  // Modular geometric rectangular block motif matching photos
  const blockColors = [
    'rgba(255,255,255,0.045)',
    'rgba(255,255,255,0.025)',
    'rgba(0,0,0,0.08)',
    'rgba(180,185,195,0.04)',
  ];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const seed = (row * 13 + col * 7) % 4;
      ctx.fillStyle = blockColors[seed];
      const bx = col * 64 + 6;
      const by = row * 64 + 6;
      ctx.fillRect(bx, by, 52, 52);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 8, by + 8, 36, 36);
    }
  }

  // Tile seam grid
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates the white acoustic perforated drop-ceiling grid texture.
 */
export function createCeilingTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dcdde0';
  ctx.fillRect(0, 0, size, size);

  // Subtle acoustic pinholes
  ctx.fillStyle = 'rgba(90,95,105,0.18)';
  for (let y = 10; y < size - 10; y += 10) {
    for (let x = 10; x < size - 10; x += 10) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // T-bar metal grid border
  ctx.strokeStyle = '#b4b7be';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, size - 6, size - 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 10);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a realistic dark-mode code editor screen for the developer laptops/monitors.
 */
export function createCodeScreenTexture(variant = 0): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark IDE background
  ctx.fillStyle = '#141821';
  ctx.fillRect(0, 0, w, h);

  // Top bar
  ctx.fillStyle = '#1e2432';
  ctx.fillRect(0, 0, w, 24);
  const dotColors = ['#ff5f56', '#ffbd2e', '#27c93f'];
  dotColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(16 + i * 14, 12, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sidebar
  ctx.fillStyle = '#181d29';
  ctx.fillRect(0, 24, 96, h - 24);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i === variant % 5 ? 'rgba(245, 194, 107, 0.35)' : 'rgba(180, 195, 220, 0.16)';
    ctx.fillRect(14, 40 + i * 22, 52 + ((i * 19) % 24), 7);
  }

  // Code lines
  const palette =
    variant % 2 === 0
      ? ['#f5c26b', '#7dd3fc', '#a7f3d0', '#fda4af', '#c4b5fd']
      : ['#93c5fd', '#fcd34d', '#6ee7b7', '#f9a8d4', '#e2e8f0'];

  for (let line = 0; line < 14; line++) {
    const y = 42 + line * 18;
    const indent = ((line * 3 + variant) % 4) * 16;
    let x = 114 + indent;
    const segments = 2 + ((line + variant) % 3);
    for (let s = 0; s < segments; s++) {
      const segW = 28 + (((line + 1) * (s + 3) * 17 + variant * 13) % 72);
      if (x + segW > w - 18) break;
      ctx.fillStyle = palette[(line + s + variant) % palette.length];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, segW, 6);
      x += segW + 10;
    }
  }
  ctx.globalAlpha = 1;

  // Subtle festive status bar at bottom
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, h - 18, w, 18);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('  * main   |   Holiday Release v2026.12   |   UTF-8', 10, h - 5);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates the festive Christmas greeting card texture sitting on the desk.
 */
export function createGreetingCardTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep crimson background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#8f1d2c');
  grad.addColorStop(1, '#580f19');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gold border
  ctx.strokeStyle = '#f3d082';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, w - 32, h - 32);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Stylized gold Christmas tree icon
  ctx.fillStyle = '#f3d082';
  ctx.beginPath();
  ctx.moveTo(w / 2, 65);
  ctx.lineTo(w / 2 - 42, 145);
  ctx.lineTo(w / 2 + 42, 145);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w / 2, 105);
  ctx.lineTo(w / 2 - 54, 190);
  ctx.lineTo(w / 2 + 54, 190);
  ctx.closePath();
  ctx.fill();

  // Text
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'italic 600 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Season’s', w / 2, 238);
  ctx.fillText('Greetings', w / 2, 270);

  ctx.fillStyle = '#f3d082';
  ctx.font = '600 12px sans-serif';
  ctx.fillText('CLICK TO OPEN', w / 2, 304);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a sleek office door nameplate for the IT Manager office.
 */
export function createITManagerSignTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Brushed dark slate plaque background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1a2234');
  grad.addColorStop(1, '#111726');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gold border
  ctx.strokeStyle = '#e5b961';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Subtle top accent line
  ctx.fillStyle = '#e5b961';
  ctx.fillRect(48, 36, w - 96, 2);

  // Main title
  ctx.fillStyle = '#f8f4ec';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IT MANAGER', w / 2, 104);

  // Subtitle
  ctx.fillStyle = '#e5b961';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('OFFICE  •  PRIVATE', w / 2, 148);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a soft circular glow sprite texture for snow & sparkles.
 */
export function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.25)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

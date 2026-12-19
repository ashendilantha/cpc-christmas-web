import { useEffect, useRef, useState } from 'react';
import { Check, Download, Share2, Sparkles, X } from 'lucide-react';
import { STICKER_URLS } from './StickerStripe';

interface CardTheme {
  id: string;
  name: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  border: string;
  titleColor: string;
  textColor: string;
  subColor: string;
  snowColor: string;
  swatch: string;
}

const CARD_THEMES: CardTheme[] = [
  {
    id: 'midnight',
    name: 'Midnight Gold',
    bgTop: '#0b1630',
    bgBottom: '#16274d',
    accent: '#f5c66b',
    border: 'rgba(245, 198, 107, 0.72)',
    titleColor: '#fff7e0',
    textColor: '#e2e8f0',
    subColor: '#f5c66b',
    snowColor: 'rgba(255, 255, 255, 0.55)',
    swatch: 'linear-gradient(135deg, #0b1630, #1f3b73)',
  },
  {
    id: 'crimson',
    name: 'Crimson Classic',
    bgTop: '#6e1118',
    bgBottom: '#3c080e',
    accent: '#fde68a',
    border: 'rgba(253, 230, 138, 0.75)',
    titleColor: '#fffbeb',
    textColor: '#fee2e2',
    subColor: '#fde68a',
    snowColor: 'rgba(255, 248, 220, 0.55)',
    swatch: 'linear-gradient(135deg, #991b1b, #450a0a)',
  },
  {
    id: 'emerald',
    name: 'Emerald Pine',
    bgTop: '#0c3b28',
    bgBottom: '#071f17',
    accent: '#fcd34d',
    border: 'rgba(252, 211, 77, 0.72)',
    titleColor: '#fefce8',
    textColor: '#dcfce7',
    subColor: '#fcd34d',
    snowColor: 'rgba(255, 255, 255, 0.5)',
    swatch: 'linear-gradient(135deg, #166534, #052e16)',
  },
  {
    id: 'frost',
    name: 'Snowy Frost',
    bgTop: '#e0f2fe',
    bgBottom: '#f8fafc',
    accent: '#b91c1c',
    border: 'rgba(185, 28, 28, 0.55)',
    titleColor: '#0f172a',
    textColor: '#334155',
    subColor: '#991b1b',
    snowColor: 'rgba(148, 163, 184, 0.35)',
    swatch: 'linear-gradient(135deg, #bae6fd, #f8fafc)',
  },
];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function CardMakerApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageCacheRef = useRef<Map<number, HTMLImageElement>>(new Map());

  const [themeId, setThemeId] = useState<string>('midnight');
  const [recipient, setRecipient] = useState<string>('Dear Colleague');
  const [sender, setSender] = useState<string>('IT Team — Ceylon Petroleum Corporation');
  const [wish, setWish] = useState<string>(
    'Wishing you a joyful Christmas filled with warmth, peace, and happiness, and a wonderful New Year ahead!'
  );
  const [selectedStickers, setSelectedStickers] = useState<number[]>([1, 4, 10]);
  const [renderTick, setRenderTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const theme = CARD_THEMES.find((t) => t.id === themeId) ?? CARD_THEMES[0];

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const toggleSticker = (num: number) => {
    setSelectedStickers((prev) => {
      if (prev.includes(num)) return prev.filter((id) => id !== num);
      if (prev.length >= 6) return prev;
      return [...prev, num];
    });
  };

  // Preload selected sticker images into cache
  useEffect(() => {
    let active = true;
    selectedStickers.forEach((num) => {
      if (imageCacheRef.current.has(num)) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCacheRef.current.set(num, img);
        if (active) setRenderTick((t) => t + 1);
      };
      img.src = STICKER_URLS[num - 1];
    });
    return () => {
      active = false;
    };
  }, [selectedStickers]);

  // Draw crisp 1200x800 greeting card onto canvas whenever inputs change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 800;

    // 1. Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Soft festive radial glow behind header
    const glow = ctx.createRadialGradient(W / 2, 180, 40, W / 2, 180, 520);
    glow.addColorStop(0, 'rgba(245, 198, 107, 0.16)');
    glow.addColorStop(1, 'rgba(245, 198, 107, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 3. Decorative snow & bokeh particles
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 197 + 43) % (W - 60)) + 30;
      const sy = ((i * 131 + 29) % (H - 60)) + 30;
      const sr = 2 + (i % 5) * 1.4;
      ctx.fillStyle = theme.snowColor;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Double ornamental frame
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 22);
    ctx.stroke();

    ctx.strokeStyle = theme.border;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 16);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Corner golden stars
    drawStar(ctx, 68, 68, 14, 6, theme.accent);
    drawStar(ctx, W - 68, 68, 14, 6, theme.accent);
    drawStar(ctx, 68, H - 68, 14, 6, theme.accent);
    drawStar(ctx, W - 68, H - 68, 14, 6, theme.accent);

    // 5. Top eyebrow & Title
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.subColor;
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CEYLON PETROLEUM CORPORATION  •  IT TEAM', W / 2, 100);

    ctx.fillStyle = theme.titleColor;
    ctx.font = '700 66px Georgia, "Cormorant Garamond", serif';
    ctx.fillText('Merry Christmas!', W / 2, 174);

    // Subtle divider line with center star
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 190, 204);
    ctx.lineTo(W / 2 - 24, 204);
    ctx.moveTo(W / 2 + 24, 204);
    ctx.lineTo(W / 2 + 190, 204);
    ctx.stroke();
    drawStar(ctx, W / 2, 204, 11, 5, theme.accent);

    // 6. Recipient + Wish Message
    const hasStickers = selectedStickers.length > 0;
    const recipientText = recipient.trim() ? `${recipient.trim()},` : '';
    let textY = 256;

    if (recipientText) {
      ctx.fillStyle = theme.subColor;
      ctx.font = '600 26px Georgia, serif';
      ctx.fillText(recipientText, W / 2, textY);
      textY += 44;
    }

    ctx.fillStyle = theme.textColor;
    ctx.font = '400 25px "Plus Jakarta Sans", sans-serif';
    const maxLines = hasStickers ? 3 : 6;
    const lines = wrapText(ctx, wish.trim(), W - 220).slice(0, maxLines);
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, textY + idx * 36);
    });

    // 7. Polaroid-framed People Stickers strip
    if (hasStickers) {
      const count = selectedStickers.length;
      const cardSize = count <= 3 ? 196 : count === 4 ? 174 : 154;
      const gap = count <= 3 ? 28 : 18;
      const totalW = count * cardSize + (count - 1) * gap;
      const startX = (W - totalW) / 2;
      const stickerY = 456;

      selectedStickers.forEach((num, idx) => {
        const cx = startX + idx * (cardSize + gap) + cardSize / 2;
        const cy = stickerY + cardSize / 2;
        const tilt = ((idx % 2 === 0 ? -1 : 1) * (1.8 + (idx % 3) * 0.8) * Math.PI) / 180;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);

        // Soft Polaroid shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;

        // White Polaroid card backing
        ctx.fillStyle = '#ffffff';
        drawRoundedRect(ctx, -cardSize / 2, -cardSize / 2, cardSize, cardSize + 18, 12);
        ctx.fill();

        // Clear shadow before drawing sticker photo
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        const img = imageCacheRef.current.get(num);
        const pad = 10;
        const imgBox = cardSize - pad * 2;
        if (img && img.complete && img.naturalWidth > 0) {
          const scale = Math.min(imgBox / img.naturalWidth, imgBox / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, -dw / 2, -cardSize / 2 + pad + (imgBox - dh) / 2, dw, dh);
        }

        ctx.restore();
      });
    }

    // 8. Footer Signature
    ctx.fillStyle = theme.subColor;
    ctx.font = 'italic 600 24px Georgia, serif';
    ctx.fillText(`— Warmly, ${sender.trim() || 'IT Team — Ceylon Petroleum Corporation'}`, W / 2, H - 78);
  }, [theme, recipient, sender, wish, selectedStickers, renderTick]);

  const getPngBlob = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
    });

  const triggerDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CPC-Christmas-Card.png';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownload = async () => {
    const blob = await getPngBlob();
    if (!blob) return;
    triggerDownload(blob);
    showToast('Downloaded CPC-Christmas-Card.png!');
  };

  const handleShareWhatsApp = async () => {
    const blob = await getPngBlob();
    const shareText = `${recipient.trim() ? `${recipient.trim()},\n` : ''}${wish.trim()}\n\n— Warmly, ${sender.trim() || 'IT Team — Ceylon Petroleum Corporation'} 🎄✨`;

    // 1. Use Web Share API with PNG file when supported (mobile / modern browsers)
    if (blob && typeof navigator !== 'undefined' && navigator.share) {
      try {
        const file = new File([blob], 'CPC-Christmas-Card.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Merry Christmas — CPC IT Team',
            text: shareText,
            files: [file],
          });
          showToast('Shared Christmas card!');
          return;
        }
      } catch {
        // User cancelled or file-share unsupported -> fall through to WhatsApp link
      }
    }

    // 2. Desktop fallback: download the HD PNG card + open WhatsApp with greeting pre-filled
    if (blob) {
      triggerDownload(blob);
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    showToast('Card PNG saved! Attach CPC-Christmas-Card.png in WhatsApp.');
  };

  return (
    <div className="win-app-body win-cardmaker-layout">
      {/* Left Column: Controls & People Sticker Picker */}
      <div className="win-cardmaker-controls">
        {/* Theme Selector */}
        <div className="win-cm-section">
          <span className="win-cm-label">
            <Sparkles size={12} /> Card Theme
          </span>
          <div className="win-cm-themes">
            {CARD_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`win-cm-theme-btn ${themeId === t.id ? 'active' : ''}`}
                onClick={() => setThemeId(t.id)}
              >
                <span className="win-cm-swatch" style={{ background: t.swatch }} />
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recipient & Sender */}
        <div className="win-cm-row">
          <label className="win-cm-field">
            <span>To (Recipient)</span>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Dear Colleague"
            />
          </label>
          <label className="win-cm-field">
            <span>From</span>
            <input
              type="text"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="IT Team — CPC"
            />
          </label>
        </div>

        {/* Christmas Wish */}
        <label className="win-cm-field">
          <span>Christmas Wish</span>
          <textarea
            rows={2}
            value={wish}
            onChange={(e) => setWish(e.target.value)}
          />
        </label>

        {/* People Stickers Picker */}
        <div className="win-cm-picker">
          <div className="win-cm-picker-head">
            <strong>People Stickers ({selectedStickers.length}/6)</strong>
            {selectedStickers.length > 0 && (
              <button
                type="button"
                className="win-cm-clear-btn"
                onClick={() => setSelectedStickers([])}
              >
                <X size={11} /> Clear
              </button>
            )}
          </div>
          <div className="win-cm-sticker-grid">
            {STICKER_URLS.map((url, idx) => {
              const num = idx + 1;
              const isSelected = selectedStickers.includes(num);
              return (
                <button
                  key={num}
                  type="button"
                  className={`win-cm-sticker-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleSticker(num)}
                  title={isSelected ? `Remove sticker #${num}` : `Add sticker #${num}`}
                >
                  <img src={url} alt={`Team sticker ${num}`} loading="lazy" />
                  {isSelected && (
                    <span className="win-cm-sticker-check">
                      <Check size={11} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Live HD Card Preview + Download / WhatsApp Actions */}
      <div className="win-cardmaker-preview-col">
        <div className="win-cm-preview-frame">
          <canvas
            ref={canvasRef}
            width={1200}
            height={800}
            className="win-cm-canvas"
          />
        </div>

        {toast && <div className="win-cm-toast">{toast}</div>}

        <div className="win-cm-actions">
          <button
            type="button"
            className="win-ctrl-btn primary win-cm-action-btn"
            onClick={handleDownload}
          >
            <Download size={14} />
            <span>Download Card (PNG)</span>
          </button>
          <button
            type="button"
            className="win-ctrl-btn win-cm-whatsapp-btn"
            onClick={handleShareWhatsApp}
          >
            <Share2 size={14} />
            <span>Share to WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
}

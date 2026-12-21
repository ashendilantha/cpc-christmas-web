import { MutableRefObject, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  DoorOpen,
  FastForward,
  Film,
  HardDrive,
  Laptop,
  Lock,
  Maximize,
  Maximize2,
  Minimize,
  Minimize2,
  Pause,
  Play,
  Projector,
  Radio,
  RotateCcw,
  RotateCw,
  Server,
  ShieldCheck,
  Sparkles,
  TreePine,
  LayoutGrid,
  Unlock,
  Upload,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  LightingMode,
  RoomId,
  SnowIntensity,
} from '../types';
import { STICKER_COUNT, STICKER_URLS } from './StickerStripe';

interface HUDProps {
  activeRoom: RoomId;
  activePreset: CameraPresetId;
  onSelectPreset: (id: CameraPresetId) => void;
  introActive: boolean;
  onSkipIntro: () => void;
  onReplayIntro: () => void;
  onEnterHardwareSide: () => void;
  onReturnToMain: () => void;
  itManagerUnlocked: boolean;
  onItManagerDoorClick: () => void;
  lightingMode: LightingMode;
  onToggleLighting: () => void;
  snowIntensity: SnowIntensity;
  onCycleSnow: () => void;
  greetingOpen: boolean;
  onOpenGreeting: () => void;
  onCloseGreeting: () => void;
  selectedSticker: number | null;
  onSelectSticker: (idx: number | null) => void;
  projectorOpen: boolean;
  onToggleProjector: () => void;
  videoUrl: string | null;
  videoName: string | null;
  videoPlaying: boolean;
  videoMuted: boolean;
  hdmiConnected: boolean;
  cinemaFullscreen: boolean;
  onToggleCinemaFullscreen: () => void;
  sharedVideoTimeRef: MutableRefObject<number>;
  onSeekVideo: (time: number) => void;
  onToggleVideoPlay: () => void;
  onToggleVideoMute: () => void;
  onUploadVideo: (file: File) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

const PRESET_ICONS: Record<CameraPresetId, typeof LayoutGrid> = {
  overview: LayoutGrid,
  laptop: Laptop,
  tree: TreePine,
  radio: Radio,
  projector: Film,
  'hw-overview': Cpu,
  'hw-head': UserRound,
  'hw-bench': Server,
  'hw-back': HardDrive,
  'corridor-hub': DoorOpen,
  'mgr-door': Lock,
  'mgr-overview': ShieldCheck,
  'hw-corridor-hub': DoorOpen,
  'mahanama-door': Lock,
  'mahanama-overview': ShieldCheck,
};

export function HUD({
  activeRoom,
  activePreset,
  onSelectPreset,
  introActive,
  onSkipIntro,
  onReplayIntro,
  onEnterHardwareSide,
  onReturnToMain,
  itManagerUnlocked,
  onItManagerDoorClick,
  lightingMode,
  onToggleLighting,
  snowIntensity,
  onCycleSnow,
  greetingOpen,
  onOpenGreeting,
  onCloseGreeting,
  selectedSticker,
  onSelectSticker,
  projectorOpen,
  onToggleProjector,
  videoUrl,
  videoName,
  videoPlaying,
  videoMuted,
  hdmiConnected,
  cinemaFullscreen,
  onToggleCinemaFullscreen,
  sharedVideoTimeRef,
  onSeekVideo,
  onToggleVideoPlay,
  onToggleVideoMute,
  onUploadVideo,
}: HUDProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [isDocFullscreen, setIsDocFullscreen] = useState(false);
  const [cinemaTime, setCinemaTime] = useState(0);
  const [cinemaDuration, setCinemaDuration] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stickerDialogRef = useRef<HTMLDialogElement>(null);
  const cinemaDialogRef = useRef<HTMLDialogElement>(null);
  const cinemaVideoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onFsChange = () => setIsDocFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleBrowserFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const dialog = cinemaDialogRef.current;
    if (!dialog) return;
    if (cinemaFullscreen && !dialog.open) {
      dialog.showModal();
    } else if (!cinemaFullscreen && dialog.open) {
      dialog.close();
    }
  }, [cinemaFullscreen]);

  useEffect(() => {
    const vid = cinemaVideoRef.current;
    if (!vid || !videoUrl) return;
    vid.muted = videoMuted;
    if (cinemaFullscreen) {
      if (Math.abs(vid.currentTime - sharedVideoTimeRef.current) > 0.35) {
        try {
          vid.currentTime = sharedVideoTimeRef.current;
        } catch {
          // Ignore before metadata loads
        }
      }
      if (videoPlaying) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    } else {
      vid.pause();
    }
  }, [cinemaFullscreen, videoUrl, videoPlaying, videoMuted, sharedVideoTimeRef]);

  const handleCinemaSkip = (deltaSec: number) => {
    const vid = cinemaVideoRef.current;
    const maxDur = vid && Number.isFinite(vid.duration) ? vid.duration : cinemaDuration;
    const base = vid ? vid.currentTime : cinemaTime;
    const next = Math.max(0, maxDur > 0 ? Math.min(maxDur, base + deltaSec) : base + deltaSec);
    if (vid) vid.currentTime = next;
    setCinemaTime(next);
    onSeekVideo(next);
  };

  const handleCinemaScrub = (nextTime: number) => {
    const vid = cinemaVideoRef.current;
    if (vid) vid.currentTime = nextTime;
    setCinemaTime(nextTime);
    onSeekVideo(nextTime);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (greetingOpen && !dialog.open) {
      dialog.showModal();
    } else if (!greetingOpen && dialog.open) {
      dialog.close();
    }
  }, [greetingOpen]);

  useEffect(() => {
    const dialog = stickerDialogRef.current;
    if (!dialog) return;
    if (selectedSticker !== null && !dialog.open) {
      dialog.showModal();
    } else if (selectedSticker === null && dialog.open) {
      dialog.close();
    }
  }, [selectedSticker]);

  return (
    <>
      {/* Top-Right Quick Actions */}
      <div className="hud-top-right">
        {introActive ? (
          <button
            type="button"
            className="glass-btn icon-label-btn"
            onClick={onSkipIntro}
            title="Skip entrance walk-in"
          >
            <FastForward size={15} className="accent-gold" aria-hidden="true" />
            <span>Skip Intro</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="glass-btn icon-label-btn"
              onClick={onReplayIntro}
              title="Replay two-door entrance walk-in"
            >
              <DoorOpen size={15} className="accent-gold" aria-hidden="true" />
              <span className="hide-mobile">Enter Again</span>
            </button>

            <button
              type="button"
              className="glass-btn icon-only-btn"
              onClick={handleToggleBrowserFullscreen}
              aria-label={isDocFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isDocFullscreen ? 'Exit fullscreen' : 'Full screen'}
            >
              {isDocFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
            </button>

            <button
              type="button"
              className="glass-btn icon-only-btn"
              onClick={() => setCollapsed((c) => !c)}
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expand controls' : 'Collapse controls'}
              title={collapsed ? 'Show controls' : 'Hide controls'}
            >
              {collapsed ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
          </>
        )}
      </div>

      {/* Bottom Interactive Glassmorphism Control Dock (hidden during walk-in intro) */}
      <aside
        className={`hud-dock ${collapsed || introActive ? 'is-collapsed' : ''}`}
        aria-label="3D Scene Controls"
      >
        {/* Hidden local video file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadVideo(file);
              e.target.value = '';
            }
          }}
        />

        {/* Compact Projector & Video Player Bar (appears when projector is dropped down) */}
        {projectorOpen && (
          <div className="glass-pill projector-bar" role="group" aria-label="Projector video controls">
            <Projector size={14} className="accent-gold" aria-hidden="true" />
            <span className="projector-filename">
              {videoName ? videoName : 'Projector Ready'}
            </span>
            <button
              type="button"
              className="mini-control-btn primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} aria-hidden="true" />
              <span>{videoUrl ? 'Change Video' : 'Upload Video'}</span>
            </button>
            {videoUrl && (
              <>
                <button
                  type="button"
                  className="mini-control-btn"
                  onClick={onToggleVideoPlay}
                  aria-label={videoPlaying ? 'Pause video' : 'Play video'}
                >
                  {videoPlaying ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button
                  type="button"
                  className="mini-control-btn"
                  onClick={onToggleVideoMute}
                  aria-label={videoMuted ? 'Unmute video' : 'Mute video'}
                >
                  {videoMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
                {hdmiConnected && (
                  <button
                    type="button"
                    className="mini-control-btn primary"
                    onClick={onToggleCinemaFullscreen}
                    title="Watch video in full screen"
                    aria-label="Watch video in full screen"
                  >
                    <Maximize2 size={13} aria-hidden="true" />
                    <span>Full Screen</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}

        <div className="glass-panel dock-inner">
          {/* Camera Presets */}
          <div className="control-group" role="group" aria-label="Camera views">
            <span className="group-label">
              <Camera size={12} aria-hidden="true" />
              Views
            </span>
            <div className="preset-row">
              {CAMERA_PRESETS.filter(
                (p) => p.room === activeRoom && (activeRoom !== 'hardware' || p.id === 'hw-overview')
              ).map((preset) => {
                const Icon = PRESET_ICONS[preset.id];
                const isActive = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`preset-btn ${isActive ? 'active' : ''}`}
                    onClick={() => onSelectPreset(preset.id)}
                    aria-pressed={isActive}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}

              {/* Return button shown while outside Main Office */}
              {activeRoom !== 'main' && (
                <button
                  type="button"
                  className="preset-btn"
                  onClick={onReturnToMain}
                  title="Walk back to Main Office"
                >
                  <DoorOpen size={14} className="accent-gold" aria-hidden="true" />
                  <span>Main Office</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="hud-hint">
          Drag to orbit · Scroll to zoom · Flip wall switch or projector button in 3D
        </p>
      </aside>

      {/* Accessible Native <dialog> Festive Holiday Greeting Overlay */}
      <dialog
        ref={dialogRef}
        className="greeting-dialog"
        aria-labelledby="greeting-heading"
        onClose={onCloseGreeting}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            onCloseGreeting();
          }
        }}
      >
        <div className="greeting-card">
          <button
            type="button"
            className="dialog-close-btn"
            onClick={onCloseGreeting}
            aria-label="Close holiday greeting"
          >
            <X size={18} />
          </button>

          <div className="greeting-badge" aria-hidden="true">
            <Sparkles size={16} />
            <span>Season’s Greetings 2026</span>
          </div>

          <h2 id="greeting-heading" className="greeting-title">
            Merry Christmas!
          </h2>

          <p className="greeting-body">
            Wishing you joy, peace, and a bright and wonderful year ahead.
          </p>

          <div className="greeting-footer">
            <span className="greeting-signature">
              — Warmly, IT Team, Ceylon Petroleum Corporation
            </span>
            <button
              type="button"
              className="greeting-cta"
              onClick={onCloseGreeting}
            >
              Back to Office
            </button>
          </div>
        </div>
      </dialog>

      {/* Crisp Full-Resolution Sticker Zoom Lightbox */}
      <dialog
        ref={stickerDialogRef}
        className="sticker-dialog"
        aria-label="Christmas Team Sticker Preview"
        onClose={() => onSelectSticker(null)}
        onClick={(e) => {
          if (e.target === stickerDialogRef.current) {
            onSelectSticker(null);
          }
        }}
      >
        {selectedSticker !== null && (
          <div className="sticker-modal-card">
            <button
              type="button"
              className="dialog-close-btn"
              onClick={() => onSelectSticker(null)}
              aria-label="Close sticker preview"
            >
              <X size={18} />
            </button>

            <div className="sticker-stage">
              <button
                type="button"
                className="sticker-nav-btn"
                onClick={() =>
                  onSelectSticker(
                    (selectedSticker - 1 + STICKER_COUNT) % STICKER_COUNT
                  )
                }
                aria-label="Previous sticker"
              >
                <ChevronLeft size={20} />
              </button>

              <img
                src={STICKER_URLS[selectedSticker]}
                alt={`Holiday team sticker ${selectedSticker + 1}`}
                className="sticker-preview-img"
              />

              <button
                type="button"
                className="sticker-nav-btn"
                onClick={() =>
                  onSelectSticker((selectedSticker + 1) % STICKER_COUNT)
                }
                aria-label="Next sticker"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            <div className="sticker-caption">
              <Sparkles size={14} className="accent-gold" aria-hidden="true" />
              <span>
                Holiday Team Sticker {selectedSticker + 1} / {STICKER_COUNT}
              </span>
            </div>
          </div>
        )}
      </dialog>

      {/* Full-Screen Cinema Video Player Overlay (synced 100% with 3D Wall Projector) */}
      <dialog
        ref={cinemaDialogRef}
        className="cinema-fs-dialog"
        aria-label="Full-Screen Video View"
        onClose={() => {
          if (cinemaFullscreen) onToggleCinemaFullscreen();
        }}
      >
        {cinemaFullscreen && videoUrl && (
          <div className="cinema-fs-shell">
            <video
              ref={cinemaVideoRef}
              src={videoUrl}
              loop
              playsInline
              className="cinema-fs-video"
              onClick={onToggleVideoPlay}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                setCinemaDuration(v.duration || 0);
                if (sharedVideoTimeRef.current > 0) {
                  v.currentTime = sharedVideoTimeRef.current;
                }
              }}
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime;
                setCinemaTime(t);
                sharedVideoTimeRef.current = t;
              }}
            />

            <div className="cinema-fs-bar">
              <div className="win-timeline-row">
                <span className="win-time-code">{formatTime(cinemaTime)}</span>
                <input
                  type="range"
                  className="win-scrubber"
                  min={0}
                  max={cinemaDuration || 100}
                  step={0.1}
                  value={Math.min(cinemaTime, cinemaDuration || 100)}
                  onChange={(e) => handleCinemaScrub(Number(e.target.value))}
                  aria-label="Full screen video timeline"
                />
                <span className="win-time-code">{formatTime(cinemaDuration)}</span>
              </div>

              <div className="cinema-fs-controls">
                <span className="cinema-fs-title">{videoName ?? 'Now Playing'}</span>
                <div className="win-player-btns">
                  <button
                    type="button"
                    className="win-ctrl-btn"
                    onClick={() => handleCinemaSkip(-10)}
                    aria-label="Back 10 seconds"
                  >
                    <RotateCcw size={14} />
                    <span>-10s</span>
                  </button>
                  <button
                    type="button"
                    className="win-ctrl-btn primary"
                    onClick={onToggleVideoPlay}
                  >
                    {videoPlaying ? <Pause size={14} /> : <Play size={14} />}
                    <span>{videoPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    className="win-ctrl-btn"
                    onClick={() => handleCinemaSkip(10)}
                    aria-label="Forward 10 seconds"
                  >
                    <span>+10s</span>
                    <RotateCw size={14} />
                  </button>
                  <button
                    type="button"
                    className="win-ctrl-btn"
                    onClick={onToggleVideoMute}
                    aria-label={videoMuted ? 'Unmute' : 'Mute'}
                  >
                    {videoMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <button
                    type="button"
                    className="win-ctrl-btn"
                    onClick={onToggleCinemaFullscreen}
                    aria-label="Exit full screen video"
                  >
                    <Minimize2 size={14} />
                    <span>Exit</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

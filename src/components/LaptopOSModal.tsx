import { MutableRefObject, useEffect, useRef, useState } from 'react';
import {
  Cable,
  FileText,
  Film,
  HardDrive,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CardMakerApp } from './CardMakerApp';
import { TerminalApp } from './TerminalApp';

interface LaptopOSModalProps {
  open: boolean;
  onClose: () => void;
  hdmiConnected: boolean;
  onToggleHdmi: () => void;
  projectorOpen: boolean;
  videoUrl: string | null;
  videoName: string | null;
  videoPlaying: boolean;
  videoMuted: boolean;
  sharedVideoTimeRef: MutableRefObject<number>;
  onUploadVideo: (file: File) => void;
  onSeekVideo: (time: number) => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

type WinApp = 'none' | 'thispc' | 'recycle' | 'notes' | 'mediaplayer' | 'cardmaker' | 'terminal';

export function LaptopOSModal({
  open,
  onClose,
  hdmiConnected,
  onToggleHdmi,
  projectorOpen,
  videoUrl,
  videoName,
  videoPlaying,
  videoMuted,
  sharedVideoTimeRef,
  onUploadVideo,
  onSeekVideo,
  onTogglePlay,
  onToggleMute,
}: LaptopOSModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const [activeApp, setActiveApp] = useState<WinApp>('mediaplayer');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Keep Media Player preview video in sync with play/pause/mute & shared projector time
  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid || !videoUrl) return;
    vid.muted = videoMuted;
    if (open && Math.abs(vid.currentTime - sharedVideoTimeRef.current) > 0.35) {
      try {
        vid.currentTime = sharedVideoTimeRef.current;
      } catch {
        // Ignore before metadata loads
      }
    }
    if (open && activeApp === 'mediaplayer' && videoPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [open, activeApp, videoUrl, videoPlaying, videoMuted, sharedVideoTimeRef]);

  const handleSkip = (deltaSec: number) => {
    const vid = previewVideoRef.current;
    const maxDur = vid && Number.isFinite(vid.duration) ? vid.duration : duration;
    const base = vid ? vid.currentTime : currentTime;
    const next = Math.max(0, maxDur > 0 ? Math.min(maxDur, base + deltaSec) : base + deltaSec);
    if (vid) vid.currentTime = next;
    setCurrentTime(next);
    onSeekVideo(next);
  };

  const handleScrub = (nextTime: number) => {
    const vid = previewVideoRef.current;
    if (vid) vid.currentTime = nextTime;
    setCurrentTime(nextTime);
    onSeekVideo(nextTime);
  };

  return (
    <dialog
      ref={dialogRef}
      className="laptop-os-dialog"
      aria-label="Interactive Office Laptop"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="win-bezel">
        {/* Hidden video upload input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadVideo(file);
              setActiveApp('mediaplayer');
              e.target.value = '';
            }
          }}
        />

        {/* Top Laptop Bezel Bar */}
        <div className="win-bezel-top">
          <div className="win-camera-dot" />
          <span className="win-bezel-label">CPC Office Laptop — Windows 11</span>
          <button
            type="button"
            className="win-close-laptop-btn"
            onClick={onClose}
            aria-label="Close laptop view"
          >
            <X size={15} />
            <span>Step Back</span>
          </button>
        </div>

        {/* Windows Desktop Surface */}
        <div className="win-desktop">
          {/* Desktop Icons Column */}
          <div className="win-icons-col">
            <button
              type="button"
              className={`win-icon-btn ${activeApp === 'thispc' ? 'selected' : ''}`}
              onClick={() => setActiveApp('thispc')}
            >
              <Monitor size={26} className="win-icon-blue" />
              <span>This PC</span>
            </button>

            <button
              type="button"
              className={`win-icon-btn ${activeApp === 'recycle' ? 'selected' : ''}`}
              onClick={() => setActiveApp('recycle')}
            >
              <Trash2 size={26} className="win-icon-slate" />
              <span>Recycle Bin</span>
            </button>

            <button
              type="button"
              className={`win-icon-btn ${activeApp === 'mediaplayer' ? 'selected' : ''}`}
              onClick={() => setActiveApp('mediaplayer')}
            >
              <Film size={26} className="win-icon-gold" />
              <span>Media Player</span>
            </button>

            <button
              type="button"
              className={`win-icon-btn ${activeApp === 'notes' ? 'selected' : ''}`}
              onClick={() => setActiveApp('notes')}
            >
              <FileText size={26} className="win-icon-emerald" />
              <span>Holiday Notes</span>
            </button>

            <button
              type="button"
              className={`win-icon-btn ${activeApp === 'cardmaker' ? 'selected' : ''}`}
              onClick={() => setActiveApp('cardmaker')}
            >
              <Sparkles size={26} className="win-icon-rose" />
              <span>Card Maker</span>
            </button>

            <button
              type="button"
              className={`win-icon-btn ${activeApp === 'terminal' ? 'selected' : ''}`}
              onClick={() => setActiveApp('terminal')}
            >
              <Terminal size={26} className="win-icon-term" />
              <span>Terminal</span>
            </button>
          </div>

          {/* Active Windows App Window */}
          {activeApp !== 'none' && (
            <div className="win-app-window">
              <div className="win-app-titlebar">
                <span className="win-app-title">
                  {activeApp === 'thispc' && 'This PC — File Explorer'}
                  {activeApp === 'recycle' && 'Recycle Bin'}
                  {activeApp === 'notes' && 'Holiday Notes — Notepad'}
                  {activeApp === 'mediaplayer' && 'Windows Media Player'}
                  {activeApp === 'cardmaker' && 'Christmas Greeting Card Maker — CPC IT Team'}
                  {activeApp === 'terminal' && 'Terminal — cpc-it@office:~'}
                </span>
                <button
                  type="button"
                  className="win-app-close"
                  onClick={() => setActiveApp('none')}
                  aria-label="Close app window"
                >
                  <X size={14} />
                </button>
              </div>

              {activeApp === 'thispc' && (
                <div className="win-app-body win-drives">
                  <div className="win-drive-card">
                    <HardDrive size={26} className="win-icon-blue" />
                    <div>
                      <strong>Local Disk (C:)</strong>
                      <div className="win-drive-bar">
                        <div style={{ width: '58%' }} />
                      </div>
                      <small>198 GB free of 476 GB</small>
                    </div>
                  </div>
                  <div
                    className="win-drive-card clickable"
                    onClick={() => setActiveApp('mediaplayer')}
                  >
                    <Film size={26} className="win-icon-gold" />
                    <div>
                      <strong>Holiday Videos (D:)</strong>
                      <div className="win-drive-bar">
                        <div style={{ width: '34%' }} />
                      </div>
                      <small>Click to open Media Player</small>
                    </div>
                  </div>
                  <div className="win-drive-card">
                    <Monitor size={26} className="win-icon-emerald" />
                    <div>
                      <strong>CPC IT Shared (Z:)</strong>
                      <div className="win-drive-bar">
                        <div style={{ width: '72%' }} />
                      </div>
                      <small>Connected — Ceylon Petroleum Corp</small>
                    </div>
                  </div>
                </div>
              )}

              {activeApp === 'recycle' && (
                <div className="win-app-body win-empty-state">
                  <Trash2 size={36} className="win-icon-slate" />
                  <p>This folder is empty.</p>
                  <small>All cleaned up for Christmas!</small>
                </div>
              )}

              {activeApp === 'notes' && (
                <div className="win-app-body win-notepad">
                  <p>
                    <strong>Ceylon Petroleum Corporation — IT Team</strong>
                  </p>
                  <p>Holiday Presentation Checklist:</p>
                  <ul>
                    <li>1. Drag the 3D HDMI cable into the laptop&apos;s left port</li>
                    <li>2. Turn on the ceiling projector button underneath</li>
                    <li>3. Open Media Player &amp; upload your holiday video!</li>
                  </ul>
                </div>
              )}

              {activeApp === 'mediaplayer' && (
                <div className="win-app-body win-player-body">
                  {/* Live HDMI / Projector Signal Banner */}
                  <div
                    className={`win-signal-banner ${
                      hdmiConnected && projectorOpen
                        ? 'is-live'
                        : hdmiConnected
                          ? 'is-ready'
                          : 'is-unplugged'
                    }`}
                  >
                    <Cable size={14} />
                    <span>
                      {hdmiConnected && projectorOpen
                        ? 'HDMI Connected — Casting Live to Office Projector'
                        : hdmiConnected
                          ? 'HDMI Connected — Turn on Ceiling Projector to View on Wall'
                          : 'HDMI Not Plugged In — Drag 3D HDMI Cable to Laptop (or click Plug HDMI)'}
                    </span>
                    <button
                      type="button"
                      className="win-hdmi-quick-btn"
                      onClick={onToggleHdmi}
                    >
                      {hdmiConnected ? 'Unplug' : 'Plug HDMI'}
                    </button>
                  </div>

                  {/* Video Stage */}
                  <div className="win-video-stage">
                    {videoUrl ? (
                      <video
                        ref={previewVideoRef}
                        src={videoUrl}
                        loop
                        playsInline
                        className="win-video-el"
                        onLoadedMetadata={(e) => {
                          const v = e.currentTarget;
                          setDuration(v.duration || 0);
                          if (sharedVideoTimeRef.current > 0) {
                            v.currentTime = sharedVideoTimeRef.current;
                          }
                        }}
                        onTimeUpdate={(e) => {
                          const t = e.currentTarget.currentTime;
                          setCurrentTime(t);
                          sharedVideoTimeRef.current = t;
                        }}
                      />
                    ) : (
                      <div className="win-video-placeholder">
                        <Film size={38} className="win-icon-gold" />
                        <p>No video loaded yet</p>
                        <button
                          type="button"
                          className="win-upload-cta"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload size={14} />
                          <span>Open Video File</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Interactive Timeline Scrubber (synced live with wall projector!) */}
                  {videoUrl && (
                    <div className="win-timeline-row">
                      <span className="win-time-code">{formatTime(currentTime)}</span>
                      <input
                        type="range"
                        className="win-scrubber"
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={Math.min(currentTime, duration || 100)}
                        onChange={(e) => handleScrub(Number(e.target.value))}
                        aria-label="Video timeline"
                      />
                      <span className="win-time-code">{formatTime(duration)}</span>
                    </div>
                  )}

                  {/* Media Player Controls */}
                  <div className="win-player-controls">
                    <span className="win-track-name">
                      {videoName ?? 'Ready to play'}
                    </span>
                    <div className="win-player-btns">
                      <button
                        type="button"
                        className="win-ctrl-btn"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload size={13} />
                        <span>{videoUrl ? 'Change' : 'Upload'}</span>
                      </button>
                      {videoUrl && (
                        <>
                          <button
                            type="button"
                            className="win-ctrl-btn"
                            onClick={() => handleSkip(-10)}
                            title="Back 10 seconds"
                            aria-label="Back 10 seconds"
                          >
                            <RotateCcw size={13} />
                            <span>-10s</span>
                          </button>
                          <button
                            type="button"
                            className="win-ctrl-btn primary"
                            onClick={onTogglePlay}
                          >
                            {videoPlaying ? <Pause size={13} /> : <Play size={13} />}
                            <span>{videoPlaying ? 'Pause' : 'Play'}</span>
                          </button>
                          <button
                            type="button"
                            className="win-ctrl-btn"
                            onClick={() => handleSkip(10)}
                            title="Forward 10 seconds"
                            aria-label="Forward 10 seconds"
                          >
                            <span>+10s</span>
                            <RotateCw size={13} />
                          </button>
                          <button
                            type="button"
                            className="win-ctrl-btn"
                            onClick={onToggleMute}
                            aria-label={videoMuted ? 'Unmute' : 'Mute'}
                          >
                            {videoMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeApp === 'cardmaker' && <CardMakerApp />}
              {activeApp === 'terminal' && <TerminalApp />}
            </div>
          )}

          {/* Windows 11 Taskbar */}
          <div className="win-taskbar">
            <div className="win-taskbar-center">
              <button
                type="button"
                className="win-start-btn"
                onClick={() => setActiveApp('thispc')}
                title="Start / This PC"
              >
                <span className="win-logo-grid" />
              </button>
              <button
                type="button"
                className={`win-pin-btn ${activeApp === 'thispc' ? 'active' : ''}`}
                onClick={() => setActiveApp('thispc')}
                title="File Explorer"
              >
                <Monitor size={15} />
              </button>
              <button
                type="button"
                className={`win-pin-btn ${activeApp === 'mediaplayer' ? 'active' : ''}`}
                onClick={() => setActiveApp('mediaplayer')}
                title="Media Player"
              >
                <Film size={15} />
              </button>
              <button
                type="button"
                className={`win-pin-btn ${activeApp === 'notes' ? 'active' : ''}`}
                onClick={() => setActiveApp('notes')}
                title="Holiday Notes"
              >
                <FileText size={15} />
              </button>
              <button
                type="button"
                className={`win-pin-btn ${activeApp === 'cardmaker' ? 'active' : ''}`}
                onClick={() => setActiveApp('cardmaker')}
                title="Christmas Card Maker"
              >
                <Sparkles size={15} />
              </button>
              <button
                type="button"
                className={`win-pin-btn ${activeApp === 'terminal' ? 'active' : ''}`}
                onClick={() => setActiveApp('terminal')}
                title="CTF Terminal"
              >
                <Terminal size={15} />
              </button>
            </div>

            <div className="win-tray">
              <span
                className={`win-tray-hdmi ${hdmiConnected ? 'connected' : ''}`}
                title="HDMI Port Status"
              >
                <Cable size={12} />
                {hdmiConnected ? 'HDMI' : 'No HDMI'}
              </span>
              <span className="win-clock">10:55 AM</span>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

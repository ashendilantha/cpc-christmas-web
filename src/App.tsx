import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CameraPresetId,
  LightingMode,
  RoomId,
  SnowIntensity,
} from './types';
import { Scene } from './components/Scene';
import { HUD } from './components/HUD';
import { LoadingScreen } from './components/LoadingScreen';
import { LaptopOSModal } from './components/LaptopOSModal';
import { christmasRadio } from './christmasRadioAudio';
import { WalkSequenceMode } from './components/CameraRig';

export default function App() {
  const [activeRoom, setActiveRoom] = useState<RoomId>('main');
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [walkMode, setWalkMode] = useState<WalkSequenceMode>('intro');
  const [walkRunId, setWalkRunId] = useState(0);
  const [lightingMode, setLightingMode] = useState<LightingMode>('cozy');
  const [snowIntensity, setSnowIntensity] = useState<SnowIntensity>('gentle');
  const [greetingOpen, setGreetingOpen] = useState(false);
  const [selectedSticker, setSelectedSticker] = useState<number | null>(null);
  const [projectorOpen, setProjectorOpen] = useState(false);
  const [hdmiConnected, setHdmiConnected] = useState(false);
  const [laptopOpen, setLaptopOpen] = useState(false);
  const [cinemaFullscreen, setCinemaFullscreen] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoSeek, setVideoSeek] = useState<{ time: number; seq: number }>({
    time: 0,
    seq: 0,
  });
  const sharedVideoTimeRef = useRef(0);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [radioTrackIdx, setRadioTrackIdx] = useState(0);
  const [radioVolume, setRadioVolume] = useState(0.55);
  const [itManagerUnlocked, setItManagerUnlocked] = useState(false);
  const [mahanamaUnlocked, setMahanamaUnlocked] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    christmasRadio.setOnTrackChange((idx) => setRadioTrackIdx(idx));
    return () => {
      christmasRadio.stop();
    };
  }, []);

  const handleRadioTogglePlayPause = useCallback(() => {
    if (radioPlaying) {
      christmasRadio.pause();
      setRadioPlaying(false);
    } else {
      christmasRadio.setVolume(radioVolume);
      christmasRadio.start(radioTrackIdx);
      setRadioPlaying(true);
    }
  }, [radioPlaying, radioVolume, radioTrackIdx]);

  const handleRadioStop = useCallback(() => {
    christmasRadio.stop();
    setRadioPlaying(false);
  }, []);

  const handleRadioNext = useCallback(() => {
    christmasRadio.setVolume(radioVolume);
    const nextIdx = christmasRadio.nextSong();
    setRadioTrackIdx(nextIdx);
    setRadioPlaying(true);
  }, [radioVolume]);

  const handleRadioVolumeChange = useCallback((delta: number) => {
    setRadioVolume((prev) => {
      const next = Math.round(Math.max(0, Math.min(1, prev + delta)) * 10) / 10;
      christmasRadio.setVolume(next);
      return next;
    });
  }, []);

  const handleSelectPreset = useCallback((id: CameraPresetId) => {
    setWalkMode('none');
    setActivePreset(id);
    setPresetTrigger((n) => n + 1);
  }, []);

  const handleSkipWalk = useCallback(() => {
    if (walkMode === 'to-hardware') {
      setActiveRoom('hardware');
      setActivePreset('hw-overview');
    } else if (walkMode === 'to-corridor') {
      setActiveRoom('corridor');
      setActivePreset('corridor-hub');
    } else if (walkMode === 'to-hw-corridor' || walkMode === 'from-mahanama') {
      setActiveRoom('hw-corridor');
      setActivePreset('hw-corridor-hub');
    } else if (walkMode === 'enter-mahanama-from-door') {
      setActiveRoom('mahanama');
      setActivePreset('mahanama-overview');
    } else if (walkMode === 'to-manager-door') {
      setActiveRoom('corridor');
      setActivePreset('mgr-door');
    } else if (walkMode === 'to-manager' || walkMode === 'enter-manager-from-door') {
      setActiveRoom('manager');
      setActivePreset('mgr-overview');
    } else {
      setActiveRoom('main');
      setActivePreset('overview');
    }
    setWalkMode('none');
  }, [walkMode]);

  const handleReplayIntro = useCallback(() => {
    setGreetingOpen(false);
    setItManagerUnlocked(false);
    setMahanamaUnlocked(false);
    setActiveRoom('main');
    setActivePreset('overview');
    setWalkMode('intro');
    setWalkRunId((n) => n + 1);
  }, []);

  const handleMainExitDoorClick = useCallback(() => {
    if (walkMode !== 'none') return;
    setGreetingOpen(false);
    setLaptopOpen(false);
    setItManagerUnlocked(false);
    setMahanamaUnlocked(false);
    if (activeRoom === 'corridor') {
      setWalkMode('from-corridor');
    } else {
      setWalkMode('to-corridor');
    }
    setWalkRunId((n) => n + 1);
  }, [walkMode, activeRoom]);

  const handleCorridorDoor1Click = useCallback(() => {
    if (walkMode !== 'none') return;
    setGreetingOpen(false);
    setLaptopOpen(false);
    setItManagerUnlocked(false);
    setMahanamaUnlocked(false);
    setWalkMode('to-hw-corridor');
    setWalkRunId((n) => n + 1);
  }, [walkMode]);

  const handleEnterHardwareSide = useCallback(() => {
    if (walkMode !== 'none') return;
    setGreetingOpen(false);
    setLaptopOpen(false);
    setItManagerUnlocked(false);
    setMahanamaUnlocked(false);
    setWalkMode('to-hardware');
    setWalkRunId((n) => n + 1);
  }, [walkMode]);

  const handleReturnToMain = useCallback(() => {
    if (walkMode !== 'none') return;
    if (activeRoom === 'manager') {
      setItManagerUnlocked(false);
    }
    if (activeRoom === 'mahanama') {
      setMahanamaUnlocked(false);
    }
    setWalkMode(
      activeRoom === 'manager'
        ? 'from-manager'
        : activeRoom === 'corridor'
          ? 'from-corridor'
          : 'to-main'
    );
    setWalkRunId((n) => n + 1);
  }, [walkMode, activeRoom]);

  const handleMahanamaDoorClick = useCallback(() => {
    if (walkMode !== 'none') return;
    setGreetingOpen(false);
    setLaptopOpen(false);
    if (activeRoom === 'mahanama') {
      setMahanamaUnlocked(false);
      setWalkMode('from-mahanama');
      setWalkRunId((n) => n + 1);
    } else {
      setActiveRoom('hw-corridor');
      setActivePreset('mahanama-door');
      setPresetTrigger((n) => n + 1);
    }
  }, [walkMode, activeRoom]);

  const handleMahanamaUnlock = useCallback(() => {
    setMahanamaUnlocked(true);
    setWalkMode('enter-mahanama-from-door');
    setWalkRunId((n) => n + 1);
  }, []);

  const handleItManagerDoorClick = useCallback(() => {
    if (walkMode !== 'none' && walkMode !== 'intro') return;
    setGreetingOpen(false);
    setLaptopOpen(false);
    if (activeRoom === 'manager') {
      setItManagerUnlocked(false);
      setWalkMode('from-manager');
      setWalkRunId((n) => n + 1);
    } else if (activeRoom === 'corridor') {
      setActivePreset('mgr-door');
      setPresetTrigger((n) => n + 1);
    } else {
      setItManagerUnlocked(false);
      setWalkMode('to-manager-door');
      setWalkRunId((n) => n + 1);
    }
  }, [walkMode, activeRoom]);

  const handleItManagerUnlock = useCallback(() => {
    setItManagerUnlocked(true);
    setWalkMode(activeRoom === 'corridor' ? 'enter-manager-from-door' : 'to-manager');
    setWalkRunId((n) => n + 1);
  }, [activeRoom]);

  const handleWalkComplete = useCallback(
    (destRoom: RoomId) => {
      setActiveRoom(destRoom);
      setActivePreset(
        destRoom === 'hardware'
          ? 'hw-overview'
          : destRoom === 'manager'
            ? 'mgr-overview'
            : destRoom === 'mahanama'
              ? 'mahanama-overview'
              : destRoom === 'hw-corridor'
                ? 'hw-corridor-hub'
                : destRoom === 'corridor'
                  ? walkMode === 'to-corridor'
                    ? 'corridor-hub'
                    : 'mgr-door'
                  : 'overview'
      );
      setWalkMode('none');
    },
    [walkMode]
  );

  const handleToggleLighting = useCallback(() => {
    setLightingMode((prev) => (prev === 'cozy' ? 'festive' : 'cozy'));
  }, []);

  const handleCycleSnow = useCallback(() => {
    setSnowIntensity((prev) =>
      prev === 'gentle' ? 'blizzard' : prev === 'blizzard' ? 'off' : 'gentle'
    );
  }, []);

  const handleToggleProjector = useCallback(() => {
    setProjectorOpen((prev) => {
      const next = !prev;
      if (next) {
        setWalkMode('none');
        setActiveRoom('main');
        setActivePreset('projector');
        setPresetTrigger((n) => n + 1);
      }
      return next;
    });
  }, []);

  const handleUploadVideo = useCallback((file: File) => {
    setVideoUrl((prevUrl) => {
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      return URL.createObjectURL(file);
    });
    setVideoName(file.name);
    sharedVideoTimeRef.current = 0;
    setVideoSeek({ time: 0, seq: 0 });
    setVideoPlaying(true);
  }, []);

  const handleSeekVideo = useCallback((time: number) => {
    const safeTime = Math.max(0, time);
    sharedVideoTimeRef.current = safeTime;
    setVideoSeek((prev) => ({ time: safeTime, seq: prev.seq + 1 }));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), 900);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="app-shell">
      <div className="canvas-stage">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{
            position: [3.9, 1.56, 10.35],
            fov: 48,
            near: 0.1,
            far: 60,
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={() => {
            window.setTimeout(() => setIsLoading(false), 450);
          }}
        >
          <Suspense fallback={null}>
            <Scene
              activeRoom={activeRoom}
              activePreset={activePreset}
              presetTrigger={presetTrigger}
              walkMode={isLoading ? 'none' : walkMode}
              walkRunId={walkRunId}
              onWalkComplete={handleWalkComplete}
              onMainExitDoorClick={handleMainExitDoorClick}
              onCorridorDoor1Click={handleCorridorDoor1Click}
              onEnterHardwareSide={handleEnterHardwareSide}
              onReturnToMain={handleReturnToMain}
              itManagerUnlocked={itManagerUnlocked}
              onItManagerDoorClick={handleItManagerDoorClick}
              onItManagerUnlock={handleItManagerUnlock}
              mahanamaUnlocked={mahanamaUnlocked}
              onMahanamaDoorClick={handleMahanamaDoorClick}
              onMahanamaUnlock={handleMahanamaUnlock}
              lightingMode={lightingMode}
              onToggleLighting={handleToggleLighting}
              snowIntensity={snowIntensity}
              onOpenGreeting={() => setGreetingOpen(true)}
              onSelectSticker={(idx) => setSelectedSticker(idx)}
              projectorOpen={projectorOpen}
              onToggleProjector={handleToggleProjector}
              hdmiConnected={hdmiConnected}
              onHdmiChange={setHdmiConnected}
              laptopOpen={laptopOpen || cinemaFullscreen}
              onOpenLaptop={() => setLaptopOpen(true)}
              videoUrl={videoUrl}
              videoPlaying={videoPlaying}
              videoMuted={videoMuted}
              videoSeek={videoSeek}
              sharedVideoTimeRef={sharedVideoTimeRef}
              onToggleVideoPlay={() => setVideoPlaying((p) => !p)}
              radioPlaying={radioPlaying}
              radioTrackIdx={radioTrackIdx}
              radioVolume={radioVolume}
              onRadioTogglePlayPause={handleRadioTogglePlayPause}
              onRadioStop={handleRadioStop}
              onRadioNext={handleRadioNext}
              onRadioVolumeChange={handleRadioVolumeChange}
            />
          </Suspense>
        </Canvas>
      </div>

      <HUD
        activeRoom={activeRoom}
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        introActive={walkMode !== 'none'}
        onSkipIntro={handleSkipWalk}
        onReplayIntro={handleReplayIntro}
        onEnterHardwareSide={handleEnterHardwareSide}
        onReturnToMain={handleReturnToMain}
        itManagerUnlocked={itManagerUnlocked}
        onItManagerDoorClick={handleItManagerDoorClick}
        lightingMode={lightingMode}
        onToggleLighting={handleToggleLighting}
        snowIntensity={snowIntensity}
        onCycleSnow={handleCycleSnow}
        greetingOpen={greetingOpen}
        onOpenGreeting={() => setGreetingOpen(true)}
        onCloseGreeting={() => setGreetingOpen(false)}
        selectedSticker={selectedSticker}
        onSelectSticker={setSelectedSticker}
        projectorOpen={projectorOpen}
        onToggleProjector={handleToggleProjector}
        videoUrl={videoUrl}
        videoName={videoName}
        videoPlaying={videoPlaying}
        videoMuted={videoMuted}
        hdmiConnected={hdmiConnected}
        cinemaFullscreen={cinemaFullscreen}
        onToggleCinemaFullscreen={() => setCinemaFullscreen((f) => !f)}
        sharedVideoTimeRef={sharedVideoTimeRef}
        onSeekVideo={handleSeekVideo}
        onToggleVideoPlay={() => setVideoPlaying((p) => !p)}
        onToggleVideoMute={() => setVideoMuted((m) => !m)}
        onUploadVideo={handleUploadVideo}
      />

      <LaptopOSModal
        open={laptopOpen}
        onClose={() => setLaptopOpen(false)}
        hdmiConnected={hdmiConnected}
        onToggleHdmi={() => setHdmiConnected((c) => !c)}
        projectorOpen={projectorOpen}
        videoUrl={videoUrl}
        videoName={videoName}
        videoPlaying={videoPlaying}
        videoMuted={videoMuted}
        sharedVideoTimeRef={sharedVideoTimeRef}
        onUploadVideo={handleUploadVideo}
        onSeekVideo={handleSeekVideo}
        onTogglePlay={() => setVideoPlaying((p) => !p)}
        onToggleMute={() => setVideoMuted((m) => !m)}
      />

      <LoadingScreen visible={isLoading} />
    </main>
  );
}

import { MutableRefObject, useCallback, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CameraPresetId, LightingMode, RoomId, SnowIntensity } from '../types';
import { OfficeRoom } from './OfficeRoom';
import { OfficeFurniture } from './OfficeFurniture';
import { ChristmasDecor } from './ChristmasDecor';
import { WinterExterior } from './WinterExterior';
import { CameraRig, WalkSequenceMode } from './CameraRig';
import { StickerStripe } from './StickerStripe';
import { CeilingProjector } from './CeilingProjector';
import { HardwareOffice } from './HardwareOffice';
import { ITManagerOffice } from './ITManagerOffice';
import { MahanamaOffice } from './MahanamaOffice';

interface SceneProps {
  activeRoom: RoomId;
  activePreset: CameraPresetId;
  presetTrigger: number;
  walkMode: WalkSequenceMode;
  walkRunId: number;
  onWalkComplete: (destRoom: RoomId) => void;
  onMainExitDoorClick: () => void;
  onCorridorDoor1Click: () => void;
  onEnterHardwareSide: () => void;
  onReturnToMain: () => void;
  itManagerUnlocked: boolean;
  onItManagerDoorClick: () => void;
  onItManagerUnlock: () => void;
  mahanamaUnlocked: boolean;
  onMahanamaDoorClick: () => void;
  onMahanamaUnlock: () => void;
  lightingMode: LightingMode;
  onToggleLighting: () => void;
  snowIntensity: SnowIntensity;
  onOpenGreeting: () => void;
  onSelectSticker: (index: number) => void;
  projectorOpen: boolean;
  onToggleProjector: () => void;
  hdmiConnected: boolean;
  onHdmiChange: (connected: boolean) => void;
  laptopOpen: boolean;
  onOpenLaptop: () => void;
  videoUrl: string | null;
  videoPlaying: boolean;
  videoMuted: boolean;
  videoSeek: { time: number; seq: number };
  sharedVideoTimeRef: MutableRefObject<number>;
  onToggleVideoPlay: () => void;
  radioPlaying: boolean;
  radioTrackIdx: number;
  radioVolume: number;
  onRadioTogglePlayPause: () => void;
  onRadioStop: () => void;
  onRadioNext: () => void;
  onRadioVolumeChange: (delta: number) => void;
}

export function Scene({
  activeRoom,
  activePreset,
  presetTrigger,
  walkMode,
  walkRunId,
  onWalkComplete,
  onMainExitDoorClick,
  onCorridorDoor1Click,
  onEnterHardwareSide,
  onReturnToMain,
  itManagerUnlocked,
  onItManagerDoorClick,
  onItManagerUnlock,
  mahanamaUnlocked,
  onMahanamaDoorClick,
  onMahanamaUnlock,
  lightingMode,
  onToggleLighting,
  snowIntensity,
  onOpenGreeting,
  onSelectSticker,
  projectorOpen,
  onToggleProjector,
  hdmiConnected,
  onHdmiChange,
  laptopOpen,
  onOpenLaptop,
  videoUrl,
  videoPlaying,
  videoMuted,
  videoSeek,
  sharedVideoTimeRef,
  onToggleVideoPlay,
  radioPlaying,
  radioTrackIdx,
  radioVolume,
  onRadioTogglePlayPause,
  onRadioStop,
  onRadioNext,
  onRadioVolumeChange,
}: SceneProps) {
  const treeLightRef = useRef<THREE.PointLight>(null);
  const fairyFillRef = useRef<THREE.PointLight>(null);
  const [doorStates, setDoorStates] = useState<
    [number, number, number, number, number, number]
  >([0, 0, 0, 0, 0, 0]);
  const [draggingCable, setDraggingCable] = useState(false);

  const handleDoorsChange = useCallback(
    (d1: number, d2: number, d3: number, d4: number, d5: number, d6: number) => {
      setDoorStates([d1, d2, d3, d4, d5, d6]);
    },
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (treeLightRef.current) {
      if (lightingMode === 'cozy') {
        treeLightRef.current.color.set('#ffae52');
        treeLightRef.current.intensity = 3.2 + Math.sin(t * 1.8) * 0.25;
      } else {
        const hue = (Math.sin(t * 1.4) * 0.5 + 0.5) * 0.14;
        treeLightRef.current.color.setHSL(hue, 0.85, 0.58);
        treeLightRef.current.intensity = 3.8 + Math.sin(t * 6.5) * 0.65;
      }
    }
    if (fairyFillRef.current) {
      fairyFillRef.current.intensity =
        lightingMode === 'cozy'
          ? 1.5 + Math.sin(t * 1.5 + 1) * 0.15
          : 1.9 + Math.sin(t * 5.2) * 0.4;
    }
  });

  return (
    <>
      <color attach="background" args={['#080d1a']} />
      <fog attach="fog" args={['#091020', 18, 40]} />

      {/* Soft twilight ambient & warm interior hemisphere bounce */}
      <ambientLight intensity={0.28} color="#c5d4ee" />
      <hemisphereLight args={['#7fa6de', '#3b281c', 0.42]} />

      {/* Cool Blue Moonlight streaming through the panoramic right window */}
      <directionalLight
        position={[9.5, 4.4, -0.8]}
        intensity={1.35}
        color="#8bb8ff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={5}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0005}
      />

      {/* Warm glow from the Hero Christmas Tree */}
      <pointLight
        ref={treeLightRef}
        position={[0.55, 1.55, -2.0]}
        color="#ffae52"
        intensity={3.2}
        distance={7.5}
        decay={1.6}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0008}
      />

      {/* Warm glow from the Window Garland & Fairy Lights */}
      <pointLight
        ref={fairyFillRef}
        position={[3.8, 2.35, 0.0]}
        color="#ffbe6b"
        intensity={1.5}
        distance={6.5}
        decay={1.8}
      />

      {/* Warm cozy Desk Lamp on Center Island */}
      <pointLight
        position={[-0.95, 1.15, -0.05]}
        color="#ffb85c"
        intensity={2.1}
        distance={4.8}
        decay={1.8}
      />

      {/* Warm cozy Desk Lamp on Window Desk */}
      <pointLight
        position={[3.9, 1.18, 0.85]}
        color="#ffbc62"
        intensity={2.2}
        distance={4.6}
        decay={1.8}
      />

      {/* Warm candlelight glow on Round Collaboration Table */}
      <pointLight
        position={[0.3, 1.05, 2.85]}
        color="#ffa84c"
        intensity={1.7}
        distance={4.5}
        decay={1.8}
      />

      {/* Warm cozy Desk Lamp on Left-Wall Workstation */}
      <pointLight
        position={[-3.3, 1.18, 2.55]}
        color="#ffbc62"
        intensity={1.8}
        distance={4.5}
        decay={1.8}
      />

      {/* Office Room Shell & Animated Entrance Corridor Doors */}
      <OfficeRoom
        door1Target={doorStates[0]}
        door2Target={doorStates[1]}
        itManagerDoorTarget={doorStates[4]}
        itManagerUnlocked={itManagerUnlocked}
        keypadKeyboardActive={activeRoom === 'corridor' && !itManagerUnlocked && !laptopOpen}
        lightingMode={lightingMode}
        onToggleLighting={onToggleLighting}
        onMainExitDoorClick={onMainExitDoorClick}
        onEnterHardwareSide={onCorridorDoor1Click}
        onItManagerDoorClick={onItManagerDoorClick}
        onItManagerUnlock={onItManagerUnlock}
      />

      {/* Cozy 3D IT Manager's Office Room behind the left corridor door */}
      <ITManagerOffice lightingMode={lightingMode} />

      {/* Cozy 3D Mr. Mahanama's Office Room behind the Hardware Corridor right door */}
      <MahanamaOffice lightingMode={lightingMode} />

      {/* Connected Hardware Corridor + IT Hardware Side Room */}
      <HardwareOffice
        fireDoorTarget={doorStates[2]}
        hwDoorTarget={doorStates[3]}
        mahanamaDoorTarget={doorStates[5]}
        mahanamaUnlocked={mahanamaUnlocked}
        mahanamaKeypadActive={activeRoom === 'hw-corridor' && !mahanamaUnlocked && !laptopOpen}
        lightingMode={lightingMode}
        onEnterHardwareSide={onEnterHardwareSide}
        onMahanamaDoorClick={onMahanamaDoorClick}
        onMahanamaUnlock={onMahanamaUnlock}
        onReturnToMain={onReturnToMain}
      />

      {/* Office Furniture, Interactive Holiday Card, Laptop + HDMI Cable & Vintage Radio */}
      <OfficeFurniture
        onOpenGreeting={onOpenGreeting}
        hdmiConnected={hdmiConnected}
        onHdmiChange={onHdmiChange}
        onDraggingCableChange={setDraggingCable}
        onOpenLaptop={onOpenLaptop}
        radioPlaying={radioPlaying}
        radioTrackIdx={radioTrackIdx}
        radioVolume={radioVolume}
        onRadioTogglePlayPause={onRadioTogglePlayPause}
        onRadioStop={onRadioStop}
        onRadioNext={onRadioNext}
        onRadioVolumeChange={onRadioVolumeChange}
      />

      {/* Christmas Tree, Fairy Lights, Gifts, Snowflakes & Candles */}
      <ChristmasDecor lightingMode={lightingMode} onOpenGreeting={onOpenGreeting} />

      {/* Festive Team Sticker Stripes radiating from Christmas Tree Top to Walls */}
      <StickerStripe onSelectSticker={onSelectSticker} />

      {/* Motorized Drop-Down Ceiling Projector & Wall Video Player */}
      <CeilingProjector
        deployed={projectorOpen}
        onToggleDeploy={onToggleProjector}
        hdmiConnected={hdmiConnected}
        laptopOpen={laptopOpen}
        videoUrl={videoUrl}
        isPlaying={videoPlaying}
        isMuted={videoMuted}
        videoSeek={videoSeek}
        sharedVideoTimeRef={sharedVideoTimeRef}
        onTogglePlay={onToggleVideoPlay}
      />

      {/* Winter Night Sky, Moon, Snowy Exterior & Dust Motes */}
      <WinterExterior snowIntensity={snowIntensity} />

      {/* First-Person Walk-In Intro + Room-to-Room Walk-Through + Constrained OrbitControls */}
      <CameraRig
        activeRoom={activeRoom}
        activePreset={activePreset}
        presetTrigger={presetTrigger}
        walkMode={walkMode}
        walkRunId={walkRunId}
        controlsDisabled={draggingCable}
        onDoorsChange={handleDoorsChange}
        onWalkComplete={onWalkComplete}
      />

      {/* Subtle Bloom for Fairy Lights, Star Topper, Lamps & Moon */}
      <EffectComposer multisampling={4}>
        <Bloom
          luminanceThreshold={1.05}
          mipmapBlur
          intensity={0.75}
          radius={0.55}
        />
      </EffectComposer>
    </>
  );
}

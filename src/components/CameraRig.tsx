import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  HARDWARE_ROOM_BOUNDS,
  ROOM_BOUNDS,
  RoomId,
} from '../types';

export type WalkSequenceMode = 'none' | 'intro' | 'to-hardware' | 'to-main';

interface CameraRigProps {
  activeRoom: RoomId;
  activePreset: CameraPresetId;
  presetTrigger: number;
  walkMode: WalkSequenceMode;
  walkRunId: number;
  controlsDisabled?: boolean;
  onDoorsChange: (door1: number, door2: number, fireDoor: number, hwDoor: number) => void;
  onWalkComplete: (destRoom: RoomId) => void;
}

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Intro walk-in keyframes (Corridor -> Door 1 -> Door 2 -> Main Office)
const P_START = new THREE.Vector3(3.9, 1.56, 10.35);
const P_DOOR1 = new THREE.Vector3(3.9, 1.56, 8.75);
const P_DOOR2 = new THREE.Vector3(3.9, 1.56, 5.15);
const P_INSIDE = new THREE.Vector3(2.95, 1.62, 2.65);
const P_OVERVIEW = new THREE.Vector3(...CAMERA_PRESETS[0].position);

const T_CORRIDOR = new THREE.Vector3(3.9, 1.42, 3.8);
const T_OFFICE_ENTRY = new THREE.Vector3(1.85, 1.25, -1.35);
const T_OVERVIEW = new THREE.Vector3(...CAMERA_PRESETS[0].target);

// To-Hardware walk-through keyframes (Main Office -> Door 2 -> Door 1 -> Hardware Corridor -> FIRE EXIT -> Vestibule -> Wreath Door -> IT Hardware Side)
const P_HW_EXIT_START = new THREE.Vector3(3.9, 1.56, 3.1);
const P_HW_CORR_MID = new THREE.Vector3(3.95, 1.56, 10.8);
const P_HW_FIRE_DOOR = new THREE.Vector3(3.95, 1.56, 15.6);
const P_HW_ENTRY = new THREE.Vector3(3.95, 1.6, 19.3);
const HW_OVERVIEW_PRESET = CAMERA_PRESETS.find((p) => p.id === 'hw-overview')!;
const P_HW_OVERVIEW = new THREE.Vector3(...HW_OVERVIEW_PRESET.position);

const T_FORWARD_HW = new THREE.Vector3(3.95, 1.45, 22.0);
const T_HW_OVERVIEW = new THREE.Vector3(...HW_OVERVIEW_PRESET.target);

const INTRO_DURATION = 8.4;
const TO_HW_DURATION = 10.8;
const TO_MAIN_DURATION = 9.2;

export function CameraRig({
  activeRoom,
  activePreset,
  presetTrigger,
  walkMode,
  walkRunId,
  controlsDisabled = false,
  onDoorsChange,
  onWalkComplete,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const walkElapsedRef = useRef(0);
  const walkOriginPosRef = useRef(new THREE.Vector3());
  const walkOriginTargetRef = useRef(new THREE.Vector3());
  const lastDoorsRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const prevWalkModeRef = useRef<WalkSequenceMode>(walkMode);

  const animatingRef = useRef(false);
  const progressRef = useRef(0);
  const startPosRef = useRef(new THREE.Vector3());
  const startTargetRef = useRef(new THREE.Vector3());
  const endPosRef = useRef(new THREE.Vector3());
  const endTargetRef = useRef(new THREE.Vector3());

  const tmpPosRef = useRef(new THREE.Vector3());
  const tmpTargetRef = useRef(new THREE.Vector3());

  const emitDoors = (d1: number, d2: number, d3: number, d4: number) => {
    const prev = lastDoorsRef.current;
    if (prev[0] !== d1 || prev[1] !== d2 || prev[2] !== d3 || prev[3] !== d4) {
      lastDoorsRef.current = [d1, d2, d3, d4];
      onDoorsChange(d1, d2, d3, d4);
    }
  };

  // Initialize walk sequence whenever walkMode starts/replays
  useEffect(() => {
    if (walkMode === 'none') return;
    walkElapsedRef.current = 0;
    animatingRef.current = false;

    if (walkMode === 'intro') {
      camera.position.copy(P_START);
      camera.lookAt(T_CORRIDOR);
      if (controlsRef.current) {
        controlsRef.current.target.copy(T_CORRIDOR);
        controlsRef.current.update();
      }
      emitDoors(0, 0, 0, 0);
    } else {
      walkOriginPosRef.current.copy(camera.position);
      if (controlsRef.current) {
        walkOriginTargetRef.current.copy(controlsRef.current.target);
      } else {
        walkOriginTargetRef.current.copy(T_FORWARD_HW);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkMode, walkRunId, camera]);

  // If user skips an active walk mid-way, snap straight to destination room overview
  useEffect(() => {
    if (prevWalkModeRef.current !== 'none' && walkMode === 'none') {
      const preset = CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];
      const dur =
        prevWalkModeRef.current === 'intro'
          ? INTRO_DURATION
          : prevWalkModeRef.current === 'to-hardware'
            ? TO_HW_DURATION
            : TO_MAIN_DURATION;
      if (walkElapsedRef.current < dur - 0.15) {
        camera.position.set(...preset.position);
        if (controlsRef.current) {
          controlsRef.current.target.set(...preset.target);
          controlsRef.current.update();
        }
        emitDoors(0, 0, 0, 0);
      }
    }
    prevWalkModeRef.current = walkMode;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkMode, activePreset, camera]);

  // Smooth camera preset transition (when not walking)
  useEffect(() => {
    if (walkMode !== 'none' || presetTrigger === 0) return;
    const preset = CAMERA_PRESETS.find((p) => p.id === activePreset);
    if (!preset) return;
    startPosRef.current.copy(camera.position);
    if (controlsRef.current) {
      startTargetRef.current.copy(controlsRef.current.target);
    } else {
      startTargetRef.current.set(...preset.target);
    }
    endPosRef.current.set(...preset.position);
    endTargetRef.current.set(...preset.target);
    progressRef.current = 0;
    animatingRef.current = true;
  }, [activePreset, presetTrigger, walkMode, camera]);

  // Cancel preset animation if user manually interacts
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleStart = () => {
      animatingRef.current = false;
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    const dt = Math.min(delta, 0.05);

    // === 1. INITIAL CORRIDOR -> MAIN OFFICE WALK-IN ===
    if (walkMode === 'intro') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      emitDoors(t >= 0.45 && t < 3.4 ? 1 : 0, t >= 3.45 && t < 6.45 ? 1 : 0, 0, 0);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.6) {
        pos.lerpVectors(P_START, P_DOOR1, smoothstep(0, 1.6, t));
        target.copy(T_CORRIDOR);
      } else if (t < 4.0) {
        pos.lerpVectors(P_DOOR1, P_DOOR2, smoothstep(1.6, 4.0, t));
        target.copy(T_CORRIDOR);
      } else if (t < 6.1) {
        const u = smoothstep(4.0, 6.1, t);
        pos.lerpVectors(P_DOOR2, P_INSIDE, u);
        target.lerpVectors(T_CORRIDOR, T_OFFICE_ENTRY, u);
      } else {
        const u = smoothstep(6.1, INTRO_DURATION, t);
        pos.lerpVectors(P_INSIDE, P_OVERVIEW, u);
        target.lerpVectors(T_OFFICE_ENTRY, T_OVERVIEW, u);
      }

      const walkWeight = t < 5.9 ? 1 : 1 - smoothstep(5.9, 6.5, t);
      pos.y += Math.sin(t * 7.2) * 0.022 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= INTRO_DURATION) {
        emitDoors(0, 0, 0, 0);
        onWalkComplete('main');
      }
      return;
    }

    // === 2. MAIN OFFICE -> TWO DOORS -> HARDWARE CORRIDOR -> IT HARDWARE SIDE ===
    if (walkMode === 'to-hardware') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d2 = t >= 0.4 && t < 3.4 ? 1 : 0; // Double doors open first!
      const d1 = t >= 2.2 && t < 5.4 ? 1 : 0; // Corridor Door 1 opens next!
      const d3 = t >= 5.2 && t < 8.2 ? 1 : 0; // FIRE EXIT door opens!
      const d4 = t >= 7.6 && t < 10.4 ? 1 : 0; // Wreath glass door opens into IT Hardware Side!
      emitDoors(d1, d2, d3, d4);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.5) {
        const u = smoothstep(0, 1.5, t);
        pos.lerpVectors(walkOriginPosRef.current, P_HW_EXIT_START, u);
        target.lerpVectors(walkOriginTargetRef.current, T_FORWARD_HW, u);
      } else if (t < 4.8) {
        // Walk out through Door 2 & Door 1 into Hardware Corridor
        pos.lerpVectors(P_HW_EXIT_START, P_HW_CORR_MID, smoothstep(1.5, 4.8, t));
        target.copy(T_FORWARD_HW);
      } else if (t < 7.4) {
        // Walk past PC towers & through FIRE EXIT door
        pos.lerpVectors(P_HW_CORR_MID, P_HW_FIRE_DOOR, smoothstep(4.8, 7.4, t));
        target.copy(T_FORWARD_HW);
      } else if (t < 9.2) {
        // Walk past yellow trolley & water dispenser through Wreath door
        const u = smoothstep(7.4, 9.2, t);
        pos.lerpVectors(P_HW_FIRE_DOOR, P_HW_ENTRY, u);
        target.lerpVectors(T_FORWARD_HW, T_HW_OVERVIEW, u * 0.5);
      } else {
        // Settle smoothly into IT Hardware Side overview
        const u = smoothstep(9.2, TO_HW_DURATION, t);
        pos.lerpVectors(P_HW_ENTRY, P_HW_OVERVIEW, u);
        target.lerpVectors(T_FORWARD_HW.clone().lerp(T_HW_OVERVIEW, 0.5), T_HW_OVERVIEW, u);
      }

      const walkWeight = t > 1.3 && t < 9.2 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.02 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= TO_HW_DURATION) {
        emitDoors(0, 0, 0, 0);
        onWalkComplete('hardware');
      }
      return;
    }

    // === 3. RETURN FROM IT HARDWARE SIDE -> MAIN OFFICE ===
    if (walkMode === 'to-main') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d4 = t >= 0.4 && t < 3.0 ? 1 : 0;
      const d3 = t >= 2.2 && t < 5.0 ? 1 : 0;
      const d1 = t >= 4.4 && t < 7.2 ? 1 : 0;
      const d2 = t >= 6.2 && t < 8.8 ? 1 : 0;
      emitDoors(d1, d2, d3, d4);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.4) {
        const u = smoothstep(0, 1.4, t);
        pos.lerpVectors(walkOriginPosRef.current, P_HW_ENTRY, u);
        target.lerpVectors(walkOriginTargetRef.current, T_CORRIDOR, u);
      } else if (t < 4.5) {
        pos.lerpVectors(P_HW_ENTRY, P_HW_CORR_MID, smoothstep(1.4, 4.5, t));
        target.copy(T_CORRIDOR);
      } else if (t < 7.4) {
        const u = smoothstep(4.5, 7.4, t);
        pos.lerpVectors(P_HW_CORR_MID, P_INSIDE, u);
        target.lerpVectors(T_CORRIDOR, T_OFFICE_ENTRY, u);
      } else {
        const u = smoothstep(7.4, TO_MAIN_DURATION, t);
        pos.lerpVectors(P_INSIDE, P_OVERVIEW, u);
        target.lerpVectors(T_OFFICE_ENTRY, T_OVERVIEW, u);
      }

      const walkWeight = t > 1.2 && t < 7.4 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.02 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= TO_MAIN_DURATION) {
        emitDoors(0, 0, 0, 0);
        onWalkComplete('main');
      }
      return;
    }

    if (!controls) return;

    if (animatingRef.current) {
      progressRef.current = Math.min(1, progressRef.current + dt * 1.15);
      const t = progressRef.current;
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      camera.position.lerpVectors(startPosRef.current, endPosRef.current, ease);
      controls.target.lerpVectors(startTargetRef.current, endTargetRef.current, ease);

      if (progressRef.current >= 1) {
        animatingRef.current = false;
      }
    }

    // Clamp camera strictly inside whichever room the user is currently exploring!
    const bounds = activeRoom === 'hardware' ? HARDWARE_ROOM_BOUNDS : ROOM_BOUNDS;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, bounds.minX, bounds.maxX);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, bounds.minY, bounds.maxY);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, bounds.minZ, bounds.maxZ);

    if (activeRoom === 'hardware') {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, 3.0, 11.0);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 2.55);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, 18.8, 26.8);
    } else {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -4.6, 5.6);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 2.55);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -3.9, 3.8);
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={walkMode === 'none' && !controlsDisabled}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.62}
      zoomSpeed={0.8}
      panSpeed={0.6}
      minDistance={0.45}
      maxDistance={7.2}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2 - 0.04}
    />
  );
}

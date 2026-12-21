import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  CORRIDOR_DOOR_BOUNDS,
  HARDWARE_ROOM_BOUNDS,
  HW_CORRIDOR_BOUNDS,
  MAHANAMA_ROOM_BOUNDS,
  MANAGER_ROOM_BOUNDS,
  ROOM_BOUNDS,
  RoomId,
} from '../types';

export type WalkSequenceMode =
  | 'none'
  | 'intro'
  | 'to-corridor'
  | 'to-hw-corridor'
  | 'to-hardware'
  | 'to-main'
  | 'to-manager-door'
  | 'enter-manager-from-door'
  | 'to-manager'
  | 'from-manager'
  | 'from-corridor'
  | 'enter-mahanama-from-door'
  | 'from-mahanama';

interface CameraRigProps {
  activeRoom: RoomId;
  activePreset: CameraPresetId;
  presetTrigger: number;
  walkMode: WalkSequenceMode;
  walkRunId: number;
  controlsDisabled?: boolean;
  onDoorsChange: (
    door1: number,
    door2: number,
    fireDoor: number,
    hwDoor: number,
    itMgrDoor: number,
    mahanamaDoor: number
  ) => void;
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

// IT Manager Office & Corridor Hub walk keyframes
const CORR_HUB_PRESET = CAMERA_PRESETS.find((p) => p.id === 'corridor-hub')!;
const P_CORR_HUB = new THREE.Vector3(...CORR_HUB_PRESET.position);
const T_CORR_HUB = new THREE.Vector3(...CORR_HUB_PRESET.target);
const P_MGR_CORR = new THREE.Vector3(3.85, 1.56, 6.2);
const MGR_DOOR_PRESET = CAMERA_PRESETS.find((p) => p.id === 'mgr-door')!;
const P_MGR_DOOR = new THREE.Vector3(...MGR_DOOR_PRESET.position);
const T_MGR_KEYPAD = new THREE.Vector3(...MGR_DOOR_PRESET.target);
const MGR_OVERVIEW_PRESET = CAMERA_PRESETS.find((p) => p.id === 'mgr-overview')!;
const P_MGR_OVERVIEW = new THREE.Vector3(...MGR_OVERVIEW_PRESET.position);
const T_MGR_DOOR = new THREE.Vector3(1.1, 1.25, 6.15);
const T_MGR_OVERVIEW = new THREE.Vector3(...MGR_OVERVIEW_PRESET.target);

// Hardware Corridor & Mr. Mahanama Office walk keyframes
const HW_CORR_HUB_PRESET = CAMERA_PRESETS.find((p) => p.id === 'hw-corridor-hub')!;
const P_HW_CORR_HUB = new THREE.Vector3(...HW_CORR_HUB_PRESET.position);
const T_HW_CORR_HUB = new THREE.Vector3(...HW_CORR_HUB_PRESET.target);
const P_MAH_CORR = new THREE.Vector3(3.85, 1.56, 13.3);
const MAH_OVERVIEW_PRESET = CAMERA_PRESETS.find((p) => p.id === 'mahanama-overview')!;
const P_MAH_OVERVIEW = new THREE.Vector3(...MAH_OVERVIEW_PRESET.position);
const T_MAH_DOOR = new THREE.Vector3(1.1, 1.25, 13.3);
const T_MAH_OVERVIEW = new THREE.Vector3(...MAH_OVERVIEW_PRESET.target);

const INTRO_DURATION = 8.4;
const TO_CORR_DURATION = 3.0;
const TO_HW_CORR_DURATION = 3.8;
const TO_HW_DURATION = 6.4;
const TO_MAIN_DURATION = 9.2;
const TO_MGR_DOOR_DURATION = 3.6;
const ENTER_MGR_FROM_DOOR_DURATION = 2.8;
const TO_MGR_DURATION = 5.2;
const FROM_MGR_DURATION = 4.6;
const FROM_CORR_DURATION = 3.4;
const ENTER_MAH_DURATION = 2.8;
const FROM_MAH_DURATION = 2.6;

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
  const lastDoorsRef = useRef<[number, number, number, number, number, number]>([0, 0, 0, 0, 0, 0]);
  const prevWalkModeRef = useRef<WalkSequenceMode>(walkMode);

  const animatingRef = useRef(false);
  const progressRef = useRef(0);
  const startPosRef = useRef(new THREE.Vector3());
  const startTargetRef = useRef(new THREE.Vector3());
  const endPosRef = useRef(new THREE.Vector3());
  const endTargetRef = useRef(new THREE.Vector3());

  const tmpPosRef = useRef(new THREE.Vector3());
  const tmpTargetRef = useRef(new THREE.Vector3());

  const emitDoors = (d1: number, d2: number, d3: number, d4: number, d5 = 0, d6 = 0) => {
    const prev = lastDoorsRef.current;
    if (
      prev[0] !== d1 ||
      prev[1] !== d2 ||
      prev[2] !== d3 ||
      prev[3] !== d4 ||
      prev[4] !== d5 ||
      prev[5] !== d6
    ) {
      lastDoorsRef.current = [d1, d2, d3, d4, d5, d6];
      onDoorsChange(d1, d2, d3, d4, d5, d6);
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
          : prevWalkModeRef.current === 'to-corridor'
            ? TO_CORR_DURATION
            : prevWalkModeRef.current === 'to-hardware'
              ? TO_HW_DURATION
              : prevWalkModeRef.current === 'to-manager-door'
                ? TO_MGR_DOOR_DURATION
                : prevWalkModeRef.current === 'enter-manager-from-door'
                  ? ENTER_MGR_FROM_DOOR_DURATION
                  : prevWalkModeRef.current === 'to-manager'
                    ? TO_MGR_DURATION
                    : prevWalkModeRef.current === 'from-manager'
                      ? FROM_MGR_DURATION
                      : prevWalkModeRef.current === 'from-corridor'
                        ? FROM_CORR_DURATION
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

    // === 1B. STEP OUT OF MAIN OFFICE THROUGH DOOR 2 INTO ENTRANCE CORRIDOR ===
    if (walkMode === 'to-corridor') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d2 = t >= 0.2 && t < 2.5 ? 1 : 0; // Double glass doors open!
      emitDoors(0, d2, 0, 0, 0);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.2) {
        const u = smoothstep(0, 1.2, t);
        pos.lerpVectors(walkOriginPosRef.current, P_HW_EXIT_START, u);
        target.lerpVectors(walkOriginTargetRef.current, T_CORR_HUB, u);
      } else {
        const u = smoothstep(1.2, TO_CORR_DURATION, t);
        pos.lerpVectors(P_HW_EXIT_START, P_CORR_HUB, u);
        target.copy(T_CORR_HUB);
      }

      const walkWeight = t > 0.8 && t < 2.7 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.016 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= TO_CORR_DURATION) {
        emitDoors(0, 0, 0, 0, 0);
        onWalkComplete('corridor');
      }
      return;
    }

    // === 1C. WALK THROUGH DOOR 1 (z=8.2) INTO HARDWARE CORRIDOR (z=11.85) ===
    if (walkMode === 'to-hw-corridor') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d1 = t >= 0.25 && t < 3.0 ? 1 : 0; // Door 1 swings open!
      emitDoors(d1, 0, 0, 0, 0, 0);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      const u = smoothstep(0, TO_HW_CORR_DURATION, t);
      pos.lerpVectors(walkOriginPosRef.current, P_HW_CORR_HUB, u);
      target.lerpVectors(walkOriginTargetRef.current, T_HW_CORR_HUB, Math.min(1, u * 1.3));

      const walkWeight = t > 0.2 && t < 3.4 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.018 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= TO_HW_CORR_DURATION) {
        emitDoors(0, 0, 0, 0, 0, 0);
        onWalkComplete('hw-corridor');
      }
      return;
    }

    // === 2. HARDWARE CORRIDOR -> FIRE EXIT DOOR 3 -> WREATH DOOR 4 -> IT HARDWARE SIDE ===
    if (walkMode === 'to-hardware') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d3 = t >= 0.3 && t < 3.4 ? 1 : 0; // FIRE EXIT door opens!
      const d4 = t >= 2.8 && t < 6.0 ? 1 : 0; // Wreath glass door opens into IT Hardware Side!
      emitDoors(0, 0, d3, d4, 0, 0);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 2.6) {
        const u = smoothstep(0, 2.6, t);
        pos.lerpVectors(walkOriginPosRef.current, P_HW_FIRE_DOOR, u);
        target.lerpVectors(walkOriginTargetRef.current, T_FORWARD_HW, Math.min(1, u * 1.4));
      } else if (t < 4.7) {
        const u = smoothstep(2.6, 4.7, t);
        pos.lerpVectors(P_HW_FIRE_DOOR, P_HW_ENTRY, u);
        target.lerpVectors(T_FORWARD_HW, T_HW_OVERVIEW, u * 0.5);
      } else {
        const u = smoothstep(4.7, TO_HW_DURATION, t);
        pos.lerpVectors(P_HW_ENTRY, P_HW_OVERVIEW, u);
        target.lerpVectors(T_FORWARD_HW.clone().lerp(T_HW_OVERVIEW, 0.5), T_HW_OVERVIEW, u);
      }

      const walkWeight = t > 0.25 && t < 4.8 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.02 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= TO_HW_DURATION) {
        emitDoors(0, 0, 0, 0, 0, 0);
        onWalkComplete('hardware');
      }
      return;
    }

    // === 2B. STEP INSIDE MR. MAHANAMA'S OFFICE FROM 3D KEYPAD ===
    if (walkMode === 'enter-mahanama-from-door') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d6 = t >= 0.1 && t < 2.6 ? 1 : 0; // Mr. Mahanama door swings open!
      emitDoors(0, 0, 0, 0, 0, d6);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.0) {
        const u = smoothstep(0, 1.0, t);
        pos.lerpVectors(walkOriginPosRef.current, P_MAH_CORR, u);
        target.lerpVectors(walkOriginTargetRef.current, T_MAH_DOOR, u);
      } else {
        const u = smoothstep(1.0, ENTER_MAH_DURATION, t);
        pos.lerpVectors(P_MAH_CORR, P_MAH_OVERVIEW, u);
        target.lerpVectors(T_MAH_DOOR, T_MAH_OVERVIEW, u);
      }

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= ENTER_MAH_DURATION) {
        emitDoors(0, 0, 0, 0, 0, 0);
        onWalkComplete('mahanama');
      }
      return;
    }

    // === 2C. STEP OUT OF MR. MAHANAMA'S OFFICE BACK TO HARDWARE CORRIDOR ===
    if (walkMode === 'from-mahanama') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d6 = t >= 0.15 && t < 2.3 ? 1 : 0;
      emitDoors(0, 0, 0, 0, 0, d6);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      const u = smoothstep(0, FROM_MAH_DURATION, t);
      pos.lerpVectors(walkOriginPosRef.current, P_HW_CORR_HUB, u);
      target.lerpVectors(walkOriginTargetRef.current, T_HW_CORR_HUB, u);

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= FROM_MAH_DURATION) {
        emitDoors(0, 0, 0, 0, 0, 0);
        onWalkComplete('hw-corridor');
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
        emitDoors(0, 0, 0, 0, 0);
        onWalkComplete('main');
      }
      return;
    }

    // === 3B. WALK TO IT MANAGER DOOR & 3D PIN KEYPAD MACHINE ===
    if (walkMode === 'to-manager-door') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d2 = t >= 0.2 && t < 2.6 ? 1 : 0; // Double doors open when exiting Main Office
      emitDoors(0, d2, 0, 0, 0);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.3) {
        const u = smoothstep(0, 1.3, t);
        pos.lerpVectors(walkOriginPosRef.current, P_HW_EXIT_START, u);
        target.lerpVectors(walkOriginTargetRef.current, P_MGR_CORR, u);
      } else {
        const u = smoothstep(1.3, TO_MGR_DOOR_DURATION, t);
        pos.lerpVectors(P_HW_EXIT_START, P_MGR_DOOR, u);
        target.lerpVectors(P_MGR_CORR, T_MGR_KEYPAD, u);
      }

      const walkWeight = t > 0.8 && t < 3.1 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.015 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= TO_MGR_DOOR_DURATION) {
        emitDoors(0, 0, 0, 0, 0);
        onWalkComplete('corridor');
      }
      return;
    }

    // === 3C. STEP INSIDE IT MANAGER OFFICE DIRECTLY FROM 3D KEYPAD ===
    if (walkMode === 'enter-manager-from-door') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d5 = t >= 0.1 && t < 2.6 ? 1 : 0; // IT Manager door swings open!
      emitDoors(0, 0, 0, 0, d5);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.0) {
        const u = smoothstep(0, 1.0, t);
        pos.lerpVectors(walkOriginPosRef.current, P_MGR_CORR, u);
        target.lerpVectors(walkOriginTargetRef.current, T_MGR_DOOR, u);
      } else {
        const u = smoothstep(1.0, ENTER_MGR_FROM_DOOR_DURATION, t);
        pos.lerpVectors(P_MGR_CORR, P_MGR_OVERVIEW, u);
        target.lerpVectors(T_MGR_DOOR, T_MGR_OVERVIEW, u);
      }

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= ENTER_MGR_FROM_DOOR_DURATION) {
        emitDoors(0, 0, 0, 0, 0);
        onWalkComplete('manager');
      }
      return;
    }

    // === 3D. RETURN FROM CORRIDOR KEYPAD BACK TO MAIN OFFICE ===
    if (walkMode === 'from-corridor') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d2 = t >= 0.25 && t < 2.8 ? 1 : 0;
      emitDoors(0, d2, 0, 0, 0);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.9) {
        const u = smoothstep(0, 1.9, t);
        pos.lerpVectors(walkOriginPosRef.current, P_INSIDE, u);
        target.lerpVectors(walkOriginTargetRef.current, T_OFFICE_ENTRY, u);
      } else {
        const u = smoothstep(1.9, FROM_CORR_DURATION, t);
        pos.lerpVectors(P_INSIDE, P_OVERVIEW, u);
        target.lerpVectors(T_OFFICE_ENTRY, T_OVERVIEW, u);
      }

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= FROM_CORR_DURATION) {
        emitDoors(0, 0, 0, 0, 0);
        onWalkComplete('main');
      }
      return;
    }

    // === 4. ENTER IT MANAGER'S OFFICE (Corridor -> Unlock & Open IT Manager Door -> Inside) ===
    if (walkMode === 'to-manager') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d2 = t >= 0.25 && t < 2.6 ? 1 : 0; // Double doors open when exiting Main Office
      const d5 = t >= 2.2 && t < 5.0 ? 1 : 0; // IT Manager door swings open!
      emitDoors(0, d2, 0, 0, d5);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.2) {
        const u = smoothstep(0, 1.2, t);
        pos.lerpVectors(walkOriginPosRef.current, P_HW_EXIT_START, u);
        target.lerpVectors(walkOriginTargetRef.current, P_MGR_CORR, u);
      } else if (t < 3.0) {
        const u = smoothstep(1.2, 3.0, t);
        pos.lerpVectors(P_HW_EXIT_START, P_MGR_CORR, u);
        target.lerpVectors(P_MGR_CORR, T_MGR_DOOR, u);
      } else {
        const u = smoothstep(3.0, TO_MGR_DURATION, t);
        pos.lerpVectors(P_MGR_CORR, P_MGR_OVERVIEW, u);
        target.lerpVectors(T_MGR_DOOR, T_MGR_OVERVIEW, u);
      }

      const walkWeight = t > 1.0 && t < 4.8 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.018 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= TO_MGR_DURATION) {
        emitDoors(0, 0, 0, 0, 0);
        onWalkComplete('manager');
      }
      return;
    }

    // === 5. RETURN FROM IT MANAGER'S OFFICE -> MAIN OFFICE ===
    if (walkMode === 'from-manager') {
      walkElapsedRef.current += dt;
      const t = walkElapsedRef.current;

      const d5 = t >= 0.2 && t < 2.4 ? 1 : 0;
      const d2 = t >= 1.6 && t < 4.2 ? 1 : 0;
      emitDoors(0, d2, 0, 0, d5);

      const pos = tmpPosRef.current;
      const target = tmpTargetRef.current;

      if (t < 1.8) {
        const u = smoothstep(0, 1.8, t);
        pos.lerpVectors(walkOriginPosRef.current, P_MGR_CORR, u);
        target.lerpVectors(walkOriginTargetRef.current, T_CORRIDOR, u);
      } else if (t < 3.3) {
        const u = smoothstep(1.8, 3.3, t);
        pos.lerpVectors(P_MGR_CORR, P_INSIDE, u);
        target.lerpVectors(T_CORRIDOR, T_OFFICE_ENTRY, u);
      } else {
        const u = smoothstep(3.3, FROM_MGR_DURATION, t);
        pos.lerpVectors(P_INSIDE, P_OVERVIEW, u);
        target.lerpVectors(T_OFFICE_ENTRY, T_OVERVIEW, u);
      }

      const walkWeight = t > 0.4 && t < 3.5 ? 1 : 0;
      pos.y += Math.sin(t * 7.2) * 0.018 * walkWeight;

      camera.position.copy(pos);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      } else {
        camera.lookAt(target);
      }

      if (t >= FROM_MGR_DURATION) {
        emitDoors(0, 0, 0, 0, 0);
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
    const bounds =
      activeRoom === 'hardware'
        ? HARDWARE_ROOM_BOUNDS
        : activeRoom === 'manager'
          ? MANAGER_ROOM_BOUNDS
          : activeRoom === 'corridor'
            ? CORRIDOR_DOOR_BOUNDS
            : activeRoom === 'hw-corridor'
              ? HW_CORRIDOR_BOUNDS
              : activeRoom === 'mahanama'
                ? MAHANAMA_ROOM_BOUNDS
                : ROOM_BOUNDS;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, bounds.minX, bounds.maxX);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, bounds.minY, bounds.maxY);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, bounds.minZ, bounds.maxZ);

    if (activeRoom === 'hardware') {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, 3.0, 11.0);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 2.55);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, 18.8, 26.8);
    } else if (activeRoom === 'manager') {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -0.6, 2.75);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 2.45);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, 4.45, 7.75);
    } else if (activeRoom === 'corridor') {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, 2.85, 4.8);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.65, 2.4);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, 4.6, 7.8);
    } else if (activeRoom === 'hw-corridor') {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, 2.85, 4.8);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.65, 2.4);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, 11.5, 15.1);
    } else if (activeRoom === 'mahanama') {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -0.6, 2.75);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 2.45);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, 11.65, 14.95);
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

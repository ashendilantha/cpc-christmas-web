export type RoomId = 'main' | 'hardware' | 'manager' | 'corridor' | 'hw-corridor' | 'mahanama';

export type CameraPresetId =
  | 'overview'
  | 'laptop'
  | 'tree'
  | 'radio'
  | 'projector'
  | 'hw-overview'
  | 'hw-head'
  | 'hw-bench'
  | 'hw-back'
  | 'corridor-hub'
  | 'mgr-door'
  | 'mgr-overview'
  | 'hw-corridor-hub'
  | 'mahanama-door'
  | 'mahanama-overview';

export type LightingMode = 'cozy' | 'festive';

export type SnowIntensity = 'off' | 'gentle' | 'blizzard';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  room: RoomId;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  // Main Office Views
  {
    id: 'overview',
    label: 'Overview',
    room: 'main',
    position: [-2.6, 2.25, 3.35],
    target: [0.55, 1.05, -0.85],
  },
  {
    id: 'laptop',
    label: 'Laptop',
    room: 'main',
    position: [-0.92, 1.24, 1.38],
    target: [-0.88, 0.82, 0.38],
  },
  {
    id: 'tree',
    label: 'Christmas Tree',
    room: 'main',
    position: [0.25, 1.38, -0.45],
    target: [0.55, 1.18, -2.4],
  },
  {
    id: 'radio',
    label: 'Radio',
    room: 'main',
    position: [2.92, 1.02, 0.96],
    target: [3.85, 0.84, 1.13],
  },
  {
    id: 'projector',
    label: 'Projector',
    room: 'main',
    position: [-1.75, 1.85, 0.85],
    target: [-1.75, 1.98, 4.1],
  },
  // IT Hardware Side Views (world x: 2.8 -> 11.2, z: 18.6 -> 27.0)
  {
    id: 'hw-overview',
    label: 'Hardware Side',
    room: 'hardware',
    position: [3.85, 1.78, 19.35],
    target: [7.6, 1.12, 22.1],
  },
  {
    id: 'hw-head',
    label: "Head's Desk",
    room: 'hardware',
    position: [7.4, 1.52, 20.55],
    target: [9.85, 1.08, 20.55],
  },
  {
    id: 'hw-bench',
    label: 'Repair Bench',
    room: 'hardware',
    position: [7.2, 1.65, 22.8],
    target: [10.4, 1.05, 24.5],
  },
  {
    id: 'hw-back',
    label: 'Back Tables',
    room: 'hardware',
    position: [7.6, 1.75, 22.35],
    target: [5.35, 1.08, 25.2],
  },
  // Entrance Corridor Hub (between Door 2 and Door 1 — see both IT Manager Door & Hardware Door!)
  {
    id: 'corridor-hub',
    label: 'Corridor',
    room: 'corridor',
    position: [3.95, 1.54, 5.25],
    target: [3.48, 1.32, 7.65],
  },
  // IT Manager Door & 3D PIN Keypad Close-Up (Corridor)
  {
    id: 'mgr-door',
    label: 'IT Manager Keypad',
    room: 'corridor',
    position: [3.62, 1.38, 6.76],
    target: [2.94, 1.33, 6.72],
  },
  // IT Manager's Office View (world x: -0.7 -> 2.9, z: 4.3 -> 7.9)
  {
    id: 'mgr-overview',
    label: 'IT Manager Office',
    room: 'manager',
    position: [2.42, 1.56, 6.62],
    target: [0.55, 0.96, 5.95],
  },
  // Hardware Corridor Hub (z: 11.4 -> 15.2 — see Mr. Mahanama Door + FIRE EXIT Door 3!)
  {
    id: 'hw-corridor-hub',
    label: 'Hardware Corridor',
    room: 'hw-corridor',
    position: [3.95, 1.54, 11.85],
    target: [3.48, 1.32, 14.35],
  },
  // Mr. Mahanama Door & 3D PIN Keypad Close-Up
  {
    id: 'mahanama-door',
    label: 'Mr. Mahanama Keypad',
    room: 'hw-corridor',
    position: [3.62, 1.38, 13.86],
    target: [2.94, 1.33, 13.84],
  },
  // Mr. Mahanama's Office View (world x: -0.7 -> 2.85, z: 11.5 -> 15.1)
  {
    id: 'mahanama-overview',
    label: 'Mr. Mahanama Office',
    room: 'mahanama',
    position: [2.42, 1.56, 13.78],
    target: [0.55, 0.96, 13.1],
  },
];

export const ROOM_BOUNDS = {
  minX: -4.45,
  maxX: 4.45,
  minY: 0.65,
  maxY: 2.75,
  minZ: -3.65,
  maxZ: 3.65,
};

export const HARDWARE_ROOM_BOUNDS = {
  minX: 3.25,
  maxX: 10.75,
  minY: 0.65,
  maxY: 2.75,
  minZ: 19.05,
  maxZ: 26.45,
};

export const MANAGER_ROOM_BOUNDS = {
  minX: -0.35,
  maxX: 2.6,
  minY: 0.65,
  maxY: 2.75,
  minZ: 4.65,
  maxZ: 7.55,
};

export const CORRIDOR_DOOR_BOUNDS = {
  minX: 3.18,
  maxX: 4.75,
  minY: 0.75,
  maxY: 2.55,
  minZ: 4.5,
  maxZ: 7.85,
};

export const HW_CORRIDOR_BOUNDS = {
  minX: 3.2,
  maxX: 4.7,
  minY: 0.75,
  maxY: 2.55,
  minZ: 11.55,
  maxZ: 14.9,
};

export const MAHANAMA_ROOM_BOUNDS = {
  minX: -0.35,
  maxX: 2.58,
  minY: 0.65,
  maxY: 2.75,
  minZ: 11.85,
  maxZ: 14.75,
};

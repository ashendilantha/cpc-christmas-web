export type RoomId = 'main' | 'hardware';

export type CameraPresetId =
  | 'overview'
  | 'laptop'
  | 'tree'
  | 'radio'
  | 'projector'
  | 'hw-overview'
  | 'hw-head'
  | 'hw-bench'
  | 'hw-back';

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

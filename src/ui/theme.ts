/** Warm, bright architectural palette shared by the 2D and 3D views. */
export const palette = {
  canvas: '#fbfaf7',
  panel: '#ffffff',
  border: '#e6e0d6',
  gridMinor: '#efeae2',
  gridMajor: '#e0d8cb',
  wall2d: '#5b524a',
  wallSelected: '#c2673f',
  room: '#f3ece1',
  roomSelected: '#f5dccb',
  dimension: '#3d6b80',
  /** Distances from the selected object to walls. */
  clearance: '#2f8a6b',
  /** Smart alignment guides. */
  guide: '#d63c8c',
  accent: '#c2673f',
  olive: '#7d8450',
  text: '#2e2a26',
  muted: '#8a8178',
  // 3D materials
  plaster: '#f2ebe0',
  floor: '#e7dccb',
  ground: '#e9ebe1',
  wood: '#a87b52',
  glass: '#bcd7dd',
  roof: '#e9e1d4',
} as const;

/** Axis-aligned bounds of a loaded model, in its own units (glTF: y up, +z front). */
export interface Bounds {
  min: [number, number, number];
  max: [number, number, number];
}

/** Target size of a placed object, in metres. */
export interface FitSize {
  width: number;
  depth: number;
  height: number;
}

export interface FitTransform {
  scale: [number, number, number];
  position: [number, number, number];
}

/**
 * Scale and offset that make a model fill an object's box exactly: centred on x and z,
 * standing on the floor (y = 0). Each axis scales on its own, so typed sizes are honoured.
 */
export function fitToBox(bounds: Bounds, size: FitSize): FitTransform {
  const span = (i: 0 | 1 | 2) => Math.max(1e-6, bounds.max[i] - bounds.min[i]);
  const scale: [number, number, number] = [size.width / span(0), size.height / span(1), size.depth / span(2)];
  const position: [number, number, number] = [
    -((bounds.min[0] + bounds.max[0]) / 2) * scale[0],
    -bounds.min[1] * scale[1],
    -((bounds.min[2] + bounds.max[2]) / 2) * scale[2],
  ];
  return { scale, position };
}

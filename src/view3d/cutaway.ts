import { createContext, useContext } from 'react';
import { Plane, Vector3 } from 'three';

/** Walls are cut this high in the cutaway view, like an architect's plan section. */
export const CUT_HEIGHT = 1.2;

/** Keeps everything below CUT_HEIGHT (three.js clips where normal · p + constant < 0). */
export const CUT_PLANES = [new Plane(new Vector3(0, -1, 0), CUT_HEIGHT)];

/** Clipping planes for walls and openings; empty when the full height is shown. */
export const CutPlanes = createContext<Plane[]>([]);

export const useCut = () => useContext(CutPlanes);

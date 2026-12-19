/** Test helper: the spatial system's public pieces under one import (tests may reach across systems; production code reads plain JSON instead). */
export { ensureSpatial, spatial } from '../spatial';
import { mapById as mb } from '../spatial/maps';
export { mb as mapById };
export const isSolidTile = (m: NonNullable<ReturnType<typeof mb>>, x: number, y: number) => m.solid[y * m.width + x] === 1;

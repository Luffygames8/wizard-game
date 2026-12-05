// Asset overrides: map an art key to an image URL (e.g. put files in /public/art/ and list them here)
// and every component that draws that key will show the image instead of the procedural SVG.
// Keys: "scene:<locationId>", "enemy:<enemyId>", "creature:<creatureId>:<stage>", "egg:<creatureId>",
//       "artifact:<artifactId>", "portrait:<race>" (replaces the whole generated portrait), "item:<itemId>".
export const ASSET_OVERRIDES: Record<string, string> = {
  // 'scene:aurelion': './art/aurelion.png',
};
export const override = (key: string) => ASSET_OVERRIDES[key];

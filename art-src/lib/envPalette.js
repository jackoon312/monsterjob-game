// Environment palette for rooms, tiles and props (ART_PLAN.md, Phase 2).
// Kept separate from the creature palette and deliberately more muted, so
// the creatures stay the most saturated thing on screen. Shares the warm
// dark outline with the creatures. At most 32 colours; build.js enforces it,
// and each prop may use at most 8 of them.
const ENV = {
  outline: '#1a1410',

  woodDark: '#4a3424',
  wood: '#6e4e34',
  woodLight: '#93704c',

  dirtDark: '#5a4632',
  dirt: '#74593e',
  dirtLight: '#8a6d4d',

  grassDark: '#4d5e3a',
  grass: '#627448',
  grassLight: '#7d8c58',

  stoneDark: '#4e4b4e',
  stone: '#706b6b',
  stoneLight: '#9a938c',

  metal: '#6c7a86',
  metalLight: '#a3adb5',

  waterDark: '#33506b',
  water: '#4a6f8c',
  waterLight: '#7fa0b5',

  coal: '#2c2826',
  hay: '#b8995a',
  cream: '#e6dcc4',
  brick: '#8f4a3a',
  brickDark: '#6e3a2e',

  // Indoor floorboards: darker than prop wood so props stand out on them
  boardDark: '#4f3a2b',
  board: '#5e4634',
  boardLight: '#6f5440',

  // Fire glow (forge, kiln, oven, lamp) and potions
  ember: '#d9783a',
  emberLight: '#f2b45a',
  potion: '#7d5a9a',

  // Light warm grey: lobby floor tiles, shadows on cream cloth and paper
  tile: '#b9b1a3',

  // Studio carpet and shading on purple fabric
  potionDark: '#5e4475',

  // The UI's gold (the --color-gold of the React panels), for frames
  gold: '#e8a33d'
};

if (Object.keys(ENV).length > 32) throw new Error('Environment palette exceeds 32 colours');

module.exports = { ENV };

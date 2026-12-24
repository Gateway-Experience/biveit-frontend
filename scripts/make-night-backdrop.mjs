#!/usr/bin/env node
// Intentions: the dark theme's backdrops are the light theme's artwork at night -- same pictures, recoloured. The
// daytime SVGs in public/ are the originals; this writes a `-night` copy of each by swapping every colour in them
// for its night counterpart (_NIGHT_COLORS). Run it again after changing any of the daytime art:
//
//   node scripts/make-night-backdrop.mjs
//
// A colour that isn't in the map stops it with an error, so new art can't slip through half recoloured.
// References: `daydream-backdrop` and its `-night` twin in src/styles/index.css.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const _PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

// The pieces that get a night copy. The rabbit has its own, since its white means "pale shape", not "cloud".
const _FILES = [
  'daydream-sky.svg',
  'daydream-sky-left.svg',
  'daydream-meadow-back.svg',
  'daydream-meadow-front.svg',
  'daydream-tree.svg',
  'daydream-grass-left.svg',
  'daydream-grass-right.svg',
];

// Day colour -> night colour. The sky's lilac and peach turn deep indigo (plum towards the horizon, like the
// last light), the sun's warm glow becomes a dim rose, clouds dim to violet-grey, the meadow and tree go dark
// violet, and the stars/sparkles and pink flowers keep shining.
const _NIGHT_COLORS = {
  // sky gradient: top, middle, horizon
  '#E4E2FF': '#0B0A24',
  '#F4EEFF': '#151138',
  '#FFEEE2': '#2A1845',
  // the sun's glow -> moonlight
  '#FFE3C4': '#6B3A72',
  // sparkles -> stars
  '#FFF6EA': '#FFE6D0',
  // clouds and their highlights; white flowers
  '#FFFAFD': '#2B2454',
  '#FFFFFF': '#473A7C',
  // distant meadow
  '#F0DEF7': '#191735',
  '#E3CBF0': '#13112D',
  '#EDE0F4': '#1A1836',
  '#DFC7ED': '#171532',
  '#DABCEC': '#1C1938',
  // grass and leaves
  '#CD8EE8': '#31244D',
  '#AE75CF': '#271D40',
  '#BD7CCE': '#2C2145',
  '#BE99D5': '#2C2346',
  // the tree
  '#9A7EC3': '#241A3D',
  '#AB81C2': '#281D41',
  '#B585C0': '#2B2043',
  '#B691D3': '#2F2349',
  '#C79CD9': '#342752',
  '#D4A0E6': '#392A58',
  '#D8A4D6': '#33284D',
  '#E5B2F3': '#3E2F5D',
  // pink flowers, a touch dimmer
  '#F08FB0': '#E0709A',
  // the projects page's website outlines: orange and mauve lines, kept bright enough to read on the dark page
  '#C08FC9': '#763A72',
  '#FF9A3D': '#FF9A3D',
  '#A57BD6': '#5D98BC',
  '#AE84DB': '#669FC2',
  '#B793DE': '#73A6C5',
  '#B266C7': '#C98ADB',
};

const _RABBIT_NIGHT_COLOR = '#B9C4DE';

// [Pure] The SVG with every colour swapped for its night one; throws on one the map doesn't know.
function _toNight(svg, fileName) {
  return svg.replace(/#[0-9A-Fa-f]{6}\b/g, (color) => {
    const nightColor = _NIGHT_COLORS[color.toUpperCase()];
    if (!nightColor) {
      throw new Error(`${fileName}: no night colour for ${color} -- add it to _NIGHT_COLORS`);
    }
    return nightColor;
  });
}

for (const fileName of _FILES) {
  const nightName = fileName.replace(/\.svg$/, '-night.svg');
  writeFileSync(join(_PUBLIC_DIR, nightName), _toNight(readFileSync(join(_PUBLIC_DIR, fileName), 'utf8'), fileName));
  console.log(`wrote public/${nightName}`);
}
const rabbit = readFileSync(join(_PUBLIC_DIR, 'daydream-rabbit.svg'), 'utf8').replace(/#FFFFFF/gi, _RABBIT_NIGHT_COLOR);
writeFileSync(join(_PUBLIC_DIR, 'daydream-rabbit-night.svg'), rabbit);
console.log('wrote public/daydream-rabbit-night.svg');

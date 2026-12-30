#!/usr/bin/env node
import { ExtractData, Sprite, extractSprites } from './extractSprites';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'fs';
import { dirname, join, relative } from 'path';
import { extractAnimation, readUnitAnimations } from './units';
import { playerKeys, readPlayerPalette } from './playerColours';
import PcxImage from './PcxImage';
import encodePng from './lib/encodePng';
import { findFiles } from './findFiles';
import { toHex } from './IndexedImage';

// Usage: civ3-asset-extractor [--animations] [path to Civ3] [output directory]
const args = process.argv.slice(2),
  animated = args.includes('--animations'),
  [source = '.', output = './assets'] = args.filter(
    (arg) => arg !== '--animations'
  ),
  fail = (message: string): never => {
    console.error(message);
    process.exit(1);
  };

if (!existsSync(source) || !statSync(source).isDirectory()) {
  fail(`No such directory: ${source}`);
}

const extractData: ExtractData = JSON.parse(
    readFileSync(join(__dirname, 'extract-data.json')).toString()
  ),
  // Only the folders the art is in: the game has thousands of other files.
  list = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const path = join(directory, entry.name);

      if (!entry.isDirectory()) {
        return [relative(source, path)];
      }

      return directory !== source ||
        /^(art|civ3ptw|conquests)$/i.test(entry.name)
        ? list(path)
        : [];
    }),
  found = findFiles(list(source), extractData),
  required = found.missing.filter((file) => !extractData.files[file].optional),
  read = (path: string) => readFileSync(join(source, path)),
  write = ({ name, width, height, data }: Sprite) => {
    const path = join(output, `${name}.png`);

    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, encodePng(width, height, data));
  },
  metadata: {
    colours: { keys: string[]; players: string[][] };
    units: { [name: string]: unknown };
  } = {
    colours: {
      keys: playerKeys.map(toHex),
      players: found.palettes.map((path) =>
        readPlayerPalette(PcxImage.fromBytes(read(path))).map(toHex)
      ),
    },
    units: {},
  };

if (required.length > 0) {
  fail(`Missing from ${source}: ${required.join(', ')}.`);
}

found.missing.forEach((file) =>
  console.log(`No ${file}, so skipping its sprites.`)
);

Object.entries(found.sheets).forEach(([file, path]) => {
  const sprites = extractSprites(read(path), extractData.files[file]);

  sprites.forEach(write);
  console.log(`Wrote ${sprites.length} sprites from ${path}.`);
});

Object.entries(found.units).forEach(([unit, ini]) => {
  const animations = Object.entries(
    readUnitAnimations(read(ini).toString('latin1'))
  ).filter(([name]) => animated || name === 'default');

  animations.forEach(([name, file]) => {
    const path = found.animation(unit, file);

    if (path === undefined) {
      console.log(`No ${file} for ${unit}, so skipping its ${name}.`);

      return;
    }

    try {
      const { sprite, ...details } = extractAnimation(
        read(path),
        `units/${unit.replace(/ /g, '-')}/${name}`,
        { still: !animated }
      );

      write(sprite);
      metadata.units[sprite.name] = details;
    } catch (error) {
      // One damaged animation shouldn't stop the other thousand.
      console.log(`Skipping ${path}: ${(error as Error).message}`);
    }
  });
});

console.log(`Wrote ${Object.keys(metadata.units).length} units' animations.`);

mkdirSync(output, { recursive: true });
writeFileSync(
  join(output, 'metadata.json'),
  JSON.stringify(metadata, null, 2) + '\n'
);

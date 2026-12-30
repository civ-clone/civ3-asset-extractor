#!/usr/bin/env node
import { ExtractData, Sprite, extractSprites } from './extractSprites';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'fs';
import { dirname, join, relative, resolve, sep } from 'path';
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
  //  A folder can be a link, so each real one is read once.
  visited = new Set<string>(),
  list = (directory: string): string[] => {
    const real = realpathSync(directory);

    if (visited.has(real)) {
      return [];
    }

    visited.add(real);

    return readdirSync(directory).flatMap((name) => {
      const path = join(directory, name),
        stats = statSync(path, { throwIfNoEntry: false });

      if (!stats?.isDirectory()) {
        return stats ? [relative(source, path)] : [];
      }

      return directory !== source || /^(art|civ3ptw|conquests)$/i.test(name)
        ? list(path)
        : [];
    });
  },
  found = findFiles(list(source), extractData),
  required = found.missing.filter((file) => !extractData.files[file].optional),
  read = (path: string) => readFileSync(join(source, path)),
  root = resolve(output),
  written = new Set<string>(),
  write = ({ name, width, height, data }: Sprite) => {
    const path = resolve(root, `${name}.png`),
      // Two names can be one file where case doesn't count.
      key = path.toLowerCase();

    if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) {
      throw new Error(`${name} is outside the output directory.`);
    }

    if (written.has(key)) {
      throw new Error(`${name} has already been written from another file.`);
    }

    written.add(key);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, encodePng(width, height, data));
  },
  // One damaged file shouldn't stop the other thousand.
  attempt = (path: string, extract: () => void) => {
    try {
      extract();
    } catch (error) {
      console.log(`Skipping ${path}: ${(error as Error).message}`);
    }
  };

if (required.length > 0) {
  fail(`Missing from ${source}: ${required.join(', ')}.`);
}

const metadata: {
  // A palette that can't be read is `null`, to keep the others' numbers.
  colours: { keys: string[]; players: (string[] | null)[] };
  units: { [name: string]: unknown };
} = {
  colours: { keys: playerKeys.map(toHex), players: [] },
  units: {},
};

found.palettes.forEach((path, player) => {
  metadata.colours.players[player] = null;
  attempt(path, () => {
    metadata.colours.players[player] = readPlayerPalette(
      PcxImage.fromBytes(read(path))
    ).map(toHex);
  });
});

found.missing.forEach((file) =>
  console.log(`No ${file}, so skipping its sprites.`)
);

Object.entries(found.sheets).forEach(([file, path]) => {
  const extract = () => {
    const sprites = extractSprites(read(path), extractData.files[file]);

    sprites.forEach(write);
    console.log(`Wrote ${sprites.length} sprites from ${path}.`);
  };

  if (extractData.files[file].optional) {
    attempt(path, extract);

    return;
  }

  try {
    extract();
  } catch (error) {
    fail(`Can't read ${path}: ${(error as Error).message}`);
  }
});

Object.entries(found.units).forEach(([unit, ini]) =>
  attempt(ini, () =>
    Object.entries(readUnitAnimations(read(ini).toString('latin1')))
      .filter(([name]) => animated || name === 'default')
      .forEach(([name, file]) => {
        const path = found.animation(unit, file);

        if (path === undefined) {
          console.log(`No ${file} for ${unit}, so skipping its ${name}.`);

          return;
        }

        attempt(path, () => {
          const { sprite, ...details } = extractAnimation(
            read(path),
            `units/${unit.replace(/ /g, '-')}/${name.replace(/ /g, '-')}`,
            { still: !animated }
          );

          write(sprite);
          metadata.units[sprite.name] = details;
        });
      })
  )
);

console.log(`Wrote ${Object.keys(metadata.units).length} units' animations.`);

mkdirSync(output, { recursive: true });
writeFileSync(
  join(output, 'metadata.json'),
  JSON.stringify(metadata, null, 2) + '\n'
);

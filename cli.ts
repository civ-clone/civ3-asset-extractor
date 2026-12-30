#!/usr/bin/env node
import { ExtractData, Sprite, extractSprites } from './extractSprites';
import { Output, OutputError } from './lib/Output';
import { existsSync, lstatSync, readFileSync, statSync } from 'fs';
import { extractAnimation, readUnitAnimations } from './units';
import { playerKeys, readPlayerPalette } from './playerColours';
import PcxImage from './PcxImage';
import encodePng from './lib/encodePng';
import { findFiles } from './findFiles';
import { join } from 'path';
import { listFiles } from './lib/listFiles';
import { toHex } from './IndexedImage';

// Usage: civ3-asset-extractor [--animations] [path to Civ3] [output directory]
const DEFAULT_OUTPUT = './assets',
  // The largest file this reads from the game is under 1MB.
  MAXIMUM_SIZE = 1 << 26,
  args = process.argv.slice(2),
  animated = args.includes('--animations'),
  [source = '.', output = DEFAULT_OUTPUT] = args.filter(
    (arg) => arg !== '--animations'
  ),
  message = (error: unknown) => (error as Error).message,
  // One damaged file shouldn't stop the other thousand.
  attempt = (path: string, extract: () => void) => {
    try {
      extract();
    } catch (error) {
      if (error instanceof OutputError) {
        throw error;
      }

      console.log(`Skipping ${path}: ${message(error)}`);
    }
  };

const run = () => {
  if (!existsSync(source) || !statSync(source).isDirectory()) {
    throw new Error(`No such directory: ${source}`);
  }

  // One that was asked for can be a link, but not one that came with the game.
  if (
    args.filter((arg) => arg !== '--animations').length < 2 &&
    lstatSync(DEFAULT_OUTPUT, { throwIfNoEntry: false })?.isSymbolicLink()
  ) {
    throw new Error(`${DEFAULT_OUTPUT} is a link: name the output directory.`);
  }

  const extractData: ExtractData = JSON.parse(
      readFileSync(join(__dirname, 'extract-data.json')).toString()
    ),
    found = findFiles(
      listFiles(source, (line) => console.log(line)),
      extractData
    ),
    isRequired = (file: string) => !extractData.files[file].optional,
    required = found.missing.filter(isRequired),
    read = (path: string) => {
      if (statSync(join(source, path)).size > MAXIMUM_SIZE) {
        throw new Error("Too large to be one of the game's.");
      }

      return readFileSync(join(source, path));
    },
    out = new Output(output),
    write = ({ name, width, height, data }: Sprite) =>
      out.write(`${name}.png`, encodePng(width, height, data)),
    metadata: {
      // A palette that can't be read is `null`, to keep the others' numbers.
      colours: { keys: string[]; players: (string[] | null)[] };
      units: { [name: string]: unknown };
    } = {
      colours: { keys: playerKeys.map(toHex), players: [] },
      units: {},
    };

  if (required.length > 0) {
    throw new Error(`Missing from ${source}: ${required.join(', ')}.`);
  }

  // Read before anything is written, as there is no use in going on without.
  const ground = Object.entries(found.sheets)
    .filter(([file]) => isRequired(file))
    .map(([file, path]) => {
      try {
        return {
          path,
          sprites: extractSprites(read(path), extractData.files[file]),
        };
      } catch (error) {
        throw new Error(`Can't read ${path}: ${message(error)}`);
      }
    });

  found.palettes.forEach((path, player) => {
    metadata.colours.players[player] = null;

    if (path === undefined) {
      console.log(`No colours for player ${player}.`);

      return;
    }

    attempt(path, () => {
      metadata.colours.players[player] = readPlayerPalette(
        PcxImage.fromBytes(read(path))
      ).map(toHex);
    });
  });

  found.missing.forEach((file) =>
    console.log(`No ${file}, so skipping its sprites.`)
  );

  const writeAll = (path: string, sprites: Sprite[]) => {
    sprites.forEach(write);
    console.log(`Wrote ${sprites.length} sprites from ${path}.`);
  };

  ground.forEach(({ path, sprites }) => writeAll(path, sprites));

  Object.entries(found.sheets)
    .filter(([file]) => !isRequired(file))
    .forEach(([file, path]) =>
      attempt(path, () =>
        writeAll(path, extractSprites(read(path), extractData.files[file]))
      )
    );

  Object.entries(found.units).forEach(([unit, ini]) =>
    attempt(ini, () => {
      const animations = Object.entries(
        readUnitAnimations(read(ini).toString('latin1'))
      ).filter(([name]) => animated || name === 'default');

      if (animations.length === 0) {
        throw new Error('It names no animation to use.');
      }

      animations.forEach(([name, file]) => {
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
      });
    })
  );

  console.log(`Wrote ${Object.keys(metadata.units).length} units' animations.`);
  out.write('metadata.json', JSON.stringify(metadata, null, 2) + '\n');
};

try {
  run();
} catch (error) {
  console.error(message(error));
  process.exitCode = 1;
}

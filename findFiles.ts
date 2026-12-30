import { ExtractData } from './extractSprites';
import { isSafeName } from './lib/safeName';

// Conquests and Play the World add to the game's own folders, and a file of
//  theirs replaces one of the same name. Newest first.
export const editions = ['conquests/', 'civ3ptw/', ''];

const normalise = (path: string) => path.replace(/\\/g, '/').toLowerCase();

export type FoundFiles = {
  // The path as given, by the path in `extract-data.json`.
  sheets: { [file: string]: string };
  missing: string[];
  // Each player's palette, in order, or `undefined` for one that isn't there.
  palettes: (string | undefined)[];
  // Each unit's `.INI`, by its folder's name.
  units: { [name: string]: string };
  // Finds the file a unit's `.INI` names, whatever the case of its name. It can
  //  be in another unit's folder (`..\\Worker\\run.flc`), and an expansion's
  //  `.INI` can name one that only the original game has.
  animation: (unit: string, name: string) => string | undefined;
};

// Sorts out which of `paths` to read, from a listing of the game's folder: the
//  command line's, or a browser's `webkitRelativePath`s. They can start with
//  any folder, as long as it is the same one.
export const findFiles = (paths: string[], data: ExtractData): FoundFiles => {
  const normalised = new Map(paths.map((path) => [normalise(path), path])),
    // The expansions beside each folder's `Art`.
    expansions = new Map<string, Set<string>>();

  [...normalised.keys()].forEach((key) => {
    const [, folder, edition] =
      key.match(/^(.*\/)?(conquests|civ3ptw)\/art\//) ?? [];

    if (edition !== undefined) {
      expansions.set(
        folder ?? '',
        (expansions.get(folder ?? '') ?? new Set()).add(edition)
      );
    }
  });

  const // The game's folder is the one that holds the ground's first sheet. A copy
    //  deeper down is a backup or a scenario's, and of two games side by side
    //  the one with more expansions is taken.
    root = [...normalised.keys()]
      .filter((path) => /(^|\/)art\/terrain\/xtgc\.pcx$/.test(path))
      .map((path) => path.slice(0, -'art/terrain/xtgc.pcx'.length))
      .map((path) => ({
        path,
        depth: path.split('/').length,
        expansions: expansions.get(path)?.size ?? 0,
      }))
      .sort(
        (a, b) => a.depth - b.depth || b.expansions - a.expansions
      )[0]?.path,
    sheets: { [file: string]: string } = {},
    missing: string[] = [],
    palettes: (string | undefined)[] = [],
    // Without a prototype, as a folder can have any name.
    units: { [name: string]: string } = Object.create(null),
    newest = (file: string) => {
      const edition = editions.find((edition) =>
        normalised.has(root + edition + normalise(file))
      );

      return edition === undefined
        ? undefined
        : normalised.get(root + edition + normalise(file));
    };

  if (root === undefined) {
    return {
      sheets,
      missing: Object.keys(data.files),
      palettes,
      units,
      animation: () => undefined,
    };
  }

  Object.keys(data.files).forEach((file) => {
    const path = newest(file);

    if (path === undefined) {
      missing.push(file);
    } else {
      sheets[file] = path;
    }
  });

  for (let player = 0; player < 100; player++) {
    const path = newest(
      `Art/Units/Palettes/ntp${String(player).padStart(2, '0')}.pcx`
    );

    if (path !== undefined) {
      while (palettes.length < player) {
        palettes.push(undefined);
      }

      palettes.push(path);
    }
  }

  editions.forEach((edition) => {
    const folder = `${root}${edition}art/units/`;

    [...normalised].forEach(([key, path]) => {
      const [unit, file, ...rest] = key.startsWith(folder)
        ? key.slice(folder.length).split('/')
        : [];

      // A folder can hold a spare `.INI` as well as the unit's own.
      if (file === `${unit}.ini` && rest.length === 0 && isSafeName(unit)) {
        units[unit] ??= path;
      }
    });
  });

  return {
    sheets,
    missing,
    palettes,
    units,
    animation: (unit, name) => {
      const folders: string[] = [];

      `Art/Units/${unit}/${name}`
        .replace(/\\/g, '/')
        .split('/')
        .forEach((part) => {
          if (part === '..') {
            folders.pop();
          } else if (part !== '.' && part !== '') {
            folders.push(part);
          }
        });

      return newest(folders.join('/'));
    },
  };
};

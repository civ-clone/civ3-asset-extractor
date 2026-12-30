import { IndexedImage } from './IndexedImage';
import PcxImage from './PcxImage';
import { playerColour } from './playerColours';

export type Neighbour = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

// How a block of cells is named: one name each, with `null` to skip a cell, or
//  by a rule.
export type CellNames =
  | (string | null)[]
  // `0`, `1` and so on: `count` of them, or as many as fit.
  | { scheme: 'numbers'; count?: number }
  // Which of three terrains is at the north, west, east and south corners.
  | { scheme: 'corners'; terrains: [string, string, string] }
  // Which neighbours match. The first in the list adds 1 to the cell's number,
  //  the next 2, then 4 and so on.
  | { scheme: 'neighbours'; bits: Neighbour[] };

// A block of equally-sized cells, read left to right then top to bottom.
export type GridDefinition = {
  path: string;
  x?: number;
  y?: number;
  width: number;
  height: number;
  columns: number;
  stepX?: number;
  stepY?: number;
  names: CellNames;
  // Cut this block only from a sheet of this size, for a file whose layout
  //  differs between editions.
  sheet?: [width: number, height: number];
};

export type FileDefinition = {
  // Without it, the rest are still extracted.
  optional?: boolean;
  // The palette entries that aren't drawn: the last two unless given.
  transparent?: number[];
  // Whether the first 64 palette entries are the player's colours.
  playerColours?: boolean;
  grids: GridDefinition[];
};

export type ExtractData = {
  // By path from the game's folder, or from an edition's.
  files: { [path: string]: FileDefinition };
};

export type Sprite = {
  name: string;
  width: number;
  height: number;
  // RGBA, ready for `new ImageData(data, width, height)`.
  data: Uint8ClampedArray;
};

const clockwise: Neighbour[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

// `ne-sw`, clockwise from north, or `isolated`.
export const neighboursName = (neighbours: Neighbour[]): string =>
  clockwise.filter((neighbour) => neighbours.includes(neighbour)).join('-') ||
  'isolated';

const step = (grid: GridDefinition) => ({
  x: grid.stepX ?? grid.width,
  y: grid.stepY ?? grid.height,
});

export const cellNames = (
  grid: GridDefinition,
  sheetHeight: number
): (string | null)[] => {
  const { names } = grid;

  if (Array.isArray(names)) {
    return names;
  }

  if (names.scheme === 'corners') {
    // The north corner changes fastest, so the digits are reversed.
    return Array.from({ length: 81 }, (_, cell) =>
      cell.toString(3).padStart(4, '0').split('').reverse().join('')
    );
  }

  if (names.scheme === 'neighbours') {
    return Array.from({ length: 1 << names.bits.length }, (_, cell) =>
      neighboursName(names.bits.filter((_, bit) => cell & (1 << bit)))
    );
  }

  const rows = Math.max(
    0,
    Math.floor((sheetHeight - (grid.y ?? 0) - grid.height) / step(grid).y) + 1
  );

  return Array.from({ length: names.count ?? rows * grid.columns }, (_, cell) =>
    String(cell)
  );
};

export const extractGrid = (
  image: IndexedImage,
  grid: GridDefinition,
  {
    transparent = [254, 255],
    playerColours = false,
  }: Omit<FileDefinition, 'grids'> = {}
): Sprite[] => {
  const names = cellNames(grid, image.height()),
    { x: stepX, y: stepY } = step(grid),
    { x: left = 0, y: top = 0 } = grid,
    rows = Math.ceil(names.length / grid.columns),
    columns = Math.min(grid.columns, names.length);

  // A sheet that isn't laid out as expected is refused, not cut up wrongly.
  if (
    names.length === 0 ||
    left + (columns - 1) * stepX + grid.width > image.width() ||
    top + (rows - 1) * stepY + grid.height > image.height()
  ) {
    throw new TypeError(
      `The ${
        grid.path
      } cells don't fit a ${image.width()}×${image.height()} sheet.`
    );
  }

  return names.flatMap((name, cell) => {
    if (name === null) {
      return [];
    }

    const originX = left + (cell % grid.columns) * stepX,
      originY = top + Math.floor(cell / grid.columns) * stepY,
      data = new Uint8ClampedArray(grid.width * grid.height * 4);

    let empty = true;

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const index = image.index(originX + x, originY + y);

        if (transparent.includes(index)) {
          continue;
        }

        empty = false;
        data.set(
          [
            ...(playerColours
              ? playerColour(image, index)
              : image.colour(index)),
            255,
          ],
          (y * grid.width + x) * 4
        );
      }
    }

    // Sheets with room to spare have empty cells, which aren't sprites.
    return empty
      ? []
      : [
          {
            name: grid.path + name,
            width: grid.width,
            height: grid.height,
            data,
          },
        ];
  });
};

export const extractSprites = (
  bytes: Uint8Array,
  definition: FileDefinition
): Sprite[] => {
  const image = PcxImage.fromBytes(bytes),
    grids = definition.grids.filter(
      ({ sheet }) =>
        !sheet || (sheet[0] === image.width() && sheet[1] === image.height())
    );

  if (grids.length === 0) {
    throw new TypeError(
      `No known layout for a ${image.width()}×${image.height()} sheet.`
    );
  }

  return grids.flatMap((grid) => extractGrid(image, grid, definition));
};

export default extractSprites;

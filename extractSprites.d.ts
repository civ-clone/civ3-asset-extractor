import { IndexedImage } from './IndexedImage';
export type Neighbour = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
export type CellNames =
  | (string | null)[]
  | {
      scheme: 'numbers';
      count?: number;
    }
  | {
      scheme: 'corners';
      terrains: [string, string, string];
    }
  | {
      scheme: 'neighbours';
      bits: Neighbour[];
    };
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
  sheet?: [width: number, height: number];
};
export type FileDefinition = {
  optional?: boolean;
  transparent?: number[];
  playerColours?: boolean;
  grids: GridDefinition[];
};
export type ExtractData = {
  files: {
    [path: string]: FileDefinition;
  };
};
export type Sprite = {
  name: string;
  width: number;
  height: number;
  data: Uint8ClampedArray;
};
export declare const neighboursName: (neighbours: Neighbour[]) => string;
export declare const cellNames: (
  grid: GridDefinition,
  sheetHeight: number
) => (string | null)[];
export declare const extractGrid: (
  image: IndexedImage,
  grid: GridDefinition,
  { transparent, playerColours }?: Omit<FileDefinition, 'grids'>
) => Sprite[];
export declare const extractSprites: (
  bytes: Uint8Array,
  definition: FileDefinition
) => Sprite[];
export default extractSprites;

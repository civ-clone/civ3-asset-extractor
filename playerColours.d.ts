import { Colour, IndexedImage } from './IndexedImage';
export declare const PLAYER_ENTRIES = 64;
export declare const playerKeys: Colour[];
export declare const playerColour: (
  image: IndexedImage,
  index: number
) => Colour;
export declare const readPlayerPalette: (image: IndexedImage) => Colour[];

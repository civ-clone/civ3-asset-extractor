export type Colour = [r: number, g: number, b: number];
export interface IndexedImage {
  colour(index: number): Colour;
  height(): number;
  index(x: number, y: number): number;
  width(): number;
}
export declare const toPalette: (bytes: Uint8Array) => Colour[];
export declare const toHex: (colour: Colour) => string;

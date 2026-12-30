import { Colour, IndexedImage } from './IndexedImage';
export declare class PcxImage implements IndexedImage {
  #private;
  constructor(
    width: number,
    height: number,
    palette: Colour[],
    pixels: Uint8Array
  );
  static fromBytes(bytes: Uint8Array): PcxImage;
  colour(index: number): Colour;
  height(): number;
  index(x: number, y: number): number;
  width(): number;
}
export default PcxImage;

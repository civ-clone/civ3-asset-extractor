import { Colour, IndexedImage } from './IndexedImage';
export declare class FlcFrame implements IndexedImage {
  #private;
  constructor(
    width: number,
    height: number,
    palette: Colour[],
    pixels: Uint8Array
  );
  colour(index: number): Colour;
  height(): number;
  index(x: number, y: number): number;
  palette(): Colour[];
  width(): number;
}
export declare class FlcAnimation {
  #private;
  constructor(
    width: number,
    height: number,
    frames: FlcFrame[][],
    offset: {
      x: number;
      y: number;
    },
    canvas: {
      width: number;
      height: number;
    },
    duration: number
  );
  static fromBytes(bytes: Uint8Array): FlcAnimation;
  canvas(): {
    width: number;
    height: number;
  };
  directions(): number;
  duration(): number;
  frame(direction: number, frame: number): FlcFrame;
  framesPerDirection(): number;
  height(): number;
  offset(): {
    x: number;
    y: number;
  };
  width(): number;
}
export default FlcAnimation;

export type Colour = [r: number, g: number, b: number];

// Civ3 marks transparency, players' colours and shadows by palette index, so
//  this keeps the indices rather than decoding straight to RGB.
export interface IndexedImage {
  colour(index: number): Colour;
  height(): number;
  index(x: number, y: number): number;
  width(): number;
}

export const toPalette = (bytes: Uint8Array): Colour[] =>
  Array.from({ length: bytes.length / 3 }, (_, i) => [
    bytes[i * 3],
    bytes[i * 3 + 1],
    bytes[i * 3 + 2],
  ]);

export const toHex = (colour: Colour): string =>
  '#' + colour.map((value) => value.toString(16).padStart(2, '0')).join('');

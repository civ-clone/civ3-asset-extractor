// Made-up PCX and FLC files, so that no test needs one of Civ3's.
export type Rgb = [number, number, number];

export const palette = (changes: { [index: number]: Rgb } = {}): Rgb[] =>
  Array.from(
    { length: 256 },
    (_, i): Rgb => changes[i] ?? [i, 255 - i, (i * 7) % 256]
  );

const uint16 = (value: number) => [value & 0xff, (value >> 8) & 0xff],
  uint32 = (value: number) => [
    ...uint16(value & 0xffff),
    ...uint16(Math.floor(value / 0x10000)),
  ];

export const pcx = (
  width: number,
  height: number,
  pixel: (x: number, y: number) => number,
  {
    colours = palette(),
    padding = 0,
  }: { colours?: Rgb[]; padding?: number } = {}
): Uint8Array => {
  const header = new Array(128).fill(0),
    body: number[] = [];

  header.splice(0, 4, 10, 5, 1, 8);
  header.splice(8, 4, ...uint16(width - 1), ...uint16(height - 1));
  header[65] = 1;
  header.splice(66, 2, ...uint16(width + padding));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width + padding; x++) {
      const value = x < width ? pixel(x, y) : 0;

      body.push(...(value >= 0xc0 ? [0xc1, value] : [value]));
    }
  }

  return Uint8Array.from([...header, ...body, 12, ...colours.flat()]);
};

export const chunk = (
  type: number,
  data: number[],
  size = data.length + 6
): number[] => [...uint32(size), ...uint16(type), ...data];

export const paletteChunk = (colours = palette(), size?: number): number[] =>
  chunk(4, [...uint16(1), 0, 0, ...colours.flat()], size);

// Each line as one run of literal pixels.
export const runs = (width: number, pixels: number[]): number[] => {
  const data: number[] = [];

  for (let at = 0; at < pixels.length; at += width) {
    data.push(1, 256 - width, ...pixels.slice(at, at + width));
  }

  return chunk(15, data);
};

export const flc = (
  width: number,
  height: number,
  frames: number[][][],
  {
    directions = 1,
    perDirection = frames.length / directions - 1,
    offset = [0, 0],
    duration = 1000,
  }: {
    directions?: number;
    perDirection?: number;
    offset?: [number, number];
    duration?: number;
  } = {}
): Uint8Array => {
  const header = new Array(128).fill(0);

  header.splice(4, 2, ...uint16(0xaf12));
  header.splice(6, 2, ...uint16(directions * perDirection));
  header.splice(8, 4, ...uint16(width), ...uint16(height));
  header.splice(12, 2, ...uint16(8));
  header.splice(96, 4, ...uint16(directions), ...uint16(perDirection));
  header.splice(100, 4, ...uint16(offset[0]), ...uint16(offset[1]));
  header.splice(104, 4, ...uint16(240), ...uint16(240));
  header.splice(108, 4, ...uint32(duration));

  return Uint8Array.from([
    ...header,
    ...frames.flatMap((chunks) => {
      const data = chunks.flat();

      return [
        ...uint32(data.length + 16),
        ...uint16(0xf1fa),
        ...uint16(chunks.length),
        ...new Array(8).fill(0),
        ...data,
      ];
    }),
  ]);
};

export const pixelAt = (
  { width, data }: { width: number; data: Uint8ClampedArray },
  x: number,
  y: number
): number[] =>
  Array.from(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4));

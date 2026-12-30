import { Colour, IndexedImage, toPalette } from './IndexedImage';
import Reader from './lib/Reader';

const HEADER = 128,
  // The palette is the last 768 bytes, after this marker.
  PALETTE = 768,
  PALETTE_MARKER = 0x0c;

// A 256-colour PCX, as every one of Civ3's sheets is.
export class PcxImage implements IndexedImage {
  #height: number;
  #palette: Colour[];
  #pixels: Uint8Array;
  #width: number;

  constructor(
    width: number,
    height: number,
    palette: Colour[],
    pixels: Uint8Array
  ) {
    this.#width = width;
    this.#height = height;
    this.#palette = palette;
    this.#pixels = pixels;
  }

  static fromBytes(bytes: Uint8Array): PcxImage {
    if (bytes[0] !== 0x0a) {
      throw new TypeError('Not a PCX file.');
    }

    const reader = new Reader(bytes, 'PCX'),
      paletteStart = bytes.length - PALETTE;

    reader.need(HEADER);

    const encoding = bytes[2],
      bitsPerPixel = bytes[3],
      planes = bytes[65],
      bytesPerLine = reader.uint16(66),
      width = reader.uint16(8) - reader.uint16(4) + 1,
      height = reader.uint16(10) - reader.uint16(6) + 1;

    if (encoding !== 1 || bitsPerPixel !== 8 || planes !== 1) {
      throw new TypeError(
        `Expected a run-length encoded 256-colour PCX, not encoding ${encoding} with ${planes} planes of ${bitsPerPixel} bits.`
      );
    }

    if (width < 1 || height < 1 || bytesPerLine < width) {
      throw new TypeError('Corrupt PCX header.');
    }

    if (
      paletteStart - 1 < HEADER ||
      bytes[paletteStart - 1] !== PALETTE_MARKER
    ) {
      throw new TypeError('Truncated PCX file: no 256-colour palette.');
    }

    const total = bytesPerLine * height;

    // Two bytes make 63 pixels at most, so a header that claims more is refused
    //  before any room is made for it.
    if (total > Math.ceil((paletteStart - 1 - HEADER) / 2) * 63) {
      throw new TypeError('Truncated PCX file.');
    }

    const pixels = new Uint8Array(width * height);

    // A line can be padded, and a run can go on into the next line, so this
    //  counts along the padded lines and keeps only what is inside the image.
    for (let offset = HEADER, position = 0; position < total; ) {
      let value = bytes[offset++],
        run = 1;

      if (value >= 0xc0) {
        run = value & 0x3f;
        value = bytes[offset++];
      }

      if (offset > paletteStart - 1) {
        throw new TypeError('Truncated PCX file.');
      }

      for (; run > 0 && position < total; run--, position++) {
        const x = position % bytesPerLine;

        if (x < width) {
          pixels[Math.floor(position / bytesPerLine) * width + x] = value;
        }
      }
    }

    return new PcxImage(
      width,
      height,
      toPalette(bytes.subarray(paletteStart)),
      pixels
    );
  }

  colour(index: number): Colour {
    return this.#palette[index];
  }

  height(): number {
    return this.#height;
  }

  index(x: number, y: number): number {
    return this.#pixels[y * this.#width + x];
  }

  width(): number {
    return this.#width;
  }
}

export default PcxImage;

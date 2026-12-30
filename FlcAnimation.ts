import { Colour, IndexedImage, toPalette } from './IndexedImage';
import Reader from './lib/Reader';

const HEADER = 128,
  FLC = 0xaf12,
  FRAME = 0xf1fa,
  // The kinds of chunk in a frame.
  PALETTE = 4,
  DELTA = 7,
  BLACK = 13,
  RUNS = 15,
  LITERAL = 16,
  // The game's largest animation has 14 million pixels in all its frames. This
  //  keeps a damaged file from asking for gigabytes.
  MAXIMUM_PIXELS = 1 << 26,
  // It has 168 frames at most, and no more than two chunks in each.
  MAXIMUM_FRAMES = 4096,
  MAXIMUM_CHUNKS = 64;

export class FlcFrame implements IndexedImage {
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

  colour(index: number): Colour {
    return this.#palette[index];
  }

  height(): number {
    return this.#height;
  }

  index(x: number, y: number): number {
    return this.#pixels[y * this.#width + x];
  }

  // The same array for every frame until the palette changes.
  palette(): Colour[] {
    return this.#palette;
  }

  width(): number {
    return this.#width;
  }
}

// An Autodesk FLC with the extra header Civ3 gives its units' animations: one
//  run of frames for each direction, cropped from a larger canvas.
export class FlcAnimation {
  #canvas: { width: number; height: number };
  #duration: number;
  #frames: FlcFrame[][];
  #height: number;
  #offset: { x: number; y: number };
  #width: number;

  constructor(
    width: number,
    height: number,
    frames: FlcFrame[][],
    offset: { x: number; y: number },
    canvas: { width: number; height: number },
    duration: number
  ) {
    this.#width = width;
    this.#height = height;
    this.#frames = frames;
    this.#offset = offset;
    this.#canvas = canvas;
    this.#duration = duration;
  }

  static fromBytes(bytes: Uint8Array): FlcAnimation {
    const reader = new Reader(bytes, 'FLC');

    reader.need(HEADER);

    if (reader.uint16(4) !== FLC || reader.uint16(12) !== 8) {
      throw new TypeError('Not a 256-colour FLC file.');
    }

    const width = reader.uint16(8),
      height = reader.uint16(10),
      directions = reader.uint16(96),
      framesPerDirection = reader.uint16(98),
      // Every direction ends with one more frame, which leads back to its first.
      wanted = directions * (framesPerDirection + 1),
      decoded: FlcFrame[] = [];

    if (width < 1 || height < 1 || directions < 1 || framesPerDirection < 1) {
      throw new TypeError("An FLC without Civ3's header.");
    }

    if (wanted > MAXIMUM_FRAMES || width * height * wanted > MAXIMUM_PIXELS) {
      throw new TypeError(
        `An FLC of ${wanted} ${width}×${height} frames is too large.`
      );
    }

    const pixels = new Uint8Array(width * height);

    let palette: Colour[] = Array.from({ length: 256 }, () => [0, 0, 0]);

    for (let offset = HEADER; decoded.length < wanted; ) {
      const size = reader.uint32(offset);

      if (size < 6) {
        throw new TypeError('Corrupt FLC file.');
      }

      reader.need(offset + size);

      // Other chunks, such as the preview image, sit between the frames.
      if (reader.uint16(offset + 4) === FRAME) {
        const chunks = reader.uint16(offset + 6),
          end = offset + size;

        if (chunks > MAXIMUM_CHUNKS) {
          throw new TypeError('Corrupt FLC frame.');
        }

        for (let i = 0, start = offset + 16; i < chunks; i++) {
          const type = reader.uint16(start + 4),
            // Most of Civ3's files have rubbish for a palette's size, so it is
            //  worked out from what the palette holds.
            chunkSize =
              type === PALETTE
                ? FlcAnimation.#paletteSize(reader, start)
                : reader.uint32(start);

          if (chunkSize < 6 || start + chunkSize > end) {
            throw new TypeError('Corrupt FLC frame.');
          }

          palette = FlcAnimation.#chunk(
            type,
            bytes.subarray(start + 6, start + chunkSize),
            { width, height, pixels, palette }
          );
          start += chunkSize;
        }

        decoded.push(new FlcFrame(width, height, palette, pixels.slice()));
      }

      offset += size;
    }

    return new FlcAnimation(
      width,
      height,
      Array.from({ length: directions }, (_, direction) =>
        decoded.slice(
          direction * (framesPerDirection + 1),
          direction * (framesPerDirection + 1) + framesPerDirection
        )
      ),
      { x: reader.uint16(100), y: reader.uint16(102) },
      { width: reader.uint16(104), height: reader.uint16(106) },
      reader.uint32(108)
    );
  }

  static #paletteSize(reader: Reader, start: number): number {
    let size = 8;

    for (let packets = reader.uint16(start + 6); packets > 0; packets--) {
      size += 2 + (reader.uint8(start + size + 1) || 256) * 3;
    }

    return size;
  }

  // Applies one chunk to `pixels`, and returns the palette from then on.
  static #chunk(
    type: number,
    data: Uint8Array,
    {
      width,
      height,
      pixels,
      palette,
    }: {
      width: number;
      height: number;
      pixels: Uint8Array;
      palette: Colour[];
    }
  ): Colour[] {
    const reader = new Reader(data, 'FLC'),
      // A run past the end of its line would spill into the next.
      check = (x: number, y: number) => {
        if (x > width || y >= height) {
          throw new TypeError('Corrupt FLC image data.');
        }
      };

    let offset = 0;

    if (type === PALETTE) {
      const packets = reader.uint16(0);

      if (packets === 0) {
        return palette;
      }

      const next = palette.slice();

      offset = 2;

      for (let i = 0, entry = 0; i < packets; i++) {
        entry += reader.uint8(offset);

        const count = reader.uint8(offset + 1) || 256;

        if (entry + count > 256) {
          throw new TypeError('Corrupt FLC palette.');
        }

        next.splice(
          entry,
          count,
          ...toPalette(reader.bytes(offset + 2, count * 3))
        );
        entry += count;
        offset += 2 + count * 3;
      }

      return next;
    }

    if (type === BLACK) {
      pixels.fill(0);
    }

    if (type === LITERAL) {
      pixels.set(reader.bytes(0, width * height));
    }

    if (type === RUNS) {
      for (let y = 0; y < height; y++) {
        // The count of packets, which can overflow, so isn't used.
        offset++;

        for (let x = 0; x < width; ) {
          const count = (reader.uint8(offset++) << 24) >> 24,
            length = Math.abs(count);

          if (count === 0) {
            throw new TypeError('Corrupt FLC image data.');
          }

          check(x + length, y);

          if (count > 0) {
            pixels.fill(
              reader.uint8(offset++),
              y * width + x,
              y * width + x + length
            );
          } else {
            pixels.set(reader.bytes(offset, length), y * width + x);
            offset += length;
          }

          x += length;
        }
      }
    }

    if (type === DELTA) {
      let lines = reader.uint16(0),
        y = 0;

      offset = 2;

      while (lines > 0) {
        const word = reader.uint16(offset);

        offset += 2;

        if (word >= 0xc000) {
          y += 0x10000 - word;

          continue;
        }

        check(0, y);

        // Only the last pixel of a line whose width is odd.
        if (word >= 0x8000) {
          pixels[y * width + width - 1] = word & 0xff;

          continue;
        }

        for (let i = 0, x = 0; i < word; i++) {
          x += reader.uint8(offset);

          const count = (reader.uint8(offset + 1) << 24) >> 24,
            length = Math.abs(count) * 2;

          offset += 2;
          check(x + length, y);

          if (count >= 0) {
            pixels.set(reader.bytes(offset, length), y * width + x);
            offset += length;
          } else {
            const pair = reader.bytes(offset, 2);

            for (let j = 0; j < length; j++) {
              pixels[y * width + x + j] = pair[j & 1];
            }

            offset += 2;
          }

          x += length;
        }

        y++;
        lines--;
      }
    }

    return palette;
  }

  // The size of the canvas the frames were cropped from.
  canvas(): { width: number; height: number } {
    return { ...this.#canvas };
  }

  directions(): number {
    return this.#frames.length;
  }

  // How long one direction's frames last, in milliseconds.
  duration(): number {
    return this.#duration;
  }

  frame(direction: number, frame: number): FlcFrame {
    return this.#frames[direction][frame];
  }

  framesPerDirection(): number {
    return this.#frames[0].length;
  }

  height(): number {
    return this.#height;
  }

  // Where the frames' top left corner sits on the canvas.
  offset(): { x: number; y: number } {
    return { ...this.#offset };
  }

  width(): number {
    return this.#width;
  }
}

export default FlcAnimation;

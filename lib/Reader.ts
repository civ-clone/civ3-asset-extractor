// Reads little-endian numbers, and fails on a half-copied file rather than
//  carrying on with `undefined`.
export class Reader {
  #bytes: Uint8Array;
  #kind: string;

  constructor(bytes: Uint8Array, kind: string) {
    this.#bytes = bytes;
    this.#kind = kind;
  }

  need(end: number): void {
    if (end > this.#bytes.length) {
      throw new TypeError(`Truncated ${this.#kind} file.`);
    }
  }

  uint8(offset: number): number {
    this.need(offset + 1);

    return this.#bytes[offset];
  }

  uint16(offset: number): number {
    this.need(offset + 2);

    return this.#bytes[offset] | (this.#bytes[offset + 1] << 8);
  }

  uint32(offset: number): number {
    return this.uint16(offset) + this.uint16(offset + 2) * 0x10000;
  }

  bytes(offset: number, length: number): Uint8Array {
    this.need(offset + length);

    return this.#bytes.subarray(offset, offset + length);
  }
}

export default Reader;

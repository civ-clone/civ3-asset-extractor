import {
  existsSync,
  lstatSync,
  mkdirSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { join, resolve } from 'path';
import { isSafeName } from './safeName';

// The output itself can't be written, so there is no use in going on.
export class OutputError extends Error {}

// Writes files inside one directory, whatever is there already. The game's
//  folder can hold the output, so what is in it is no more trusted than the
//  rest: links in it aren't followed out.
export class Output {
  #ready = new Set<string>();
  #root: string;
  #written = new Set<string>();

  constructor(root: string) {
    this.#root = resolve(root);
  }

  // `name` is a path from the directory, with `/` between its parts.
  write(name: string, data: Uint8Array | string): void {
    const parts = name.split('/'),
      // Two names can be one file, where case and accents are compared loosely.
      key = name.normalize('NFKC').toUpperCase().toLowerCase();

    if (!parts.every(isSafeName)) {
      throw new Error(`${name} can't be used as a file's name.`);
    }

    if (this.#written.has(key)) {
      throw new Error(`${name} has already been written from another file.`);
    }

    this.#written.add(key);

    try {
      this.#makeDirectories(parts.slice(0, -1));

      const path = join(this.#root, ...parts);

      // Replaced rather than written over, which would follow a link.
      if (lstatSync(path, { throwIfNoEntry: false })) {
        unlinkSync(path);
      }

      writeFileSync(path, data, { flag: 'wx' });
    } catch (error) {
      throw new OutputError(
        `Can't write ${name} to ${this.#root}: ${(error as Error).message}`
      );
    }
  }

  #makeDirectories(parts: string[]): void {
    if (!existsSync(this.#root)) {
      mkdirSync(this.#root, { recursive: true });
    }

    parts.reduce((parent, part) => {
      const path = join(parent, part);

      if (!this.#ready.has(path)) {
        const stats = lstatSync(path, { throwIfNoEntry: false });

        if (stats?.isSymbolicLink()) {
          throw new Error(`${path} is a link.`);
        }

        if (!stats) {
          mkdirSync(path);
        }

        this.#ready.add(path);
      }

      return path;
    }, this.#root);
  }
}

export default Output;

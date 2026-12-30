import { extractSprites } from '../extractSprites';
import { extractAnimation, readUnitAnimations } from '../units';
import { readFileSync, readdirSync } from 'fs';
import { expect } from 'chai';
import { extractData } from './lib/extractData';
import { findFiles } from '../findFiles';
import { join } from 'path';

// Against a real copy, which only someone who has one can run.
const root = process.env.CIV3_PATH,
  data = extractData;

(root ? describe : describe.skip)('a real copy', function (): void {
  this.timeout(60000);

  const list = (directory: string): string[] =>
      readdirSync(join(root!, directory), { withFileTypes: true }).flatMap(
        (entry) =>
          entry.isDirectory()
            ? list(join(directory, entry.name))
            : [join(directory, entry.name)]
      ),
    read = (path: string) => readFileSync(join(root!, path));

  it('has every sheet laid out as expected', (): void => {
    const { sheets, missing, palettes } = findFiles(list('.'), data);

    expect(missing).to.deep.equal([]);
    expect(palettes).to.have.length(32);

    Object.entries(sheets).forEach(([file, path]) => {
      const sprites = extractSprites(read(path), data.files[file]);

      expect(sprites.length, file).to.be.greaterThan(0);

      if (data.files[file].grids[0].path.includes('corners/')) {
        expect(sprites, file).to.have.length(81);
      }
    });
  });

  it('has a standing picture of every unit, in eight directions', (): void => {
    const { units, animation } = findFiles(list('.'), data);

    expect(Object.keys(units).length).to.be.greaterThan(100);

    Object.entries(units).forEach(([unit, ini]) => {
      const file = readUnitAnimations(read(ini).toString('latin1')).default,
        path = file && animation(unit, file);

      expect(path, unit).to.be.a('string');

      const { sprite, frame } = extractAnimation(read(path!), unit, {
        still: true,
      });

      expect([1, 8], unit).to.include(sprite.height / frame.height);
    });
  });
});

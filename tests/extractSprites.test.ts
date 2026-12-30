import {
  GridDefinition,
  cellNames,
  extractGrid,
  extractSprites,
  neighboursName,
} from '../extractSprites';
import { palette, pcx, pixelAt } from './lib/files';
import { playerColour, playerKeys, readPlayerPalette } from '../playerColours';
import PcxImage from '../PcxImage';
import { expect } from 'chai';

const grid = (changes: Partial<GridDefinition> = {}): GridDefinition => ({
    path: 'a/',
    width: 2,
    height: 2,
    columns: 2,
    names: ['one', 'two', null, 'four'],
    ...changes,
  }),
  // Four 2×2 cells, filled with 100 to 103.
  sheet = pcx(4, 4, (x, y) => 100 + (x >> 1) + (y >> 1) * 2),
  image = PcxImage.fromBytes(sheet);

describe('extractGrid', (): void => {
  it('cuts out each named cell', (): void => {
    const sprites = extractGrid(image, grid());

    expect(sprites.map(({ name }) => name)).to.deep.equal([
      'a/one',
      'a/two',
      'a/four',
    ]);
    expect(pixelAt(sprites[2], 1, 1)).to.deep.equal([...palette()[103], 255]);
  });

  it('leaves out the last two palette entries, or those given', (): void => {
    const two = PcxImage.fromBytes(
        pcx(2, 2, (x, y) => [254, 255, 1, 2][y * 2 + x])
      ),
      alphas = (transparent?: number[]) => {
        const [sprite] = extractGrid(two, grid({ names: ['one'] }), {
          transparent,
        });

        return [0, 1, 2, 3].map((i) => sprite.data[i * 4 + 3]);
      };

    expect(alphas()).to.deep.equal([0, 0, 255, 255]);
    expect(alphas([255, 1])).to.deep.equal([255, 0, 0, 255]);
  });

  it('leaves out empty cells', (): void => {
    const half = PcxImage.fromBytes(pcx(4, 2, (x) => (x < 2 ? 1 : 255)));

    expect(
      extractGrid(half, grid({ names: { scheme: 'numbers' } })).map(
        ({ name }) => name
      )
    ).to.deep.equal(['a/0']);
  });

  it("refuses a sheet the cells don't fit", (): void => {
    expect(() => extractGrid(image, grid({ x: 1 }))).to.throw("don't fit");
    expect(() => extractGrid(image, grid({ y: 1 }))).to.throw("don't fit");
    expect(() =>
      extractGrid(image, grid({ y: 5, names: { scheme: 'numbers' } }))
    ).to.throw("don't fit");
  });

  it("writes a player's colours as the keys, and nothing else as one", (): void => {
    const colours = palette({ 70: playerKeys[3] }),
      picture = PcxImage.fromBytes(pcx(2, 2, (x) => (x ? 70 : 3), { colours })),
      [sprite] = extractGrid(picture, grid({ names: ['one'] }), {
        playerColours: true,
      });

    expect(pixelAt(sprite, 0, 0)).to.deep.equal([...playerKeys[3], 255]);
    expect(pixelAt(sprite, 1, 0)).to.deep.equal([255, 0, 13, 255]);
    expect(playerKeys).to.not.deep.include(playerColour(picture, 70));
  });
});

describe('extractSprites', (): void => {
  it('takes the layout for the size of the sheet', (): void => {
    const layouts = {
      grids: [
        grid({ sheet: [6, 4], names: ['wrong'] }),
        grid({ sheet: [4, 4], names: ['right'] }),
      ],
    };

    expect(
      extractSprites(sheet, layouts).map(({ name }) => name)
    ).to.deep.equal(['a/right']);
    expect(() =>
      extractSprites(
        pcx(2, 2, () => 1),
        layouts
      )
    ).to.throw('No known layout for a 2×2 sheet');
  });
});

describe('cellNames', (): void => {
  it('names corners with the north one changing fastest', (): void => {
    const names = cellNames(
      grid({ names: { scheme: 'corners', terrains: ['a', 'b', 'c'] } }),
      0
    );

    expect(names).to.have.length(81);
    expect([1, 3, 9, 27, 80].map((cell) => names[cell])).to.deep.equal([
      '1000',
      '0100',
      '0010',
      '0001',
      '2222',
    ]);
  });

  it('names neighbours clockwise from north', (): void => {
    const names = cellNames(
      grid({
        names: { scheme: 'neighbours', bits: ['nw', 'ne', 'sw', 'se'] },
      }),
      0
    );

    expect([0, 1, 2, 6, 15].map((cell) => names[cell])).to.deep.equal([
      'isolated',
      'nw',
      'ne',
      'ne-sw',
      'ne-se-sw-nw',
    ]);
    expect(neighboursName(['w', 'n'])).to.equal('n-w');
  });
});

describe('readPlayerPalette', (): void => {
  it('takes the first 64 colours', (): void => {
    expect(readPlayerPalette(image)).to.deep.equal(palette().slice(0, 64));
    expect(new Set(playerKeys.map(String)).size).to.equal(64);
  });
});

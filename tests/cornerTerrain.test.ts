import {
  Corners,
  Terrain,
  composeCorners,
  cornerPictures,
  cornerSheets,
  hasCornerPicture,
} from '../cornerTerrain';
import { Sprite } from '../extractSprites';
import { expect } from 'chai';
import { pixelAt } from './lib/files';

const shades: { [terrain in Terrain]: number } = {
    coast: 40,
    desert: 80,
    grassland: 120,
    ocean: 0,
    plains: 160,
    sea: 20,
    tundra: 200,
  },
  // A picture that is flat in one terrain, or else 250.
  sprite = (name: string): Sprite => {
    const [, , sheet, digits] = name.split('/'),
      { terrains } = cornerSheets.find(({ name }) => name === sheet)!,
      corners = [...digits].map((digit) => terrains[Number(digit)]),
      shade = new Set(corners).size === 1 ? shades[corners[0]] : 250,
      data = new Uint8ClampedArray(128 * 64 * 4);

    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 128; x++) {
        if (Math.abs(x - 63.5) / 2 + Math.abs(y - 31.5) <= 32) {
          data.set([shade, shade, shade, 255], (y * 128 + x) * 4);
        }
      }
    }

    return { name, width: 128, height: 64, data };
  };

describe('cornerPictures', (): void => {
  it('gives the digits in the order north, west, east, south', (): void => {
    expect(
      cornerPictures(['tundra', 'grassland', 'coast', 'tundra'])
    ).to.deep.equal(['terrain/corners/tundra-grassland-coast/0120']);
  });

  it('gives every picture that fits', (): void => {
    expect(
      cornerPictures(['desert', 'desert', 'coast', 'coast'])
    ).to.deep.equal([
      'terrain/corners/desert-grassland-coast/0022',
      'terrain/corners/desert-plains-coast/0022',
    ]);
    // Grassland is there twice on its own sheet.
    expect(
      cornerPictures(['coast', 'coast', 'coast', 'grassland']).filter((name) =>
        name.includes('grassland-grassland')
      )
    ).to.have.length(2);
  });

  it("keeps to the game's sheet for one terrain at every corner", (): void => {
    expect(cornerPictures(['coast', 'coast', 'coast', 'coast'])).to.deep.equal([
      'terrain/corners/coast-sea-ocean/0000',
    ]);
    expect(cornerPictures(['ocean', 'ocean', 'ocean', 'ocean'])).to.have.length(
      81
    );
    expect(
      cornerPictures(['desert', 'desert', 'desert', 'desert'])
    ).to.have.length(3);
  });

  it('has nothing for what no sheet has', (): void => {
    const missing: Corners[] = [
      ['tundra', 'desert', 'tundra', 'desert'],
      ['tundra', 'plains', 'tundra', 'tundra'],
      ['grassland', 'grassland', 'sea', 'sea'],
      ['desert', 'plains', 'grassland', 'coast'],
    ];

    expect(missing.map(hasCornerPicture)).to.deep.equal(
      missing.map(() => false)
    );
  });
});

describe('composeCorners', (): void => {
  it('draws each corner as its own terrain, in the same diamond', (): void => {
    const composed = composeCorners(
      // No sheet has any two of these that touch.
      ['tundra', 'desert', 'plains', 'tundra'],
      sprite
    );

    [
      [63, 0, shades.tundra],
      [2, 31, shades.desert],
      [125, 31, shades.plains],
      [63, 63, shades.tundra],
    ].forEach(([x, y, shade]) =>
      expect(pixelAt(composed, x, y)[0]).to.be.closeTo(shade, 12)
    );
    expect(pixelAt(composed, 0, 0)).to.deep.equal([0, 0, 0, 0]);
    expect(pixelAt(composed, 63, 32)[3]).to.equal(255);
  });

  it('meets the picture beside it, whatever that has further off', (): void => {
    // The first's south-east edge is the second's north-west one.
    const first = composeCorners(
        ['grassland', 'tundra', 'desert', 'plains'],
        sprite
      ),
      south = composeCorners(
        // Its north and west are the first's east and south.
        ['desert', 'plains', 'tundra', 'coast'],
        sprite
      );

    for (let step = 4; step < 60; step++) {
      const x = 125 - step,
        y = 32 + (step >> 1);

      expect(pixelAt(first, x, y)[0]).to.be.closeTo(
        pixelAt(south, x - 62, y - 31)[0],
        30
      );
    }
  });

  it('uses the art for an edge the sheets have', (): void => {
    const composed = composeCorners(
      ['desert', 'desert', 'plains', 'tundra'],
      sprite
    );

    // The north-east edge is desert to plains: 250 here.
    expect(pixelAt(composed, 95, 16)[0]).to.be.greaterThan(230);
  });
});

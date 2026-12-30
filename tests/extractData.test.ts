import { cellNames } from '../extractSprites';
import { cornerSheets } from '../cornerTerrain';
import { expect } from 'chai';
import { extractData } from './lib/extractData';

const { files } = extractData,
  grids = Object.values(files).flatMap(({ grids }) => grids);

describe('extract-data.json', (): void => {
  it('names every sprite once', (): void => {
    const seen = new Set<string>();

    Object.values(files).forEach(({ grids }) => {
      // A file's layouts for different editions share names.
      const names = new Set(
        grids.flatMap((grid) =>
          cellNames(grid, 825)
            .filter((name) => name !== null)
            .map((name) => grid.path + name)
        )
      );

      names.forEach((name) => {
        expect(seen.has(name), name).to.equal(false);
        seen.add(name);
      });
    });
  });

  it('has the sheets the corner terrain looks for, in the same order', (): void => {
    const corners = grids.filter(({ path }) =>
      path.startsWith('terrain/corners/')
    );

    expect(
      corners.map(({ path, names }) => ({
        name: path.split('/')[2],
        terrains: (names as { terrains: unknown }).terrains,
      }))
    ).to.deep.equal(cornerSheets);
  });

  it("needs only the original game's ground", (): void => {
    expect(
      Object.entries(files)
        .filter(([, { optional }]) => !optional)
        .map(([file]) => file)
    ).to.have.length(9);
  });
});

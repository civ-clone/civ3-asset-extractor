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

  it('cuts no part of a sheet twice', (): void => {
    Object.entries(files).forEach(([file, { grids }]) => {
      const boxes = grids.map((grid) => ({
        sheet: String(grid.sheet),
        top: grid.y ?? 0,
        bottom:
          (grid.y ?? 0) +
          Math.ceil(cellNames(grid, 825).length / grid.columns) *
            (grid.stepY ?? grid.height),
      }));

      // Every block starts at the left, so they can only overlap downwards.
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          if (a.sheet === b.sheet) {
            expect(a.bottom <= b.top || b.bottom <= a.top, file).to.equal(true);
          }
        })
      );
    });
  });
});

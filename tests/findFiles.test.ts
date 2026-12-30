import { expect } from 'chai';
import { findFiles } from '../findFiles';

const data = {
  files: {
    'Art/Terrain/xtgc.pcx': { grids: [] },
    'Art/Terrain/marsh.pcx': { grids: [], optional: true },
    'Art/resources.pcx': { grids: [], optional: true },
  },
};

describe('findFiles', (): void => {
  it("takes the newest edition's file, whatever the case and the folder", (): void => {
    const { sheets, missing } = findFiles(
      [
        'Civ3/Art/Terrain/XTGC.PCX',
        'Civ3/Art/resources.pcx',
        'Civ3/civ3PTW/Art/resources.pcx',
        'Civ3/Conquests/Art/Resources.pcx',
        'Civ3/civ3PTW/Scenarios/Mine/Art/Terrain/xtgc.pcx',
      ],
      data
    );

    expect(sheets).to.deep.equal({
      'Art/Terrain/xtgc.pcx': 'Civ3/Art/Terrain/XTGC.PCX',
      'Art/resources.pcx': 'Civ3/Conquests/Art/Resources.pcx',
    });
    expect(missing).to.deep.equal(['Art/Terrain/marsh.pcx']);
  });

  it('gives every sheet as missing when it is not the game', (): void => {
    expect(findFiles(['a/b.pcx'], data).missing).to.deep.equal(
      Object.keys(data.files)
    );
  });

  it("finds units, and their animations in another unit's or edition's folder", (): void => {
    const found = findFiles(
      [
        'Art\\Terrain\\xtgc.pcx',
        'Art\\Units\\Worker\\Worker.INI',
        'Art\\Units\\Worker\\run.flc',
        'Art\\Units\\Worker\\copy of worker.ini',
        'Conquests\\Art\\Units\\Worker\\worker.ini',
        'Conquests\\Art\\Units\\Slave\\Slave.ini',
        'Art\\Units\\Palettes\\ntp00.pcx',
        'Art\\Units\\Palettes\\ntp01.pcx',
      ],
      data
    );

    expect(found.units).to.deep.equal({
      slave: 'Conquests\\Art\\Units\\Slave\\Slave.ini',
      worker: 'Conquests\\Art\\Units\\Worker\\worker.ini',
    });
    expect(found.animation('worker', 'Run.flc')).to.equal(
      'Art\\Units\\Worker\\run.flc'
    );
    expect(found.animation('slave', '..\\Worker\\Run.flc')).to.equal(
      'Art\\Units\\Worker\\run.flc'
    );
    expect(found.animation('slave', 'Run.flc')).to.equal(undefined);
    expect(found.palettes).to.have.length(2);
  });

  it("takes Play the World's file ahead of the original's", (): void => {
    const { sheets } = findFiles(
      [
        'Art/Terrain/xtgc.pcx',
        'Art/resources.pcx',
        'civ3PTW/Art/resources.pcx',
      ],
      data
    );

    expect(sheets['Art/resources.pcx']).to.equal('civ3PTW/Art/resources.pcx');
  });

  it('takes the shallowest game, then the one with more expansions', (): void => {
    const root = (...paths: string[]) =>
      findFiles(paths, data).sheets['Art/Terrain/xtgc.pcx'];

    expect(
      root(
        'old/bak/Art/Terrain/xtgc.pcx',
        'Civilization III Complete/Art/Terrain/xtgc.pcx'
      )
    ).to.equal('Civilization III Complete/Art/Terrain/xtgc.pcx');
    expect(
      root(
        'Games/A/Art/Terrain/xtgc.pcx',
        'Games/B/Art/Terrain/xtgc.pcx',
        'Games/B/Conquests/Art/resources.pcx'
      )
    ).to.equal('Games/B/Art/Terrain/xtgc.pcx');
  });

  it('finds a unit whatever its folder is called', (): void => {
    expect(
      findFiles(
        [
          'Art/Terrain/xtgc.pcx',
          'Art/Units/Constructor/constructor.ini',
          'Art/Units/__proto__/__proto__.ini',
        ],
        data
      ).units
    ).to.have.all.keys('constructor', '__proto__');
  });

  it('keeps the place of a palette that is missing', (): void => {
    expect(
      findFiles(
        [
          'Art/Terrain/xtgc.pcx',
          'Art/Units/Palettes/ntp00.pcx',
          'Art/Units/Palettes/ntp02.pcx',
        ],
        data
      ).palettes.map((path) => path ?? null)
    ).to.deep.equal([
      'Art/Units/Palettes/ntp00.pcx',
      null,
      'Art/Units/Palettes/ntp02.pcx',
    ]);
  });

  it('leaves out a unit whose name would be a path', (): void => {
    expect(
      Object.keys(
        findFiles(['Art/Terrain/xtgc.pcx', 'Art/Units/..\\...ini'], data).units
      )
    ).to.deep.equal([]);
  });
});

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'fs';
import { dirname, join } from 'path';
import { chunk, flc, paletteChunk, pcx } from './lib/files';
import { expect } from 'chai';
import { extractData } from './lib/extractData';
import { spawnSync } from 'child_process';
import { tmpdir } from 'os';

const cli = (...args: string[]) =>
    spawnSync(process.execPath, [join(__dirname, '..', 'cli.js'), ...args], {
      encoding: 'utf8',
    }),
  put = (root: string, path: string, bytes: Uint8Array | string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), bytes);
  };

describe('cli', function (): void {
  this.timeout(20000);

  it('fails when the ground is missing', (): void => {
    const empty = mkdtempSync(join(tmpdir(), 'civ3-')),
      { status, stderr } = cli(empty, join(empty, 'out'));

    expect(status).to.equal(1);
    expect(stderr).to.contain('Art/Terrain/xtgc.pcx');
    expect(cli(join(empty, 'nowhere')).status).to.equal(1);
  });

  it('writes the sprites, units and metadata', (): void => {
    const root = mkdtempSync(join(tmpdir(), 'civ3-')),
      output = join(root, 'out'),
      ground = pcx(1152, 576, (x) => x % 200),
      frame = [chunk(16, [5, 100]), paletteChunk()];

    Object.entries(extractData.files)
      .filter(([, file]) => !file.optional)
      .forEach(([path]) => put(root, path, ground));
    put(
      root,
      'Art/Units/Palettes/ntp00.pcx',
      pcx(1, 1, () => 0)
    );
    put(
      root,
      'Art/Units/Mounted Man/Mounted Man.INI',
      '[Animations]\nDEFAULT=a.flc\nRUN=b.flc\nDEATH=gone.flc\n'
    );
    put(root, 'Art/Units/Mounted Man/A.FLC', flc(2, 1, [frame, frame]));
    put(root, 'Art/Units/Mounted Man/b.flc', 'damaged');

    const plain = cli(root, output),
      metadata = JSON.parse(
        readFileSync(join(output, 'metadata.json')).toString()
      );

    expect(plain.status, plain.stderr).to.equal(0);
    expect(
      existsSync(join(output, 'terrain/corners/desert-plains-coast/2101.png'))
    ).to.equal(true);
    expect(existsSync(join(output, 'units/mounted-man/default.png'))).to.equal(
      true
    );
    expect(Object.keys(metadata.units)).to.deep.equal([
      'units/mounted-man/default',
    ]);
    expect(metadata.colours.keys).to.have.length(64);
    expect(metadata.colours.players[0]).to.have.length(64);

    const animated = cli('--animations', root, output);

    expect(animated.status, animated.stderr).to.equal(0);
    expect(animated.stdout).to.contain('No gone.flc for mounted man');
    expect(animated.stdout).to.contain('b.flc: ');
  });
});

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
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

const ground = pcx(1152, 576, (x) => x % 200),
  frame = [chunk(16, [5, 100]), paletteChunk()],
  // A made-up game with only what is needed.
  game = () => {
    const root = mkdtempSync(join(tmpdir(), 'civ3-'));

    Object.entries(extractData.files)
      .filter(([, file]) => !file.optional)
      .forEach(([path]) => put(root, path, ground));

    return root;
  };

describe('cli', function (): void {
  this.timeout(60000);

  it('fails when the ground is missing', (): void => {
    const empty = mkdtempSync(join(tmpdir(), 'civ3-')),
      { status, stderr } = cli(empty, join(empty, 'out'));

    expect(status).to.equal(1);
    expect(stderr).to.contain('Art/Terrain/xtgc.pcx');
    expect(cli(join(empty, 'nowhere')).status).to.equal(1);
  });

  it('writes the sprites, units and metadata', (): void => {
    const root = game(),
      output = join(root, 'out');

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

  it('skips what is damaged or would be written twice, and says so', (): void => {
    const root = game(),
      output = join(root, 'deep', 'out'),
      unit = (name: string, extra = '') => {
        put(
          root,
          `Art/Units/${name}/${name}.ini`,
          `[Animations]\nDEFAULT=a.flc\n${extra}`
        );
        put(root, `Art/Units/${name}/a.flc`, flc(2, 1, [frame, frame]));
      };

    put(root, 'Art/Terrain/marsh.pcx', 'junk');
    put(root, 'Art/Units/Palettes/ntp00.pcx', 'junk');
    unit('a b', '../../../../escaped=a.flc\n');
    unit('a-b');

    const { status, stdout, stderr } = cli('--animations', root, output),
      metadata = JSON.parse(
        readFileSync(join(output, 'metadata.json')).toString()
      );

    expect(status, stderr).to.equal(0);
    expect(stdout).to.match(/Skipping .*marsh\.pcx: Not a PCX file/);
    expect(stdout).to.match(/Skipping .*ntp00\.pcx/);
    expect(stdout).to.contain('units/a-b/default.png has already been written');
    expect(metadata.colours.players).to.deep.equal([null]);
    expect(Object.keys(metadata.units)).to.deep.equal(['units/a-b/default']);
    expect(existsSync(join(root, 'escaped.png'))).to.equal(false);
    expect(existsSync(join(root, 'deep', 'escaped.png'))).to.equal(false);
  });

  it('names a sheet it needs but cannot read', (): void => {
    const root = game();

    put(root, 'Art/Terrain/xggc.pcx', 'junk');

    const { status, stderr } = cli(root, join(root, 'out'));

    expect(status).to.equal(1);
    expect(stderr).to.match(/^Can't read .*xggc\.pcx: Not a PCX file\.\n$/);
  });

  it('follows a linked folder', (): void => {
    const root = mkdtempSync(join(tmpdir(), 'civ3-'));

    symlinkSync(join(game(), 'Art'), join(root, 'Art'), 'junction');

    const { status, stderr } = cli(root, join(root, 'out'));

    expect(status, stderr).to.equal(0);
  });

  it('says when a unit names no animation, and leaves links in the output alone', (): void => {
    const root = game(),
      output = join(root, 'out'),
      elsewhere = mkdtempSync(join(tmpdir(), 'civ3-'));

    put(root, 'Art/Units/Junk/Junk.ini', '\u0000\u0001');
    put(elsewhere, 'keep.txt', 'kept');
    mkdirSync(output);
    symlinkSync(join(elsewhere, 'keep.txt'), join(output, 'metadata.json'));

    const plain = cli(root, output);

    expect(plain.status, plain.stderr).to.equal(0);
    expect(plain.stdout).to.contain('Junk.ini: It names no animation');
    expect(readFileSync(join(elsewhere, 'keep.txt')).toString()).to.equal(
      'kept'
    );

    const linked = join(root, 'linked');

    mkdirSync(linked);
    symlinkSync(elsewhere, join(linked, 'terrain'), 'junction');

    const { status, stderr } = cli(root, linked);

    expect(status).to.equal(1);
    expect(stderr).to.match(/^Can't write terrain\/.* is a link\.\n$/);
    expect(existsSync(join(elsewhere, 'corners'))).to.equal(false);
  });
});

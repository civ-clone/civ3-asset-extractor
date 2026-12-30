import { Output, OutputError } from '../lib/Output';
import {
  existsSync,
  linkSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'fs';
import { expect } from 'chai';
import { join } from 'path';
import { tmpdir } from 'os';

describe('Output', (): void => {
  const directory = () => mkdtempSync(join(tmpdir(), 'civ3-')),
    text = (...path: string[]) => readFileSync(join(...path)).toString();

  it('writes where it is told, over an earlier run', (): void => {
    const root = join(directory(), 'new', 'out');

    new Output(root).write('a/b/c.png', 'one');
    new Output(root).write('a/b/c.png', 'two');

    expect(text(root, 'a', 'b', 'c.png')).to.equal('two');
  });

  it("refuses a name that isn't one", (): void => {
    const root = join(directory(), 'out'),
      output = new Output(root);

    [
      '../a.png',
      'a/../../b.png',
      '/a.png',
      'a\\..\\b.png',
      'C:/a.png',
      'units/nul.png',
      'units/COM1/a.png',
      'a /b.png',
      '',
    ].forEach((name) =>
      expect(() => output.write(name, ''), name).to.throw("can't be used")
    );
    expect(existsSync(root)).to.equal(false);
  });

  it('refuses two names for one file', (): void => {
    const output = new Output(directory());

    output.write('Stone.png', '');
    output.write('caf\u00e9.png', '');

    ['stone.png', '\u017ftone.png', 'cafe\u0301.png'].forEach((name) =>
      expect(() => output.write(name, ''), name).to.throw(
        'already been written'
      )
    );
  });

  it('never writes through a link', (): void => {
    const root = directory(),
      elsewhere = directory();

    writeFileSync(join(elsewhere, 'soft'), 'kept');
    writeFileSync(join(elsewhere, 'hard'), 'kept');
    symlinkSync(join(elsewhere, 'soft'), join(root, 'soft.png'));
    linkSync(join(elsewhere, 'hard'), join(root, 'hard.png'));
    symlinkSync(elsewhere, join(root, 'folder'), 'junction');

    const output = new Output(root);

    output.write('soft.png', 'new');
    output.write('hard.png', 'new');

    expect(() => output.write('folder/a/b.png', '')).to.throw(
      OutputError,
      'is a link'
    );
    expect([text(elsewhere, 'soft'), text(elsewhere, 'hard')]).to.deep.equal([
      'kept',
      'kept',
    ]);
    expect(text(root, 'soft.png')).to.equal('new');
    expect(existsSync(join(elsewhere, 'a'))).to.equal(false);
  });

  it('says when it cannot write', (): void => {
    const file = join(directory(), 'file');

    writeFileSync(file, '');

    expect(() => new Output(file).write('a/b.png', '')).to.throw(
      OutputError,
      "Can't write a/b.png"
    );
  });
});

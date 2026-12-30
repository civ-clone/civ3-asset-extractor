import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { expect } from 'chai';
import { listFiles } from '../lib/listFiles';
import { tmpdir } from 'os';

describe('listFiles', (): void => {
  const game = (...files: string[]) => {
      const root = mkdtempSync(join(tmpdir(), 'civ3-'));

      files.forEach((file) => {
        mkdirSync(dirname(join(root, file)), { recursive: true });
        writeFileSync(join(root, file), '');
      });

      return root;
    },
    list = (root: string) => {
      const messages: string[] = [],
        files = listFiles(root, (message) => messages.push(message));

      return {
        files: files.map((file) => file.replace(/\\/g, '/')),
        messages,
      };
    };

  it("lists only the game's art folders", (): void => {
    expect(
      list(game('Art/a.pcx', 'Conquests/Art/b.pcx', 'Saves/c.sav', 'd.exe'))
    ).to.deep.equal({
      files: ['Art/a.pcx', 'Conquests/Art/b.pcx'],
      messages: [],
    });
  });

  it('reads a real folder ahead of a link to it, and says so', (): void => {
    const root = game('Art/Terrain/a.pcx');

    // One before the real folder by name, and one after.
    ['Backup', 'Zebra'].forEach((name) =>
      symlinkSync(
        join(root, 'Art', 'Terrain'),
        join(root, 'Art', name),
        'junction'
      )
    );
    symlinkSync(root, join(root, 'Art', 'Around'), 'junction');

    const { files, messages } = list(root);

    expect(files).to.deep.equal(['Art/Terrain/a.pcx']);
    expect(messages).to.have.length(3);
    expect(messages.join()).to.contain('Backup: a link to');
  });

  it('goes on past a link that leads nowhere or to itself', (): void => {
    const root = game('Art/a.pcx');

    symlinkSync(join(root, 'Art', 'self'), join(root, 'Art', 'self'));
    symlinkSync(join(root, 'gone'), join(root, 'Art', 'broken'));

    const { files, messages } = list(root);

    expect(files).to.deep.equal(['Art/a.pcx']);
    expect(messages).to.have.length(2);
  });

  it('leaves out what is not a file', function (): void {
    if (process.platform === 'win32') {
      this.skip();
    }

    const root = game('Art/a.pcx');

    symlinkSync('/dev/zero', join(root, 'Art', 'marsh.pcx'));

    expect(list(root).files).to.deep.equal(['Art/a.pcx']);
  });
});

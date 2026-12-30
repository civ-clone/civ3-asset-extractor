import { chunk, flc, palette, paletteChunk, pixelAt } from './lib/files';
import { directions, extractAnimation, readUnitAnimations } from '../units';
import { expect } from 'chai';
import { playerKeys } from '../playerColours';

describe('readUnitAnimations', (): void => {
  it('reads the names in [Animations] alone', (): void => {
    expect(
      readUnitAnimations(
        '[Speed]\r\nDEFAULT=fast.flc\r\n[Animations]\r\nBLANK=\r\nDEFAULT=A Default.flc \r\nRUN=..\\Other\\Run.FLC\r\n[Sound Effects]\r\nRUN=run.wav\r\n'
      )
    ).to.deep.equal({ default: 'A Default.flc', run: '..\\Other\\Run.FLC' });
  });

  it('reads a long line of spaces in no time', function (): void {
    this.timeout(1000);

    expect(
      readUnitAnimations(`[Animations]\n${' '.repeat(100000)}\nRUN=a.flc`)
    ).to.deep.equal({ run: 'a.flc' });
  });

  it('leaves out a name that would be a path', (): void => {
    expect(
      readUnitAnimations(
        '[Animations]\n../../out=a.flc\n..\\..\\out=a.flc\n..=a.flc\nC:=a.flc\n__proto__=a.flc\nnul=a.flc\nATTACK1=a.flc\n'
      )
    ).to.deep.equal({ attack1: 'a.flc' });
  });
});

describe('directions', (): void => {
  it("is the game's order, anticlockwise from south-west", (): void => {
    expect(directions.join(' ')).to.equal('sw s se e ne n nw w');
  });
});

describe('extractAnimation', (): void => {
  const plain = (...values: number[]) => [chunk(16, values), paletteChunk()],
    bytes = flc(
      2,
      1,
      [
        plain(5, 100),
        plain(255, 254),
        plain(1, 1),
        plain(240, 224),
        plain(239, 101),
        plain(1, 1),
      ],
      { directions: 2, offset: [93, 82], duration: 666 }
    );

  it('puts directions in rows and frames in columns', (): void => {
    const { sprite, ...details } = extractAnimation(bytes, 'units/a/run');

    expect([sprite.name, sprite.width, sprite.height]).to.deep.equal([
      'units/a/run',
      4,
      2,
    ]);
    expect(details).to.deep.equal({
      frame: { width: 2, height: 1 },
      frames: 2,
      duration: 666,
      offset: { x: -27, y: -38 },
    });
    expect(pixelAt(sprite, 1, 0)).to.deep.equal([...palette()[100], 255]);
    expect(pixelAt(sprite, 3, 1)).to.deep.equal([...palette()[101], 255]);
  });

  it("draws the player's colours, shadows and smoke by their entries", (): void => {
    const { sprite } = extractAnimation(bytes, 'a');

    expect(pixelAt(sprite, 0, 0)).to.deep.equal([...playerKeys[5], 255]);
    expect(pixelAt(sprite, 2, 0)).to.deep.equal([0, 0, 0, 0]);
    expect(pixelAt(sprite, 3, 0)).to.deep.equal([0, 0, 0, 8]);
    expect(pixelAt(sprite, 0, 1)).to.deep.equal([0, 0, 0, 120]);
    expect(pixelAt(sprite, 1, 1)[3]).to.equal(15);
    expect(pixelAt(sprite, 2, 1)[3]).to.equal(255);
  });

  it('takes only the first frame of each direction for a still', (): void => {
    const { sprite, frames } = extractAnimation(bytes, 'a', { still: true });

    expect([sprite.width, sprite.height, frames]).to.deep.equal([2, 2, 1]);
    expect(pixelAt(sprite, 0, 1)[3]).to.equal(120);
  });
});

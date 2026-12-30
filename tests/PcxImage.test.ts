import { palette, pcx } from './lib/files';
import PcxImage from '../PcxImage';
import { expect } from 'chai';

describe('PcxImage', (): void => {
  it('reads the size, palette indices and colours', (): void => {
    const image = PcxImage.fromBytes(pcx(3, 2, (x, y) => y * 3 + x + 190));

    expect([image.width(), image.height()]).to.deep.equal([3, 2]);
    expect(
      [0, 1].map((y) => [0, 1, 2].map((x) => image.index(x, y)))
    ).to.deep.equal([
      [190, 191, 192],
      [193, 194, 195],
    ]);
    expect(image.colour(200)).to.deep.equal(palette()[200]);
  });

  it("leaves out a line's padding", (): void => {
    const image = PcxImage.fromBytes(
      pcx(3, 2, (x, y) => y * 3 + x + 1, { padding: 1 })
    );

    expect([0, 1, 2].map((x) => image.index(x, 1))).to.deep.equal([4, 5, 6]);
  });

  it('follows a run from one line into the next', (): void => {
    const bytes = pcx(2, 2, () => 0),
      run = Uint8Array.from([
        ...bytes.subarray(0, 128),
        0xc3,
        7,
        9,
        ...bytes.subarray(132),
      ]),
      image = PcxImage.fromBytes(run);

    expect([
      image.index(0, 0),
      image.index(1, 0),
      image.index(0, 1),
      image.index(1, 1),
    ]).to.deep.equal([7, 7, 7, 9]);
  });

  it('refuses what is not a whole 256-colour PCX', (): void => {
    const bytes = pcx(8, 8, () => 1),
      changed = (offset: number, value: number) => {
        const copy = bytes.slice();

        copy[offset] = value;

        return copy;
      };

    expect(() => PcxImage.fromBytes(new Uint8Array(0))).to.throw('Not a PCX');
    expect(() => PcxImage.fromBytes(changed(0, 0))).to.throw('Not a PCX');
    expect(() => PcxImage.fromBytes(changed(65, 3))).to.throw('3 planes');
    expect(() => PcxImage.fromBytes(changed(66, 7))).to.throw('Corrupt');
    expect(() => PcxImage.fromBytes(bytes.subarray(0, 100))).to.throw(
      'Truncated'
    );
    expect(() => PcxImage.fromBytes(bytes.subarray(0, 700))).to.throw(
      'Truncated'
    );
    // Pixels missing, with the palette still there.
    expect(() =>
      PcxImage.fromBytes(
        Uint8Array.from([...bytes.subarray(0, 150), ...bytes.subarray(192)])
      )
    ).to.throw('Truncated');
  });

  it('refuses a size its data could not fill, before making room for it', (): void => {
    const bytes = pcx(8, 8, () => 1);

    // 65,535 by 65,535.
    bytes.set([254, 255, 254, 255], 8);
    bytes.set([255, 255], 66);

    const before = process.memoryUsage().arrayBuffers;

    expect(() => PcxImage.fromBytes(bytes)).to.throw('Truncated');
    expect(process.memoryUsage().arrayBuffers - before).to.be.lessThan(1e6);
  });
});

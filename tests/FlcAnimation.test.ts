import { chunk, flc, palette, paletteChunk, runs } from './lib/files';
import FlcAnimation, { FlcFrame } from '../FlcAnimation';
import { expect } from 'chai';

const pixels = (frame: FlcFrame) =>
    Array.from({ length: frame.height() }, (_, y) =>
      Array.from({ length: frame.width() }, (_, x) => frame.index(x, y))
    ),
  first = [1, 2, 3, 4, 5, 6],
  still = [runs(3, first), paletteChunk()],
  // Two frames and the one that leads back, for one direction.
  second = (change: number[]) =>
    pixels(
      FlcAnimation.fromBytes(flc(3, 2, [still, [change], []])).frame(0, 1)
    );

describe('FlcAnimation', (): void => {
  it('sorts the frames by direction, without the ones that lead back', (): void => {
    const plain = (value: number) => [chunk(16, new Array(6).fill(value))],
      animation = FlcAnimation.fromBytes(
        flc(3, 2, [1, 2, 99, 3, 4, 99].map(plain), {
          directions: 2,
          offset: [93, 82],
          duration: 1875,
        })
      );

    expect(animation.directions()).to.equal(2);
    expect(animation.framesPerDirection()).to.equal(2);
    expect(
      [0, 1].map((direction) =>
        [0, 1].map((frame) => animation.frame(direction, frame).index(0, 0))
      )
    ).to.deep.equal([
      [1, 2],
      [3, 4],
    ]);
    expect(animation.offset()).to.deep.equal({ x: 93, y: 82 });
    expect(animation.canvas()).to.deep.equal({ width: 240, height: 240 });
    expect(animation.duration()).to.equal(1875);
  });

  it('reads runs of one value and of many', (): void => {
    const animation = FlcAnimation.fromBytes(
      flc(3, 2, [[chunk(15, [1, 3, 9, 2, 1, 7, 254, 8, 6])], []])
    );

    expect(pixels(animation.frame(0, 0))).to.deep.equal([
      [9, 9, 9],
      [7, 8, 6],
    ]);
  });

  it('changes only what a delta names', (): void => {
    // Skip one line, then one packet: skip a pixel and copy a pair.
    expect(
      second(chunk(7, [1, 0, 0xff, 0xff, 1, 0, 1, 1, 8, 9]))
    ).to.deep.equal([
      [1, 2, 3],
      [4, 8, 9],
    ]);
    // One pair repeated, and the last pixel of an odd line.
    expect(second(chunk(7, [1, 0, 7, 0x80, 1, 0, 0, 255, 8, 9]))).to.deep.equal(
      [
        [8, 9, 7],
        [4, 5, 6],
      ]
    );
  });

  it('reads a palette whatever size it says it is', (): void => {
    const colours = palette({ 5: [1, 2, 3] }),
      animation = FlcAnimation.fromBytes(
        flc(3, 2, [[paletteChunk(colours, 0xcdcdcdcd), runs(3, first)], []])
      );

    expect(animation.frame(0, 0).colour(5)).to.deep.equal([1, 2, 3]);
    expect(animation.frame(0, 0).index(2, 1)).to.equal(6);
  });

  it('refuses what is not a whole animation', (): void => {
    const bytes = flc(3, 2, [still, []]);

    expect(() => FlcAnimation.fromBytes(new Uint8Array(200))).to.throw(
      'Not a 256-colour FLC'
    );
    expect(() => FlcAnimation.fromBytes(bytes.subarray(0, 60))).to.throw(
      'Truncated'
    );
    expect(() => FlcAnimation.fromBytes(bytes.subarray(0, 400))).to.throw(
      'Truncated'
    );
    expect(() =>
      FlcAnimation.fromBytes(flc(3, 2, [still], { perDirection: 1 }))
    ).to.throw('Truncated');
    expect(() =>
      FlcAnimation.fromBytes(flc(3, 2, [still, []], { directions: 0 }))
    ).to.throw("without Civ3's header");
  });

  it('refuses pixels outside the picture', (): void => {
    expect(() =>
      FlcAnimation.fromBytes(flc(3, 2, [[chunk(15, [1, 4, 9])], []]))
    ).to.throw('Corrupt');
    expect(() => second(chunk(7, [1, 0, 1, 0, 2, 1, 8, 9]))).to.throw(
      'Corrupt'
    );
    expect(() =>
      second(chunk(7, [1, 0, 0xfe, 0xff, 1, 0, 0, 1, 8, 9]))
    ).to.throw('Corrupt');
  });

  it('refuses more pixels than any animation has', (): void => {
    expect(() => FlcAnimation.fromBytes(flc(65535, 65535, [[], []]))).to.throw(
      'too large'
    );
    expect(() =>
      FlcAnimation.fromBytes(flc(4000, 4000, [[], []], { perDirection: 1000 }))
    ).to.throw('too large');
  });

  it('refuses sizes and counts that lead nowhere or too far', (): void => {
    const sized = (size: number) => {
      const bytes = flc(3, 2, [[], []]);

      bytes.set([size, 0, 0, 0], 128);

      return bytes;
    };

    expect(() => FlcAnimation.fromBytes(sized(0))).to.throw('Corrupt FLC file');
    // A run of no pixels, which would never reach the end of its line.
    expect(() =>
      FlcAnimation.fromBytes(flc(3, 2, [[chunk(15, [1, 0, 0, 0])], []]))
    ).to.throw('Corrupt FLC image');
    // A chunk that goes on past its frame.
    expect(() =>
      FlcAnimation.fromBytes(flc(3, 2, [[chunk(16, first, 13)], []]))
    ).to.throw('Corrupt FLC frame');
    // A palette of more than 256 colours.
    expect(() =>
      FlcAnimation.fromBytes(
        flc(3, 2, [[chunk(4, [1, 0, 255, 2, 0, 0, 0, 0, 0, 0])], []])
      )
    ).to.throw('Corrupt FLC palette');
  });

  it('refuses more frames or chunks than any animation has', (): void => {
    expect(() =>
      FlcAnimation.fromBytes(flc(1, 1, [[], []], { perDirection: 5000 }))
    ).to.throw('too large');
    expect(() =>
      FlcAnimation.fromBytes(
        flc(3, 2, [Array.from({ length: 65 }, () => chunk(13, [])), []])
      )
    ).to.throw('Corrupt FLC frame');
  });

  it('keeps one palette until it changes', (): void => {
    const animation = FlcAnimation.fromBytes(
      flc(3, 2, [[paletteChunk()], [chunk(4, [0, 0])], []])
    );

    expect(animation.frame(0, 1).palette()).to.equal(
      animation.frame(0, 0).palette()
    );
  });
});

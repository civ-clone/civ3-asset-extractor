"use strict";
var __classPrivateFieldSet = (this && this.__classPrivateFieldSet) || function (receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
};
var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var _FlcFrame_height, _FlcFrame_palette, _FlcFrame_pixels, _FlcFrame_width, _a, _FlcAnimation_canvas, _FlcAnimation_duration, _FlcAnimation_frames, _FlcAnimation_height, _FlcAnimation_offset, _FlcAnimation_width, _FlcAnimation_paletteSize, _FlcAnimation_chunk;
Object.defineProperty(exports, "__esModule", { value: true });
exports.FlcAnimation = exports.FlcFrame = void 0;
const IndexedImage_1 = require("./IndexedImage");
const Reader_1 = require("./lib/Reader");
const HEADER = 128, FLC = 0xaf12, FRAME = 0xf1fa, 
// The kinds of chunk in a frame.
PALETTE = 4, DELTA = 7, BLACK = 13, RUNS = 15, LITERAL = 16, 
// The game's largest animation has 14 million pixels in all its frames. This
//  keeps a damaged file from asking for gigabytes.
MAXIMUM_PIXELS = 1 << 26, 
// It has 168 frames at most, and no more than two chunks in each.
MAXIMUM_FRAMES = 4096, MAXIMUM_CHUNKS = 64;
class FlcFrame {
    constructor(width, height, palette, pixels) {
        _FlcFrame_height.set(this, void 0);
        _FlcFrame_palette.set(this, void 0);
        _FlcFrame_pixels.set(this, void 0);
        _FlcFrame_width.set(this, void 0);
        __classPrivateFieldSet(this, _FlcFrame_width, width, "f");
        __classPrivateFieldSet(this, _FlcFrame_height, height, "f");
        __classPrivateFieldSet(this, _FlcFrame_palette, palette, "f");
        __classPrivateFieldSet(this, _FlcFrame_pixels, pixels, "f");
    }
    colour(index) {
        return __classPrivateFieldGet(this, _FlcFrame_palette, "f")[index];
    }
    height() {
        return __classPrivateFieldGet(this, _FlcFrame_height, "f");
    }
    index(x, y) {
        return __classPrivateFieldGet(this, _FlcFrame_pixels, "f")[y * __classPrivateFieldGet(this, _FlcFrame_width, "f") + x];
    }
    // The same array for every frame until the palette changes.
    palette() {
        return __classPrivateFieldGet(this, _FlcFrame_palette, "f");
    }
    width() {
        return __classPrivateFieldGet(this, _FlcFrame_width, "f");
    }
}
exports.FlcFrame = FlcFrame;
_FlcFrame_height = new WeakMap(), _FlcFrame_palette = new WeakMap(), _FlcFrame_pixels = new WeakMap(), _FlcFrame_width = new WeakMap();
// An Autodesk FLC with the extra header Civ3 gives its units' animations: one
//  run of frames for each direction, cropped from a larger canvas.
class FlcAnimation {
    constructor(width, height, frames, offset, canvas, duration) {
        _FlcAnimation_canvas.set(this, void 0);
        _FlcAnimation_duration.set(this, void 0);
        _FlcAnimation_frames.set(this, void 0);
        _FlcAnimation_height.set(this, void 0);
        _FlcAnimation_offset.set(this, void 0);
        _FlcAnimation_width.set(this, void 0);
        __classPrivateFieldSet(this, _FlcAnimation_width, width, "f");
        __classPrivateFieldSet(this, _FlcAnimation_height, height, "f");
        __classPrivateFieldSet(this, _FlcAnimation_frames, frames, "f");
        __classPrivateFieldSet(this, _FlcAnimation_offset, offset, "f");
        __classPrivateFieldSet(this, _FlcAnimation_canvas, canvas, "f");
        __classPrivateFieldSet(this, _FlcAnimation_duration, duration, "f");
    }
    static fromBytes(bytes) {
        const reader = new Reader_1.default(bytes, 'FLC');
        reader.need(HEADER);
        if (reader.uint16(4) !== FLC || reader.uint16(12) !== 8) {
            throw new TypeError('Not a 256-colour FLC file.');
        }
        const width = reader.uint16(8), height = reader.uint16(10), directions = reader.uint16(96), framesPerDirection = reader.uint16(98), 
        // Every direction ends with one more frame, which leads back to its first.
        wanted = directions * (framesPerDirection + 1), decoded = [];
        if (width < 1 || height < 1 || directions < 1 || framesPerDirection < 1) {
            throw new TypeError("An FLC without Civ3's header.");
        }
        if (wanted > MAXIMUM_FRAMES || width * height * wanted > MAXIMUM_PIXELS) {
            throw new TypeError(`An FLC of ${wanted} ${width}×${height} frames is too large.`);
        }
        const pixels = new Uint8Array(width * height);
        let palette = Array.from({ length: 256 }, () => [0, 0, 0]);
        for (let offset = HEADER; decoded.length < wanted;) {
            const size = reader.uint32(offset);
            if (size < 6) {
                throw new TypeError('Corrupt FLC file.');
            }
            reader.need(offset + size);
            // Other chunks, such as the preview image, sit between the frames.
            if (reader.uint16(offset + 4) === FRAME) {
                const chunks = reader.uint16(offset + 6), end = offset + size;
                if (chunks > MAXIMUM_CHUNKS) {
                    throw new TypeError('Corrupt FLC frame.');
                }
                for (let i = 0, start = offset + 16; i < chunks; i++) {
                    const type = reader.uint16(start + 4), 
                    // Most of Civ3's files have rubbish for a palette's size, so it is
                    //  worked out from what the palette holds.
                    chunkSize = type === PALETTE
                        ? __classPrivateFieldGet(FlcAnimation, _a, "m", _FlcAnimation_paletteSize).call(FlcAnimation, reader, start)
                        : reader.uint32(start);
                    if (chunkSize < 6 || start + chunkSize > end) {
                        throw new TypeError('Corrupt FLC frame.');
                    }
                    palette = __classPrivateFieldGet(FlcAnimation, _a, "m", _FlcAnimation_chunk).call(FlcAnimation, type, bytes.subarray(start + 6, start + chunkSize), { width, height, pixels, palette });
                    start += chunkSize;
                }
                decoded.push(new FlcFrame(width, height, palette, pixels.slice()));
            }
            offset += size;
        }
        return new FlcAnimation(width, height, Array.from({ length: directions }, (_, direction) => decoded.slice(direction * (framesPerDirection + 1), direction * (framesPerDirection + 1) + framesPerDirection)), { x: reader.uint16(100), y: reader.uint16(102) }, { width: reader.uint16(104), height: reader.uint16(106) }, reader.uint32(108));
    }
    // The size of the canvas the frames were cropped from.
    canvas() {
        return { ...__classPrivateFieldGet(this, _FlcAnimation_canvas, "f") };
    }
    directions() {
        return __classPrivateFieldGet(this, _FlcAnimation_frames, "f").length;
    }
    // How long one direction's frames last, in milliseconds.
    duration() {
        return __classPrivateFieldGet(this, _FlcAnimation_duration, "f");
    }
    frame(direction, frame) {
        return __classPrivateFieldGet(this, _FlcAnimation_frames, "f")[direction][frame];
    }
    framesPerDirection() {
        return __classPrivateFieldGet(this, _FlcAnimation_frames, "f")[0].length;
    }
    height() {
        return __classPrivateFieldGet(this, _FlcAnimation_height, "f");
    }
    // Where the frames' top left corner sits on the canvas.
    offset() {
        return { ...__classPrivateFieldGet(this, _FlcAnimation_offset, "f") };
    }
    width() {
        return __classPrivateFieldGet(this, _FlcAnimation_width, "f");
    }
}
exports.FlcAnimation = FlcAnimation;
_a = FlcAnimation, _FlcAnimation_canvas = new WeakMap(), _FlcAnimation_duration = new WeakMap(), _FlcAnimation_frames = new WeakMap(), _FlcAnimation_height = new WeakMap(), _FlcAnimation_offset = new WeakMap(), _FlcAnimation_width = new WeakMap(), _FlcAnimation_paletteSize = function _FlcAnimation_paletteSize(reader, start) {
    let size = 8;
    for (let packets = reader.uint16(start + 6); packets > 0; packets--) {
        size += 2 + (reader.uint8(start + size + 1) || 256) * 3;
    }
    return size;
}, _FlcAnimation_chunk = function _FlcAnimation_chunk(type, data, { width, height, pixels, palette, }) {
    const reader = new Reader_1.default(data, 'FLC'), 
    // A run past the end of its line would spill into the next.
    check = (x, y) => {
        if (x > width || y >= height) {
            throw new TypeError('Corrupt FLC image data.');
        }
    };
    let offset = 0;
    if (type === PALETTE) {
        const packets = reader.uint16(0);
        if (packets === 0) {
            return palette;
        }
        const next = palette.slice();
        offset = 2;
        for (let i = 0, entry = 0; i < packets; i++) {
            entry += reader.uint8(offset);
            const count = reader.uint8(offset + 1) || 256;
            if (entry + count > 256) {
                throw new TypeError('Corrupt FLC palette.');
            }
            next.splice(entry, count, ...(0, IndexedImage_1.toPalette)(reader.bytes(offset + 2, count * 3)));
            entry += count;
            offset += 2 + count * 3;
        }
        return next;
    }
    if (type === BLACK) {
        pixels.fill(0);
    }
    if (type === LITERAL) {
        pixels.set(reader.bytes(0, width * height));
    }
    if (type === RUNS) {
        for (let y = 0; y < height; y++) {
            // The count of packets, which can overflow, so isn't used.
            offset++;
            for (let x = 0; x < width;) {
                const count = (reader.uint8(offset++) << 24) >> 24, length = Math.abs(count);
                if (count === 0) {
                    throw new TypeError('Corrupt FLC image data.');
                }
                check(x + length, y);
                if (count > 0) {
                    pixels.fill(reader.uint8(offset++), y * width + x, y * width + x + length);
                }
                else {
                    pixels.set(reader.bytes(offset, length), y * width + x);
                    offset += length;
                }
                x += length;
            }
        }
    }
    if (type === DELTA) {
        let lines = reader.uint16(0), y = 0;
        offset = 2;
        while (lines > 0) {
            const word = reader.uint16(offset);
            offset += 2;
            if (word >= 0xc000) {
                y += 0x10000 - word;
                continue;
            }
            check(0, y);
            // Only the last pixel of a line whose width is odd.
            if (word >= 0x8000) {
                pixels[y * width + width - 1] = word & 0xff;
                continue;
            }
            for (let i = 0, x = 0; i < word; i++) {
                x += reader.uint8(offset);
                const count = (reader.uint8(offset + 1) << 24) >> 24, length = Math.abs(count) * 2;
                offset += 2;
                check(x + length, y);
                if (count >= 0) {
                    pixels.set(reader.bytes(offset, length), y * width + x);
                    offset += length;
                }
                else {
                    const pair = reader.bytes(offset, 2);
                    for (let j = 0; j < length; j++) {
                        pixels[y * width + x + j] = pair[j & 1];
                    }
                    offset += 2;
                }
                x += length;
            }
            y++;
            lines--;
        }
    }
    return palette;
};
exports.default = FlcAnimation;
//# sourceMappingURL=FlcAnimation.js.map
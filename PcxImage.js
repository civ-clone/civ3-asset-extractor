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
var _PcxImage_height, _PcxImage_palette, _PcxImage_pixels, _PcxImage_width;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PcxImage = void 0;
const IndexedImage_1 = require("./IndexedImage");
const Reader_1 = require("./lib/Reader");
const HEADER = 128, 
// The palette is the last 768 bytes, after this marker.
PALETTE = 768, PALETTE_MARKER = 0x0c;
// A 256-colour PCX, as every one of Civ3's sheets is.
class PcxImage {
    constructor(width, height, palette, pixels) {
        _PcxImage_height.set(this, void 0);
        _PcxImage_palette.set(this, void 0);
        _PcxImage_pixels.set(this, void 0);
        _PcxImage_width.set(this, void 0);
        __classPrivateFieldSet(this, _PcxImage_width, width, "f");
        __classPrivateFieldSet(this, _PcxImage_height, height, "f");
        __classPrivateFieldSet(this, _PcxImage_palette, palette, "f");
        __classPrivateFieldSet(this, _PcxImage_pixels, pixels, "f");
    }
    static fromBytes(bytes) {
        if (bytes[0] !== 0x0a) {
            throw new TypeError('Not a PCX file.');
        }
        const reader = new Reader_1.default(bytes, 'PCX'), paletteStart = bytes.length - PALETTE;
        reader.need(HEADER);
        const encoding = bytes[2], bitsPerPixel = bytes[3], planes = bytes[65], bytesPerLine = reader.uint16(66), width = reader.uint16(8) - reader.uint16(4) + 1, height = reader.uint16(10) - reader.uint16(6) + 1;
        if (encoding !== 1 || bitsPerPixel !== 8 || planes !== 1) {
            throw new TypeError(`Expected a run-length encoded 256-colour PCX, not encoding ${encoding} with ${planes} planes of ${bitsPerPixel} bits.`);
        }
        if (width < 1 || height < 1 || bytesPerLine < width) {
            throw new TypeError('Corrupt PCX header.');
        }
        if (paletteStart - 1 < HEADER ||
            bytes[paletteStart - 1] !== PALETTE_MARKER) {
            throw new TypeError('Truncated PCX file: no 256-colour palette.');
        }
        const total = bytesPerLine * height;
        // Two bytes make 63 pixels at most, so a header that claims more is refused
        //  before any room is made for it.
        if (total > Math.ceil((paletteStart - 1 - HEADER) / 2) * 63) {
            throw new TypeError('Truncated PCX file.');
        }
        const pixels = new Uint8Array(width * height);
        // A line can be padded, and a run can go on into the next line, so this
        //  counts along the padded lines and keeps only what is inside the image.
        for (let offset = HEADER, position = 0; position < total;) {
            let value = bytes[offset++], run = 1;
            if (value >= 0xc0) {
                run = value & 0x3f;
                value = bytes[offset++];
            }
            if (offset > paletteStart - 1) {
                throw new TypeError('Truncated PCX file.');
            }
            for (; run > 0 && position < total; run--, position++) {
                const x = position % bytesPerLine;
                if (x < width) {
                    pixels[Math.floor(position / bytesPerLine) * width + x] = value;
                }
            }
        }
        return new PcxImage(width, height, (0, IndexedImage_1.toPalette)(bytes.subarray(paletteStart)), pixels);
    }
    colour(index) {
        return __classPrivateFieldGet(this, _PcxImage_palette, "f")[index];
    }
    height() {
        return __classPrivateFieldGet(this, _PcxImage_height, "f");
    }
    index(x, y) {
        return __classPrivateFieldGet(this, _PcxImage_pixels, "f")[y * __classPrivateFieldGet(this, _PcxImage_width, "f") + x];
    }
    width() {
        return __classPrivateFieldGet(this, _PcxImage_width, "f");
    }
}
exports.PcxImage = PcxImage;
_PcxImage_height = new WeakMap(), _PcxImage_palette = new WeakMap(), _PcxImage_pixels = new WeakMap(), _PcxImage_width = new WeakMap();
exports.default = PcxImage;
//# sourceMappingURL=PcxImage.js.map
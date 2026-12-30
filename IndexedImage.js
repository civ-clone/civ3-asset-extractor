"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toHex = exports.toPalette = void 0;
const toPalette = (bytes) => Array.from({ length: bytes.length / 3 }, (_, i) => [
    bytes[i * 3],
    bytes[i * 3 + 1],
    bytes[i * 3 + 2],
]);
exports.toPalette = toPalette;
const toHex = (colour) => '#' + colour.map((value) => value.toString(16).padStart(2, '0')).join('');
exports.toHex = toHex;
//# sourceMappingURL=IndexedImage.js.map
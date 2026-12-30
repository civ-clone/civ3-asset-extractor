"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readPlayerPalette = exports.playerColour = exports.playerKeys = exports.PLAYER_ENTRIES = void 0;
const IndexedImage_1 = require("./IndexedImage");
// The first 64 palette entries of a unit's picture are its player's colours.
exports.PLAYER_ENTRIES = 64;
// What those 64 are written as: one fixed colour each, the same in every
//  sprite, so that a renderer can swap exactly these for a player's own.
exports.playerKeys = Array.from({ length: exports.PLAYER_ENTRIES }, (_, entry) => [255, 0, entry * 4]);
const keys = new Set(exports.playerKeys.map(IndexedImage_1.toHex));
// The colour to write for `index`, in a picture that has players' colours. Any
//  other colour that happens to be a key moves by one, so it isn't swapped.
const playerColour = (image, index) => {
    if (index < exports.PLAYER_ENTRIES) {
        return exports.playerKeys[index];
    }
    const [r, g, b] = image.colour(index);
    return keys.has((0, IndexedImage_1.toHex)([r, g, b])) ? [r, g, b + 1] : [r, g, b];
};
exports.playerColour = playerColour;
// A player's 64 colours, in the order of `playerKeys`, from one of the
//  palettes in `Art/Units/Palettes`.
const readPlayerPalette = (image) => Array.from({ length: exports.PLAYER_ENTRIES }, (_, entry) => image.colour(entry));
exports.readPlayerPalette = readPlayerPalette;
//# sourceMappingURL=playerColours.js.map
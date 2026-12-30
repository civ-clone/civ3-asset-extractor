"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractAnimation = exports.readUnitAnimations = exports.directions = void 0;
const FlcAnimation_1 = require("./FlcAnimation");
const safeName_1 = require("./lib/safeName");
const playerColours_1 = require("./playerColours");
// The game's own order.
exports.directions = ['sw', 's', 'se', 'e', 'ne', 'n', 'nw', 'w'];
const TRANSPARENT = 255, 
// From here up, an entry is smoke, faintest first, then from `SHADOW` a
//  shadow, darkest first. Most palettes give both a filler colour, so how
//  strong each is drawn is a guess that looks right.
HAZE = 224, SHADOW = 240;
const entryColour = (frame, index) => {
    if (index >= SHADOW) {
        return [0, 0, 0, (TRANSPARENT - index) * 8];
    }
    if (index >= HAZE) {
        const level = index - HAZE, grey = 145 + level * 6;
        return [grey, grey, grey, 15 + level * 16];
    }
    return [...(0, playerColours_1.playerColour)(frame, index), 255];
};
// A unit's animations, by the name its `.INI` gives them in lower case
//  (`default`, `run`, `attack1`), as file names beside it.
const readUnitAnimations = (ini) => {
    const animations = {};
    let section = '';
    ini.split(/\r\n|\r|\n/).forEach((line) => {
        const heading = line.match(/^\s*\[(.+?)\]/), equals = line.indexOf('='), name = line.slice(0, Math.max(0, equals)).trim(), file = line.slice(equals + 1).trim();
        if (heading) {
            section = heading[1].toLowerCase();
        }
        else if (section === 'animations' &&
            /\.flc$/i.test(file) &&
            // The name becomes part of a path, so it can't be allowed to be one.
            /^[a-z0-9][a-z0-9 _-]*$/i.test(name) &&
            (0, safeName_1.isSafeName)(name)) {
            animations[name.toLowerCase()] = file;
        }
    });
    return animations;
};
exports.readUnitAnimations = readUnitAnimations;
// The RGBA to write for every palette entry. A direction's frames share their
//  palette, so this is worked out once for each, not for each pixel.
const lookUpTable = (frame) => {
    const table = new Uint8ClampedArray(256 * 4);
    for (let index = 0; index < TRANSPARENT; index++) {
        table.set(entryColour(frame, index), index * 4);
    }
    return table;
};
// Cuts a unit's animation, or with `still` only the first frame of each
//  direction.
const extractAnimation = (bytes, name, { still = false } = {}) => {
    const animation = FlcAnimation_1.default.fromBytes(bytes), frames = still ? 1 : animation.framesPerDirection(), width = animation.width(), height = animation.height(), sheetWidth = width * frames, data = new Uint8ClampedArray(sheetWidth * height * animation.directions() * 4), canvas = animation.canvas(), offset = animation.offset();
    let palette, table = new Uint8ClampedArray(0);
    for (let direction = 0; direction < animation.directions(); direction++) {
        for (let number = 0; number < frames; number++) {
            const frame = animation.frame(direction, number);
            if (frame.palette() !== palette) {
                palette = frame.palette();
                table = lookUpTable(frame);
            }
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const from = frame.index(x, y) * 4, to = ((direction * height + y) * sheetWidth + number * width + x) * 4;
                    data[to] = table[from];
                    data[to + 1] = table[from + 1];
                    data[to + 2] = table[from + 2];
                    data[to + 3] = table[from + 3];
                }
            }
        }
    }
    return {
        sprite: {
            name,
            width: sheetWidth,
            height: height * animation.directions(),
            data,
        },
        frame: { width, height },
        frames,
        duration: animation.duration(),
        offset: {
            x: offset.x - canvas.width / 2,
            y: offset.y - canvas.height / 2,
        },
    };
};
exports.extractAnimation = extractAnimation;
//# sourceMappingURL=units.js.map
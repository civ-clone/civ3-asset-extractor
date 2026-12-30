"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractSprites = exports.extractGrid = exports.cellNames = exports.neighboursName = void 0;
const PcxImage_1 = require("./PcxImage");
const playerColours_1 = require("./playerColours");
const clockwise = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
// `ne-sw`, clockwise from north, or `isolated`.
const neighboursName = (neighbours) => clockwise.filter((neighbour) => neighbours.includes(neighbour)).join('-') ||
    'isolated';
exports.neighboursName = neighboursName;
const step = (grid) => {
    var _a, _b;
    return ({
        x: (_a = grid.stepX) !== null && _a !== void 0 ? _a : grid.width,
        y: (_b = grid.stepY) !== null && _b !== void 0 ? _b : grid.height,
    });
};
const cellNames = (grid, sheetHeight) => {
    var _a, _b;
    const { names } = grid;
    if (Array.isArray(names)) {
        return names;
    }
    if (names.scheme === 'corners') {
        // The north corner changes fastest, so the digits are reversed.
        return Array.from({ length: 81 }, (_, cell) => cell.toString(3).padStart(4, '0').split('').reverse().join(''));
    }
    if (names.scheme === 'neighbours') {
        return Array.from({ length: 1 << names.bits.length }, (_, cell) => (0, exports.neighboursName)(names.bits.filter((_, bit) => cell & (1 << bit))));
    }
    const rows = Math.max(0, Math.floor((sheetHeight - ((_a = grid.y) !== null && _a !== void 0 ? _a : 0) - grid.height) / step(grid).y) + 1);
    return Array.from({ length: (_b = names.count) !== null && _b !== void 0 ? _b : rows * grid.columns }, (_, cell) => String(cell));
};
exports.cellNames = cellNames;
const extractGrid = (image, grid, { transparent = [254, 255], playerColours = false, } = {}) => {
    const names = (0, exports.cellNames)(grid, image.height()), { x: stepX, y: stepY } = step(grid), { x: left = 0, y: top = 0 } = grid, rows = Math.ceil(names.length / grid.columns), columns = Math.min(grid.columns, names.length);
    // A sheet that isn't laid out as expected is refused, not cut up wrongly.
    if (names.length === 0 ||
        left + (columns - 1) * stepX + grid.width > image.width() ||
        top + (rows - 1) * stepY + grid.height > image.height()) {
        throw new TypeError(`The ${grid.path} cells don't fit a ${image.width()}×${image.height()} sheet.`);
    }
    return names.flatMap((name, cell) => {
        if (name === null) {
            return [];
        }
        const originX = left + (cell % grid.columns) * stepX, originY = top + Math.floor(cell / grid.columns) * stepY, data = new Uint8ClampedArray(grid.width * grid.height * 4);
        let empty = true;
        for (let y = 0; y < grid.height; y++) {
            for (let x = 0; x < grid.width; x++) {
                const index = image.index(originX + x, originY + y);
                if (transparent.includes(index)) {
                    continue;
                }
                empty = false;
                data.set([
                    ...(playerColours
                        ? (0, playerColours_1.playerColour)(image, index)
                        : image.colour(index)),
                    255,
                ], (y * grid.width + x) * 4);
            }
        }
        // Sheets with room to spare have empty cells, which aren't sprites.
        return empty
            ? []
            : [
                {
                    name: grid.path + name,
                    width: grid.width,
                    height: grid.height,
                    data,
                },
            ];
    });
};
exports.extractGrid = extractGrid;
const extractSprites = (bytes, definition) => {
    const image = PcxImage_1.default.fromBytes(bytes), grids = definition.grids.filter(({ sheet }) => !sheet || (sheet[0] === image.width() && sheet[1] === image.height()));
    if (grids.length === 0) {
        throw new TypeError(`No known layout for a ${image.width()}×${image.height()} sheet.`);
    }
    return grids.flatMap((grid) => (0, exports.extractGrid)(image, grid, definition));
};
exports.extractSprites = extractSprites;
exports.default = exports.extractSprites;
//# sourceMappingURL=extractSprites.js.map
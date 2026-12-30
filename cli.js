#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const extractSprites_1 = require("./extractSprites");
const fs_1 = require("fs");
const path_1 = require("path");
const units_1 = require("./units");
const playerColours_1 = require("./playerColours");
const PcxImage_1 = require("./PcxImage");
const encodePng_1 = require("./lib/encodePng");
const findFiles_1 = require("./findFiles");
const IndexedImage_1 = require("./IndexedImage");
// Usage: civ3-asset-extractor [--animations] [path to Civ3] [output directory]
const args = process.argv.slice(2), animated = args.includes('--animations'), [source = '.', output = './assets'] = args.filter((arg) => arg !== '--animations'), fail = (message) => {
    console.error(message);
    process.exit(1);
};
if (!(0, fs_1.existsSync)(source) || !(0, fs_1.statSync)(source).isDirectory()) {
    fail(`No such directory: ${source}`);
}
const extractData = JSON.parse((0, fs_1.readFileSync)((0, path_1.join)(__dirname, 'extract-data.json')).toString()), 
// Only the folders the art is in: the game has thousands of other files.
//  A folder can be a link, so each real one is read once.
visited = new Set(), list = (directory) => {
    const real = (0, fs_1.realpathSync)(directory);
    if (visited.has(real)) {
        return [];
    }
    visited.add(real);
    return (0, fs_1.readdirSync)(directory).flatMap((name) => {
        const path = (0, path_1.join)(directory, name), stats = (0, fs_1.statSync)(path, { throwIfNoEntry: false });
        if (!(stats === null || stats === void 0 ? void 0 : stats.isDirectory())) {
            return stats ? [(0, path_1.relative)(source, path)] : [];
        }
        return directory !== source || /^(art|civ3ptw|conquests)$/i.test(name)
            ? list(path)
            : [];
    });
}, found = (0, findFiles_1.findFiles)(list(source), extractData), required = found.missing.filter((file) => !extractData.files[file].optional), read = (path) => (0, fs_1.readFileSync)((0, path_1.join)(source, path)), root = (0, path_1.resolve)(output), written = new Set(), write = ({ name, width, height, data }) => {
    const path = (0, path_1.resolve)(root, `${name}.png`), 
    // Two names can be one file where case doesn't count.
    key = path.toLowerCase();
    if (!path.startsWith(root.endsWith(path_1.sep) ? root : root + path_1.sep)) {
        throw new Error(`${name} is outside the output directory.`);
    }
    if (written.has(key)) {
        throw new Error(`${name} has already been written from another file.`);
    }
    written.add(key);
    (0, fs_1.mkdirSync)((0, path_1.dirname)(path), { recursive: true });
    (0, fs_1.writeFileSync)(path, (0, encodePng_1.default)(width, height, data));
}, 
// One damaged file shouldn't stop the other thousand.
attempt = (path, extract) => {
    try {
        extract();
    }
    catch (error) {
        console.log(`Skipping ${path}: ${error.message}`);
    }
};
if (required.length > 0) {
    fail(`Missing from ${source}: ${required.join(', ')}.`);
}
const metadata = {
    colours: { keys: playerColours_1.playerKeys.map(IndexedImage_1.toHex), players: [] },
    units: {},
};
found.palettes.forEach((path, player) => {
    metadata.colours.players[player] = null;
    attempt(path, () => {
        metadata.colours.players[player] = (0, playerColours_1.readPlayerPalette)(PcxImage_1.default.fromBytes(read(path))).map(IndexedImage_1.toHex);
    });
});
found.missing.forEach((file) => console.log(`No ${file}, so skipping its sprites.`));
Object.entries(found.sheets).forEach(([file, path]) => {
    const extract = () => {
        const sprites = (0, extractSprites_1.extractSprites)(read(path), extractData.files[file]);
        sprites.forEach(write);
        console.log(`Wrote ${sprites.length} sprites from ${path}.`);
    };
    if (extractData.files[file].optional) {
        attempt(path, extract);
        return;
    }
    try {
        extract();
    }
    catch (error) {
        fail(`Can't read ${path}: ${error.message}`);
    }
});
Object.entries(found.units).forEach(([unit, ini]) => attempt(ini, () => Object.entries((0, units_1.readUnitAnimations)(read(ini).toString('latin1')))
    .filter(([name]) => animated || name === 'default')
    .forEach(([name, file]) => {
    const path = found.animation(unit, file);
    if (path === undefined) {
        console.log(`No ${file} for ${unit}, so skipping its ${name}.`);
        return;
    }
    attempt(path, () => {
        const { sprite, ...details } = (0, units_1.extractAnimation)(read(path), `units/${unit.replace(/ /g, '-')}/${name.replace(/ /g, '-')}`, { still: !animated });
        write(sprite);
        metadata.units[sprite.name] = details;
    });
})));
console.log(`Wrote ${Object.keys(metadata.units).length} units' animations.`);
(0, fs_1.mkdirSync)(output, { recursive: true });
(0, fs_1.writeFileSync)((0, path_1.join)(output, 'metadata.json'), JSON.stringify(metadata, null, 2) + '\n');
//# sourceMappingURL=cli.js.map
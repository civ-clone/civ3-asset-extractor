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
list = (directory) => (0, fs_1.readdirSync)(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = (0, path_1.join)(directory, entry.name);
    if (!entry.isDirectory()) {
        return [(0, path_1.relative)(source, path)];
    }
    return directory !== source ||
        /^(art|civ3ptw|conquests)$/i.test(entry.name)
        ? list(path)
        : [];
}), found = (0, findFiles_1.findFiles)(list(source), extractData), required = found.missing.filter((file) => !extractData.files[file].optional), read = (path) => (0, fs_1.readFileSync)((0, path_1.join)(source, path)), write = ({ name, width, height, data }) => {
    const path = (0, path_1.join)(output, `${name}.png`);
    (0, fs_1.mkdirSync)((0, path_1.dirname)(path), { recursive: true });
    (0, fs_1.writeFileSync)(path, (0, encodePng_1.default)(width, height, data));
}, metadata = {
    colours: {
        keys: playerColours_1.playerKeys.map(IndexedImage_1.toHex),
        players: found.palettes.map((path) => (0, playerColours_1.readPlayerPalette)(PcxImage_1.default.fromBytes(read(path))).map(IndexedImage_1.toHex)),
    },
    units: {},
};
if (required.length > 0) {
    fail(`Missing from ${source}: ${required.join(', ')}.`);
}
found.missing.forEach((file) => console.log(`No ${file}, so skipping its sprites.`));
Object.entries(found.sheets).forEach(([file, path]) => {
    const sprites = (0, extractSprites_1.extractSprites)(read(path), extractData.files[file]);
    sprites.forEach(write);
    console.log(`Wrote ${sprites.length} sprites from ${path}.`);
});
Object.entries(found.units).forEach(([unit, ini]) => {
    const animations = Object.entries((0, units_1.readUnitAnimations)(read(ini).toString('latin1'))).filter(([name]) => animated || name === 'default');
    animations.forEach(([name, file]) => {
        const path = found.animation(unit, file);
        if (path === undefined) {
            console.log(`No ${file} for ${unit}, so skipping its ${name}.`);
            return;
        }
        try {
            const { sprite, ...details } = (0, units_1.extractAnimation)(read(path), `units/${unit.replace(/ /g, '-')}/${name}`, { still: !animated });
            write(sprite);
            metadata.units[sprite.name] = details;
        }
        catch (error) {
            // One damaged animation shouldn't stop the other thousand.
            console.log(`Skipping ${path}: ${error.message}`);
        }
    });
});
console.log(`Wrote ${Object.keys(metadata.units).length} units' animations.`);
(0, fs_1.mkdirSync)(output, { recursive: true });
(0, fs_1.writeFileSync)((0, path_1.join)(output, 'metadata.json'), JSON.stringify(metadata, null, 2) + '\n');
//# sourceMappingURL=cli.js.map
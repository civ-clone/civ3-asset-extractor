#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const extractSprites_1 = require("./extractSprites");
const Output_1 = require("./lib/Output");
const fs_1 = require("fs");
const units_1 = require("./units");
const playerColours_1 = require("./playerColours");
const PcxImage_1 = require("./PcxImage");
const encodePng_1 = require("./lib/encodePng");
const findFiles_1 = require("./findFiles");
const path_1 = require("path");
const listFiles_1 = require("./lib/listFiles");
const IndexedImage_1 = require("./IndexedImage");
// Usage: civ3-asset-extractor [--animations] [path to Civ3] [output directory]
const DEFAULT_OUTPUT = './assets', 
// The largest file this reads from the game is under 1MB.
MAXIMUM_SIZE = 1 << 26, args = process.argv.slice(2), animated = args.includes('--animations'), [source = '.', output = DEFAULT_OUTPUT] = args.filter((arg) => arg !== '--animations'), message = (error) => error.message, 
// One damaged file shouldn't stop the other thousand.
attempt = (path, extract) => {
    try {
        extract();
    }
    catch (error) {
        if (error instanceof Output_1.OutputError) {
            throw error;
        }
        console.log(`Skipping ${path}: ${message(error)}`);
    }
};
const run = () => {
    var _a;
    if (!(0, fs_1.existsSync)(source) || !(0, fs_1.statSync)(source).isDirectory()) {
        throw new Error(`No such directory: ${source}`);
    }
    // One that was asked for can be a link, but not one that came with the game.
    if (args.filter((arg) => arg !== '--animations').length < 2 &&
        ((_a = (0, fs_1.lstatSync)(DEFAULT_OUTPUT, { throwIfNoEntry: false })) === null || _a === void 0 ? void 0 : _a.isSymbolicLink())) {
        throw new Error(`${DEFAULT_OUTPUT} is a link: name the output directory.`);
    }
    const extractData = JSON.parse((0, fs_1.readFileSync)((0, path_1.join)(__dirname, 'extract-data.json')).toString()), found = (0, findFiles_1.findFiles)((0, listFiles_1.listFiles)(source, (line) => console.log(line)), extractData), isRequired = (file) => !extractData.files[file].optional, required = found.missing.filter(isRequired), read = (path) => {
        if ((0, fs_1.statSync)((0, path_1.join)(source, path)).size > MAXIMUM_SIZE) {
            throw new Error("Too large to be one of the game's.");
        }
        return (0, fs_1.readFileSync)((0, path_1.join)(source, path));
    }, out = new Output_1.Output(output), write = ({ name, width, height, data }) => out.write(`${name}.png`, (0, encodePng_1.default)(width, height, data)), metadata = {
        colours: { keys: playerColours_1.playerKeys.map(IndexedImage_1.toHex), players: [] },
        units: {},
    };
    if (required.length > 0) {
        throw new Error(`Missing from ${source}: ${required.join(', ')}.`);
    }
    // Read before anything is written, as there is no use in going on without.
    const ground = Object.entries(found.sheets)
        .filter(([file]) => isRequired(file))
        .map(([file, path]) => {
        try {
            return {
                path,
                sprites: (0, extractSprites_1.extractSprites)(read(path), extractData.files[file]),
            };
        }
        catch (error) {
            throw new Error(`Can't read ${path}: ${message(error)}`);
        }
    });
    found.palettes.forEach((path, player) => {
        metadata.colours.players[player] = null;
        if (path === undefined) {
            console.log(`No colours for player ${player}.`);
            return;
        }
        attempt(path, () => {
            metadata.colours.players[player] = (0, playerColours_1.readPlayerPalette)(PcxImage_1.default.fromBytes(read(path))).map(IndexedImage_1.toHex);
        });
    });
    found.missing.forEach((file) => console.log(`No ${file}, so skipping its sprites.`));
    const writeAll = (path, sprites) => {
        sprites.forEach(write);
        console.log(`Wrote ${sprites.length} sprites from ${path}.`);
    };
    ground.forEach(({ path, sprites }) => writeAll(path, sprites));
    Object.entries(found.sheets)
        .filter(([file]) => !isRequired(file))
        .forEach(([file, path]) => attempt(path, () => writeAll(path, (0, extractSprites_1.extractSprites)(read(path), extractData.files[file]))));
    Object.entries(found.units).forEach(([unit, ini]) => attempt(ini, () => {
        const animations = Object.entries((0, units_1.readUnitAnimations)(read(ini).toString('latin1'))).filter(([name]) => animated || name === 'default');
        if (animations.length === 0) {
            throw new Error('It names no animation to use.');
        }
        animations.forEach(([name, file]) => {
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
        });
    }));
    console.log(`Wrote ${Object.keys(metadata.units).length} units' animations.`);
    out.write('metadata.json', JSON.stringify(metadata, null, 2) + '\n');
};
try {
    run();
}
catch (error) {
    console.error(message(error));
    process.exitCode = 1;
}
//# sourceMappingURL=cli.js.map
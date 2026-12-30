"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findFiles = exports.editions = void 0;
const safeName_1 = require("./lib/safeName");
// Conquests and Play the World add to the game's own folders, and a file of
//  theirs replaces one of the same name. Newest first.
exports.editions = ['conquests/', 'civ3ptw/', ''];
const normalise = (path) => path.replace(/\\/g, '/').toLowerCase();
// Sorts out which of `paths` to read, from a listing of the game's folder: the
//  command line's, or a browser's `webkitRelativePath`s. They can start with
//  any folder, as long as it is the same one.
const findFiles = (paths, data) => {
    var _a;
    const normalised = new Map(paths.map((path) => [normalise(path), path])), 
    // The expansions beside each folder's `Art`.
    expansions = new Map();
    [...normalised.keys()].forEach((key) => {
        var _a, _b;
        const [, folder, edition] = (_a = key.match(/^(.*\/)?(conquests|civ3ptw)\/art\//)) !== null && _a !== void 0 ? _a : [];
        if (edition !== undefined) {
            expansions.set(folder !== null && folder !== void 0 ? folder : '', ((_b = expansions.get(folder !== null && folder !== void 0 ? folder : '')) !== null && _b !== void 0 ? _b : new Set()).add(edition));
        }
    });
    const // The game's folder is the one that holds the ground's first sheet. A copy
    //  deeper down is a backup or a scenario's, and of two games side by side
    //  the one with more expansions is taken.
    root = (_a = [...normalised.keys()]
        .filter((path) => /(^|\/)art\/terrain\/xtgc\.pcx$/.test(path))
        .map((path) => path.slice(0, -'art/terrain/xtgc.pcx'.length))
        .map((path) => {
        var _a, _b;
        return ({
            path,
            depth: path.split('/').length,
            expansions: (_b = (_a = expansions.get(path)) === null || _a === void 0 ? void 0 : _a.size) !== null && _b !== void 0 ? _b : 0,
        });
    })
        .sort((a, b) => a.depth - b.depth || b.expansions - a.expansions)[0]) === null || _a === void 0 ? void 0 : _a.path, sheets = {}, missing = [], palettes = [], 
    // Without a prototype, as a folder can have any name.
    units = Object.create(null), newest = (file) => {
        const edition = exports.editions.find((edition) => normalised.has(root + edition + normalise(file)));
        return edition === undefined
            ? undefined
            : normalised.get(root + edition + normalise(file));
    };
    if (root === undefined) {
        return {
            sheets,
            missing: Object.keys(data.files),
            palettes,
            units,
            animation: () => undefined,
        };
    }
    Object.keys(data.files).forEach((file) => {
        const path = newest(file);
        if (path === undefined) {
            missing.push(file);
        }
        else {
            sheets[file] = path;
        }
    });
    for (let player = 0; player < 100; player++) {
        const path = newest(`Art/Units/Palettes/ntp${String(player).padStart(2, '0')}.pcx`);
        if (path !== undefined) {
            while (palettes.length < player) {
                palettes.push(undefined);
            }
            palettes.push(path);
        }
    }
    exports.editions.forEach((edition) => {
        const folder = `${root}${edition}art/units/`;
        [...normalised].forEach(([key, path]) => {
            var _a;
            const [unit, file, ...rest] = key.startsWith(folder)
                ? key.slice(folder.length).split('/')
                : [];
            // A folder can hold a spare `.INI` as well as the unit's own.
            if (file === `${unit}.ini` && rest.length === 0 && (0, safeName_1.isSafeName)(unit)) {
                (_a = units[unit]) !== null && _a !== void 0 ? _a : (units[unit] = path);
            }
        });
    });
    return {
        sheets,
        missing,
        palettes,
        units,
        animation: (unit, name) => {
            const folders = [];
            `Art/Units/${unit}/${name}`
                .replace(/\\/g, '/')
                .split('/')
                .forEach((part) => {
                if (part === '..') {
                    folders.pop();
                }
                else if (part !== '.' && part !== '') {
                    folders.push(part);
                }
            });
            return newest(folders.join('/'));
        },
    };
};
exports.findFiles = findFiles;
//# sourceMappingURL=findFiles.js.map
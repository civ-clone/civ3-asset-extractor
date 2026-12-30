"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findFiles = exports.editions = void 0;
// Conquests and Play the World add to the game's own folders, and a file of
//  theirs replaces one of the same name. Newest first.
exports.editions = ['conquests/', 'civ3ptw/', ''];
const normalise = (path) => path.replace(/\\/g, '/').toLowerCase();
// Sorts out which of `paths` to read, from a listing of the game's folder: the
//  command line's, or a browser's `webkitRelativePath`s. They can start with
//  any folder, as long as it is the same one.
const findFiles = (paths, data) => {
    const normalised = new Map(paths.map((path) => [normalise(path), path])), depth = (path) => path.split('/').length, expansions = (path) => exports.editions.filter((edition) => edition !== '' &&
        [...normalised.keys()].some((key) => key.startsWith(`${path}${edition}art/`))).length, 
    // The game's folder is the one that holds the ground's first sheet. A copy
    //  deeper down is a backup or a scenario's, and of two games side by side
    //  the one with more expansions is taken.
    root = [...normalised.keys()]
        .filter((path) => /(^|\/)art\/terrain\/xtgc\.pcx$/.test(path))
        .map((path) => path.slice(0, -'art/terrain/xtgc.pcx'.length))
        .sort((a, b) => depth(a) - depth(b) || expansions(b) - expansions(a))[0], sheets = {}, missing = [], palettes = [], 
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
    for (let player = 0;; player++) {
        const path = newest(`Art/Units/Palettes/ntp${String(player).padStart(2, '0')}.pcx`);
        if (path === undefined) {
            break;
        }
        palettes.push(path);
    }
    exports.editions.forEach((edition) => {
        const folder = `${root}${edition}art/units/`;
        [...normalised].forEach(([key, path]) => {
            var _a;
            const [unit, file, ...rest] = key.startsWith(folder)
                ? key.slice(folder.length).split('/')
                : [];
            // A folder can hold a spare `.INI` as well as the unit's own.
            if (file === `${unit}.ini` && rest.length === 0) {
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
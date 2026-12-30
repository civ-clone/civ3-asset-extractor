"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listFiles = void 0;
const fs_1 = require("fs");
const path_1 = require("path");
// Far more than the game has: this stops at a link to a whole disk.
const MAXIMUM = 200000;
// Every file in `source`'s art folders, as paths from it. The rest of the game
//  is left alone. Linked folders are followed, but only once every real one
//  has been read, so a link never takes the place of what it leads to.
const listFiles = (source, report) => {
    var _a;
    const files = [], visited = new Set(), links = [], queue = [source], attempt = (path, look) => {
        try {
            look();
        }
        catch (error) {
            report(`Skipping ${path}: ${error.message}`);
        }
    };
    while (queue.length > 0 || links.length > 0) {
        const directory = ((_a = queue.pop()) !== null && _a !== void 0 ? _a : links.shift());
        attempt(directory, () => {
            const real = (0, fs_1.realpathSync)(directory);
            if (visited.has(real)) {
                // Only a link can lead back to a folder.
                report(`Skipping ${directory}: a link to ${real}, already read.`);
                return;
            }
            visited.add(real);
            (0, fs_1.readdirSync)(directory).forEach((name) => {
                const path = (0, path_1.join)(directory, name);
                if (directory === source && !/^(art|civ3ptw|conquests)$/i.test(name)) {
                    return;
                }
                attempt(path, () => {
                    const link = (0, fs_1.lstatSync)(path).isSymbolicLink(), stats = (0, fs_1.statSync)(path);
                    if (stats.isDirectory()) {
                        (link ? links : queue).push(path);
                    }
                    else if (stats.isFile()) {
                        files.push((0, path_1.relative)(source, path));
                    }
                });
            });
        });
        if (files.length > MAXIMUM) {
            throw new Error(`${source} has too many files to be the game.`);
        }
    }
    // So that the order doesn't depend on the disk's.
    return files.sort();
};
exports.listFiles = listFiles;
exports.default = exports.listFiles;
//# sourceMappingURL=listFiles.js.map
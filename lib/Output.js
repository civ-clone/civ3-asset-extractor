"use strict";
var __classPrivateFieldSet = (this && this.__classPrivateFieldSet) || function (receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
};
var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var _Output_instances, _Output_ready, _Output_root, _Output_written, _Output_makeDirectories;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Output = exports.OutputError = void 0;
const fs_1 = require("fs");
const path_1 = require("path");
const safeName_1 = require("./safeName");
// The output itself can't be written, so there is no use in going on.
class OutputError extends Error {
}
exports.OutputError = OutputError;
// Writes files inside one directory, whatever is there already. The game's
//  folder can hold the output, so what is in it is no more trusted than the
//  rest: links in it aren't followed out.
class Output {
    constructor(root) {
        _Output_instances.add(this);
        _Output_ready.set(this, new Set());
        _Output_root.set(this, void 0);
        _Output_written.set(this, new Set());
        __classPrivateFieldSet(this, _Output_root, (0, path_1.resolve)(root), "f");
    }
    // `name` is a path from the directory, with `/` between its parts.
    write(name, data) {
        const parts = name.split('/'), 
        // Two names can be one file, where case and accents are compared loosely.
        key = name.normalize('NFKC').toUpperCase().toLowerCase();
        if (!parts.every(safeName_1.isSafeName)) {
            throw new Error(`${name} can't be used as a file's name.`);
        }
        if (__classPrivateFieldGet(this, _Output_written, "f").has(key)) {
            throw new Error(`${name} has already been written from another file.`);
        }
        __classPrivateFieldGet(this, _Output_written, "f").add(key);
        try {
            __classPrivateFieldGet(this, _Output_instances, "m", _Output_makeDirectories).call(this, parts.slice(0, -1));
            const path = (0, path_1.join)(__classPrivateFieldGet(this, _Output_root, "f"), ...parts);
            // Replaced rather than written over, which would follow a link.
            if ((0, fs_1.lstatSync)(path, { throwIfNoEntry: false })) {
                (0, fs_1.unlinkSync)(path);
            }
            (0, fs_1.writeFileSync)(path, data, { flag: 'wx' });
        }
        catch (error) {
            throw new OutputError(`Can't write ${name} to ${__classPrivateFieldGet(this, _Output_root, "f")}: ${error.message}`);
        }
    }
}
exports.Output = Output;
_Output_ready = new WeakMap(), _Output_root = new WeakMap(), _Output_written = new WeakMap(), _Output_instances = new WeakSet(), _Output_makeDirectories = function _Output_makeDirectories(parts) {
    if (!(0, fs_1.existsSync)(__classPrivateFieldGet(this, _Output_root, "f"))) {
        (0, fs_1.mkdirSync)(__classPrivateFieldGet(this, _Output_root, "f"), { recursive: true });
    }
    parts.reduce((parent, part) => {
        const path = (0, path_1.join)(parent, part);
        if (!__classPrivateFieldGet(this, _Output_ready, "f").has(path)) {
            const stats = (0, fs_1.lstatSync)(path, { throwIfNoEntry: false });
            if (stats === null || stats === void 0 ? void 0 : stats.isSymbolicLink()) {
                throw new Error(`${path} is a link.`);
            }
            if (!stats) {
                (0, fs_1.mkdirSync)(path);
            }
            __classPrivateFieldGet(this, _Output_ready, "f").add(path);
        }
        return path;
    }, __classPrivateFieldGet(this, _Output_root, "f"));
};
exports.default = Output;
//# sourceMappingURL=Output.js.map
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
var _Reader_bytes, _Reader_kind;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Reader = void 0;
// Reads little-endian numbers, and fails on a half-copied file rather than
//  carrying on with `undefined`.
class Reader {
    constructor(bytes, kind) {
        _Reader_bytes.set(this, void 0);
        _Reader_kind.set(this, void 0);
        __classPrivateFieldSet(this, _Reader_bytes, bytes, "f");
        __classPrivateFieldSet(this, _Reader_kind, kind, "f");
    }
    need(end) {
        if (end > __classPrivateFieldGet(this, _Reader_bytes, "f").length) {
            throw new TypeError(`Truncated ${__classPrivateFieldGet(this, _Reader_kind, "f")} file.`);
        }
    }
    uint8(offset) {
        this.need(offset + 1);
        return __classPrivateFieldGet(this, _Reader_bytes, "f")[offset];
    }
    uint16(offset) {
        this.need(offset + 2);
        return __classPrivateFieldGet(this, _Reader_bytes, "f")[offset] | (__classPrivateFieldGet(this, _Reader_bytes, "f")[offset + 1] << 8);
    }
    uint32(offset) {
        return this.uint16(offset) + this.uint16(offset + 2) * 0x10000;
    }
    bytes(offset, length) {
        this.need(offset + length);
        return __classPrivateFieldGet(this, _Reader_bytes, "f").subarray(offset, offset + length);
    }
}
exports.Reader = Reader;
_Reader_bytes = new WeakMap(), _Reader_kind = new WeakMap();
exports.default = Reader;
//# sourceMappingURL=Reader.js.map
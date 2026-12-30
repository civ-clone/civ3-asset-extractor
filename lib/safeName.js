"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSafeName = void 0;
// Whether a name from the game's folder can be part of a path that is written:
//  not a path itself, nor a name that means something else to Windows.
const isSafeName = (name) => !/[\\/:*?"<>|\u0000-\u001f]/.test(name) &&
    !/^[. ]|[. ]$/.test(name) &&
    !/^(aux|con|nul|prn|com\d|lpt\d)(\.|$)/i.test(name) &&
    name !== '';
exports.isSafeName = isSafeName;
exports.default = exports.isSafeName;
//# sourceMappingURL=safeName.js.map
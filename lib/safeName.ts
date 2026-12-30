// Whether a name from the game's folder can be part of a path that is written:
//  not a path itself, nor a name that means something else to Windows.
export const isSafeName = (name: string): boolean =>
  !/[\\/:*?"<>|\u0000-\u001f]/.test(name) &&
  !/^[. ]|[. ]$/.test(name) &&
  !/^(aux|con|nul|prn|com\d|lpt\d)(\.|$)/i.test(name) &&
  name !== '';

export default isSafeName;

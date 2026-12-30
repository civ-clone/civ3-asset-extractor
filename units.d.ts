import { Sprite } from './extractSprites';
export declare const directions: readonly [
  'sw',
  's',
  'se',
  'e',
  'ne',
  'n',
  'nw',
  'w'
];
export type UnitAnimation = {
  sprite: Sprite;
  frame: {
    width: number;
    height: number;
  };
  frames: number;
  duration: number;
  offset: {
    x: number;
    y: number;
  };
};
export declare const readUnitAnimations: (ini: string) => {
  [name: string]: string;
};
export declare const extractAnimation: (
  bytes: Uint8Array,
  name: string,
  {
    still,
  }?: {
    still?: boolean | undefined;
  }
) => UnitAnimation;

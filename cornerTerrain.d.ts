import { Sprite } from './extractSprites';
export type Terrain =
  | 'coast'
  | 'desert'
  | 'grassland'
  | 'ocean'
  | 'plains'
  | 'sea'
  | 'tundra';
export type Corners<T = Terrain> = [north: T, west: T, east: T, south: T];
export declare const cornerSheets: {
  name: string;
  terrains: [Terrain, Terrain, Terrain];
}[];
export declare const cornerPictures: (corners: Corners<Terrain>) => string[];
export declare const hasCornerPicture: (corners: Corners<Terrain>) => boolean;
export declare const composeCorners: (
  corners: Corners<Terrain>,
  sprite: (name: string) => Sprite
) => Sprite;

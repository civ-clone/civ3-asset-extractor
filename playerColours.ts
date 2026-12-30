import { Colour, IndexedImage, toHex } from './IndexedImage';

// The first 64 palette entries of a unit's picture are its player's colours.
export const PLAYER_ENTRIES = 64;

// What those 64 are written as: one fixed colour each, the same in every
//  sprite, so that a renderer can swap exactly these for a player's own.
export const playerKeys: Colour[] = Array.from(
  { length: PLAYER_ENTRIES },
  (_, entry): Colour => [255, 0, entry * 4]
);

const keys = new Set(playerKeys.map(toHex));

// The colour to write for `index`, in a picture that has players' colours. Any
//  other colour that happens to be a key moves by one, so it isn't swapped.
export const playerColour = (image: IndexedImage, index: number): Colour => {
  if (index < PLAYER_ENTRIES) {
    return playerKeys[index];
  }

  const [r, g, b] = image.colour(index);

  return keys.has(toHex([r, g, b])) ? [r, g, b + 1] : [r, g, b];
};

// A player's 64 colours, in the order of `playerKeys`, from one of the
//  palettes in `Art/Units/Palettes`.
export const readPlayerPalette = (image: IndexedImage): Colour[] =>
  Array.from({ length: PLAYER_ENTRIES }, (_, entry) => image.colour(entry));

import { Sprite } from './extractSprites';

// Civ3 draws its ground by corners. Each picture is a 128×64 diamond whose four
//  corners are the centres of four tiles, so it covers a quarter of each:
//
//       north tile
//   west tile   east tile
//       south tile
//
//  A sheet has all 81 ways three terrains can meet at those four corners.
//  Every tile of the 91 maps that come with the game is drawn this way.
export type Terrain =
  | 'coast'
  | 'desert'
  | 'grassland'
  | 'ocean'
  | 'plains'
  | 'sea'
  | 'tundra';

export type Corners<T = Terrain> = [north: T, west: T, east: T, south: T];

// The sheets, by the terrains their digits 0, 1 and 2 stand for. The order is
//  the one the game's own map files number them in.
export const cornerSheets: {
  name: string;
  terrains: [Terrain, Terrain, Terrain];
}[] = [
  {
    name: 'tundra-grassland-coast',
    terrains: ['tundra', 'grassland', 'coast'],
  },
  {
    name: 'plains-grassland-coast',
    terrains: ['plains', 'grassland', 'coast'],
  },
  {
    name: 'desert-grassland-coast',
    terrains: ['desert', 'grassland', 'coast'],
  },
  { name: 'desert-plains-coast', terrains: ['desert', 'plains', 'coast'] },
  {
    name: 'desert-grassland-plains',
    terrains: ['desert', 'grassland', 'plains'],
  },
  {
    name: 'grassland-grassland-coast',
    terrains: ['grassland', 'grassland', 'coast'],
  },
  { name: 'coast-sea-ocean', terrains: ['coast', 'sea', 'ocean'] },
  { name: 'sea-sea-sea', terrains: ['sea', 'sea', 'sea'] },
  { name: 'ocean-ocean-ocean', terrains: ['ocean', 'ocean', 'ocean'] },
];

// With one terrain at all four corners, the game keeps to one sheet for these.
const uniformSheets: { [terrain in Terrain]?: string } = {
  coast: 'coast-sea-ocean',
  grassland: 'grassland-grassland-coast',
  ocean: 'ocean-ocean-ocean',
  sea: 'sea-sea-sea',
};

const CORNERS = 'terrain/corners/';

// Every picture the game would use for these terrains, of which it takes any
//  one at random. Empty when no sheet has all of them.
export const cornerPictures = (corners: Corners): string[] => {
  const uniform = corners.every((terrain) => terrain === corners[0])
    ? uniformSheets[corners[0]]
    : undefined;

  return cornerSheets
    .filter(({ name }) => uniform === undefined || name === uniform)
    .flatMap(({ name, terrains }) =>
      corners
        .reduce<string[]>(
          (all, corner) =>
            all.flatMap((digits) =>
              terrains.flatMap((terrain, digit) =>
                terrain === corner ? [digits + digit] : []
              )
            ),
          ['']
        )
        // The sheet with grassland twice is only used, beside coast, where at
        //  least one corner is its first grassland.
        .filter(
          (digits) =>
            uniform !== undefined ||
            terrains[0] !== terrains[1] ||
            digits.includes('0')
        )
        .map((digits) => `${CORNERS}${name}/${digits}`)
    );
};

export const hasCornerPicture = (corners: Corners): boolean =>
  cornerPictures(corners).length > 0;

const WIDTH = 128,
  HEIGHT = 64,
  smoothstep = (value: number) => {
    const t = Math.min(1, Math.max(0, value));

    return t * t * (3 - 2 * t);
  };

// Draws corners no sheet has, such as tundra beside desert, or four terrains at
//  once. Civ3 never makes such a map, but other games do.
//
//  Two pictures meet along an edge, which has only two terrains. So each edge
//  is drawn from the sheets where they have that pair, and is otherwise a fade
//  from one terrain to the other. Either way it depends on nothing but that
//  pair, so it meets the picture beside it. The four edges then blend towards
//  the middle.
export const composeCorners = (
  corners: Corners,
  sprite: (name: string) => Sprite
): Sprite => {
  const [north, west, east, south] = corners,
    picture = (of: Corners): Sprite => {
      const found = sprite(cornerPictures(of)[0]);

      if (found.width !== WIDTH || found.height !== HEIGHT) {
        throw new TypeError(`Expected ${WIDTH}×${HEIGHT} terrain.`);
      }

      return found;
    },
    all = (terrain: Terrain) => picture([terrain, terrain, terrain, terrain]),
    // `across` runs from the north-west edge to the south-east one, and `down`
    //  from the north-east edge to the south-west one.
    edges = [
      { from: north, to: east, corners: [north, north, east, east] },
      { from: west, to: south, corners: [west, west, south, south] },
      { from: north, to: west, corners: [north, west, north, west] },
      { from: east, to: south, corners: [east, south, east, south] },
    ].map(({ from, to, corners }) =>
      hasCornerPicture(corners as Corners)
        ? { whole: picture(corners as Corners).data }
        : { from: all(from).data, to: all(to).data }
    ),
    { data: outline } = all(north),
    data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);

  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const at = (y * WIDTH + x) * 4;

      if (outline[at + 3] === 0) {
        continue;
      }

      const right = (x + 0.5 - WIDTH / 2) / WIDTH,
        below = (y + 0.5) / HEIGHT,
        clamp = (value: number) => Math.min(1, Math.max(0, value)),
        across = clamp(below + right),
        down = clamp(below - right),
        along = [across, across, down, down],
        distances = [down, 1 - down, across, 1 - across],
        weights = distances.map((distance) => 1 / (distance + 0.02) ** 3),
        total = weights.reduce((sum, weight) => sum + weight, 0);

      for (let channel = 0; channel < 3; channel++) {
        data[at + channel] = edges.reduce((sum, edge, i) => {
          const fade = smoothstep((along[i] - 0.25) / 0.5),
            value =
              edge.whole !== undefined
                ? edge.whole[at + channel]
                : edge.from![at + channel] * (1 - fade) +
                  edge.to![at + channel] * fade;

          return sum + (value * weights[i]) / total;
        }, 0);
      }

      data[at + 3] = 255;
    }
  }

  return {
    name: `${CORNERS}composed/${corners.join('-')}`,
    width: WIDTH,
    height: HEIGHT,
    data,
  };
};

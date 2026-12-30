"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.composeCorners = exports.hasCornerPicture = exports.cornerPictures = exports.cornerSheets = void 0;
// The sheets, by the terrains their digits 0, 1 and 2 stand for. The order is
//  the one the game's own map files number them in.
exports.cornerSheets = [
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
const uniformSheets = {
    coast: 'coast-sea-ocean',
    grassland: 'grassland-grassland-coast',
    ocean: 'ocean-ocean-ocean',
    sea: 'sea-sea-sea',
};
const CORNERS = 'terrain/corners/';
// Every picture the game would use for these terrains, of which it takes any
//  one at random. Empty when no sheet has all of them.
const cornerPictures = (corners) => {
    const uniform = corners.every((terrain) => terrain === corners[0])
        ? uniformSheets[corners[0]]
        : undefined;
    return exports.cornerSheets
        .filter(({ name }) => uniform === undefined || name === uniform)
        .flatMap(({ name, terrains }) => corners
        .reduce((all, corner) => all.flatMap((digits) => terrains.flatMap((terrain, digit) => terrain === corner ? [digits + digit] : [])), [''])
        // The sheet with grassland twice is only used, beside coast, where at
        //  least one corner is its first grassland.
        .filter((digits) => uniform !== undefined ||
        terrains[0] !== terrains[1] ||
        digits.includes('0'))
        .map((digits) => `${CORNERS}${name}/${digits}`));
};
exports.cornerPictures = cornerPictures;
const hasCornerPicture = (corners) => (0, exports.cornerPictures)(corners).length > 0;
exports.hasCornerPicture = hasCornerPicture;
const WIDTH = 128, HEIGHT = 64, smoothstep = (value) => {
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
const composeCorners = (corners, sprite) => {
    const [north, west, east, south] = corners, picture = (of) => {
        const found = sprite((0, exports.cornerPictures)(of)[0]);
        if (found.width !== WIDTH || found.height !== HEIGHT) {
            throw new TypeError(`Expected ${WIDTH}×${HEIGHT} terrain.`);
        }
        return found;
    }, all = (terrain) => picture([terrain, terrain, terrain, terrain]), 
    // `across` runs from the north-west edge to the south-east one, and `down`
    //  from the north-east edge to the south-west one.
    edges = [
        { from: north, to: east, corners: [north, north, east, east] },
        { from: west, to: south, corners: [west, west, south, south] },
        { from: north, to: west, corners: [north, west, north, west] },
        { from: east, to: south, corners: [east, south, east, south] },
    ].map(({ from, to, corners }) => (0, exports.hasCornerPicture)(corners)
        ? { whole: picture(corners).data }
        : { from: all(from).data, to: all(to).data }), { data: outline } = all(north), data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            const at = (y * WIDTH + x) * 4;
            if (outline[at + 3] === 0) {
                continue;
            }
            const right = (x + 0.5 - WIDTH / 2) / WIDTH, below = (y + 0.5) / HEIGHT, clamp = (value) => Math.min(1, Math.max(0, value)), across = clamp(below + right), down = clamp(below - right), along = [across, across, down, down], distances = [down, 1 - down, across, 1 - across], weights = distances.map((distance) => 1 / (distance + 0.02) ** 3), total = weights.reduce((sum, weight) => sum + weight, 0);
            for (let channel = 0; channel < 3; channel++) {
                data[at + channel] = edges.reduce((sum, edge, i) => {
                    const fade = smoothstep((along[i] - 0.25) / 0.5), value = edge.whole !== undefined
                        ? edge.whole[at + channel]
                        : edge.from[at + channel] * (1 - fade) +
                            edge.to[at + channel] * fade;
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
exports.composeCorners = composeCorners;
//# sourceMappingURL=cornerTerrain.js.map
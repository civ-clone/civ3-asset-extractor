# civ3-asset-extractor

Extracts the map graphics, resources, cities and units from a copy of Civilization III (tested with Civilization III Complete, which has the original game, Play the World and Conquests) and writes them as `.png` files. The art is copyrighted, so players supply their own files; nothing here contains any of it.

Run:

- `npx github:civ-clone/civ3-asset-extractor <Civilization III directory> [output directory]` (or `node cli.js …` in a checkout)
- Add `--animations` for every frame of every animation, about 900 sheets, rather than one picture of each unit in each direction.

This writes the sprites and a `metadata.json` holding the players' colours and each unit's frame size, frame count, timing and position.

Only the nine sheets of the original game's ground are needed. Any other sheet that isn't there is skipped, so the original game alone works. Where an edition has its own version of a file, the newest one is taken: Conquests', then Play the World's, then the original.

Nothing but `cli.ts` and what only it uses (`lib/encodePng.ts`, `lib/listFiles.ts` and `lib/Output.ts`) depends on Node, so a browser can use the rest: `findFiles` picks the files to read from a list of paths, such as a folder input's `webkitRelativePath`s, and `extractSprites` and `extractAnimation` return RGBA data that goes straight into `ImageData`. `extract-data.json` describes where each sprite is on the sheets.

## The ground is drawn by corners

A tile is 128×64, but a ground picture isn't drawn on a tile. Its four corners are the centres of four tiles, so it is drawn half a tile up from the tile at its south corner and covers a quarter of each:

```
     north
west       east
     south
```

Each sheet has the 81 ways three terrains can meet there. Pictures are named by the sheet's terrains, then a digit for each corner in the order north, west, east, south: `terrain/corners/tundra-grassland-coast/0120` has tundra to the north, grassland to the west, coast to the east and tundra to the south.

I checked this against every tile of the 91 maps that come with the game, 894,194 of them. For all 879,570 where the four tiles are certain, the picture is the one this rule gives. The others are in the first two rows, where there is no tile to the north, and at the map's east and west edges.

- `cornerPictures` gives every picture the game uses for four terrains. Where there are several, it takes one at random. The sheets have 14 more, of grassland and coast, that none of the maps use.
- Some corners have no picture: tundra beside desert or plains, land beside sea or ocean, and four terrains at once. Civ3's maps never have them, but other games' do. `composeCorners` draws one from the pictures there are, and it meets the pictures beside it.
- For a game with only one kind of water, treat each water tile that touches land, diagonally included, as coast. The shore is then drawn from the sheets rather than composed.

## How the other sheets work

- The last two palette entries are transparent, apart from the few files that `extract-data.json` gives their own.
- Hills, mountains, volcanoes, rivers, flood plains and irrigation have 16 pictures each, named by the diagonal neighbours they join (`terrain/hills/plain/ne-sw`, `isolated`). I measured the order from the pictures. Which kinds of neighbour count as a match isn't in the art, so that is still to be found out, as is whether hills and mountains sit on a tile or between tiles.
- Rivers run along the edges between tiles, so a river's picture is centred where four tiles meet, as the ground's are. `rivers/source` and `rivers/mouth` differ in the pictures with a single arm.
- Roads and railroads have 256 pictures each, one for every set of the eight neighbours.
- Forests, jungles and marshes come in `large-`, `small-` and (forests only) `pines-` pictures. Which the game picks where isn't known.
- `terrain/landmark/` has Conquests' second version of the ground, hills, mountains and forests.
- Cities are `cities/<style>/<era>/<size>`, with `walled` for a walled town.
- Resources are named after the ones in Conquests' rules. Unit icons keep their numbers on the sheet, which are the icon numbers in the game's rules.

## Units

- A unit's picture has a row for each direction, in the order south-west, south, south-east, east, north-east, north, north-west, west, and a column for each frame. The few with only one direction, such as missiles, have one row.
- `offset` is from the middle of the canvas the frames were cropped from to a frame's top left corner. `duration` is in milliseconds, for one direction's frames.
- The first 64 palette entries are the player's colours. They are written as the 64 colours in `colours.keys`, and `colours.players` has the game's 32 players' colours in the same order, so swapping one list for the other colours a unit.
- The last entries are shadows and smoke, which are written as see-through black and grey. How strong they are is a guess that looks right.

## Not yet done

- The fog of war, city icons and interface art, sounds and music.
- One animation, `Shogun/shogun_attackA.flc`, has no direction header and is skipped.

## Tests

`npm test` runs against made-up files that the tests build themselves, so CI needs no Civilization III files. To also check against a real copy, point `CIV3_PATH` at its directory:

- `CIV3_PATH=/path/to/civ3 npm test`

Never commit Civilization III's files or anything extracted from them; `.gitignore` refuses the usual names.

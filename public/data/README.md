# Walkable streets and distant scenery

## OpenStreetMap

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Data Commons Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The following three JSON files are freely downloadable derivative databases. These data terms and attribution apply independently of the source code.

- [Bantian, Shenzhen](bantian.json), centred on the Galaxy Twin Towers.
- [Downtown Dubai](dubai.json), centred near the Burj Khalifa. The lakeside promenade follows a segment of OSM way 175110538. The model uses a low podium under the tower's individual stepped building parts.
- [Bantian surroundings](surround.json), additional building outlines within a 3,300 m query radius, principal roads and water features within 3,450 m, and local streets within 2,360 m. This layer is visual scenery. The shoreline used for the promenade is derived from the first file, OSM way 221900172.

All three are extracts from the public Overpass API. Geometry is projected to a local east/south frame in metres. The two playable districts contain a UTC timestamp, origin, bounds, selected OSM IDs, tags, nodes and ways. Coordinates are rounded to centimetres with adjacent duplicate points removed. See [the extraction code](../../src/geo.ts) and [refresh script](../../scripts/map.ts).

The surrounding layer stores three UTC timestamps and an origin. Coordinates round to metres. Each row ends with a flat sequence of local x,z pairs. Building rows start with an OSM way ID, height in metres, source of height (0 estimate, 1 levels, 2 height tag) and rendering style. Road rows start with an ID, visual width in metres and bridge flag. Water rows start with an ID. For all three extracts the game may infer heights, simplify roads or add gameplay elements. The outer skyline of the Dubai sample and of a user-selected crop is illustrative. Photo boards, lamp positions, plantings and interior rooms are virtual additions. A selected map can be exported from the game's data panel, including source timestamps, IDs and geometry.

## Elevation

[Terrain grid](terrain.json) uses [Mapzen Terrain Tiles via AWS Open Data](https://registry.opendata.aws/terrain-tiles/). Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. See the [Tilezen attribution notes](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [Terrarium format](https://github.com/tilezen/joerd/blob/master/docs/formats.md).

[The surroundings importer](../../scripts/horizon.ts) resamples four zoom 12 tiles onto a 221 × 221 grid, 42 m apart, and stores smoothed whole-metre samples in row-major order. At runtime the game smooths the surface again, uses the tower site as a local datum and flattens the walkable centre for gameplay. Ground levels are approximate. No reference photographs or proprietary map tiles are included.

仅用于风格化游戏场景。道路、出入口、建筑形态、地形和现场安全条件可能变化。请勿用游戏路线进行现实导航。

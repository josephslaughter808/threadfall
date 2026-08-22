export type SceneItem = { id: string; assetId: string; textureId: string; position: [number, number, number]; rotationY: number; scale: number; interaction: string };
export type SceneFeature = { type: "castle-moat"; wallRadius: number; moatInnerRadius: number; moatOuterRadius: number };
export type SceneState = { name: string; environment: string; time: string; weather: string; groundTextureId: string; terrainSeed: number; terrainAmplitude: number; worldSize?: number; spawn?: [number, number]; features?: SceneFeature[]; items: SceneItem[] };
export type ScenePreset = SceneState & { id: string; description: string; heroAssetId: string };

const I = (id: string, assetId: string, x: number, z: number, rotationY = 0, scale = 1, interaction = "none", textureId = ""): SceneItem => ({ id, assetId, textureId, position: [x, 0, z], rotationY, scale, interaction });
const N = (name: string) => `kenney-nature:${name}`;
const T = (name: string) => `kenney-fantasy-town:${name}`;
const terrainProfiles: Record<string, number> = {
  "forest-crossroads": .65,
  "abandoned-camp": .8,
  "ruined-square": .12,
  "merchant-road": .22,
  "stone-crossing": 1.05,
  "pine-watch": 1.4,
  "desert-waystation": .3,
  "rocky-pass": 1.5,
  "moonlit-ruins": .38,
  "hidden-grove": .7,
  "riverside-camp": .42,
  "fort-gate": .28,
  "old-quarry": 1.25,
  "mushroom-hollow": .72,
  "lantern-alley": .08,
  "collapsed-causeway": .95,
  "woodland-shrine": .62,
  "cart-ambush": .52,
  "cliffside-trail": 1.65,
  "forgotten-fountain": .14,
};
const P = (id: string, name: string, description: string, environment: string, time: string, weather: string, groundTextureId: string, heroAssetId: string, items: SceneItem[]): ScenePreset => ({ id, name, description, environment, time, weather, groundTextureId, terrainSeed: [...id].reduce((total, letter) => total + letter.charCodeAt(0), 0), terrainAmplitude: terrainProfiles[id] ?? .6, heroAssetId, items });

export const scenePresets: ScenePreset[] = [
  P("forest-crossroads", "Forest Crossroads", "A quiet junction where several stories can begin.", "woodland", "dusk", "clear", "polyhaven:forest_ground_04", N("tree_pineDefaultA"), [I("tree-a",N("tree_pineDefaultA"),-3,-2,15),I("tree-b",N("tree_pineDefaultB"),3,-2,-20),I("fire",N("campfire_stones"),0,0,0,1,"inspect"),I("cart",T("cart"),2.2,1.7,-45,1,"search"),I("wall",T("wall-broken"),-2.2,1.5,30,1,"none","polyhaven:castle_brick_01")]),
  P("abandoned-camp", "Abandoned Camp", "A recently deserted camp with clues left behind.", "woodland", "night", "mist", "polyhaven:forest_floor", N("campfire_logs"), [I("fire",N("campfire_logs"),0,0,0,1,"inspect"),I("tent-a",N("tent_detailedOpen"),-2,1.5,35,1,"search"),I("tent-b",N("tent_smallClosed"),2,1.7,-35),I("log",N("log_large"),0,-2,90,1,"inspect"),I("mushrooms",N("mushroom_redGroup"),-2.6,-1.5,0,.9,"collect")]),
  P("ruined-square", "Ruined Village Square", "Broken masonry surrounds an old gathering place.", "ruins", "dusk", "mist", "polyhaven:cobblestone_floor_04", T("wall-broken"), [I("wall-a",T("wall-broken"),-3,0,90,1,"none","polyhaven:castle_brick_broken_06"),I("wall-b",T("wall-corner"),2.8,-1,-20,1,"none","polyhaven:castle_brick_01"),I("lantern",T("lantern"),0,1.5,0,1,"inspect"),I("cart",T("cart-high"),1.8,2.5,-50,1,"search"),I("fountain",T("fountain-round"),0,-1.5,0,1,"inspect")]),
  P("merchant-road", "Merchant Road", "A roadside trading stop built around a traveling cart.", "village", "day", "clear", "polyhaven:gravel_road", T("cart-high"), [I("cart",T("cart-high"),0,0,25,1,"search"),I("stall",T("stall-red"),-2.5,1.5,20,1,"open"),I("lantern",T("lantern"),2.2,1,0,1,"inspect"),I("sign",N("sign"),0,-2,0,1,"inspect"),I("fence",T("fence"),3,-2,90)]),
  P("stone-crossing", "Stone Bridge Crossing", "A railed stone crossing over a forest stream.", "woodland", "day", "mist", "polyhaven:rocky_terrain", N("bridge_stone"), [I("bridge-south",N("bridge_stone"),0,-1.35,0,1.35,"none","polyhaven:stone_tiles_02"),I("bridge-center",N("bridge_stone"),0,0,0,1.35,"none","polyhaven:stone_tiles_02"),I("bridge-north",N("bridge_stone"),0,1.35,0,1.35,"none","polyhaven:stone_tiles_02"),I("bank-rock-a",N("rock_largeA"),-3,-1.8,0,1.1),I("bank-rock-b",N("rock_largeC"),3,1.8,0,.9),I("bank-rock-c",N("rock_largeB"),-4,1.7,0,.8),I("bank-rock-d",N("rock_largeD"),4,-1.6,0,.85),I("tree-a",N("tree_pineTallA"),-3,-3,15),I("tree-b",N("tree_pineTallB"),3,3,-15)]),
  P("pine-watch", "Pine Watch", "A high lookout hidden between towering pines.", "woodland", "dusk", "clear", "polyhaven:grass_path_2", N("tree_pineTallA_detailed"), [I("pine-a",N("tree_pineTallA_detailed"),-3,-2,0,1.1),I("pine-b",N("tree_pineTallB_detailed"),3,-2,0,1.1),I("pine-c",N("tree_pineTallC_detailed"),0,3,0,1),I("obelisk",N("statue_obelisk"),0,0,0,1,"inspect","polyhaven:rock_wall_08"),I("fire",N("campfire_bricks"),1.6,1,0,.8,"inspect")]),
  P("desert-waystation", "Desert Waystation", "A sparse rest point along a sun-beaten route.", "neutral", "day", "clear", "polyhaven:aerial_sand", N("cactus_tall"), [I("cactus-a",N("cactus_tall"),-3,-1,0,1.2),I("cactus-b",N("cactus_short"),2.8,1.5,0,.9),I("cart",T("cart"),0,0,30,1,"search"),I("rock",N("rock_largeD"),-1.7,2.3,0,.9),I("sign",N("sign"),1,-2,0,1,"inspect")]),
  P("rocky-pass", "Rocky Pass", "A constricted route through unstable stone formations.", "ruins", "day", "mist", "polyhaven:rock_ground", N("rock_largeE"), [I("rock-a",N("rock_largeE"),-3,0,0,1.4),I("rock-b",N("rock_largeF"),3,0,0,1.4),I("rock-c",N("rock_tallA"),-2.5,-3,0,1.2),I("rock-d",N("rock_tallB"),2.7,3,0,1.1),I("fence",N("fence_gate"),0,1,0,1,"open")]),
  P("moonlit-ruins", "Moonlit Ruins", "Ancient fragments surround a damaged monument.", "ruins", "night", "mist", "polyhaven:castle_wall_slates", N("statue_columnDamaged"), [I("column",N("statue_columnDamaged"),0,0,0,1.3,"inspect","polyhaven:castle_wall_slates"),I("ring",N("statue_ring"),-2,1.5,25,1,"inspect"),I("head",N("statue_head"),2,-1.4,-20,1,"collect"),I("wall",T("wall-broken"),0,3,0,1,"none","polyhaven:castle_brick_01"),I("lantern",T("lantern"),2.6,2,0,1,"inspect")]),
  P("hidden-grove", "Hidden Grove", "A sheltered clearing filled with unusual growth.", "woodland", "day", "clear", "polyhaven:forest_ground_05", N("mushroom_redGroup"), [I("mush-red",N("mushroom_redGroup"),0,0,0,1.2,"collect"),I("mush-tan",N("mushroom_tanGroup"),1.5,1,0,1,"collect"),I("tree-a",N("tree_oak"),-3,-1,0,1.1),I("tree-b",N("tree_detailed"),3,1,0,1),I("stump",N("stump_old"),-1.5,2.3,20,1,"inspect")]),
  P("riverside-camp", "Riverside Camp", "A canoe landing and temporary camp beside the water.", "woodland", "dusk", "clear", "polyhaven:gravel_ground_01", N("canoe"), [I("canoe",N("canoe"),0,-1,15,1,"search"),I("paddle",N("canoe_paddle"),1.4,-.5,-20,1,"collect"),I("fire",N("campfire_stones"),-1.5,1.6,0,.9,"inspect"),I("tent",N("tent_detailedClosed"),2.4,2,210,1),I("rock",N("rock_largeB"),-3,-1,0,.8)]),
  P("fort-gate", "Broken Fort Gate", "A breached defensive line that still blocks the road.", "ruins", "dusk", "storm", "polyhaven:stone_pathway", T("fence-gate"), [I("gate",T("fence-gate"),0,0,0,1.2,"open","polyhaven:medieval_wood"),I("wall-a",T("wall-broken"),-3,0,90,1,"none","polyhaven:castle_brick_01"),I("wall-b",T("wall-block"),3,0,90,1,"none","polyhaven:castle_brick_01"),I("lantern-a",T("lantern"),-1.8,1.5,0,1,"inspect"),I("lantern-b",T("lantern"),1.8,1.5,0,1,"inspect")]),
  P("old-quarry", "Old Quarry", "An excavated stone yard scattered with abandoned work.", "ruins", "day", "clear", "polyhaven:rocky_terrain_02", N("rock_largeF"), [I("rock-a",N("rock_largeF"),-2.5,-1,0,1.3),I("rock-b",N("rock_largeD"),2.5,-1,0,1.2),I("cart",T("cart-high"),0,1,15,1,"search"),I("planks",T("planks"),-1.5,2.5,35,1,"inspect","polyhaven:brown_planks_08"),I("sign",N("sign"),2,2.5,0,1,"inspect")]),
  P("mushroom-hollow", "Mushroom Hollow", "A strange hollow suitable for gathering or an encounter.", "woodland", "night", "mist", "polyhaven:mud_forest", N("mushroom_redTall"), [I("red-a",N("mushroom_redTall"),-1,0,0,1.4,"collect"),I("red-b",N("mushroom_redGroup"),1.4,.5,0,1.2,"collect"),I("tan",N("mushroom_tanTall"),0,1.8,0,1.1,"collect"),I("stump",N("stump_roundDetailed"),-2.5,1.5,0,1,"inspect"),I("tree",N("tree_oak_dark"),2.8,-1,0,1.1)]),
  P("lantern-alley", "Lantern Alley", "A narrow town passage lit by scattered lamps.", "village", "night", "mist", "polyhaven:brick_pavement", T("lantern"), [I("wall-a",T("wall-block"),-3,0,90,1,"none","polyhaven:brick_wall_001"),I("wall-b",T("wall-block"),3,0,90,1,"none","polyhaven:brick_wall_001"),I("lamp-a",T("lantern"),-2,1,0,1,"inspect"),I("lamp-b",T("lantern"),2,-1,0,1,"inspect"),I("cart",T("cart"),0,2,180,1,"search")]),
  P("collapsed-causeway", "Collapsed Causeway", "A damaged crossing forces the traveler to find another way.", "ruins", "dusk", "storm", "polyhaven:rock_ground", N("bridge_stoneRoundNarrow"), [I("bridge-a",N("bridge_stoneRoundNarrow"),-1.3,0,0,1,"inspect","polyhaven:stone_tiles_02"),I("bridge-b",N("bridge_side_stoneRound"),1.5,1.2,25,1,"none","polyhaven:stone_tiles_02"),I("rock-a",N("rock_largeC"),-3,2,0,1),I("rock-b",N("rock_largeE"),3,-2,0,1),I("sign",N("sign"),0,-2.5,0,1,"inspect")]),
  P("woodland-shrine", "Woodland Shrine", "A small ceremonial site hidden beyond the road.", "woodland", "dusk", "clear", "polyhaven:forest_floor", N("statue_obelisk"), [I("obelisk",N("statue_obelisk"),0,0,0,1.2,"inspect","polyhaven:castle_wall_slates"),I("column-a",N("statue_column"),-2,1.5,0,1),I("column-b",N("statue_column"),2,1.5,0,1),I("mushrooms",N("mushroom_tanGroup"),-1.5,-1,0,.8,"collect"),I("tree",N("tree_oak"),0,3,0,1.1)]),
  P("cart-ambush", "Cart Ambush", "A blocked road staged for danger and investigation.", "woodland", "dusk", "mist", "polyhaven:gravel_road", T("cart"), [I("cart",T("cart"),0,0,80,1,"search"),I("fence",T("fence-broken"),-2.5,1.5,25,1),I("rock-a",N("rock_largeA"),2.6,1.4,0,1),I("tree-a",N("tree_pineDefaultA"),-3,-2,0,1),I("tree-b",N("tree_pineDefaultB"),3,-2,0,1),I("sign",N("sign"),0,2.5,180,1,"inspect")]),
  P("cliffside-trail", "Cliffside Trail", "A precarious route marked by rock and old fencing.", "woodland", "day", "clear", "polyhaven:rocky_terrain", N("fence_simpleHigh"), [I("fence-a",N("fence_simpleHigh"),-2,0,15,1),I("fence-b",N("fence_simpleHigh"),1,1,15,1),I("rock-a",N("rock_tallC"),-3,2,0,1.2),I("rock-b",N("rock_tallD"),3,-2,0,1.2),I("pine",N("tree_pineSmallA"),0,-2.5,0,1)]),
  P("forgotten-fountain", "Forgotten Fountain", "An overgrown fountain anchors a lost courtyard.", "ruins", "day", "mist", "polyhaven:brick_moss_001", T("fountain-round-detail"), [I("fountain",T("fountain-round-detail"),0,0,0,1.2,"inspect","polyhaven:stone_tiles_02"),I("hedge-a",T("hedge-large"),-3,0,90,1),I("hedge-b",T("hedge-large"),3,0,90,1),I("wall",T("wall-broken"),0,3,0,1,"none","polyhaven:castle_brick_broken_06"),I("lantern",T("lantern"),2,-2,0,1,"inspect")]),
];

export function sceneFromPreset(preset: ScenePreset): SceneState {
  return { name: preset.name, environment: preset.environment, time: preset.time, weather: preset.weather, groundTextureId: preset.groundTextureId, terrainSeed: preset.terrainSeed, terrainAmplitude: preset.terrainAmplitude, items: [...preset.items, ...environmentDressing(preset)].map((item) => ({ ...item, position: [...item.position] as [number, number, number] })) };
}

function environmentDressing(preset: ScenePreset): SceneItem[] {
  const seed = [...preset.id].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  const rotate = (offset: number) => (seed * (offset + 3) * 17) % 360;
  const trees = preset.time === "night" ? ["tree_default_dark", "tree_oak_dark", "tree_small_dark"] : ["tree_default", "tree_oak", "tree_pineSmallA", "tree_small"];
  const tree = (index: number, x: number, z: number, scale = 1) => I(`d-tree-${index}`, N(trees[(seed + index) % trees.length]), x, z, rotate(index), scale);
  const bush = (index: number, x: number, z: number, scale = 1) => I(`d-bush-${index}`, N(["plant_bush", "plant_bushDetailed", "plant_bushLarge", "plant_bushSmall"][(seed + index) % 4]), x, z, rotate(index + 10), scale);
  const rock = (index: number, x: number, z: number, scale = 1) => I(`d-rock-${index}`, N(["rock_largeA", "rock_largeB", "rock_largeC", "rock_largeD"][(seed + index) % 4]), x, z, rotate(index + 20), scale);
  const grass = (index: number, x: number, z: number, scale = 1) => I(`d-brush-${index}`, N(["grass", "grass_large", "grass_leafs", "plant_flatTall"][(seed + index) % 4]), x, z, rotate(index + 30), scale);
  const hill = (index: number, x: number, z: number, scale = 1) => I(`d-hill-${index}`, N(index % 2 ? "cliff_blockSlope_rock" : "cliff_large_rock"), x, z, rotate(index + 40), scale, "none", "polyhaven:rocky_terrain");
  const treeRing = (count: number, start: number, radius: number, scaleFactor = 1) => Array.from({ length: count }, (_, offset) => {
    const index = start + offset;
    const angle = (offset / count) * Math.PI * 2 + (seed % 19) * .031;
    const variedRadius = radius + ((index * 7 + seed) % 5) * .28;
    const x = Number((Math.cos(angle) * variedRadius).toFixed(2));
    const z = Number((Math.sin(angle) * variedRadius).toFixed(2));
    const scale = (.82 + ((index * 11 + seed) % 7) * .07) * scaleFactor;
    return tree(index, x, z, scale);
  });
  const woodlandTrees = [
    ...treeRing(38, 1, 8.05, 1.05),
    ...treeRing(24, 39, 6.25, .94),
    ...treeRing(14, 63, 4.65, .72),
  ];
  const boundaryTrees = [
    ...treeRing(30, 1, 8.05),
    ...treeRing(16, 31, 6.15, .82),
  ];

  if (preset.id === "desert-waystation") return [
    I("d-cactus-1",N("cactus_tall"),-6,-4,rotate(1),1.1),I("d-cactus-2",N("cactus_short"),6,3,rotate(2),.9),I("d-cactus-3",N("cactus_tall"),5,-6,rotate(3),.8),
    rock(1,-5,4,1.3),rock(2,6,-2,1.1),rock(3,-2,-6,.9),grass(1,-4,-2,.8),grass(2,3,5,.7),hill(1,-7,0,1.2),hill(2,7,6,1.3),hill(3,-5,7,1.1),
  ];

  if (preset.environment === "woodland") return [
    ...woodlandTrees,
    bush(1,-4,-4,1.1),bush(2,4,-4,.9),bush(3,-4,3,.8),bush(4,4,4,1.15),bush(5,1,-5,.75),bush(6,-1,5,.9),bush(7,-5,1,1),bush(8,5,-1,.85),
    grass(1,-2,5,.8),grass(2,2,5,1),grass(3,-5,-1,.9),grass(4,5,1,.8),grass(5,-3,-5,.9),grass(6,3,-5,.8),
    rock(1,-6,4,1.1),rock(2,6,-3,1),hill(1,-8,7,1.35),hill(2,8,-7,1.25),hill(3,7,8,1.1),
  ];

  if (preset.environment === "village") return [
    ...boundaryTrees,
    bush(1,-5,-3,.9),bush(2,5,3,1),bush(3,-4,5,.8),bush(4,4,-5,.8),
    grass(1,-2,-5,.7),grass(2,2,5,.7),rock(1,-6,1,.8),rock(2,6,-1,.9),hill(1,-8,7,1.15),hill(2,8,-7,1.1),
  ];

  return [
    ...boundaryTrees,
    bush(1,-5,-3,.9),bush(2,5,3,1),bush(3,-3,5,.75),bush(4,4,-5,.8),
    grass(1,-1,-5,.8),grass(2,2,5,.7),grass(3,5,0,.8),
    rock(1,-6,1,1.1),rock(2,6,-1,1.2),rock(3,0,6,.9),hill(1,-8,7,1.3),hill(2,8,-7,1.25),hill(3,-7,-8,1.1),
  ];
}

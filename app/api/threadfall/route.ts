import {
  Adventure,
  applyTurn,
  continuationSchema,
  initialState,
  openingSchema,
  toScene,
  validateAction,
  validateAdventure,
  validateSetup,
} from "../../lib/threadfall";
import { generateStructured } from "../../lib/groq";
import { assetCatalog } from "../../lab/asset-catalog.generated";
import { textureCatalog } from "../../lab/textures/texture-catalog.generated";
import type { SceneState } from "../../lab/composer/scene-presets";

const DIRECTOR_RULES = `
Role: You are Threadfall's narrative director for a choice-driven interactive story.

Goal: Create an evocative, coherent adventure in which player decisions produce delayed, persistent consequences.

Success criteria:
- preserve every supplied world fact, character fact, memory, inventory item, relationship, and flag
- advance the central conflict instead of producing filler
- make each choice distinct in intention, risk, and likely consequence
- keep prose concrete, atmospheric, and readable; write 3-6 paragraphs per scene
- never mention prompts, models, schemas, game state, or being an AI
- propose changes only through the supplied stateChanges structure
- do not end the story prematurely; a standard journey should usually last 8-14 turns

Constraints:
- respect the player's content boundaries
- characters know only what they have learned
- removed items cannot be used
- resolved threads remain resolved unless the story explicitly creates a new consequence
- if lasting consequences are disabled, avoid permanent death or irreversible bodily harm
- output only the required structured response
- populate every required schema field, including false, null, and empty-array values; never omit a field
`;

type OpeningOutput = {
  title: string;
  synopsis: string;
  blueprint: {
    conflict: string;
    secret: string;
    possibleEndings: string[];
    initialThreads: string[];
  };
  opening: Parameters<typeof toScene>[0];
};

type DirectedSceneOutput = {
  name: string;
  environment: string;
  time: string;
  weather: string;
  groundTextureId: string;
  terrainAmplitude: number;
  items: Array<{ assetId: string; role: "landmark" | "structure" | "boundary" | "vegetation" | "prop" | "clue"; reason: string; x: number; z: number; rotationY: number; scale: number; interaction: string; textureId: string }>;
};

const directedSceneSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "environment", "time", "weather", "groundTextureId", "terrainAmplitude", "items"],
  properties: {
    name: { type: "string" },
    environment: { type: "string", enum: ["woodland", "village", "ruins", "neutral"] },
    time: { type: "string", enum: ["day", "dusk", "night"] },
    weather: { type: "string", enum: ["clear", "mist", "storm"] },
    groundTextureId: { type: "string" },
    terrainAmplitude: { type: "number", minimum: 0, maximum: 2.5 },
    items: {
      type: "array", minItems: 12, maxItems: 32,
      items: {
        type: "object", additionalProperties: false,
        required: ["assetId", "role", "reason", "x", "z", "rotationY", "scale", "interaction", "textureId"],
        properties: {
          assetId: { type: "string" }, role: { type: "string", enum: ["landmark", "structure", "boundary", "vegetation", "prop", "clue"] }, reason: { type: "string" }, x: { type: "number" }, z: { type: "number" },
          rotationY: { type: "number" }, scale: { type: "number", minimum: .3, maximum: 2 },
          interaction: { type: "string", enum: ["none", "inspect", "search", "collect", "open", "talk"] },
          textureId: { type: "string" },
        },
      },
    },
  },
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { type?: string; setup?: unknown; adventure?: unknown; action?: unknown; prompt?: unknown };
    if (body.type === "create") return await createAdventure(body.setup);
    if (body.type === "turn") return await continueAdventure(body.adventure, body.action);
    if (body.type === "scene") return await directScene(body.prompt);
    return Response.json({ error: "Unknown Threadfall request." }, { status: 400 });
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : "Threadfall encountered an unexpected error.";
    const quotaError = /quota|billing|rate limit/i.test(rawMessage);
    const message = quotaError
      ? "Threadfall has reached its free AI usage limit. Wait for the Groq limit to reset, then try again."
      : rawMessage;
    return Response.json({ error: message }, { status: quotaError ? 402 : 500 });
  }
}

async function directScene(promptInput: unknown) {
  const prompt = typeof promptInput === "string" ? promptInput.trim().slice(0, 1200) : "";
  if (prompt.length < 8) return Response.json({ error: "Describe the scene you want the AI Director to build." }, { status: 400 });
  if (/castle/.test(prompt.toLowerCase()) && /moat/.test(prompt.toLowerCase()) && /wall/.test(prompt.toLowerCase())) return Response.json({ scene: buildCastleMoatScene(prompt), director: "local", notice: "Threadfall used its topology compiler to guarantee the requested castle, surrounding wall, outer moat, bridge, and forest relationship." });
  const words = prompt.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  const wantsWoodConstruction = /wooden|timber|palisade|wood walls?|log cabin/.test(prompt.toLowerCase());
  const usefulAssets = assetCatalog.filter((asset) => {
    const id = asset.id.toLowerCase();
    if (/diagonal|detail-cross|detail-horizontal|arch-top|block-half/.test(id)) return false;
    if (!wantsWoodConstruction && /wall-wood/.test(id)) return false;
    return true;
  }).map((asset) => {
    const text = `${asset.id} ${asset.name} ${asset.category} ${asset.tags.join(" ")}`.toLowerCase();
    const relevance = words.reduce((score, word) => score + (text.includes(word) ? 4 : 0), 0) + (/tree|rock|wall|bridge|cart|tent|fence|gate|campfire|lantern|statue|column|grass|bush/i.test(text) ? 1 : 0);
    return { asset, relevance };
  }).sort((a, b) => b.relevance - a.relevance).slice(0, 48).map(({ asset }) => asset);
  const groundTextures = textureCatalog.filter((texture) => ["Ground & Terrain", "Roads & Paths", "Sand & Desert", "Stone & Rock"].includes(texture.category));
  try {
    const output = await generateStructured<DirectedSceneOutput>({
      instructions: `You are Threadfall's 3D scene director. You are an arranger, never an asset generator: you cannot create geometry, models, textures, or substitute white placeholder shapes. Convert the user's location request into a coherent, believable low-poly place using only exact IDs from the supplied, human-authored catalogs. Every object must declare its spatial role and a concise reason it belongs. Compose one clear focal landmark, a navigable path, irregular ecological clusters, and a readable boundary. Structural pieces must connect into one compact footprint; never scatter isolated walls, roofs, or construction modules. Use no more than four wall pieces. Use wood construction only when explicitly requested. For chapels, shrines, and temples, favor stone columns, statues, obelisks, and restrained broken masonry. Keep the spawn near x 0, z 4 unobstructed. Cities should be nearly flat; wilderness gently rolling; cliffs and passes strongly elevated. Item textureId must always be an empty string because material assignment is handled separately. Do not invent IDs. Output only the required structured response.`,
      schemaName: "threadfall_directed_scene", schema: directedSceneSchema,
      input: { task: "Build an explorable scene manifest from this request.", prompt, availableAssets: usefulAssets.map(({ id, name, category }) => ({ id, name, category })), availableGroundTextures: groundTextures.map(({ id, name }) => ({ id, name })) },
    });
    const cloudScene = validateDirectedScene(output, prompt);
    const localDressing = buildLocalScene(prompt, usefulAssets.map((asset) => asset.id));
    const scene = { ...cloudScene, worldSize: localDressing.worldSize, items: [...cloudScene.items, ...localDressing.items.slice(0, 180).map((item, index) => ({ ...item, id: `support-${index + 1}` }))] };
    return Response.json({ scene, director: "cloud" });
  } catch {
    return Response.json({ scene: buildLocalScene(prompt, usefulAssets.map((asset) => asset.id)), director: "local", notice: "Built with Threadfall's unlimited local scene engine while cloud AI was unavailable." });
  }
}

function validateDirectedScene(output: DirectedSceneOutput, prompt: string): SceneState {
  const assetIds = new Set(assetCatalog.map((asset) => asset.id)); const textureIds = new Set(textureCatalog.map((texture) => texture.id));
  const wantsWoodConstruction = /wooden|timber|palisade|wood walls?|log cabin/.test(prompt.toLowerCase()); let wallCount = 0;
  const wallSlots: Array<[number, number, number]> = [[-2.2, -2.4, 0], [0, -3.5, 90], [2.2, -2.4, 0], [0, -.9, 90]];
  const accepted = output.items.filter((item) => {
    if (!assetIds.has(item.assetId) || /diagonal|detail-cross|detail-horizontal|arch-top|block-half/i.test(item.assetId)) return false;
    if (!wantsWoodConstruction && /wall-wood/i.test(item.assetId)) return false;
    if (/wall/i.test(item.assetId) && ++wallCount > 4) return false;
    return true;
  }).slice(0, 40);
  wallCount = 0; const placed: Array<[number, number]> = [];
  const items = accepted.map((item, index) => {
    const identity = item.assetId.toLowerCase();
    const role = /tree|grass|plant|bush|flower|mushroom/.test(identity) ? "vegetation" : /building|house|bridge/.test(identity) ? "structure" : /wall|fence|gate/.test(identity) ? "boundary" : /statue|obelisk|fountain/.test(identity) ? "landmark" : item.role;
    const wallIndex = /wall/i.test(identity) ? wallCount++ : -1; const slot = wallIndex >= 0 ? wallSlots[wallIndex] : null;
    let x = slot?.[0] ?? Math.max(-8.5, Math.min(8.5, item.x)); let z = slot?.[1] ?? Math.max(-8.5, Math.min(8.5, item.z));
    const radius = Math.hypot(x, z);
    if (role === "boundary" && radius < 5.8 && wallIndex < 0) { const factor = 6.2 / Math.max(radius, .5); x *= factor; z *= factor; }
    if (role === "vegetation" && radius < 3.2) { const angle = (hashPrompt(item.reason) + index * 71) * .017; x = Math.cos(angle) * (3.5 + index % 3); z = Math.sin(angle) * (3.5 + index % 3); }
    if (role === "landmark" && radius > 3.2) { const factor = 2.6 / radius; x *= factor; z *= factor; }
    if (Math.hypot(x, z - 4) < 1.35) z = 2.55;
    for (let attempt = 0; attempt < 5 && placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < .55); attempt++) { const angle = (index * 2.17 + attempt * 1.3); x += Math.cos(angle) * .65; z += Math.sin(angle) * .65; }
    placed.push([x, z]);
    return { id: `ai-${index + 1}`, assetId: item.assetId, textureId: "", position: [Number(x.toFixed(2)), 0, Number(z.toFixed(2))] as [number, number, number], rotationY: slot?.[2] ?? item.rotationY % 360, scale: Math.max(.3, Math.min(1.6, item.scale)), interaction: role === "clue" && item.interaction === "none" ? "inspect" : item.interaction };
  });
  if (items.length < 8) throw new Error("Cloud scene did not contain enough valid assets.");
  return { name: output.name.slice(0, 80), environment: output.environment, time: output.time, weather: output.weather, groundTextureId: textureIds.has(output.groundTextureId) ? output.groundTextureId : "polyhaven:forest_ground_04", terrainSeed: hashPrompt(prompt), terrainAmplitude: Math.max(0, Math.min(2.5, output.terrainAmplitude)), items };
}

function buildLocalScene(prompt: string, relevantIds: string[]): SceneState {
  const lower = prompt.toLowerCase(); const seed = hashPrompt(prompt); let state = seed || 1;
  const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  const environment = /city|town|village|market/.test(lower) ? "village" : /ruin|temple|ancient|fort|castle|abandon/.test(lower) ? "ruins" : /forest|wood|grove|jungle|pine/.test(lower) ? "woodland" : "neutral";
  const time = /night|moon|dark/.test(lower) ? "night" : /dusk|sunset|evening/.test(lower) ? "dusk" : "day";
  const weather = /storm|rain|thunder/.test(lower) ? "storm" : /mist|fog|haunt/.test(lower) ? "mist" : "clear";
  const terrainAmplitude = /cliff|mountain|pass|quarry|canyon/.test(lower) ? 1.5 : /city|town|village|square|temple/.test(lower) ? .2 : .7;
  const groundTextureId = /desert|sand|mayan/.test(lower) ? "polyhaven:aerial_sand" : environment === "ruins" ? "polyhaven:brick_moss_001" : environment === "village" ? "polyhaven:gravel_road" : "polyhaven:forest_ground_04";
  const validIds = new Set(assetCatalog.map((asset) => asset.id));
  const choose = (patterns: RegExp[], fallback: string) => relevantIds.find((id) => patterns.some((pattern) => pattern.test(id))) ?? (validIds.has(fallback) ? fallback : assetCatalog[0].id);
  const treeIds = ["kenney-nature:tree_default", "kenney-nature:tree_oak", "kenney-nature:tree_pineSmallA", time === "night" ? "kenney-nature:tree_default_dark" : "kenney-nature:tree_small"].filter((id) => validIds.has(id));
  const rockIds = ["kenney-nature:rock_largeA", "kenney-nature:rock_largeB", "kenney-nature:rock_largeC", "kenney-nature:rock_largeD"].filter((id) => validIds.has(id));
  const brushIds = ["kenney-nature:plant_bush", "kenney-nature:plant_bushDetailed", "kenney-nature:grass_large", "kenney-nature:grass_leafs"].filter((id) => validIds.has(id));
  const worldSize = environment === "woodland" ? 32 : 20;
  const items: SceneState["items"] = []; const add = (assetId: string, x: number, z: number, scale = 1, interaction = "none") => items.push({ id: `local-${items.length + 1}`, assetId, textureId: "", position: [Number(x.toFixed(2)), 0, Number(z.toFixed(2))], rotationY: Math.round(random() * 360), scale: Number(scale.toFixed(2)), interaction });
  const treeTarget = environment === "woodland" ? 140 : environment === "ruins" ? 45 : 0; const treePositions: Array<[number, number]> = [];
  for (let attempt = 0; treePositions.length < treeTarget && attempt < treeTarget * 30; attempt++) { const x = (random() - .5) * (worldSize - 2); const z = (random() - .5) * (worldSize - 2); if (Math.abs(x) < 1.35 || Math.hypot(x, z) < 3 || treePositions.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < .72)) continue; treePositions.push([x, z]); add(treeIds[treePositions.length % treeIds.length] ?? assetCatalog[0].id, x, z, .62 + random() * .52); }
  const landmarkPatterns = /temple|ruin|ancient|mayan/.test(lower) ? [/column/i, /statue/i, /wall/i, /obelisk/i] : /camp/.test(lower) ? [/tent/i, /campfire/i, /log/i] : /market|village|town/.test(lower) ? [/stall/i, /cart/i, /fence/i, /lantern/i] : [/statue/i, /cart/i, /tent/i, /fountain/i];
  landmarkPatterns.forEach((pattern, index) => { const angle = index / landmarkPatterns.length * Math.PI * 2; add(choose([pattern], relevantIds[index] ?? assetCatalog[0].id), Math.cos(angle) * (1.4 + index * .4), Math.sin(angle) * (1.4 + index * .4) - 1.2, .85 + random() * .35, index === 0 ? "inspect" : "none"); });
  for (let i = 0; i < 8; i++) { const angle = random() * Math.PI * 2; const radius = 3.3 + random() * 3; add(rockIds[i % rockIds.length] ?? assetCatalog[0].id, Math.cos(angle) * radius, Math.sin(angle) * radius, .55 + random() * .55); }
  for (let i = 0; i < 10; i++) { const angle = random() * Math.PI * 2; const radius = 2.8 + random() * 4; add(brushIds[i % brushIds.length] ?? assetCatalog[0].id, Math.cos(angle) * radius, Math.sin(angle) * radius, .55 + random() * .5); }
  const title = prompt.split(/\s+/).slice(0, 7).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ").replace(/[^a-zA-Z0-9 '\-]/g, "");
  return { name: title || "Directed World", environment, time, weather, groundTextureId, terrainSeed: seed, terrainAmplitude, worldSize, items };
}

function buildCastleMoatScene(prompt: string): SceneState {
  const seed = hashPrompt(prompt); let state = seed || 1; const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  const validIds = new Set(assetCatalog.map((asset) => asset.id)); const treeIds = ["kenney-nature:tree_default", "kenney-nature:tree_oak", "kenney-nature:tree_pineSmallA", "kenney-nature:tree_small"].filter((id) => validIds.has(id)); const rockIds = ["kenney-nature:rock_largeA", "kenney-nature:rock_largeB", "kenney-nature:rock_largeC"].filter((id) => validIds.has(id));
  const items: SceneState["items"] = []; const add = (assetId: string, x: number, z: number, scale: number, rotationY = Math.round(random() * 360), y = 0, interaction = "none") => items.push({ id: `castle-${items.length + 1}`, assetId, textureId: "", position: [Number(x.toFixed(2)), y, Number(z.toFixed(2))], rotationY, scale: Number(scale.toFixed(2)), interaction });
  const castle = (name: string) => `kenney-castle:${name}`;

  // The topology compiler may arrange assets, but every visible castle component is
  // a real authored model from the approved Kenney Castle Kit—never AI geometry.
  [-4.8, -2.4, 0, 2.4, 4.8].forEach((step) => {
    add(castle("wall"), step, -7, 1.2, 0);
    if (Math.abs(step) > .1) add(castle("wall"), step, 7, 1.2, 0);
    add(castle("wall"), -7, step, 1.2, 90);
    add(castle("wall"), 7, step, 1.2, 90);
  });
  [[-7,-7],[-7,7],[7,-7],[7,7]].forEach(([x, z]) => add(castle("tower-hexagon-base"), x, z, 1.35, 0));
  add(castle("wall-doorway"), 0, 7, 1.2, 0, 0, "open");
  add(castle("gate"), 0, 7.05, 1.2, 0, 0, "open");
  add(castle("bridge-draw"), 0, 9.45, 1.25, 0);
  add(castle("tower-square"), 0, 0, 2.15, 0, 0, "inspect");
  add(castle("tower-square-top-roof-high-windows"), 0, 0, 2.15, 0, 4.1);
  [[-3.2,-3.2],[-3.2,3.2],[3.2,-3.2],[3.2,3.2]].forEach(([x, z]) => add(castle("tower-hexagon-base"), x, z, 1.3, 0));
  const trees: Array<[number, number]> = [];
  for (let attempt = 0; trees.length < 130 && attempt < 5000; attempt++) { const angle = random() * Math.PI * 2; const radius = 12.2 + random() * 4.8; const x = Math.cos(angle) * radius; const z = Math.sin(angle) * radius; if ((z > 8 && Math.abs(x) < 1.6) || trees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < .75)) continue; trees.push([x, z]); add(treeIds[trees.length % treeIds.length] ?? assetCatalog[0].id, x, z, .68 + random() * .48); }
  for (let i = 0; i < 18; i++) { const angle = random() * Math.PI * 2; const radius = 11.8 + random() * 5; add(rockIds[i % rockIds.length] ?? assetCatalog[0].id, Math.cos(angle) * radius, Math.sin(angle) * radius, .45 + random() * .5); }
  return { name: "Castle Wall and Outer Moat", environment: "woodland", time: /night|moon/.test(prompt.toLowerCase()) ? "night" : "day", weather: /storm|rain/.test(prompt.toLowerCase()) ? "storm" : "clear", groundTextureId: "polyhaven:grass_path_2", terrainSeed: seed, terrainAmplitude: .12, worldSize: 36, spawn: [0, 14.5], features: [{ type: "castle-moat", wallRadius: 7, moatInnerRadius: 8.2, moatOuterRadius: 10.8 }], items };
}

function hashPrompt(prompt: string) { return [...prompt].reduce((total, letter, index) => (total + letter.charCodeAt(0) * (index + 1)) % 10000, 0); }

async function createAdventure(input: unknown) {
  const setup = validateSetup(input);
  const output = await generateStructured<OpeningOutput>({
    instructions: DIRECTOR_RULES,
    schemaName: "threadfall_opening",
    schema: openingSchema,
    input: {
      task: "Design the private blueprint and write the opening scene.",
      setup,
      openingRequirements: {
        beginInMotion: true,
        establishImmediateDecision: true,
        revealSecretToPlayer: false,
        choiceCount: setup.playStyle === "director" ? 0 : 3,
        choicesMustBeEmpty: setup.playStyle === "director",
      },
    },
  });

  const baseState = initialState(setup, output.blueprint.initialThreads);
  const nextState = applyTurn({ ...baseState, turn: 0 }, output.opening);
  const scene = toScene(output.opening, nextState);
  const adventure: Adventure = {
    id: crypto.randomUUID(),
    title: output.title,
    synopsis: output.synopsis,
    setup,
    blueprint: {
      conflict: output.blueprint.conflict,
      secret: output.blueprint.secret,
      possibleEndings: output.blueprint.possibleEndings,
    },
    scenes: [scene],
  };
  return Response.json({ adventure });
}

async function continueAdventure(input: unknown, actionInput: unknown) {
  const adventure = validateAdventure(input);
  const action = validateAction(actionInput);
  const current = adventure.scenes[adventure.scenes.length - 1];
  if (current.storyComplete) return Response.json({ error: "This adventure has already ended." }, { status: 409 });

  const recentScenes = adventure.scenes.slice(-4).map((scene) => ({ heading: scene.heading, prose: scene.prose }));
  const output = await generateStructured<Parameters<typeof toScene>[0]>({
    instructions: DIRECTOR_RULES,
    schemaName: "threadfall_turn",
    schema: continuationSchema,
    input: {
      task: "Resolve the player's action and write the next scene.",
      setup: adventure.setup,
      privateBlueprint: adventure.blueprint,
      authoritativeState: current.state,
      recentScenes,
      playerAction: action,
      pacing: {
        turn: current.state.turn,
        chapter: current.state.chapter,
        expectedTotalTurns: adventure.setup.length === "A brief tale" ? "5-8" : adventure.setup.length === "An epic" ? "14-22" : "8-14",
      },
      playStyleRule: adventure.setup.playStyle === "director"
        ? "Return an empty choices array. The player authors every action."
        : "Return exactly three distinct suggested choices.",
    },
  });

  const nextState = applyTurn(current.state, output);
  const scene = toScene(output, nextState);
  return Response.json({ adventure: { ...adventure, scenes: [...adventure.scenes, scene] } });
}

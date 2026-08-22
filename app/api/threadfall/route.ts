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
  items: Array<{ assetId: string; x: number; z: number; rotationY: number; scale: number; interaction: string; textureId: string }>;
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
        required: ["assetId", "x", "z", "rotationY", "scale", "interaction", "textureId"],
        properties: {
          assetId: { type: "string" }, x: { type: "number" }, z: { type: "number" },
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
  const usefulAssets = assetCatalog.filter((asset) => /tree|rock|wall|bridge|cart|tent|fence|gate|house|building|campfire|lantern|statue|column|mushroom|grass|plant|bush|stump|cactus|canoe|stall|fountain|road|path|bed|table|chair/i.test(`${asset.id} ${asset.name}`)).slice(0, 240);
  const groundTextures = textureCatalog.filter((texture) => ["Ground & Terrain", "Roads & Paths", "Sand & Desert", "Stone & Rock"].includes(texture.category));
  const output = await generateStructured<DirectedSceneOutput>({
    instructions: `You are Threadfall's 3D scene director. Convert the user's location request into a coherent, explorable low-poly scene using only exact IDs from the supplied catalogs. Compose intentional paths, landmarks, boundaries, clusters, and a clear player area. Use 18-32 objects when possible. Keep the central spawn near x 0, z 4 unobstructed. Match terrain to the location: cities and interiors nearly flat; wilderness gently rolling; cliffs and passes strongly elevated. Do not invent asset or texture IDs. Output only the required structured response.`,
    schemaName: "threadfall_directed_scene",
    schema: directedSceneSchema,
    input: {
      task: "Build an explorable scene manifest from this request.", prompt,
      availableAssets: usefulAssets.map(({ id, name, category, tags }) => ({ id, name, category, tags })),
      availableGroundTextures: groundTextures.map(({ id, name, category }) => ({ id, name, category })),
    },
  });
  const assetIds = new Set(assetCatalog.map((asset) => asset.id));
  const textureIds = new Set(textureCatalog.map((texture) => texture.id));
  const items = output.items.filter((item) => assetIds.has(item.assetId)).slice(0, 40).map((item, index) => ({
    id: `ai-${index + 1}`, assetId: item.assetId, textureId: textureIds.has(item.textureId) ? item.textureId : "",
    position: [Math.max(-8.5, Math.min(8.5, item.x)), 0, Math.max(-8.5, Math.min(8.5, item.z))] as [number, number, number],
    rotationY: item.rotationY % 360, scale: Math.max(.3, Math.min(2, item.scale)), interaction: item.interaction,
  }));
  if (items.length < 8) throw new Error("The AI Director did not return enough usable library assets. Try a more specific location description.");
  const scene: SceneState = {
    name: output.name.slice(0, 80), environment: output.environment, time: output.time, weather: output.weather,
    groundTextureId: textureIds.has(output.groundTextureId) ? output.groundTextureId : "polyhaven:forest_ground_04",
    terrainSeed: [...prompt].reduce((total, letter) => total + letter.charCodeAt(0), 0) % 10000,
    terrainAmplitude: Math.max(0, Math.min(2.5, output.terrainAmplitude)), items,
  };
  return Response.json({ scene });
}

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

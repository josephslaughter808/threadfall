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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { type?: string; setup?: unknown; adventure?: unknown; action?: unknown };
    if (body.type === "create") return await createAdventure(body.setup);
    if (body.type === "turn") return await continueAdventure(body.adventure, body.action);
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

export type AdventureSetup = {
  genre: string;
  premise: string;
  tone: string;
  length: string;
  protagonist: { name: string; detail: string };
  characters: Array<{ name: string; role: string; detail: string }>;
  boundaries: string;
  openActions: boolean;
  lastingConsequences: boolean;
  playStyle: "guided" | "director";
};

export type GameState = {
  turn: number;
  chapter: number;
  location: string;
  inventory: string[];
  relationships: Record<string, number>;
  flags: Record<string, boolean>;
  memories: string[];
  unresolvedThreads: string[];
};

export type StoryScene = {
  id: string;
  heading: string;
  prose: string;
  choices: string[];
  state: GameState;
  storyComplete: boolean;
  endingTitle: string | null;
};

export type Adventure = {
  id: string;
  title: string;
  synopsis: string;
  setup: AdventureSetup;
  blueprint: {
    conflict: string;
    secret: string;
    possibleEndings: string[];
  };
  scenes: StoryScene[];
};

type ProposedTurn = {
  heading: string;
  prose: string;
  choices: string[];
  stateChanges: {
    location: string | null;
    addInventory: string[];
    removeInventory: string[];
    relationshipChanges: Array<{ character: string; delta: number }>;
    flagChanges: Array<{ key: string; value: boolean }>;
    newMemories: string[];
    resolveThreads: string[];
    addThreads: string[];
  };
  chapterComplete: boolean;
  storyComplete: boolean;
  endingTitle: string | null;
};

export const openingSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "synopsis", "blueprint", "opening"],
  properties: {
    title: { type: "string", minLength: 1, maxLength: 100 },
    synopsis: { type: "string", minLength: 1, maxLength: 500 },
    blueprint: {
      type: "object",
      additionalProperties: false,
      required: ["conflict", "secret", "possibleEndings", "initialThreads"],
      properties: {
        conflict: { type: "string", minLength: 1, maxLength: 500 },
        secret: { type: "string", minLength: 1, maxLength: 500 },
        possibleEndings: { type: "array", minItems: 3, maxItems: 5, items: { type: "string", maxLength: 180 } },
        initialThreads: { type: "array", minItems: 1, maxItems: 5, items: { type: "string", maxLength: 180 } },
      },
    },
    opening: turnSchema(),
  },
} as const;

export const continuationSchema = turnSchema();

function turnSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: ["heading", "prose", "choices", "stateChanges", "chapterComplete", "storyComplete", "endingTitle"],
    properties: {
      heading: { type: "string", minLength: 1, maxLength: 100 },
      prose: { type: "string", minLength: 80, maxLength: 4000 },
      choices: { type: "array", minItems: 0, maxItems: 4, items: { type: "string", minLength: 1, maxLength: 180 } },
      stateChanges: {
        type: "object",
        additionalProperties: false,
        required: ["location", "addInventory", "removeInventory", "relationshipChanges", "flagChanges", "newMemories", "resolveThreads", "addThreads"],
        properties: {
          location: { type: ["string", "null"], maxLength: 120 },
          addInventory: { type: "array", maxItems: 5, items: { type: "string", maxLength: 100 } },
          removeInventory: { type: "array", maxItems: 5, items: { type: "string", maxLength: 100 } },
          relationshipChanges: {
            type: "array",
            maxItems: 8,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["character", "delta"],
              properties: { character: { type: "string", maxLength: 100 }, delta: { type: "integer", minimum: -25, maximum: 25 } },
            },
          },
          flagChanges: {
            type: "array",
            maxItems: 8,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["key", "value"],
              properties: { key: { type: "string", maxLength: 80 }, value: { type: "boolean" } },
            },
          },
          newMemories: { type: "array", maxItems: 5, items: { type: "string", maxLength: 220 } },
          resolveThreads: { type: "array", maxItems: 5, items: { type: "string", maxLength: 180 } },
          addThreads: { type: "array", maxItems: 5, items: { type: "string", maxLength: 180 } },
        },
      },
      chapterComplete: { type: "boolean" },
      storyComplete: { type: "boolean" },
      endingTitle: { type: ["string", "null"], maxLength: 100 },
    },
  } as const;
}

export function initialState(setup: AdventureSetup, threads: string[]): GameState {
  const relationships: Record<string, number> = {};
  for (const character of setup.characters) relationships[character.name] = 0;
  return {
    turn: 1,
    chapter: 1,
    location: "The threshold",
    inventory: [],
    relationships,
    flags: {},
    memories: [],
    unresolvedThreads: uniqueStrings(threads, 12),
  };
}

export function applyTurn(state: GameState, proposed: ProposedTurn): GameState {
  const changes = proposed.stateChanges;
  const inventory = state.inventory.filter((item) => !changes.removeInventory.includes(item));
  inventory.push(...changes.addInventory);

  const relationships = { ...state.relationships };
  for (const change of changes.relationshipChanges) {
    if (!(change.character in relationships)) continue;
    relationships[change.character] = clamp((relationships[change.character] ?? 0) + change.delta, -100, 100);
  }

  const flags = { ...state.flags };
  for (const change of changes.flagChanges) flags[safeKey(change.key)] = change.value;

  const resolved = new Set(changes.resolveThreads.map(normalize));
  const unresolvedThreads = state.unresolvedThreads.filter((thread) => !resolved.has(normalize(thread)));
  unresolvedThreads.push(...changes.addThreads);

  return {
    turn: state.turn + 1,
    chapter: proposed.chapterComplete ? state.chapter + 1 : state.chapter,
    location: changes.location?.trim() || state.location,
    inventory: uniqueStrings(inventory, 20),
    relationships,
    flags,
    memories: uniqueStrings([...state.memories, ...changes.newMemories], 30),
    unresolvedThreads: uniqueStrings(unresolvedThreads, 15),
  };
}

export function toScene(proposed: ProposedTurn, state: GameState): StoryScene {
  return {
    id: crypto.randomUUID(),
    heading: proposed.heading.trim(),
    prose: proposed.prose.trim(),
    choices: proposed.storyComplete ? [] : proposed.choices.slice(0, 4),
    state,
    storyComplete: proposed.storyComplete,
    endingTitle: proposed.storyComplete ? proposed.endingTitle : null,
  };
}

export function validateSetup(value: unknown): AdventureSetup {
  if (!value || typeof value !== "object") throw new Error("Adventure setup is required.");
  const input = value as Record<string, unknown>;
  const protagonist = input.protagonist as Record<string, unknown> | undefined;
  const name = requiredText(protagonist?.name, "Protagonist name", 80);
  const detail = requiredText(protagonist?.detail, "Protagonist description", 240);
  const characters = Array.isArray(input.characters)
    ? input.characters.slice(0, 6).map((item) => {
        const character = item as Record<string, unknown>;
        return {
          name: requiredText(character.name, "Character name", 80),
          role: requiredText(character.role, "Character role", 40),
          detail: optionalText(character.detail, 240),
        };
      })
    : [];
  return {
    genre: requiredText(input.genre, "Genre", 60),
    premise: optionalText(input.premise, 1200) || "Create an original mystery with a strong central conflict.",
    tone: requiredText(input.tone, "Tone", 60),
    length: requiredText(input.length, "Length", 60),
    protagonist: { name, detail },
    characters,
    boundaries: optionalText(input.boundaries, 600),
    openActions: Boolean(input.openActions),
    lastingConsequences: Boolean(input.lastingConsequences),
    playStyle: input.playStyle === "director" ? "director" : "guided",
  };
}

export function validateAdventure(value: unknown): Adventure {
  if (!value || typeof value !== "object") throw new Error("Adventure state is required.");
  const adventure = value as Adventure;
  if (!adventure.id || !adventure.setup || !Array.isArray(adventure.scenes) || adventure.scenes.length === 0) {
    throw new Error("Adventure state is invalid.");
  }
  return adventure;
}

export function validateAction(value: unknown): string {
  return requiredText(value, "Player action", 500);
}

function requiredText(value: unknown, label: string, max: number): string {
  const text = optionalText(value, max);
  if (!text) throw new Error(`${label} is required.`);
  return text;
}

function optionalText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function safeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80) || "event";
}

function uniqueStrings(values: string[], max: number): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].slice(-max);
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

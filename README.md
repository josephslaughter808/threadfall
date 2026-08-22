# Threadfall

**Pull one thread. Change everything.**

Threadfall is an in-development, browser-based 3D adventure engine where player decisions change the story world. It combines persistent narrative state, structured AI generation, deterministic fallbacks, and an explorable low-poly scene system.

> **Project status:** Active development. The core adventure flow, scene generation, asset tools, and first-person exploration are working. The game is not yet feature complete.

## Live demo

[Play Threadfall](https://threadfall.josephslaughter13.chatgpt.site)

The hosted demo can run without an AI key by using Threadfall's deterministic local director. AI-directed narrative generation requires a server-side `GROQ_API_KEY`.

## What it does

- Builds an original adventure from a player-created world, premise, tone, and cast
- Tracks inventory, relationships, flags, memories, unresolved threads, chapters, and endings
- Validates generated story turns before applying them to canonical game state
- Converts narrative direction into explorable low-poly 3D scenes
- Supports first-person movement, jumping, collision, terrain, and environmental dressing
- Includes a searchable model library, texture library, scene composer, and Director Mode
- Falls back to deterministic procedural generation when the external AI service is unavailable

## Engineering highlights

### State before prose

The narrative engine keeps game state separate from generated narration. Each turn is validated, normalized, and applied through explicit state transitions so the model cannot silently rewrite inventory, relationships, or prior consequences.

### Structured generation with a reliable fallback

Server routes request schema-constrained output from Groq. If the service is unavailable or no key is configured, a seeded local director produces a playable scene instead of breaking the experience.

### Data-driven 3D scenes

Scenes are represented as typed data: environment, weather, time, terrain parameters, objects, transforms, materials, and interactions. React Three Fiber renders the same scene model used by the visual composer and AI director.

### Production-minded boundaries

- API keys stay server-side
- Runtime input is validated and length-limited
- AI output is treated as untrusted data
- Third-party assets are isolated under `public/game` with license notices
- Generated catalogs are kept separate from handwritten application logic

## Technology

- TypeScript
- React 19 and Next.js 16
- Three.js, React Three Fiber, and Drei
- Groq structured chat completions
- Vinext, Vite, and Cloudflare Workers-compatible deployment
- Node test runner and ESLint

## Architecture

```text
Player setup or action
        |
        v
Validated API request
        |
        +--> Groq structured generation
        |           |
        |           v
        |     Schema validation
        |
        +--> Deterministic local director
                    |
                    v
          Canonical state transition
                    |
                    v
        Narrative UI + typed 3D scene
```

Key implementation areas:

- `app/lib/threadfall.ts` defines narrative types, validation, and state transitions.
- `app/api/threadfall/route.ts` coordinates AI generation and local fallback behavior.
- `app/lab/composer` contains the data-driven scene composer and first-person renderer.
- `app/lab` provides model and texture inspection tools.

## Run locally

Requirements: Node.js 22.13 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open the local URL shown in the terminal. A Groq key is optional because the local director remains available.

## Validate

```bash
npm run build
npm test
npm run lint
```

## Roadmap

- Expand the playable story loop and consequence system
- Persist adventures between sessions
- Connect interactions inside 3D scenes back into narrative state
- Add automated unit and integration coverage for state transitions
- Improve accessibility, performance, and mobile controls

## My role

I designed the product concept, game systems, feature workflows, data structures, UI, API integration, validation strategy, procedural fallback, and deployment. I wrote and debugged the application with AI-assisted development tools, reviewed the generated code, tested behavior, and iterated on the architecture and experience.

## Assets and licensing

Threadfall's bundled low-poly model kits are CC0 assets from [Kenney](https://kenney.nl). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the original notices under `public/game/licenses`.

Project source code is available under the [MIT License](LICENSE).

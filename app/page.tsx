"use client";

import { FormEvent, useState } from "react";
import type { Adventure } from "./lib/threadfall";

type Character = {
  id: number;
  name: string;
  role: string;
  detail: string;
};

const genres = ["Dark fantasy", "Mystery", "Science fiction", "Folklore", "Gothic", "Custom"];
const tones = ["Unsettling", "Heroic", "Wondrous", "Intimate", "Relentless"];
const lengths = [
  { value: "A brief tale", detail: "10–15 minutes" },
  { value: "A full journey", detail: "25–35 minutes" },
  { value: "An epic", detail: "60+ minutes" },
];

export default function Home() {
  const [genre, setGenre] = useState("Dark fantasy");
  const [theme, setTheme] = useState("");
  const [tone, setTone] = useState("Unsettling");
  const [length, setLength] = useState("A full journey");
  const [hero, setHero] = useState("");
  const [heroDetail, setHeroDetail] = useState("");
  const [characters, setCharacters] = useState<Character[]>([
    { id: 1, name: "", role: "Companion", detail: "" },
  ]);
  const [boundaries, setBoundaries] = useState("");
  const [playStyle, setPlayStyle] = useState<"guided" | "director">("guided");
  const [consequences, setConsequences] = useState(true);
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateCharacter(id: number, field: keyof Omit<Character, "id">, value: string) {
    setCharacters((current) =>
      current.map((character) => character.id === id ? { ...character, [field]: value } : character),
    );
  }

  function addCharacter() {
    setCharacters((current) => [
      ...current,
      { id: Date.now(), name: "", role: "Companion", detail: "" },
    ]);
  }

  function removeCharacter(id: number) {
    setCharacters((current) => current.filter((character) => character.id !== id));
  }

  async function beginAdventure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/threadfall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "create",
          setup: {
            genre,
            premise: theme,
            tone,
            length,
            protagonist: { name: hero, detail: heroDetail },
            characters: characters
              .filter((character) => character.name.trim())
              .map(({ name, role, detail }) => ({ name, role, detail })),
            boundaries,
            openActions: true,
            playStyle,
            lastingConsequences: consequences,
          },
        }),
      });
      const payload = await response.json() as { adventure?: Adventure; error?: string };
      if (!response.ok || !payload.adventure) throw new Error(payload.error || "The opening could not be woven.");
      setAdventure(payload.adventure);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The opening could not be woven.");
    } finally {
      setLoading(false);
    }
  }

  if (adventure) {
    return <GameView adventure={adventure} onAdventureChange={setAdventure} onExit={() => setAdventure(null)} />;
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Threadfall home">
          <span className="brand-mark" aria-hidden="true">T</span>
          <span>THREADFALL</span>
        </a>
        <nav aria-label="Primary navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#create">Create</a>
          <a href="/lab">Asset Lab</a>
          <span className="prototype-tag">Prototype 01</span>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-rule" aria-hidden="true"><span>✦</span></div>
        <p className="eyebrow">A living narrative shaped by consequence</p>
        <h1>Pull one thread.<br /><em>Change everything.</em></h1>
        <p className="hero-copy">
          Name the world. Cast its people. Set the danger in motion. Threadfall remembers every promise,
          every betrayal, and every door you chose not to open.
        </p>
        <a className="primary-link" href="#create">Create your adventure <span>↘</span></a>
        <div className="hero-aside" aria-hidden="true">
          <span>THE WORLD</span>
          <i></i>
          <span>IS LISTENING</span>
        </div>
      </section>

      <section className="principles" id="how-it-works" aria-label="How Threadfall works">
        <article>
          <span className="principle-number">01</span>
          <h2>Build the premise</h2>
          <p>Give us a spark or write the whole mythology. The world begins with what matters to you.</p>
        </article>
        <article>
          <span className="principle-number">02</span>
          <h2>Choose without rails</h2>
          <p>Follow a suggested path or write your own action. The story bends without forgetting its rules.</p>
        </article>
        <article>
          <span className="principle-number">03</span>
          <h2>Live with the echo</h2>
          <p>Consequences can arrive scenes later. Allies remember. Enemies adapt. Endings must be earned.</p>
        </article>
      </section>

      <section className="creator-section" id="create">
        <div className="section-heading">
          <p className="eyebrow">The first thread</p>
          <h2>What kind of world<br />will you enter?</h2>
          <p>Offer as much or as little as you like. Threadfall will build around the spaces you leave open.</p>
        </div>

        <form className="adventure-form" onSubmit={beginAdventure}>
          <fieldset>
            <legend><span>01</span> Shape the world</legend>
            <label className="field-label" htmlFor="genre">Genre</label>
            <div className="choice-grid genre-grid">
              {genres.map((item) => (
                <button
                  className={genre === item ? "choice active" : "choice"}
                  key={item}
                  onClick={() => setGenre(item)}
                  type="button"
                  aria-pressed={genre === item}
                >
                  {item}
                </button>
              ))}
            </div>

            <label className="field-label" htmlFor="theme">Your premise</label>
            <textarea
              id="theme"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
              placeholder="A city where memories are traded as currency. Tonight, someone has stolen the queen's childhood..."
              rows={5}
            />
            <p className="field-note">A sentence is enough. Names, locations, rules, and secrets are welcome.</p>
          </fieldset>

          <fieldset>
            <legend><span>02</span> Cast the players</legend>
            <div className="character-card protagonist">
              <div className="character-heading">
                <span className="role-stamp">Protagonist</span>
                <span className="required">Required</span>
              </div>
              <div className="split-fields">
                <label>
                  <span>Name</span>
                  <input value={hero} onChange={(event) => setHero(event.target.value)} placeholder="Your character's name" required />
                </label>
                <label>
                  <span>Who are they?</span>
                  <input value={heroDetail} onChange={(event) => setHeroDetail(event.target.value)} placeholder="A disgraced cartographer" required />
                </label>
              </div>
            </div>

            {characters.map((character, index) => (
              <div className="character-card" key={character.id}>
                <div className="character-heading">
                  <span className="role-stamp">Character {String(index + 2).padStart(2, "0")}</span>
                  {characters.length > 1 && (
                    <button className="remove-button" onClick={() => removeCharacter(character.id)} type="button">Remove</button>
                  )}
                </div>
                <div className="character-fields">
                  <label>
                    <span>Name</span>
                    <input value={character.name} onChange={(event) => updateCharacter(character.id, "name", event.target.value)} placeholder="Optional character" />
                  </label>
                  <label>
                    <span>Role</span>
                    <select value={character.role} onChange={(event) => updateCharacter(character.id, "role", event.target.value)}>
                      <option>Companion</option>
                      <option>Rival</option>
                      <option>Mentor</option>
                      <option>Antagonist</option>
                      <option>Unknown</option>
                    </select>
                  </label>
                  <label className="wide-field">
                    <span>One defining truth</span>
                    <input value={character.detail} onChange={(event) => updateCharacter(character.id, "detail", event.target.value)} placeholder="They never break a promise—except once." />
                  </label>
                </div>
              </div>
            ))}

            <button className="add-character" type="button" onClick={addCharacter}>＋ Add another character</button>
          </fieldset>

          <fieldset>
            <legend><span>03</span> Set the experience</legend>
            <label className="field-label">Tone</label>
            <div className="choice-grid tone-grid">
              {tones.map((item) => (
                <button className={tone === item ? "choice active" : "choice"} key={item} onClick={() => setTone(item)} type="button" aria-pressed={tone === item}>{item}</button>
              ))}
            </div>

            <label className="field-label">Journey length</label>
            <div className="length-grid">
              {lengths.map((item) => (
                <button className={length === item.value ? "length-choice active" : "length-choice"} key={item.value} onClick={() => setLength(item.value)} type="button" aria-pressed={length === item.value}>
                  <span>{item.value}</span>
                  <small>{item.detail}</small>
                </button>
              ))}
            </div>

            <label className="field-label">Play style</label>
            <div className="play-style-grid">
              <button className={playStyle === "guided" ? "play-style active" : "play-style"} onClick={() => setPlayStyle("guided")} type="button" aria-pressed={playStyle === "guided"}>
                <span>Guided Mode</span><small>Three suggested paths, plus the freedom to write your own.</small>
              </button>
              <button className={playStyle === "director" ? "play-style active" : "play-style"} onClick={() => setPlayStyle("director")} type="button" aria-pressed={playStyle === "director"}>
                <span>Director Mode</span><small>No choices. Every action and direction must come from you.</small>
              </button>
            </div>

            <div className="toggle-list">
              <label>
                <span><strong>Lasting consequences</strong><small>Failure, injury, betrayal, and permanent character loss are possible.</small></span>
                <input checked={consequences} onChange={(event) => setConsequences(event.target.checked)} type="checkbox" />
              </label>
            </div>

            <label className="field-label" htmlFor="boundaries">Content boundaries</label>
            <textarea id="boundaries" value={boundaries} onChange={(event) => setBoundaries(event.target.value)} placeholder="Optional: themes, events, or imagery you do not want included..." rows={3} />
          </fieldset>

          <div className="form-submit">
            <div>
              <span>THREADFALL / ADVENTURE 001</span>
              <p>Your world will remain editable before the first scene begins.</p>
            </div>
            <button type="submit" disabled={loading}>
              {loading ? "The loom is turning…" : "Weave the opening"} <span>{loading ? "✦" : "→"}</span>
            </button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      </section>

      <footer>
        <div className="brand"><span className="brand-mark" aria-hidden="true">T</span><span>THREADFALL</span></div>
        <p>An experiment in memory, consequence, and living narrative.</p>
        <span>© 2026 / PROTOTYPE</span>
      </footer>
    </main>
  );
}

function GameView({
  adventure,
  onAdventureChange,
  onExit,
}: {
  adventure: Adventure;
  onAdventureChange: (adventure: Adventure) => void;
  onExit: () => void;
}) {
  const [customAction, setCustomAction] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const current = adventure.scenes[adventure.scenes.length - 1];
  const state = current.state;

  async function takeAction(action: string) {
    if (!action.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/threadfall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "turn", adventure, action }),
      });
      const payload = await response.json() as { adventure?: Adventure; error?: string };
      if (!response.ok || !payload.adventure) throw new Error(payload.error || "The next thread could not be found.");
      onAdventureChange(payload.adventure);
      setCustomAction("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The next thread could not be found.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="game-shell">
      <header className="game-header">
        <div className="brand"><span className="brand-mark" aria-hidden="true">T</span><span>THREADFALL</span></div>
        <div className="game-progress"><span>Chapter {state.chapter}</span><i></i><span>Turn {state.turn}</span></div>
        <button type="button" onClick={onExit}>Leave adventure</button>
      </header>

      <div className="game-layout">
        <aside className="story-rail">
          <p className="eyebrow">Current thread</p>
          <h1>{adventure.title}</h1>
          <p className="story-synopsis">{adventure.synopsis}</p>
          <dl>
            <div><dt>Location</dt><dd>{state.location}</dd></div>
            <div><dt>Inventory</dt><dd>{state.inventory.length ? state.inventory.join(" · ") : "Nothing carried"}</dd></div>
            <div><dt>Open threads</dt><dd>{state.unresolvedThreads.length}</dd></div>
          </dl>
          {Object.keys(state.relationships).length > 0 && (
            <div className="relationships">
              <span>Relationships</span>
              {Object.entries(state.relationships).map(([name, value]) => (
                <div key={name}><label>{name}</label><i><b style={{ width: `${(value + 100) / 2}%` }}></b></i></div>
              ))}
            </div>
          )}
        </aside>

        <section className="scene-panel" aria-live="polite">
          <div className="scene-meta"><span>{String(state.turn).padStart(2, "0")}</span><i></i><span>{state.location}</span></div>
          <h2>{current.endingTitle || current.heading}</h2>
          <div className="scene-prose">
            {current.prose.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>

          {current.storyComplete ? (
            <div className="ending-card">
              <p className="eyebrow">Your thread is complete</p>
              <button type="button" onClick={onExit}>Begin another adventure</button>
            </div>
          ) : (
            <div className="action-panel">
              <p className="action-label">What do you do?</p>
              {adventure.setup.playStyle !== "director" && (
                <div className="story-choices">
                  {current.choices.map((choice, index) => (
                    <button disabled={loading} key={choice} onClick={() => takeAction(choice)} type="button">
                      <span>{String(index + 1).padStart(2, "0")}</span>{choice}<b>→</b>
                    </button>
                  ))}
                </div>
              )}
              <form className={adventure.setup.playStyle === "director" ? "custom-action director-action" : "custom-action"} onSubmit={(event) => { event.preventDefault(); void takeAction(customAction); }}>
                <label htmlFor="custom-action">{adventure.setup.playStyle === "director" ? "Your direction" : "Or pull a different thread"}</label>
                {adventure.setup.playStyle === "director" && <p>What do you do, say, investigate, or attempt?</p>}
                <div><input autoFocus={adventure.setup.playStyle === "director"} id="custom-action" value={customAction} onChange={(event) => setCustomAction(event.target.value)} placeholder="Describe what you attempt…" maxLength={500} /><button disabled={loading || !customAction.trim()} type="submit">{adventure.setup.playStyle === "director" ? "Pull the thread" : "Send"}</button></div>
              </form>
              {loading && <div className="loom-loading"><i></i><span>The world is remembering…</span></div>}
              {error && <p className="form-error" role="alert">{error}</p>}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

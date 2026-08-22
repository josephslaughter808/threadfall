"use client";

import { FormEvent, useMemo, useState } from "react";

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
  const [openActions, setOpenActions] = useState(true);
  const [consequences, setConsequences] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const supportingNames = useMemo(
    () => characters.map((character) => character.name.trim()).filter(Boolean),
    [characters],
  );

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

  function beginAdventure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    window.setTimeout(() => {
      document.getElementById("adventure-brief")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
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

            <div className="toggle-list">
              <label>
                <span><strong>Open actions</strong><small>Write your own response instead of choosing a suggested path.</small></span>
                <input checked={openActions} onChange={(event) => setOpenActions(event.target.checked)} type="checkbox" />
              </label>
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
            <button type="submit">Weave the opening <span>→</span></button>
          </div>
        </form>

        {submitted && (
          <section className="adventure-brief" id="adventure-brief" aria-live="polite">
            <p className="eyebrow">The loom is ready</p>
            <h2>{theme.trim() || "An unnamed world waits in the dark."}</h2>
            <div className="brief-grid">
              <div><span>Genre</span><strong>{genre}</strong></div>
              <div><span>Tone</span><strong>{tone}</strong></div>
              <div><span>Length</span><strong>{length}</strong></div>
              <div><span>Protagonist</span><strong>{hero}</strong></div>
            </div>
            <p className="brief-copy">
              {hero}, {heroDetail.toLowerCase()}, enters a {tone.toLowerCase()} {genre.toLowerCase()} tale
              {supportingNames.length ? ` alongside ${supportingNames.join(" and ")}` : " alone"}.
              {consequences ? " Every decision will leave a permanent mark." : " The journey will favor discovery over permanent loss."}
            </p>
            <div className="brief-status"><span></span> AI narrative engine not yet connected</div>
          </section>
        )}
      </section>

      <footer>
        <div className="brand"><span className="brand-mark" aria-hidden="true">T</span><span>THREADFALL</span></div>
        <p>An experiment in memory, consequence, and living narrative.</p>
        <span>© 2026 / PROTOTYPE</span>
      </footer>
    </main>
  );
}

"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, PointerLockControls, useGLTF, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Box3, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3, type Object3D } from "three";
import { assetCatalog, type LibraryAsset } from "../asset-catalog.generated";
import { textureCatalog, type TextureAsset } from "../textures/texture-catalog.generated";
import { sceneFromPreset, scenePresets, type SceneFeature, type SceneItem, type SceneState } from "./scene-presets";
import styles from "./composer.module.css";

type SceneCollider = { halfX: number; halfZ: number; height: number; offsetX: number; offsetZ: number };
type MovementMode = "walking" | "running" | "wading" | "airborne";

const quickTextureIds = ["polyhaven:forest_ground_04", "polyhaven:castle_brick_01", "polyhaven:brown_planks_04", "polyhaven:stone_tiles_02", "polyhaven:clay_roof_tiles", "polyhaven:rusty_metal_02", "polyhaven:brown_leather", "polyhaven:plastered_wall_03"];
const quickTextures = quickTextureIds.map((id) => textureCatalog.find((texture) => texture.id === id)).filter((texture): texture is TextureAsset => Boolean(texture));

export default function SceneComposer() {
  const [scene, setScene] = useState<SceneState>(() => sceneFromPreset(scenePresets[0]));
  const [selectedId, setSelectedId] = useState("campfire");
  const [assetSearch, setAssetSearch] = useState("");
  const [saved, setSaved] = useState(false);
  const [firstPerson, setFirstPerson] = useState(false);
  const directorPrompt = useRef("A forgotten woodland chapel surrounded by dense pines, broken statues, and a camp left moments ago");
  const [directing, setDirecting] = useState(false);
  const [directorError, setDirectorError] = useState("");
  const [directorResult, setDirectorResult] = useState("");
  const [movementMode, setMovementMode] = useState<MovementMode>("walking");
  const modelColliders = useRef(new Map<string, SceneCollider>());
  const selectedItem = scene.items.find((item) => item.id === selectedId) ?? null;
  const selectedAsset = selectedItem ? assetCatalog.find((asset) => asset.id === selectedItem.assetId) ?? null : null;
  const candidates = useMemo(() => {
    const needle = assetSearch.trim().toLowerCase();
    return assetCatalog.filter((asset) => !needle || `${asset.name} ${asset.category} ${asset.tags.join(" ")}`.toLowerCase().includes(needle)).slice(0, 24);
  }, [assetSearch]);

  const updateScene = (changes: Partial<SceneState>) => setScene((current) => ({ ...current, ...changes }));
  const updateItem = (changes: Partial<SceneItem>) => setScene((current) => ({ ...current, items: current.items.map((item) => item.id === selectedId ? { ...item, ...changes } : item) }));
  const addAsset = (asset: LibraryAsset) => {
    const count = scene.items.length + 1;
    const item: SceneItem = { id: `object-${Date.now()}`, assetId: asset.id, textureId: "", position: [((count * 1.7) % 7) - 3.5, 0, ((count * 2.3) % 7) - 3.5], rotationY: 0, scale: 1, interaction: "none" };
    updateScene({ items: [...scene.items, item] }); setSelectedId(item.id);
  };
  const removeSelected = () => { updateScene({ items: scene.items.filter((item) => item.id !== selectedId) }); setSelectedId(""); };
  const resetScene = () => { setScene({ name: "Untitled Scene", environment: "neutral", time: "day", weather: "clear", groundTextureId: "polyhaven:grass_path_2", terrainSeed: 731, terrainAmplitude: 1.1, items: [] }); setSelectedId(""); };
  const saveScene = () => { localStorage.setItem("threadfall.scene-composer", JSON.stringify(scene)); setSaved(true); window.setTimeout(() => setSaved(false), 1800); };
  const loadScene = () => { const stored = localStorage.getItem("threadfall.scene-composer"); if (stored) { const parsed = JSON.parse(stored) as SceneState; const upgraded = { ...parsed, terrainSeed: parsed.terrainSeed ?? 731, terrainAmplitude: parsed.terrainAmplitude ?? 1.1 }; setScene(upgraded); setSelectedId(upgraded.items[0]?.id ?? ""); } };
  const exportScene = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(scene, null, 2)], { type: "application/json" })); const link = document.createElement("a"); link.href = url; link.download = `${scene.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "threadfall-scene"}.json`; link.click(); URL.revokeObjectURL(url); };
  const loadPreset = (presetId: string) => { const preset = scenePresets.find((entry) => entry.id === presetId); if (preset) { const next = sceneFromPreset(preset); setScene(next); setSelectedId(next.items[0]?.id ?? ""); } };
  const generateDirectedScene = async () => {
    setDirecting(true); setDirectorError(""); setDirectorResult(""); setFirstPerson(false);
    try {
      const prompt = directorPrompt.current.trim();
      if (prompt.length < 8) throw new Error("Describe the scene you want Threadfall to build.");
      const response = await fetch("/api/threadfall", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "scene", prompt }) });
      const payload = await response.json() as { scene?: SceneState; error?: string; director?: "cloud" | "local"; notice?: string };
      if (!response.ok || !payload.scene) throw new Error(payload.error || "The AI Director could not build this scene.");
      setScene(payload.scene); setSelectedId(payload.scene.items[0]?.id ?? ""); setDirectorResult(payload.director === "cloud" ? "Cloud AI composed this scene." : payload.notice || "Threadfall's unlimited local engine composed this scene.");
    } catch (error) { setDirectorError(error instanceof Error ? error.message : "The AI Director could not build this scene."); }
    finally { setDirecting(false); }
  };

  return <main className={styles.shell}>
    <header className={styles.header}><a className={styles.brand} href="/"><span>T</span> THREADFALL</a><nav><a href="/lab">Models</a><a href="/lab/textures">Textures</a><a className={styles.active} href="/lab/composer">Composer</a></nav><a href="/">Return to story</a></header>
    <section className={styles.titlebar}><div><p>WORLD SYSTEMS / SCENE 001</p><h1>Scene Composer</h1></div><div className={styles.sceneActions}><button onClick={loadScene}>Load saved</button><button onClick={saveScene}>{saved ? "Saved ✓" : "Save locally"}</button><button onClick={exportScene}>Export JSON</button></div></section>
    <section className={styles.aiDirector}><div><p>HYBRID WORLD DIRECTOR · UNLIMITED FALLBACK</p><h2>Describe a place. Let the engine stage it.</h2><span>Cloud AI enhances the composition when available. Threadfall&apos;s built-in scene engine takes over automatically during limits or outages, so generation never stops.</span></div><div className={styles.directorForm}><textarea defaultValue={directorPrompt.current} onChange={(event) => { directorPrompt.current = event.target.value; }} maxLength={1200} aria-label="Describe a scene for the AI Director" /><button disabled={directing} onClick={generateDirectedScene}>{directing ? "Directing scene…" : "Generate scene"}</button>{directorError && <p>{directorError}</p>}{directorResult && <p className={styles.directorSuccess}>{directorResult}</p>}</div></section>
    <section className={styles.locationLibrary}><div className={styles.locationHeading}><div><p>LOCATION TEMPLATES</p><h2>20 worlds to build from.</h2></div><span>Load any scene, then change every object and material.</span></div><div className={styles.locationGrid}>{scenePresets.map((preset, index) => { const hero = assetCatalog.find((asset) => asset.id === preset.heroAssetId); const objectCount = sceneFromPreset(preset).items.length; return <button className={scene.name === preset.name ? styles.activeLocation : ""} key={preset.id} onClick={() => loadPreset(preset.id)}><div><img src={hero?.preview} alt="" loading="lazy" /><b>{String(index + 1).padStart(2, "0")}</b></div><small>{preset.environment} · {preset.time}</small><strong>{preset.name}</strong><p>{preset.description}</p><span>{objectCount} objects · Load scene →</span></button>; })}</div></section>

    <section className={styles.composer}>
      <aside className={styles.libraryPanel}>
        <div className={styles.panelTitle}><span>01</span><div><small>ASSET REGISTRY</small><strong>Add to scene</strong></div></div>
        <input className={styles.search} value={assetSearch} onChange={(event) => setAssetSearch(event.target.value)} placeholder={`Search ${assetCatalog.length} models…`} />
        <div className={styles.assetResults}>{candidates.map((asset) => <button key={asset.id} onClick={() => addAsset(asset)}><img src={asset.preview} alt="" loading="lazy" /><span><strong>{asset.name}</strong><small>{asset.category}</small></span><b>+</b></button>)}</div>
      </aside>

      <div className={styles.stage}>
        <div className={styles.stageTop}><span>{firstPerson ? "FIRST-PERSON EXPLORATION" : "LIVE WORLD PREVIEW"}</span><button id="enter-first-person" className={styles.exploreButton} onClick={() => setFirstPerson(true)}>{firstPerson ? "Exploring · Esc to exit" : "Enter first person"}</button></div>
        <Canvas shadows camera={{ position: [9, 7, 10], fov: 42 }}>
          <SceneLighting time={scene.time} weather={scene.weather} />
          <Suspense fallback={null}><Ground textureId={scene.groundTextureId} terrainSeed={scene.terrainSeed} terrainAmplitude={scene.terrainAmplitude} worldSize={scene.worldSize ?? 20} />{scene.name === "Stone Bridge Crossing" && <SceneStream terrainSeed={scene.terrainSeed} terrainAmplitude={scene.terrainAmplitude} />}{scene.features && <SceneFeatures features={scene.features} terrainSeed={scene.terrainSeed} terrainAmplitude={scene.terrainAmplitude} />}<SceneObjects items={scene.items} selectedId={selectedId} terrainSeed={scene.terrainSeed} terrainAmplitude={scene.terrainAmplitude} onSelect={setSelectedId} onCollider={(id, collider) => { modelColliders.current.set(id, collider); }} /></Suspense>
          <ContactShadows position={[0, .01, 0]} opacity={.32} scale={(scene.worldSize ?? 20) + 4} blur={2.5} far={18} />
          <gridHelper args={[scene.worldSize ?? 20, scene.worldSize ?? 20, "#807c73", "#aaa59a"]} position={[0, .015, 0]} />
          <FirstPersonController active={firstPerson} items={scene.items} features={scene.features ?? []} hasStream={scene.name === "Stone Bridge Crossing"} colliders={modelColliders.current} worldSize={scene.worldSize ?? 20} spawn={scene.spawn} terrainSeed={scene.terrainSeed} terrainAmplitude={scene.terrainAmplitude} onActiveChange={setFirstPerson} onMovementMode={setMovementMode} />
          <OrbitControls makeDefault enabled={!firstPerson} minDistance={5} maxDistance={24} maxPolarAngle={Math.PI / 2.03} target={[0, 1, 0]} />
        </Canvas>
        <div className={styles.stageHint}>{firstPerson ? `WASD to move · Space to jump/climb · Shift to run · ${movementMode.toUpperCase()}` : "Drag to orbit · Scroll to zoom · Click a model to select"}</div>
      </div>

      <aside className={styles.controlPanel}>
        <div className={styles.panelTitle}><span>02</span><div><small>DIRECTOR CONTROLS</small><strong>Compose world</strong></div></div>
        <div className={styles.controlScroll}>
          {selectedItem && selectedAsset && <fieldset className={styles.selectedControls}><legend>Selected object · edit here</legend><div className={styles.selectedSummary}><img src={selectedAsset.preview} alt="" /><span><strong>{selectedAsset.name}</strong><small>{selectedAsset.category}</small></span><button onClick={removeSelected}>Remove</button></div><MaterialEditor item={selectedItem} update={updateItem} /><details><summary>Position, scale & interaction</summary><TransformFields item={selectedItem} update={updateItem} /><label>Interaction<select value={selectedItem.interaction} onChange={(event) => updateItem({ interaction: event.target.value })}><option value="none">None</option><option value="inspect">Inspect</option><option value="search">Search</option><option value="collect">Collect</option><option value="open">Open</option><option value="talk">Talk</option></select></label></details></fieldset>}
          <fieldset><legend>Scene</legend><label>Name<input value={scene.name} onChange={(event) => updateScene({ name: event.target.value })} /></label><div className={styles.controlGrid}><label>Environment<select value={scene.environment} onChange={(event) => updateScene({ environment: event.target.value })}><option value="woodland">Woodland</option><option value="village">Village</option><option value="ruins">Ruins</option><option value="neutral">Neutral stage</option></select></label><label>Time<select value={scene.time} onChange={(event) => updateScene({ time: event.target.value })}><option value="day">Day</option><option value="dusk">Dusk</option><option value="night">Night</option></select></label></div><label>Weather<select value={scene.weather} onChange={(event) => updateScene({ weather: event.target.value })}><option value="clear">Clear</option><option value="mist">Mist</option><option value="storm">Storm</option></select></label><label>Ground material<select value={scene.groundTextureId} onChange={(event) => updateScene({ groundTextureId: event.target.value })}>{textureCatalog.filter((texture) => ["Ground & Terrain", "Roads & Paths", "Sand & Desert", "Stone & Rock"].includes(texture.category)).map((texture) => <option key={texture.id} value={texture.id}>{texture.name}</option>)}</select></label><label className={styles.terrainControl}><span>Terrain elevation <b>{scene.terrainAmplitude.toFixed(1)}</b></span><input type="range" min="0" max="2.5" step=".1" value={scene.terrainAmplitude} onChange={(event) => updateScene({ terrainAmplitude: Number(event.target.value) })} /></label></fieldset>
          <fieldset><legend>Scene objects</legend><div className={styles.objectList}>{scene.items.map((item, index) => { const asset = assetCatalog.find((entry) => entry.id === item.assetId); return <button className={item.id === selectedId ? styles.selectedObject : ""} key={item.id} onClick={() => setSelectedId(item.id)}><span>{String(index + 1).padStart(2, "0")}</span><strong>{asset?.name ?? item.assetId}</strong><small>{item.interaction}</small></button>; })}</div></fieldset>
          <button className={styles.reset} onClick={resetScene}>Clear scene and start empty</button>
        </div>
      </aside>
    </section>
    <section className={styles.manifest}><div><p>ENGINE CONTRACT</p><h2>The scene manifest</h2><span>This is the structured format the AI director will eventually produce.</span></div><pre>{JSON.stringify(scene, null, 2)}</pre></section>
  </main>;
}

function MaterialEditor({ item, update }: { item: SceneItem; update: (changes: Partial<SceneItem>) => void }) {
  const applied = textureCatalog.find((texture) => texture.id === item.textureId) ?? null;
  return <div className={styles.materialEditor}>
    <div className={styles.materialStatus}>{applied ? <><img src={applied.texture} alt="" /><span><small>APPLIED MATERIAL</small><strong>{applied.name}</strong></span><button onClick={() => update({ textureId: "" })}>Restore original</button></> : <><div className={styles.originalSwatch}>ORIG</div><span><small>APPLIED MATERIAL</small><strong>Original model colors</strong></span></>}</div>
    <p>Quick materials — click a swatch to apply</p><div className={styles.quickMaterials}>{quickTextures.map((texture) => <button className={item.textureId === texture.id ? styles.activeMaterial : ""} key={texture.id} onClick={() => update({ textureId: texture.id })} title={texture.name}><img src={texture.texture} alt={texture.name} /><span>{texture.name}</span></button>)}</div>
    <label>All textures<select value={item.textureId} onChange={(event) => update({ textureId: event.target.value })}><option value="">Original material</option>{textureCatalog.map((texture) => <option key={texture.id} value={texture.id}>{texture.name} · {texture.category}</option>)}</select></label>
  </div>;
}

function TransformFields({ item, update }: { item: SceneItem; update: (changes: Partial<SceneItem>) => void }) {
  const axis = (index: number, value: number) => { const position: [number, number, number] = [...item.position]; position[index] = value; update({ position }); };
  return <div className={styles.transforms}><label>X<input type="number" step=".25" value={item.position[0]} onChange={(event) => axis(0, Number(event.target.value))} /></label><label>Y<input type="number" step=".25" value={item.position[1]} onChange={(event) => axis(1, Number(event.target.value))} /></label><label>Z<input type="number" step=".25" value={item.position[2]} onChange={(event) => axis(2, Number(event.target.value))} /></label><label>Rotation<input type="number" step="15" value={item.rotationY} onChange={(event) => update({ rotationY: Number(event.target.value) })} /></label><label>Scale<input type="number" min=".1" step=".1" value={item.scale} onChange={(event) => update({ scale: Number(event.target.value) })} /></label></div>;
}

function SceneLighting({ time, weather }: { time: string; weather: string }) {
  const colors: Record<string, [string, string, number]> = { day: ["#b8c6c3", "#fff1d2", 3], dusk: ["#8f8a91", "#ffbd7a", 2.4], night: ["#182332", "#809bd0", 1.5] };
  const [background, light, intensity] = colors[time] ?? colors.day;
  return <><color attach="background" args={[background]} /><fog attach="fog" args={[background, weather === "mist" ? 7 : 15, weather === "mist" ? 20 : 36]} /><ambientLight intensity={time === "night" ? .7 : 1.4} /><directionalLight castShadow intensity={intensity} color={light} position={[7, 12, 6]} shadow-mapSize={[1024, 1024]} /></>;
}

function FirstPersonController({ active, items, features, hasStream, colliders, worldSize, spawn, terrainSeed, terrainAmplitude, onActiveChange, onMovementMode }: { active: boolean; items: SceneItem[]; features: SceneFeature[]; hasStream: boolean; colliders: Map<string, SceneCollider>; worldSize: number; spawn?: [number, number]; terrainSeed: number; terrainAmplitude: number; onActiveChange: (active: boolean) => void; onMovementMode: (mode: MovementMode) => void }) {
  const { camera } = useThree();
  const keys = useRef(new Set<string>());
  const verticalVelocity = useRef(0);
  const grounded = useRef(true);
  const forward = useMemo(() => new Vector3(), []);
  const right = useMemo(() => new Vector3(), []);
  const movement = useMemo(() => new Vector3(), []);
  const lastMode = useRef<MovementMode>("walking");
  const eyeHeight = .58; const maxStepHeight = .3;
  const reportMode = (mode: MovementMode) => { if (mode !== lastMode.current) { lastMode.current = mode; onMovementMode(mode); } };

  useEffect(() => {
    if (!active) { keys.current.clear(); verticalVelocity.current = 0; grounded.current = true; return; }
    const [spawnX, spawnZ] = spawn ?? [0, 4];
    camera.position.set(spawnX, terrainHeight(spawnX, spawnZ, terrainSeed, terrainAmplitude) + eyeHeight, spawnZ);
    camera.lookAt(0, terrainHeight(0, 0, terrainSeed, terrainAmplitude) + eyeHeight, 0);
    const keyDown = (event: KeyboardEvent) => {
      keys.current.add(event.code);
      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat && grounded.current) { verticalVelocity.current = 3.25; grounded.current = false; reportMode("airborne"); }
      }
    };
    const keyUp = (event: KeyboardEvent) => keys.current.delete(event.code);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => { window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp); keys.current.clear(); };
  }, [active, camera, terrainSeed, terrainAmplitude]);

  useFrame((_, delta) => {
    if (!active) return;
    camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    movement.set(0, 0, 0);
    if (keys.current.has("KeyW") || keys.current.has("ArrowUp")) movement.add(forward);
    if (keys.current.has("KeyS") || keys.current.has("ArrowDown")) movement.sub(forward);
    if (keys.current.has("KeyD") || keys.current.has("ArrowRight")) movement.add(right);
    if (keys.current.has("KeyA") || keys.current.has("ArrowLeft")) movement.sub(right);
    const currentFootY = camera.position.y - eyeHeight;
    const support = supportHeightAt(camera.position.x, camera.position.z, items, colliders, terrainSeed, terrainAmplitude);
    const submerged = isWaterAt(camera.position.x, camera.position.z, features, hasStream) && support.kind === "terrain";
    const running = keys.current.has("ShiftLeft") || keys.current.has("ShiftRight");
    const speed = (running ? 4 : 2.2) * (submerged ? .46 : 1);
    if (grounded.current) reportMode(submerged ? "wading" : running && movement.lengthSq() ? "running" : "walking");
    if (movement.lengthSq()) {
      movement.normalize().multiplyScalar(speed * Math.min(delta, .05));
      const boundary = worldSize / 2 - .8; const nextX = Math.max(-boundary, Math.min(boundary, camera.position.x + movement.x)); const nextZ = Math.max(-boundary, Math.min(boundary, camera.position.z + movement.z));
      if (!playerCollides(nextX, camera.position.z, currentFootY, items, colliders, terrainSeed, terrainAmplitude, maxStepHeight)) camera.position.x = nextX;
      if (!playerCollides(camera.position.x, nextZ, currentFootY, items, colliders, terrainSeed, terrainAmplitude, maxStepHeight)) camera.position.z = nextZ;
    }
    const nextSupport = supportHeightAt(camera.position.x, camera.position.z, items, colliders, terrainSeed, terrainAmplitude);
    const groundY = nextSupport.height + eyeHeight;
    if (!grounded.current) {
      verticalVelocity.current -= 7.2 * Math.min(delta, .05);
      camera.position.y += verticalVelocity.current * Math.min(delta, .05);
      if (camera.position.y <= groundY) { camera.position.y = groundY; verticalVelocity.current = 0; grounded.current = true; }
    } else camera.position.y = groundY;
  });

  return <PointerLockControls selector="#enter-first-person" onLock={() => onActiveChange(true)} onUnlock={() => onActiveChange(false)} />;
}

function playerCollides(x: number, z: number, footY: number, items: SceneItem[], colliders: Map<string, SceneCollider>, terrainSeed: number, terrainAmplitude: number, maxStepHeight: number) {
  const playerRadius = .12;
  const itemCollision = items.some((item) => {
    const asset = assetCatalog.find((entry) => entry.id === item.assetId);
    if (!asset) return false;
    const identity = `${asset.id} ${asset.name} ${asset.category}`.toLowerCase();
    if (/bridge|grass|plant|bush|mushroom|flower|campfire|canoe_paddle|planks|sign|lantern/.test(identity)) return false;
    const dx = x - item.position[0]; const dz = z - item.position[2];
    if (/tree/.test(identity)) return dx * dx + dz * dz < (.11 * item.scale + playerRadius) ** 2;
    const collider = colliders.get(item.id);
    if (collider) {
      if (!insideColliderFootprint(x, z, item, collider, playerRadius)) return false;
      const top = terrainHeight(item.position[0], item.position[2], terrainSeed, terrainAmplitude) + item.position[1] + collider.height * item.scale;
      return footY + maxStepHeight < top;
    }
    return dx * dx + dz * dz < (.42 * item.scale + playerRadius) ** 2;
  });
  return itemCollision;
}

function insideColliderFootprint(x: number, z: number, item: SceneItem, collider: SceneCollider, padding = 0) {
  const yaw = item.rotationY * Math.PI / 180; const cosine = Math.cos(yaw); const sine = Math.sin(yaw);
  const centerX = item.position[0] + (collider.offsetX * cosine + collider.offsetZ * sine) * item.scale;
  const centerZ = item.position[2] + (-collider.offsetX * sine + collider.offsetZ * cosine) * item.scale;
  const worldX = x - centerX; const worldZ = z - centerZ;
  const localX = worldX * cosine - worldZ * sine; const localZ = worldX * sine + worldZ * cosine;
  return Math.abs(localX) < collider.halfX * item.scale + padding && Math.abs(localZ) < collider.halfZ * item.scale + padding;
}

function supportHeightAt(x: number, z: number, items: SceneItem[], colliders: Map<string, SceneCollider>, terrainSeed: number, terrainAmplitude: number) {
  let height = terrainHeight(x, z, terrainSeed, terrainAmplitude); let kind: "terrain" | "object" = "terrain";
  for (const item of items) {
    const asset = assetCatalog.find((entry) => entry.id === item.assetId); const collider = colliders.get(item.id);
    if (!asset || !collider) continue;
    const identity = `${asset.id} ${asset.name} ${asset.category}`.toLowerCase();
    if (!/cart|crate|barrel|rock|bridge|platform|stairs/.test(identity) || !insideColliderFootprint(x, z, item, collider, -.04)) continue;
    const top = terrainHeight(item.position[0], item.position[2], terrainSeed, terrainAmplitude) + item.position[1] + collider.height * item.scale;
    if (top > height) { height = top; kind = "object"; }
  }
  return { height, kind };
}

function isWaterAt(x: number, z: number, features: SceneFeature[], hasStream: boolean) {
  if (hasStream && Math.abs(z) < 1.18) return true;
  return features.some((feature) => feature.type === "castle-moat" && Math.hypot(x, z) > feature.moatInnerRadius && Math.hypot(x, z) < feature.moatOuterRadius);
}

function SceneStream({ terrainSeed, terrainAmplitude }: { terrainSeed: number; terrainAmplitude: number }) {
  const waterLevel = terrainHeight(0, 0, terrainSeed, terrainAmplitude) + .045;
  return <group position={[0, waterLevel, 0]}>
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -.025, 0]}><planeGeometry args={[19, 3.05]} /><meshStandardMaterial color="#344d4e" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[19, 2.35, 24, 1]} /><meshStandardMaterial color="#5e9baa" transparent opacity={.82} roughness={.25} metalness={.05} /></mesh>
  </group>;
}

function SceneFeatures({ features, terrainSeed, terrainAmplitude }: { features: SceneFeature[]; terrainSeed: number; terrainAmplitude: number }) {
  return <>{features.map((feature, index) => feature.type === "castle-moat" ? <CastleMoatFeature key={index} feature={feature} baseY={terrainHeight(0, 0, terrainSeed, terrainAmplitude)} /> : null)}</>;
}

function CastleMoatFeature({ feature, baseY }: { feature: Extract<SceneFeature, { type: "castle-moat" }>; baseY: number }) {
  const water = "#477f91";
  return <group position={[0, baseY, 0]}>
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, .012, 0]}><ringGeometry args={[feature.moatInnerRadius - .28, feature.moatOuterRadius + .3, 128]} /><meshStandardMaterial color="#403d34" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .038, 0]}><ringGeometry args={[feature.moatInnerRadius, feature.moatOuterRadius, 128]} /><meshStandardMaterial color={water} transparent opacity={.86} roughness={.16} metalness={.08} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .044, 0]}><ringGeometry args={[feature.moatInnerRadius + .08, feature.moatOuterRadius - .08, 128]} /><meshStandardMaterial color="#79b7c2" transparent opacity={.22} roughness={.08} /></mesh>
  </group>;
}

function Ground({ textureId, terrainSeed, terrainAmplitude, worldSize }: { textureId: string; terrainSeed: number; terrainAmplitude: number; worldSize: number }) {
  const asset = textureCatalog.find((texture) => texture.id === textureId) ?? textureCatalog[0];
  const texture = useTexture(asset.texture);
  useEffect(() => { texture.wrapS = texture.wrapT = RepeatWrapping; texture.repeat.set(8, 8); texture.colorSpace = SRGBColorSpace; texture.needsUpdate = true; }, [texture]);
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(worldSize, worldSize, 64, 64);
    const positions = plane.attributes.position;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index); const z = -positions.getY(index);
      positions.setZ(index, terrainHeight(x, z, terrainSeed, terrainAmplitude));
    }
    positions.needsUpdate = true; plane.computeVertexNormals(); return plane;
  }, [terrainSeed, terrainAmplitude, worldSize]);
  return <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} geometry={geometry}><meshStandardMaterial map={texture} roughness={1} /></mesh>;
}

function SceneObjects({ items, selectedId, terrainSeed, terrainAmplitude, onSelect, onCollider }: { items: SceneItem[]; selectedId: string; terrainSeed: number; terrainAmplitude: number; onSelect: (id: string) => void; onCollider: (id: string, collider: SceneCollider) => void }) {
  return <>{items.map((item) => {
    const asset = assetCatalog.find((entry) => entry.id === item.assetId);
    const elevation = terrainHeight(item.position[0], item.position[2], terrainSeed, terrainAmplitude);
    const tilt = terrainTilt(item.position[0], item.position[2], terrainSeed, terrainAmplitude);
    const groundedItem = { ...item, position: [item.position[0], item.position[1] + elevation, item.position[2]] as [number, number, number] };
    return asset ? <group key={item.id}><SceneModel item={groundedItem} asset={asset} terrainTilt={tilt} onSelect={() => onSelect(item.id)} onCollider={(collider) => onCollider(item.id, collider)} />{item.id === selectedId && <mesh position={[item.position[0], elevation + .04, item.position[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[.55 * item.scale, .65 * item.scale, 32]} /><meshBasicMaterial color="#d85143" /></mesh>}</group> : null;
  })}</>;
}

function terrainHeight(x: number, z: number, seed: number, amplitude: number) {
  const phase = (seed % 97) / 19;
  const broad = Math.sin(x * .34 + phase) * .34 + Math.cos(z * .29 - phase * .7) * .3;
  const cross = Math.sin((x + z) * .22 + phase * .4) * .2;
  const hillA = Math.exp(-((x - 4.2) ** 2 + (z + 2.8) ** 2) / 13) * .78;
  const hillB = Math.exp(-((x + 4.8) ** 2 + (z - 3.5) ** 2) / 16) * .65;
  const hollow = Math.exp(-((x + .5) ** 2 + (z + .2) ** 2) / 18) * .24;
  return (broad + cross + hillA + hillB - hollow) * amplitude;
}

function terrainTilt(x: number, z: number, seed: number, amplitude: number): [number, number] {
  const step = .12;
  const slopeX = (terrainHeight(x + step, z, seed, amplitude) - terrainHeight(x - step, z, seed, amplitude)) / (step * 2);
  const slopeZ = (terrainHeight(x, z + step, seed, amplitude) - terrainHeight(x, z - step, seed, amplitude)) / (step * 2);
  return [-Math.atan(slopeZ), Math.atan(slopeX)];
}

function SceneModel({ item, asset, terrainTilt, onSelect, onCollider }: { item: SceneItem; asset: LibraryAsset; terrainTilt: [number, number]; onSelect: () => void; onCollider: (collider: SceneCollider) => void }) {
  return item.textureId ? <TexturedSceneModel item={item} asset={asset} terrainTilt={terrainTilt} onSelect={onSelect} onCollider={onCollider} /> : <OriginalSceneModel item={item} asset={asset} terrainTilt={terrainTilt} onSelect={onSelect} onCollider={onCollider} />;
}

function modelCollider(object: Object3D): SceneCollider {
  const bounds = new Box3().setFromObject(object); const size = bounds.getSize(new Vector3()); const center = bounds.getCenter(new Vector3());
  return { halfX: Math.max(.04, size.x / 2), halfZ: Math.max(.04, size.z / 2), height: Math.max(.04, size.y), offsetX: center.x, offsetZ: center.z };
}

function groundOffset(object: Object3D, scale: number) {
  const minimum = new Box3().setFromObject(object).min.y;
  return Number.isFinite(minimum) ? -minimum * scale : 0;
}

function OriginalSceneModel({ item, asset, terrainTilt, onSelect, onCollider }: { item: SceneItem; asset: LibraryAsset; terrainTilt: [number, number]; onSelect: () => void; onCollider: (collider: SceneCollider) => void }) {
  const gltf = useGLTF(asset.model); const object = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const baseOffset = useMemo(() => groundOffset(object, item.scale), [object, item.scale]);
  useEffect(() => repairImportedMaterials(object, asset), [object, asset]);
  useEffect(() => onCollider(modelCollider(object)), [object, onCollider]);
  return <group position={item.position} rotation={[terrainTilt[0], 0, terrainTilt[1]]}><primitive object={object} position={[0, baseOffset, 0]} rotation={[0, item.rotationY * Math.PI / 180, 0]} scale={item.scale} onClick={(event: { stopPropagation: () => void }) => { event.stopPropagation(); onSelect(); }} /></group>;
}

function repairImportedMaterials(object: Object3D, asset: LibraryAsset) {
  let materialIndex = 0;
  object.traverse((child: Object3D) => {
    if (!(child instanceof Mesh)) return;
    child.castShadow = true; child.receiveShadow = true;
    const source = Array.isArray(child.material) ? child.material : [child.material];
    const repaired = source.map((material) => {
      if (!(material instanceof MeshStandardMaterial) || material.map || Math.min(material.color.r, material.color.g, material.color.b) < .92) return material;
      const clone = material.clone(); const identity = `${asset.id} ${asset.category} ${child.name} ${material.name}`.toLowerCase();
      const palette = /tree|plant|bush|grass|flower|mushroom/.test(identity)
        ? (/trunk|bark|stem|wood/.test(identity) ? ["#684b32"] : ["#355f3c", "#487849", "#5b8247"])
        : /rock|stone|wall|bridge|statue|column|obelisk|fountain/.test(identity)
          ? ["#77766d", "#8b8374", "#666b65"]
          : /wood|cart|fence|gate|plank|stall|furniture/.test(identity)
            ? ["#765039", "#8a6040", "#5f4635"]
            : /roof|tent|banner/.test(identity)
              ? ["#8a493d", "#a25b45", "#6e5144"]
              : ["#8a7964", "#6f786b", "#9a6e4e"];
      clone.color.set(palette[materialIndex++ % palette.length]); clone.roughness = .88; clone.metalness = 0;
      return clone;
    });
    child.material = Array.isArray(child.material) ? repaired : repaired[0];
  });
}

function TexturedSceneModel({ item, asset, terrainTilt, onSelect, onCollider }: { item: SceneItem; asset: LibraryAsset; terrainTilt: [number, number]; onSelect: () => void; onCollider: (collider: SceneCollider) => void }) {
  const gltf = useGLTF(asset.model); const textureAsset = textureCatalog.find((texture) => texture.id === item.textureId) ?? textureCatalog[0]; const texture = useTexture(textureAsset.texture);
  useEffect(() => { texture.wrapS = texture.wrapT = RepeatWrapping; texture.repeat.set(2, 2); texture.colorSpace = SRGBColorSpace; texture.needsUpdate = true; }, [texture]);
  const object = useMemo(() => { const clone = gltf.scene.clone(true); clone.traverse((child: Object3D) => { if (child instanceof Mesh) { child.castShadow = true; child.receiveShadow = true; child.material = new MeshStandardMaterial({ map: texture, roughness: .85 }); } }); return clone; }, [gltf.scene, texture]);
  const baseOffset = useMemo(() => groundOffset(object, item.scale), [object, item.scale]);
  useEffect(() => onCollider(modelCollider(object)), [object, onCollider]);
  return <group position={item.position} rotation={[terrainTilt[0], 0, terrainTilt[1]]}><primitive object={object} position={[0, baseOffset, 0]} rotation={[0, item.rotationY * Math.PI / 180, 0]} scale={item.scale} onClick={(event: { stopPropagation: () => void }) => { event.stopPropagation(); onSelect(); }} /></group>;
}

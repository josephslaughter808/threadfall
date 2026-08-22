"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useState } from "react";
import type { Object3D } from "three";
import styles from "./lab.module.css";

type AssetId = "crossroads" | "pine-a" | "pine-b" | "pine-small" | "rock" | "campfire" | "mushrooms" | "cart" | "fence" | "lantern" | "ruined-wall" | "road-bend";

const assets: Array<{ id: AssetId; name: string; category: string; source: string; status: string; tags: string[]; filename?: string; preview?: string }> = [
  { id: "crossroads", name: "Forest Crossroads", category: "Scene recipe", source: "Kenney Nature + Fantasy Town", status: "11 CC0 assets", tags: ["forest", "outdoor", "hub"] },
  { id: "pine-a", name: "Pine Tree A", category: "Nature", source: "Kenney Nature Kit", status: "CC0 approved", tags: ["tree", "forest", "pine"], filename: "tree_pineDefaultA.glb", preview: "/game/previews/tree_pineDefaultA_NE.png" },
  { id: "pine-b", name: "Pine Tree B", category: "Nature", source: "Kenney Nature Kit", status: "CC0 approved", tags: ["tree", "forest", "pine"], filename: "tree_pineDefaultB.glb", preview: "/game/previews/tree_pineDefaultB_NE.png" },
  { id: "pine-small", name: "Small Pine", category: "Nature", source: "Kenney Nature Kit", status: "CC0 approved", tags: ["tree", "young", "pine"], filename: "tree_pineSmallA.glb", preview: "/game/previews/tree_pineSmallA_NE.png" },
  { id: "rock", name: "Large Rock", category: "Nature", source: "Kenney Nature Kit", status: "CC0 approved", tags: ["rock", "cover", "terrain"], filename: "rock_largeA.glb", preview: "/game/previews/rock_largeA_NE.png" },
  { id: "campfire", name: "Stone Campfire", category: "Prop", source: "Kenney Nature Kit", status: "CC0 approved", tags: ["fire", "camp", "interactable"], filename: "campfire_stones.glb", preview: "/game/previews/campfire_stones_NE.png" },
  { id: "mushrooms", name: "Red Mushrooms", category: "Nature", source: "Kenney Nature Kit", status: "CC0 approved", tags: ["mushroom", "forest", "collectible"], filename: "mushroom_redGroup.glb", preview: "/game/previews/mushroom_redGroup_NE.png" },
  { id: "cart", name: "Merchant Cart", category: "Prop", source: "Kenney Fantasy Town Kit", status: "CC0 approved", tags: ["cart", "travel", "container"], filename: "cart.glb", preview: "/game/previews/cart.png" },
  { id: "fence", name: "Broken Fence", category: "Architecture", source: "Kenney Fantasy Town Kit", status: "CC0 approved", tags: ["fence", "ruin", "boundary"], filename: "fence-broken.glb", preview: "/game/previews/fence-broken.png" },
  { id: "lantern", name: "Town Lantern", category: "Prop", source: "Kenney Fantasy Town Kit", status: "CC0 approved", tags: ["light", "town", "night"], filename: "lantern.glb", preview: "/game/previews/lantern.png" },
  { id: "ruined-wall", name: "Broken Wall", category: "Architecture", source: "Kenney Fantasy Town Kit", status: "CC0 approved", tags: ["wall", "ruin", "cover"], filename: "wall-broken.glb", preview: "/game/previews/wall-broken.png" },
  { id: "road-bend", name: "Road Bend", category: "Terrain", source: "Kenney Fantasy Town Kit", status: "CC0 approved", tags: ["road", "path", "town"], filename: "road-bend.glb", preview: "/game/previews/road-bend.png" },
];

export default function AssetLab() {
  const [selected, setSelected] = useState<AssetId>("crossroads");
  const asset = assets.find((item) => item.id === selected) ?? assets[0];

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <a className={styles.brand} href="/"><span>T</span> THREADFALL</a>
        <div><span>WORLD SYSTEMS</span><i></i><strong>ASSET LAB / 001</strong></div>
        <a className={styles.returnLink} href="/">Return to story</a>
      </header>

      <section className={styles.intro}>
        <div><p>THE DIRECTOR&apos;S WORKBENCH</p><h1>Build the world<br /><em>before it moves.</em></h1></div>
        <p>Inspect the vocabulary available to Threadfall&apos;s game director. Every approved object receives a stable identity, known behaviors, and safe places where it can appear.</p>
      </section>

      <section className={styles.gallerySection}>
        <div className={styles.galleryHeading}><div><p>APPROVED LIBRARY</p><h2>Every asset at a glance.</h2></div><span>11 models · 1 scene recipe · CC0 commercial use</span></div>
        <div className={styles.gallery}>
          {assets.map((item, index) => (
            <button key={item.id} onClick={() => { setSelected(item.id); document.getElementById("inspector")?.scrollIntoView({ behavior: "smooth" }); }}>
              <div className={styles.galleryImage}>{item.preview ? <img src={item.preview} alt={item.name} /> : <span>✦</span>}</div>
              <small>{String(index + 1).padStart(2, "0")} / {item.category}</small>
              <strong>{item.name}</strong>
              <p>{item.source}</p>
              <code>{item.filename || "threadfall.scene.crossroads"}</code>
            </button>
          ))}
        </div>
      </section>

      <section className={styles.workspace} id="inspector">
        <aside className={styles.catalog}>
          <div className={styles.catalogHeading}><span>Catalog</span><b>{String(assets.length).padStart(2, "0")} assets</b></div>
          {assets.map((item, index) => (
            <button className={selected === item.id ? styles.activeAsset : ""} key={item.id} onClick={() => setSelected(item.id)}>
              <small>{String(index + 1).padStart(2, "0")} / {item.category}</small>
              <span>{item.name}</span>
              <i>→</i>
            </button>
          ))}
          <div className={styles.importNote}><span>Imported library</span><p>Real GLB models from Kenney&apos;s CC0 Nature and Fantasy Town kits. Original license files ship with Threadfall.</p></div>
        </aside>

        <div className={styles.viewport}>
          <div className={styles.viewportLabel}><span>LIVE PREVIEW</span><b>Drag to orbit · Scroll to zoom</b></div>
          <Canvas shadows camera={{ position: [7, 5, 8], fov: 38 }}>
            <color attach="background" args={["#c9c3b5"]} />
            <fog attach="fog" args={["#c9c3b5", 12, 28]} />
            <ambientLight intensity={1.5} />
            <directionalLight castShadow intensity={3} position={[5, 9, 4]} shadow-mapSize={[1024, 1024]} />
            <Suspense fallback={null}><Preview asset={selected} /></Suspense>
            <ContactShadows position={[0, -0.02, 0]} opacity={0.35} scale={14} blur={2.2} far={6} />
            <OrbitControls makeDefault minDistance={4} maxDistance={15} maxPolarAngle={Math.PI / 2.05} target={[0, 1.2, 0]} />
          </Canvas>
          <div className={styles.coordinates}>X 04.82&nbsp;&nbsp; Y 01.20&nbsp;&nbsp; Z 08.11</div>
        </div>

        <aside className={styles.inspector}>
          <p>SELECTED ASSET</p><h2>{asset.name}</h2>
          <dl>
            <div><dt>Registry ID</dt><dd>{asset.category.toLowerCase().replace(" ", "_")}.{asset.id}</dd></div>
            <div><dt>Source</dt><dd>{asset.source}</dd></div>
            <div><dt>Original file</dt><dd>{asset.filename || "Threadfall scene recipe"}</dd></div>
            <div><dt>License</dt><dd>CC0 1.0 Universal</dd></div>
            <div><dt>Status</dt><dd><span className={styles.statusDot}></span>{asset.status}</dd></div>
          </dl>
          <p>DIRECTOR TAGS</p><div className={styles.tags}>{asset.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          <p>ALLOWED COMMANDS</p>
          <ul>
            <li>spawn</li><li>hide</li><li>highlight</li><li>focus_camera</li><li>make_interactable</li>
          </ul>
          <div className={styles.validation}><b>✓</b><span><strong>Schema safe</strong><small>The AI can reference this asset but cannot alter its code or capabilities.</small></span></div>
        </aside>
      </section>
    </main>
  );
}

function Preview({ asset }: { asset: AssetId }) {
  return (
    <group>
      <Ground />
      {asset === "crossroads" && <Crossroads />}
      {asset !== "crossroads" && <LibraryAsset id={asset} position={[0, 0, 0]} display />}
    </group>
  );
}

function Ground() {
  return <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[6, 8]} /><meshStandardMaterial color="#697258" roughness={1} /></mesh>;
}

function Crossroads() {
  return <group>
    <LibraryAsset id="pine-a" position={[-2.8, 0, -1.6]} />
    <LibraryAsset id="pine-b" position={[2.7, 0, -2]} rotation={[0, .7, 0]} />
    <LibraryAsset id="pine-small" position={[-3.2, 0, 2]} />
    <LibraryAsset id="pine-a" position={[3.1, 0, 1.6]} rotation={[0, 1.4, 0]} />
    <LibraryAsset id="rock" position={[-1.8, 0, .9]} scale={.7} />
    <LibraryAsset id="campfire" position={[.7, 0, .6]} />
    <LibraryAsset id="mushrooms" position={[-.8, 0, -1.4]} />
    <LibraryAsset id="cart" position={[1.8, 0, -1.1]} rotation={[0, -.6, 0]} />
    <LibraryAsset id="fence" position={[-1.8, 0, -2.2]} rotation={[0, .55, 0]} />
    <LibraryAsset id="lantern" position={[1.1, 0, 2.3]} />
    <LibraryAsset id="ruined-wall" position={[-2.5, 0, .2]} rotation={[0, 1.1, 0]} />
  </group>;
}

const models: Record<Exclude<AssetId, "crossroads">, string> = {
  "pine-a": "/game/kenney/nature/tree_pineDefaultA.glb",
  "pine-b": "/game/kenney/nature/tree_pineDefaultB.glb",
  "pine-small": "/game/kenney/nature/tree_pineSmallA.glb",
  rock: "/game/kenney/nature/rock_largeA.glb",
  campfire: "/game/kenney/nature/campfire_stones.glb",
  mushrooms: "/game/kenney/nature/mushroom_redGroup.glb",
  cart: "/game/kenney/fantasy-town/cart.glb",
  fence: "/game/kenney/fantasy-town/fence-broken.glb",
  lantern: "/game/kenney/fantasy-town/lantern.glb",
  "ruined-wall": "/game/kenney/fantasy-town/wall-broken.glb",
  "road-bend": "/game/kenney/fantasy-town/road-bend.glb",
};

function LibraryAsset({ id, position, rotation = [0, 0, 0], scale = 1, display = false }: { id: Exclude<AssetId, "crossroads">; position: [number, number, number]; rotation?: [number, number, number]; scale?: number; display?: boolean }) {
  const gltf = useGLTF(models[id]);
  const object = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  useEffect(() => {
    object.traverse((child: Object3D) => {
      if ("castShadow" in child) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [object]);
  const displayScale = display && id === "lantern" ? 2.2 : display && id.includes("pine") ? 1.5 : display ? 1.3 : scale;
  return <primitive object={object} position={position} rotation={rotation} scale={displayScale} />;
}

Object.values(models).forEach((url) => useGLTF.preload(url));

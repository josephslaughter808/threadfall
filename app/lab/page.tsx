"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { useState } from "react";
import styles from "./lab.module.css";

type AssetId = "crossroads" | "watchtower" | "pine" | "shrine" | "traveler";

const assets: Array<{ id: AssetId; name: string; category: string; source: string; status: string; tags: string[] }> = [
  { id: "crossroads", name: "Forest Crossroads", category: "Environment", source: "Threadfall prototype", status: "Scene recipe", tags: ["forest", "outdoor", "hub"] },
  { id: "watchtower", name: "Ruined Watchtower", category: "Architecture", source: "Catalog placeholder", status: "Approved slot", tags: ["ruin", "landmark", "medieval"] },
  { id: "pine", name: "Low Pine", category: "Nature", source: "Catalog placeholder", status: "Ready for instancing", tags: ["tree", "forest", "cover"] },
  { id: "shrine", name: "Wayside Shrine", category: "Prop", source: "Catalog placeholder", status: "Interactable", tags: ["clue", "ritual", "stone"] },
  { id: "traveler", name: "The Traveler", category: "Character", source: "Catalog placeholder", status: "Animation pending", tags: ["npc", "humanoid", "dialogue"] },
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

      <section className={styles.workspace}>
        <aside className={styles.catalog}>
          <div className={styles.catalogHeading}><span>Catalog</span><b>{String(assets.length).padStart(2, "0")} assets</b></div>
          {assets.map((item, index) => (
            <button className={selected === item.id ? styles.activeAsset : ""} key={item.id} onClick={() => setSelected(item.id)}>
              <small>{String(index + 1).padStart(2, "0")} / {item.category}</small>
              <span>{item.name}</span>
              <i>→</i>
            </button>
          ))}
          <div className={styles.importNote}><span>Next import</span><p>Quaternius nature, characters, and animation packs. Kenney town and dungeon modules.</p></div>
        </aside>

        <div className={styles.viewport}>
          <div className={styles.viewportLabel}><span>LIVE PREVIEW</span><b>Drag to orbit · Scroll to zoom</b></div>
          <Canvas shadows camera={{ position: [7, 5, 8], fov: 38 }}>
            <color attach="background" args={["#c9c3b5"]} />
            <fog attach="fog" args={["#c9c3b5", 12, 28]} />
            <ambientLight intensity={1.5} />
            <directionalLight castShadow intensity={3} position={[5, 9, 4]} shadow-mapSize={[1024, 1024]} />
            <Preview asset={selected} />
            <ContactShadows position={[0, -0.02, 0]} opacity={0.35} scale={14} blur={2.2} far={6} />
            <OrbitControls makeDefault minDistance={4} maxDistance={15} maxPolarAngle={Math.PI / 2.05} target={[0, 1.2, 0]} />
          </Canvas>
          <div className={styles.coordinates}>X 04.82&nbsp;&nbsp; Y 01.20&nbsp;&nbsp; Z 08.11</div>
        </div>

        <aside className={styles.inspector}>
          <p>SELECTED ASSET</p><h2>{asset.name}</h2>
          <dl>
            <div><dt>Registry ID</dt><dd>{asset.category.toLowerCase()}.{asset.id}</dd></div>
            <div><dt>Source</dt><dd>{asset.source}</dd></div>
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
      {asset === "watchtower" && <Watchtower />}
      {asset === "pine" && <Pine position={[0, 0, 0]} scale={1.5} />}
      {asset === "shrine" && <Shrine />}
      {asset === "traveler" && <Traveler />}
    </group>
  );
}

function Ground() {
  return <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[6, 8]} /><meshStandardMaterial color="#697258" roughness={1} /></mesh>;
}

function Crossroads() {
  return <group><Pine position={[-2.8, 0, -1.6]} /><Pine position={[2.7, 0, -2]} scale={1.2} /><Pine position={[-3.2, 0, 2]} scale={0.8} /><Pine position={[3.1, 0, 1.6]} scale={0.9} /><Shrine /><mesh receiveShadow position={[0, .015, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}><planeGeometry args={[1.1, 11]} /><meshStandardMaterial color="#9e8d6e" /></mesh><mesh receiveShadow position={[0, .02, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 4]}><planeGeometry args={[1.1, 11]} /><meshStandardMaterial color="#9e8d6e" /></mesh></group>;
}

function Pine({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}><mesh castShadow position={[0, .8, 0]}><cylinderGeometry args={[.16, .22, 1.6, 6]} /><meshStandardMaterial color="#594535" /></mesh>{[1.25, 1.8, 2.3].map((y, i) => <mesh castShadow key={y} position={[0, y, 0]}><coneGeometry args={[1.05 - i * .2, 1.45, 7]} /><meshStandardMaterial color={i % 2 ? "#304f3c" : "#3e6248"} /></mesh>)}</group>;
}

function Shrine() {
  return <group position={[0, 0, 0]}><mesh castShadow position={[0, .25, 0]}><cylinderGeometry args={[.8, 1, .5, 6]} /><meshStandardMaterial color="#77766c" /></mesh><mesh castShadow position={[0, 1.15, 0]}><boxGeometry args={[.28, 1.6, .28]} /><meshStandardMaterial color="#8b887b" /></mesh><mesh castShadow position={[0, 1.82, 0]}><dodecahedronGeometry args={[.48, 0]} /><meshStandardMaterial color="#9b4b3e" /></mesh></group>;
}

function Watchtower() {
  return <group><mesh castShadow position={[0, 1.6, 0]}><cylinderGeometry args={[1.4, 1.75, 3.2, 7, 1, true]} /><meshStandardMaterial color="#777267" side={2} /></mesh><mesh castShadow position={[.8, 3.35, 0]} rotation={[0, 0, .16]}><boxGeometry args={[1.8, .45, 1.8]} /><meshStandardMaterial color="#5e5b54" /></mesh><Pine position={[-2.3, 0, 1.4]} scale={0.75} /></group>;
}

function Traveler() {
  return <group position={[0, 0, 0]}><mesh castShadow position={[0, 1.65, 0]}><icosahedronGeometry args={[.38, 1]} /><meshStandardMaterial color="#b98b6d" flatShading /></mesh><mesh castShadow position={[0, .9, 0]}><coneGeometry args={[.7, 1.45, 7]} /><meshStandardMaterial color="#7e2e29" /></mesh><mesh castShadow position={[-.25, .18, 0]}><boxGeometry args={[.24, .75, .3]} /><meshStandardMaterial color="#343b37" /></mesh><mesh castShadow position={[.25, .18, 0]}><boxGeometry args={[.24, .75, .3]} /><meshStandardMaterial color="#343b37" /></mesh></group>;
}

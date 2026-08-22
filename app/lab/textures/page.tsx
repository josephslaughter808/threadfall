"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useState } from "react";
import { RepeatWrapping, SRGBColorSpace } from "three";
import { textureCatalog, type TextureAsset } from "./texture-catalog.generated";
import styles from "../lab.module.css";

type Shape = "cube" | "sphere" | "plane";
const categories = ["All categories", ...Array.from(new Set(textureCatalog.map((asset) => asset.category))).sort()];

export default function TextureLibrary() {
  const [selected, setSelected] = useState<TextureAsset>(textureCatalog[0]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [shape, setShape] = useState<Shape>("cube");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return textureCatalog.filter((asset) => (category === "All categories" || asset.category === category) && (!needle || `${asset.name} ${asset.category} ${asset.tags.join(" ")}`.toLowerCase().includes(needle)));
  }, [query, category]);
  const choose = (asset: TextureAsset) => {
    setSelected(asset);
    requestAnimationFrame(() => document.getElementById("texture-inspector")?.scrollIntoView({ behavior: "smooth" }));
  };

  return <main className={styles.shell}>
    <header className={styles.header}>
      <a className={styles.brand} href="/"><span>T</span> THREADFALL</a>
      <nav className={styles.labNav}><a href="/lab">Models</a><a className={styles.currentLab} href="/lab/textures">Textures</a><a href="/lab/composer">Composer</a></nav>
      <a className={styles.returnLink} href="/">Return to story</a>
    </header>

    <section className={styles.intro}>
      <div><p>THE MATERIAL ARCHIVE</p><h1>Give every surface<br /><em>a history.</em></h1></div>
      <p>Threadfall&apos;s material vocabulary: curated, tileable CC0 surfaces ready for terrain, architecture, roads, roofs, props, and clothing.</p>
    </section>

    <section className={styles.gallerySection}>
      <div className={styles.galleryHeading}><div><p>CC0 TEXTURE DATABASE</p><h2>{textureCatalog.length} world-ready materials.</h2></div><span>Poly Haven · 1K web edition · commercial use</span></div>
      <div className={styles.libraryStats}>
        <div><strong>{textureCatalog.length}</strong><span>texture maps</span></div><div><strong>{categories.length - 1}</strong><span>material categories</span></div><div><strong>1K</strong><span>web resolution</span></div><div><strong>CC0</strong><span>commercial license</span></div>
      </div>
      <div className={styles.filters}>
        <label><span>Search textures</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try stone, wood, moss…" /></label>
        <label><span>Material category</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
        <div className={styles.sourceBadge}><span>Verified source</span><strong>Poly Haven</strong></div>
        <div className={styles.resultCount}><strong>{filtered.length}</strong><span>matches</span></div>
      </div>
      {filtered.length ? <div className={`${styles.gallery} ${styles.textureGallery}`}>
        {filtered.map((asset, index) => <button key={asset.id} className={selected.id === asset.id ? styles.selectedCard : ""} onClick={() => choose(asset)}>
          <div className={`${styles.galleryImage} ${styles.textureImage}`}><img src={asset.texture} alt={asset.name} loading="lazy" /></div>
          <small>{String(index + 1).padStart(2, "0")} / {asset.category}</small><strong>{asset.name}</strong><p>{asset.resolution} · {asset.format}</p><code>{asset.filename}</code>
        </button>)}
      </div> : <div className={styles.empty}>No textures match those filters. Try a broader search.</div>}
    </section>

    <section className={`${styles.workspace} ${styles.textureWorkspace}`} id="texture-inspector">
      <aside className={styles.catalog}>
        <div className={styles.catalogHeading}><span>Material results</span><b>{filtered.length} textures</b></div>
        <div className={styles.catalogScroll}>{filtered.map((asset, index) => <button className={selected.id === asset.id ? styles.activeAsset : ""} key={asset.id} onClick={() => setSelected(asset)}><small>{String(index + 1).padStart(2, "0")} / {asset.category}</small><span>{asset.name}</span><i>→</i></button>)}</div>
        <div className={styles.importNote}><span>Purpose-built edition</span><p>Diffuse maps are kept at 1K for fast web use. Higher-resolution PBR maps remain available from each original source page.</p></div>
      </aside>
      <div className={styles.viewport}>
        <div className={styles.viewportLabel}><span>LIVE MATERIAL PREVIEW</span><b>Drag to orbit · Select a form below</b></div>
        <Canvas key={`${selected.id}-${shape}`} camera={{ position: [4, 3.4, 5], fov: 40 }}>
          <color attach="background" args={["#c9c3b5"]} /><ambientLight intensity={1.8} /><directionalLight intensity={3} position={[4, 6, 5]} />
          <Suspense fallback={null}><MaterialPreview asset={selected} shape={shape} /></Suspense><OrbitControls makeDefault minDistance={2.8} maxDistance={10} />
        </Canvas>
        <div className={styles.shapePicker}>{(["cube", "sphere", "plane"] as Shape[]).map((value) => <button className={shape === value ? styles.activeShape : ""} key={value} onClick={() => setShape(value)}>{value}</button>)}</div>
      </div>
      <aside className={styles.inspector}>
        <p>SELECTED MATERIAL</p><h2>{selected.name}</h2>
        <dl><div><dt>Registry ID</dt><dd>{selected.id}</dd></div><div><dt>Category</dt><dd>{selected.category}</dd></div><div><dt>Source</dt><dd><a href={selected.sourceUrl} target="_blank" rel="noreferrer">{selected.source} ↗</a></dd></div><div><dt>Map</dt><dd>{selected.format} / {selected.resolution}</dd></div><div><dt>License</dt><dd>{selected.license}</dd></div><div><dt>Status</dt><dd><span className={styles.statusDot}></span>Director approved</dd></div></dl>
        <p>MATERIAL TAGS</p><div className={styles.tags}>{selected.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
        <p>DIRECTOR USES</p><ul><li>apply_material</li><li>tile_surface</li><li>tint</li><li>set_scale</li><li>blend_terrain</li></ul>
        <div className={styles.validation}><b>✓</b><span><strong>Commercially safe</strong><small>CC0 texture with a traceable source record and stable registry identity.</small></span></div>
      </aside>
    </section>
  </main>;
}

function MaterialPreview({ asset, shape }: { asset: TextureAsset; shape: Shape }) {
  const texture = useTexture(asset.texture);
  useEffect(() => {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(shape === "sphere" ? 2 : 3, shape === "sphere" ? 1 : 3);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
  }, [texture, shape]);
  if (shape === "sphere") return <mesh rotation={[0, -.5, 0]}><sphereGeometry args={[1.45, 48, 48]} /><meshStandardMaterial map={texture} roughness={.82} /></mesh>;
  if (shape === "plane") return <mesh rotation={[-.38, 0, 0]}><planeGeometry args={[4, 4]} /><meshStandardMaterial map={texture} roughness={.9} /></mesh>;
  return <mesh rotation={[.25, -.55, 0]}><boxGeometry args={[2.5, 2.5, 2.5]} /><meshStandardMaterial map={texture} roughness={.85} /></mesh>;
}

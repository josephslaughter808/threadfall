"use client";

import { Canvas } from "@react-three/fiber";
import { Bounds, ContactShadows, OrbitControls, useGLTF, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Material, type Object3D } from "three";
import { assetCatalog, type LibraryAsset } from "./asset-catalog.generated";
import { textureCatalog, type TextureAsset } from "./textures/texture-catalog.generated";
import styles from "./lab.module.css";

const PAGE_SIZE = 48;
const categories = ["All categories", ...Array.from(new Set(assetCatalog.map((asset) => asset.category))).sort()];
const packs = ["All packs", ...Array.from(new Set(assetCatalog.map((asset) => asset.pack))).sort()];
const textureCategories = Array.from(new Set(textureCatalog.map((texture) => texture.category))).sort();

export default function AssetLab() {
  const defaultAsset = assetCatalog.find((asset) => asset.filename === "tree_pineDefaultA.glb") ?? assetCatalog[0];
  const [selected, setSelected] = useState<LibraryAsset>(defaultAsset);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [pack, setPack] = useState("All packs");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [textureId, setTextureId] = useState("");
  const [textureScale, setTextureScale] = useState(2);
  const selectedTexture = textureCatalog.find((texture) => texture.id === textureId) ?? null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return assetCatalog.filter((asset) =>
      (category === "All categories" || asset.category === category) &&
      (pack === "All packs" || asset.pack === pack) &&
      (!needle || `${asset.name} ${asset.filename} ${asset.category} ${asset.pack} ${asset.tags.join(" ")}`.toLowerCase().includes(needle)),
    );
  }, [query, category, pack]);

  useEffect(() => setVisibleCount(PAGE_SIZE), [query, category, pack]);
  const choose = (asset: LibraryAsset, scroll = true) => {
    setSelected(asset);
    if (scroll) requestAnimationFrame(() => document.getElementById("inspector")?.scrollIntoView({ behavior: "smooth" }));
  };

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <a className={styles.brand} href="/"><span>T</span> THREADFALL</a>
        <nav className={styles.labNav}><a className={styles.currentLab} href="/lab">Models</a><a href="/lab/textures">Textures</a><a href="/lab/composer">Composer</a></nav>
        <a className={styles.returnLink} href="/">Return to story</a>
      </header>

      <section className={styles.intro}>
        <div><p>THE DIRECTOR&apos;S WORKBENCH</p><h1>A vocabulary<br /><em>for living worlds.</em></h1></div>
        <p>Search, filter, and inspect the approved models available to Threadfall&apos;s game director. Each asset has a stable identity, source, license, and safe set of behaviors.</p>
      </section>

      <section className={styles.gallerySection}>
        <div className={styles.galleryHeading}>
          <div><p>CC0 MODEL DATABASE</p><h2>{assetCatalog.length} production-ready assets.</h2></div>
          <span>{packs.length - 1} source packs · {categories.length - 1} categories · commercial use</span>
        </div>

        <div className={styles.libraryStats}>
          <div><strong>{assetCatalog.length}</strong><span>3D models</span></div>
          <div><strong>{categories.length - 1}</strong><span>functional categories</span></div>
          <div><strong>GLB</strong><span>web-ready format</span></div>
          <div><strong>CC0</strong><span>commercial license</span></div>
        </div>

        <div className={styles.filters}>
          <label><span>Search library</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try tree, bridge, lantern…" /></label>
          <label><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label><span>Source pack</span><select value={pack} onChange={(event) => setPack(event.target.value)}>{packs.map((value) => <option key={value}>{value}</option>)}</select></label>
          <div className={styles.resultCount}><strong>{filtered.length}</strong><span>matches</span></div>
        </div>

        {filtered.length ? <>
          <div className={styles.gallery}>
            {filtered.slice(0, visibleCount).map((asset, index) => (
              <button key={asset.id} className={selected.id === asset.id ? styles.selectedCard : ""} onClick={() => choose(asset)}>
                <div className={styles.galleryImage}><img src={asset.preview} alt={asset.name} loading="lazy" /></div>
                <small>{String(index + 1).padStart(3, "0")} / {asset.category}</small>
                <strong>{asset.name}</strong>
                <p>{asset.pack}</p>
                <code>{asset.filename}</code>
              </button>
            ))}
          </div>
          {visibleCount < filtered.length && <button className={styles.loadMore} onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>Load {Math.min(PAGE_SIZE, filtered.length - visibleCount)} more <span>{visibleCount} of {filtered.length} shown</span></button>}
        </> : <div className={styles.empty}>No assets match those filters. Try a broader search.</div>}
      </section>

      <section className={styles.workspace} id="inspector">
        <aside className={styles.catalog}>
          <div className={styles.catalogHeading}><span>Current results</span><b>{filtered.length} assets</b></div>
          <div className={styles.catalogScroll}>
            {filtered.slice(0, 100).map((asset, index) => (
              <button className={selected.id === asset.id ? styles.activeAsset : ""} key={asset.id} onClick={() => choose(asset, false)}>
                <small>{String(index + 1).padStart(3, "0")} / {asset.category}</small><span>{asset.name}</span><i>→</i>
              </button>
            ))}
          </div>
          <div className={styles.importNote}><span>Verified library</span><p>Real GLB models from Kenney&apos;s CC0 Nature and Fantasy Town kits. The original licenses ship inside Threadfall.</p></div>
        </aside>

        <div className={styles.viewport}>
          <div className={styles.viewportLabel}><span>LIVE 3D PREVIEW</span><b>Drag to orbit · Scroll to zoom</b></div>
          <Canvas key={`${selected.id}-${textureId}`} shadows camera={{ position: [5, 4, 7], fov: 40 }}>
            <color attach="background" args={["#c9c3b5"]} />
            <ambientLight intensity={1.7} />
            <directionalLight castShadow intensity={3} position={[5, 9, 4]} shadow-mapSize={[1024, 1024]} />
            <Suspense fallback={null}><ModelPreview asset={selected} texture={selectedTexture} textureScale={textureScale} /></Suspense>
            <ContactShadows position={[0, -0.02, 0]} opacity={0.34} scale={12} blur={2.2} far={8} />
            <OrbitControls makeDefault minDistance={1.5} maxDistance={25} maxPolarAngle={Math.PI / 2.04} target={[0, 1, 0]} />
          </Canvas>
          <div className={styles.coordinates}>MODEL / {selected.id.toUpperCase()}</div>
        </div>

        <aside className={styles.inspector}>
          <p>SELECTED ASSET</p><h2>{selected.name}</h2>
          <dl>
            <div><dt>Registry ID</dt><dd>{selected.id}</dd></div>
            <div><dt>Category</dt><dd>{selected.category}</dd></div>
            <div><dt>Style</dt><dd>{selected.style}</dd></div>
            <div><dt>Source</dt><dd><a href={selected.sourceUrl} target="_blank" rel="noreferrer">{selected.pack} ↗</a></dd></div>
            <div><dt>Original file</dt><dd>{selected.filename}</dd></div>
            <div><dt>License</dt><dd>{selected.license}</dd></div>
            <div><dt>Status</dt><dd><span className={styles.statusDot}></span>Director approved</dd></div>
          </dl>
          <div className={styles.materialOverride}>
            <div className={styles.materialHeading}><p>MATERIAL OVERRIDE</p>{selectedTexture && <button onClick={() => setTextureId("")}>Use original</button>}</div>
            <label><span>Apply texture</span><select value={textureId} onChange={(event) => setTextureId(event.target.value)}>
              <option value="">Original model material</option>
              {textureCategories.map((textureCategory) => <optgroup key={textureCategory} label={textureCategory}>{textureCatalog.filter((texture) => texture.category === textureCategory).map((texture) => <option key={texture.id} value={texture.id}>{texture.name}</option>)}</optgroup>)}
            </select></label>
            {selectedTexture && <>
              <div className={styles.appliedMaterial}><img src={selectedTexture.texture} alt="" /><span><strong>{selectedTexture.name}</strong><small>{selectedTexture.category} · {selectedTexture.resolution}</small></span></div>
              <label className={styles.scaleControl}><span>Texture tiling <b>{textureScale}×</b></span><input type="range" min="1" max="8" step="1" value={textureScale} onChange={(event) => setTextureScale(Number(event.target.value))} /></label>
            </>}
            <small className={styles.overrideNote}>Preview only. The original GLB and its built-in materials remain unchanged.</small>
          </div>
          <p>DIRECTOR TAGS</p><div className={styles.tags}>{selected.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          <p>ALLOWED COMMANDS</p><ul><li>spawn</li><li>hide</li><li>highlight</li><li>focus_camera</li><li>make_interactable</li></ul>
          <div className={styles.validation}><b>✓</b><span><strong>Schema safe</strong><small>The AI can reference this registry entry but cannot alter its code or capabilities.</small></span></div>
        </aside>
      </section>
    </main>
  );
}

function ModelPreview({ asset, texture, textureScale }: { asset: LibraryAsset; texture: TextureAsset | null; textureScale: number }) {
  return texture ? <TexturedModel asset={asset} textureAsset={texture} textureScale={textureScale} /> : <OriginalModel asset={asset} />;
}

function OriginalModel({ asset }: { asset: LibraryAsset }) {
  const gltf = useGLTF(asset.model);
  const object = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  useEffect(() => {
    object.traverse((child: Object3D) => {
      if ("castShadow" in child) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [object]);
  return <Bounds fit clip observe margin={1.45}><primitive object={object} /></Bounds>;
}

function TexturedModel({ asset, textureAsset, textureScale }: { asset: LibraryAsset; textureAsset: TextureAsset; textureScale: number }) {
  const gltf = useGLTF(asset.model);
  const texture = useTexture(textureAsset.texture);
  useEffect(() => {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(textureScale, textureScale);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
  }, [texture, textureScale]);
  const object = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child: Object3D) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const original = Array.isArray(child.material) ? child.material[0] : child.material;
        const material = new MeshStandardMaterial({ map: texture, roughness: .84, metalness: 0 });
        if (original && "transparent" in original) {
          material.transparent = original.transparent;
          material.opacity = original.opacity;
          material.alphaTest = original.alphaTest;
        }
        child.material = material as Material;
      }
    });
    return clone;
  }, [gltf.scene, texture]);
  return <Bounds fit clip observe margin={1.45}><primitive object={object} /></Bounds>;
}

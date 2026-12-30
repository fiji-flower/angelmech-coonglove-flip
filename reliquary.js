/* AM–INV01 — The Nacre Reliquary.
   One studio portrait pipeline for every collectible. Plushie portraits use the
   real Ghost Claw meshes and any saved Secret Plushie Lab recipe. Portraits are
   static files; a saved recipe is rendered once into a shared canvas and
   cached, so inventory slots never own a live 3D renderer. */
window.TuesdayReliquary = (() => {
  "use strict";
  // One plushie catalogue: mesh index, Secret Plushie Lab base specimen and portrait file.
  const PLUSHES = [
    { id: "plushMallowbite", mesh: 0, lab: 0, file: "plush-mallowbite",
      fabric: ["#f6eee8", "#f6efe9", "#e2dbd5", "#d0c9c4", "#e2dcd6", "#e9ebe8", "#e4ded8", "#dedad5", "#f1ece8", "#e8ebe8", "#f9f4ce", "#8fd9e7", "#a3dee8", "#a6dfe7", "#96dbe8", "#b7e2e7", "#9fdae4", "#d5e7e7", "#95dbe7", "#d2e7e8"],
      accent: "#8fd9e7", trim: "#c7a7ea", thread: "#f9f4ce", faceZ: .158, mouthY: .195, pawX: .108, pawY: .045, pawZ: .122, crown: [.068, .405, .03], nativeHalo: false },
    { id: "plushDizzi", mesh: 1, lab: 1, file: "plush-dizzi",
      fabric: ["#777280", "#d4c7d6", "#827d8a", "#6d6976", "#ddc4c7", "#64606c", "#77737f", "#918b95", "#797581", "#f3e3c2", "#eadbd7", "#dcc9d6", "#9e979e", "#e9ddcd"],
      accent: "#f2a4ce", trim: "#d4c7d6", thread: "#f3e3c2", faceZ: .149, mouthY: .19, pawX: .088, pawY: .04, pawZ: .112, crown: [.062, .415, .022], nativeHalo: false },
    { id: "plushTrashAngel", mesh: 2, lab: 2, file: "plush-trash-angel",
      fabric: ["#a399b8", "#aaa1bd", "#968da9", "#8a819b", "#9c94ae", "#9e96b0"],
      accent: "#a5e6cf", trim: "#ffe9b8", thread: "#fff4e9", faceZ: .168, mouthY: .19, pawX: .084, pawY: .035, pawZ: .115, crown: [.064, .385, .025], nativeHalo: true },
    { id: "plushHaloFang", mesh: 3, lab: 4, file: "plush-halo-fang",
      fabric: ["#cf925f", "#925d53", "#d39b6c", "#4c3339", "#88564f", "#af7b50", "#be8657", "#784c4a", "#c48a5b", "#c39064", "#c88d5d", "#b07b55", "#92654e", "#c68c5c", "#905b52", "#ce905d", "#b07758", "#81524d"],
      accent: "#ed83dc", trim: "#e7ecf9", thread: "#f9f1c9", faceZ: .128, mouthY: .185, pawX: .084, pawY: .04, pawZ: .135, crown: [.06, .395, .015], nativeHalo: true },
    { id: "plushDuck", mesh: 4, lab: null, file: "plush-duck",
      fabric: ["#fff083", "#f8dc65", "#efc34e", "#ffe283"],
      accent: "#ffab60", trim: "#ffab60", thread: "#fff3bd", faceZ: .252, mouthY: .245, pawX: .135, pawY: .058, pawZ: .155, crown: [.07, .452, .03], nativeHalo: false }
  ];
  const PLUSH_IDS = PLUSHES.map(p => p.id);
  const PLUSH_BY_ID = Object.fromEntries(PLUSHES.map(p => [p.id, p]));
  const LAB_KEY = "nacrevoid.ultimate-claw.nursery.v1";
  const BOX_ITEMS = ["token", "pinkGlass", "meridianCrystal"];
  const DIR = "assets/ui/reliquary/";
  const PORTRAITS = {
    token: DIR + "token.png", charm: DIR + "charm.png", tape: DIR + "tape.png",
    pinkGlass: DIR + "pink-glass.png", meridianCrystal: DIR + "meridian-crystal.png",
    serviceKey: DIR + "service-key.png", receiver: DIR + "receiver.png",
    keepsake: "assets/ui/counter.webp",
    ...Object.fromEntries(PLUSHES.map(p => [p.id, DIR + p.file + ".png"]))
  };
  const PALETTE_NAMES = { nursery: "Aqua milk", seraph: "Golden leopard", dream: "Charcoal daydream", raccoon: "Smoky orchid", jelly: "Nacre jelly", noir: "Petroleum / toxic mint" };
  const FINISH_NAMES = { original: "Original textile", nacre: "Nacre Velvet", holo: "Holographic Feral", vinyl: "Opal Vinyl", crt: "Microterminal Textile" };
  const PATTERN_NAMES = { plain: "Soft solid", spots: "Milk spots", leopard: "Leopard rosettes", stickers: "Dream stickers", stars: "Tiny constellations" };
  const PATTERN_KEYS = Object.keys(PATTERN_NAMES), FINISH_KEYS = Object.keys(FINISH_NAMES);
  const EAR_NAMES = { native: "Species original", ribbon: "Drooping ribbons", antenna: "Alien antennae", fin: "Petal fins", horn: "Seraph horns" };
  const EAR_KEYS = Object.keys(EAR_NAMES);
  const SIGIL_NAMES = { original: "Original spine", thorn: "Thorn lattice", orbit: "Orbital cherub", xenospinal: "Xenospinal", seraphic: "Seraphic Thorn", butterfly: "Butterfly Circuit", astral: "Astral Nursery", abyssal: "Abyssal Lace", signal: "Signal Stitch", bloom: "Xenospinal Bloom", exuvia: "Seraphic Exuvia", mycelium: "Abyssal Mycelium" };
  const SIGIL_KEYS = Object.keys(SIGIL_NAMES);
  const SIGIL_REGIONS = ["chest", "back", "forehead", "paws", "wrap", "torso", "earLeft", "earRight", "pawLeft", "pawRight", "tail"];
  const SIGIL_REGION_NAMES = { chest: "Chest", back: "Back", forehead: "Crown wrap", paws: "Paired paws", wrap: "Full body", torso: "Torso", earLeft: "Left ear", earRight: "Right ear", pawLeft: "Left paw", pawRight: "Right paw", tail: "Tail" };
  const THREAD_FINISHES = ["original", "custom", "spectral", "metallic", "living"];
  const THREAD_FINISH_NAMES = { original: "Original thread", custom: "Custom thread", spectral: "Spectral thread", metallic: "Metallic thread", living: "Living thread" };
  const METAL_FINISHES = ["original", "chrome", "opal"];
  const HALO_COLORS = ["rainbow", "pearl", "pink", "mint", "violet", "blue", "gold", "custom"];
  const SOURCES = {
    keepsake: "Kept from Coonglove & Glass.",
    token: "A free gift from the alley raccoon, Coastal Alley.",
    tape: "Bought in the Merch Room at Sticky Ghosts Arcade for 55 credits.",
    charm: "Bought in the Merch Room at Sticky Ghosts Arcade for 18 credits.",
    serviceKey: "Entrusted to Fiji by the little ghost at Sticky Ghosts Arcade.",
    receiver: "Built and recovered behind the arcade with Nullo.",
    pinkGlass: "Entrusted by the Jelly Ghost at Coonglove & Glass; she keeps the glass.",
    meridianCrystal: "Received from the Jelly Ghost after two dance rounds."
  };
  const cache = new Map();
  let recipeCache = null, recipeStamp = "";

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const isHex = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  const norm = v => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const isPlush = id => !!PLUSH_BY_ID[id];

  function basePortrait(id) { return PORTRAITS[id] || "assets/ui/service-key.svg"; }

  function plushInfo(id) {
    const D = window.TuesdayDisc, source = window.TuesdayClawPlushies?.[PLUSH_BY_ID[id]?.mesh];
    return {
      triangles: source?.triangles?.length || 0,
      spheres: Array.isArray(source?.spheres) ? source.spheres.length : (source?.spheres || 0),
      color: D?.plushies?.[id]?.color || "#e9d7ed"
    };
  }

  function readNursery() {
    try {
      if (typeof localStorage === "undefined") return [];
      const raw = localStorage.getItem(LAB_KEY) || "";
      if (recipeCache && raw === recipeStamp) return recipeCache;
      const parsed = raw ? JSON.parse(raw) : [];
      recipeCache = Array.isArray(parsed) ? parsed.filter(v => v && typeof v === "object") : [];
      recipeStamp = raw;
      return recipeCache;
    } catch (e) { return []; }
  }
  function clearRecipeCache() { recipeCache = null; recipeStamp = ""; }

  function normalizeRecipe(raw, id, source, displayName) {
    if (!raw || typeof raw !== "object") return null;
    const recipe = raw.recipe && typeof raw.recipe === "object" ? raw.recipe : raw;
    const settings = raw.settings && typeof raw.settings === "object" ? raw.settings : recipe.settings;
    if (!settings || typeof settings !== "object") return null;
    const pick = (v, list, fallback) => list.includes(v) ? v : fallback;
    const num = (v, fallback, min, max) => Number.isFinite(Number(v)) ? clamp(Number(v), min, max) : fallback;
    const fabric = settings.fabricOverride === true && isHex(settings.fabricCustom) ? settings.fabricCustom.toLowerCase() : "";
    const ink = settings.inkOverride === true && isHex(settings.inkCustom) ? settings.inkCustom.toLowerCase() : "";
    const pattern = settings.recipePattern && settings.recipePattern !== "original"
      ? pick(settings.recipePattern, PATTERN_KEYS, "plain")
      : pick(settings.pattern, PATTERN_KEYS, "plain");
    const finish = pick(settings.fabricFinish, FINISH_KEYS, "original");
    let overlay = pick(settings.overlayFinish, FINISH_KEYS, "original");
    if (overlay === finish) overlay = "original";
    const materialPower = num(settings.materialPower, .75, 0, 1), overlayPower = num(settings.overlayPower, .55, 0, 1);
    const halo = settings.halo === true, bow = settings.bow === true;
    const fangs = settings.fangs === true, claws = settings.claws === true, chain = settings.chain === true, sigil = settings.sigil === true;
    const earStyle = pick(settings.earStyle, EAR_KEYS, "native"), antenna = earStyle === "antenna";
    const earWide = num(settings.earWide, 1, .45, 1.85), earTip = num(settings.earTip, 1, .35, 1.65);
    const earAngle = num(settings.earAngle, 0, -30, 90), earPlacement = num(settings.earPlacement, 0, -1, 1);
    const flop = num(settings.flop, .75, 0, 1), asym = num(settings.asym, 0, 0, .85), ears = num(settings.ears, 2.05, .45, 3.4);
    const haloColor = pick(settings.haloColor, HALO_COLORS, "rainbow");
    const haloCustom = settings.haloColor === "custom" && isHex(settings.haloCustom) ? settings.haloCustom.toLowerCase() : "";
    const haloScale = num(settings.haloScale, 1, .65, 1.6), haloBlend = num(settings.haloBlend, 1, 0, 1), haloGlow = num(settings.haloGlow, .45, 0, 1);
    const metalFinish = pick(settings.metalFinish, METAL_FINISHES, "original");
    const sigilStyle = pick(settings.sigilStyle, SIGIL_KEYS, "original");
    const sigilRegion = pick(settings.sigilRegion, SIGIL_REGIONS, "chest");
    const sigilScale = num(settings.sigilScale, 1, .3, 9), sigilBranch = num(settings.sigilBranch, 0, 0, 1);
    const sigilRotation = num(settings.sigilRotation, 0, -180, 180), sigilX = num(settings.sigilX, 0, -1, 1), sigilY = num(settings.sigilY, 0, -1, 1);
    const sigilSymmetry = pick(settings.sigilSymmetry, ["native", "mirror", "paired"], "native");
    const surfaceFlip = pick(settings.surfaceFlip, ["none", "x", "y", "xy"], "none");
    const growthSpacing = num(settings.growthSpacing, 1, .55, 1.6);
    const threadFinish = pick(settings.threadFinish, THREAD_FINISHES, "original");
    const threadColor = isHex(settings.threadColor) ? settings.threadColor.toLowerCase() : (PLUSH_BY_ID[id]?.thread || "#fff1e2");
    const threadWidth = num(settings.threadWidth, 1, .5, 2), threadRelief = num(settings.threadRelief, .35, 0, 1), threadPower = num(settings.threadPower, .75, 0, 1);
    const name = String(displayName || raw.name || recipe.name || raw.recipeName || "").trim().replace(/^NACREVOID Embroidery Composition \d+\s*·?\s*/i, "") || "Untitled recipe";
    const visualKey = JSON.stringify([fabric, ink, pattern, finish, finish === "original" ? "" : materialPower, overlay, overlay === "original" ? "" : overlayPower,
      halo, halo ? haloColor : "", halo ? haloCustom : "", halo ? [haloScale, haloBlend, haloGlow] : "", bow,
      fangs, claws, chain, metalFinish, earStyle, earStyle === "native" ? "" : [earWide, earTip, earAngle, earPlacement, flop, asym, ears],
      sigil, sigil ? [sigilStyle, sigilRegion, sigilScale, sigilBranch, sigilRotation, sigilX, sigilY, sigilSymmetry, surfaceFlip, growthSpacing] : "",
      sigil ? [threadFinish, threadColor, threadWidth, threadRelief, threadPower] : ""]);
    const hasVisual = !!(fabric || ink || pattern !== "plain" || finish !== "original" || overlay !== "original" || halo || bow || fangs || claws || chain || earStyle !== "native" || sigil);
    return { id, name, source, settings: { ...settings }, fabric, ink, pattern, finish, overlay, materialPower, overlayPower,
      halo, bow, haloColor, haloCustom, haloScale, haloBlend, haloGlow, fangs, claws, chain, metalFinish,
      earStyle, earWide, earTip, earAngle, earPlacement, flop, asym, ears, antenna,
      sigil, sigilStyle, sigilRegion, sigilScale, sigilBranch, sigilRotation, sigilX, sigilY, sigilSymmetry, surfaceFlip, growthSpacing,
      threadFinish, threadColor, threadWidth, threadRelief, threadPower, visualKey, hasVisual };
  }

  // Saved recipes can arrive through the memory card or from the Secret Plushie
  // Lab nursery on the same origin. Existing saves without either use the
  // original specimen finish.
  function savedCustom(state, id) {
    if (!isPlush(id)) return null;
    const direct = state?.plushieCustom?.[id] || state?.plushieRecipes?.[id] || state?.customizations?.[id] || state?.plushieAtelier?.[id];
    if (direct) {
      const found = normalizeRecipe(direct, id, "saved", direct.name || direct.recipeName || direct.recipe?.name);
      if (found) return found;
    }
    const items = readNursery();
    if (!items.length) return null;
    const wanted = norm(window.TuesdayDisc?.plushies?.[id]?.name || id.replace(/^plush/, ""));
    for (const item of items) {
      const recipe = item.recipe && typeof item.recipe === "object" ? item.recipe : item;
      const found = normalizeRecipe(item, id, "atelier", item.name || recipe.name);
      if (!found) continue;
      if (norm(item.name) === wanted || norm(recipe.name) === wanted) return found;
    }
    const base = PLUSH_BY_ID[id]?.lab;
    if (base !== null && base !== undefined) {
      for (const item of items) {
        const recipe = item.recipe && typeof item.recipe === "object" ? item.recipe : item;
        if (!recipe.settings || Number(recipe.baseSpecimen) !== base) continue;
        const found = normalizeRecipe(item, id, "atelier", item.name || recipe.name);
        if (found) return found;
      }
    }
    return null;
  }

  // Every visual option in the saved recipe is drawn in both the portrait and
  // the live turntable. The list below drives the dossier's Applied row.
  function appliedSummary(custom) {
    const out = [];
    if (custom.pattern !== "plain") out.push(PATTERN_NAMES[custom.pattern] + " pattern");
    if (custom.finish !== "original") out.push(FINISH_NAMES[custom.finish] + " finish");
    if (custom.overlay !== "original") out.push("Overlay · " + FINISH_NAMES[custom.overlay] + " " + Math.round(custom.overlayPower * 100) + "%");
    if (custom.halo) out.push("Halo");
    if (custom.bow) out.push("Bow");
    if (custom.fangs) out.push("Fangs");
    if (custom.claws) out.push("Claws");
    if (custom.chain) out.push("Chain");
    if (custom.sigil) out.push("Sigil · " + (SIGIL_NAMES[custom.sigilStyle] || title(custom.sigilStyle)) + " · " + (SIGIL_REGION_NAMES[custom.sigilRegion] || title(custom.sigilRegion)));
    if (custom.earStyle !== "native") out.push("Ears · " + (EAR_NAMES[custom.earStyle] || title(custom.earStyle)));
    return out.join(" · ");
  }
  function savedSummary() { return ""; }
  function styleSummary(custom) { return appliedSummary(custom); }
  function title(v) { const s = String(v || ""); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }

  function group(state, id) {
    if (!state) return "carried";
    if (isPlush(id) && state.plushies?.[id]) return "home";
    if (BOX_ITEMS.includes(id) && state.inhabiting?.box?.includes(id)) return "home";
    return "carried";
  }
  function isHeld(state, id) { return !!state && state.inhabiting?.held === id; }
  function isStored(state, id) { return BOX_ITEMS.includes(id) && !!state?.inhabiting?.box?.includes(id); }
  function isHome(state, id) { return group(state, id) === "home"; }

  function locationLabel(state, id) {
    const A = window.Inhabiting;
    if (state && A?.location) {
      const loc = A.location(state, id);
      if (isPlush(id) && state.plushies?.[id]) {
        if (loc === "Bedroom floor") return "Fiji’s home · Bedroom floor";
        if (loc === "Workshop floor") return "Fiji’s home · Workshop floor";
        if (loc && loc.startsWith("On the ")) return "Fiji’s home · " + loc;
        return "Fiji’s home · On the bed";
      }
      if (isStored(state, id)) return "Fiji’s home · Keepsake box";
      if (loc === "Held") return "With Fiji · Held";
      if (loc === "Worn on hip") return "With Fiji · Worn on hip";
      return "With Fiji · In pocket";
    }
    return isHome(state, id) ? "Fiji’s home" : "With Fiji";
  }
  function deskLocation(state, id) {
    if (isStored(state, id)) return "Keepsake box";
    const label = locationLabel(state, id);
    if (label.startsWith("Fiji’s home")) return "Displayed · " + label.slice("Fiji’s home · ".length);
    return label.replace(/^With Fiji · /, "");
  }
  function badge(state, id) {
    if (isHome(state, id)) return "Home";
    if (isHeld(state, id)) return "Held";
    return "Carried";
  }
  function badgeClass(state, id) {
    if (isHome(state, id)) return "is-home";
    if (isHeld(state, id)) return "is-held";
    return "is-carried";
  }

  function sourceFor(id) {
    if (SOURCES[id]) return SOURCES[id];
    if (isPlush(id)) return "Won from the Ghost Claw machine at Sticky Ghosts Arcade.";
    return "Found during Fiji’s Tuesday.";
  }
  function formatDate(ts) {
    try { return new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); }
    catch (e) { return ""; }
  }
  function recordAcquired(state, id, source, at = Date.now()) {
    if (!state || !id) return null;
    if (!state.acquired || typeof state.acquired !== "object") state.acquired = {};
    const old = state.acquired[id];
    if (old && Number.isFinite(old.at)) return old;
    state.acquired[id] = { at: Number.isFinite(at) ? at : Date.now(), source: String(source || sourceFor(id)).slice(0, 120) };
    return state.acquired[id];
  }
  function history(state, id) {
    const out = [], rec = state?.acquired?.[id];
    if (rec && Number.isFinite(rec.at)) out.push({ text: rec.source || sourceFor(id), date: formatDate(rec.at) });
    else out.push({ text: sourceFor(id), date: "Date not recorded" });
    if (isPlush(id)) {
      if (state?.plushies?.[id]) {
        const place = locationLabel(state, id).replace("Fiji’s home · ", "");
        const phrase = place === "Bedroom floor" ? "on the bedroom floor" : place === "Workshop floor" ? "on the workshop floor" : place === "On the bed" ? "on the bed" : "on " + place.replace(/^On the /, "");
        out.push({ text: "Placed " + phrase + " in Fiji’s home.", date: "Now" });
      }
      else if (isHeld(state, id)) out.push({ text: "Held by Fiji, ready to place in her home.", date: "Now" });
      else out.push({ text: "Kept in Fiji’s pocket, carried with her.", date: "Now" });
    } else if (id === "charm" && state?.inhabiting?.charmEquipped) out.push({ text: "Moté is riding on Fiji’s hip.", date: "Now" });
    else if (isStored(state, id)) out.push({ text: "Stored in the keepsake box at Coonglove & Glass.", date: "Now" });
    return out;
  }

  function facts(state, id, forSale = false) {
    const D = window.TuesdayDisc, item = D?.items?.[id] || D?.plushies?.[id] || {};
    const out = [];
    if (forSale && !(state?.items || []).includes(id)) {
      out.push({ label: "Availability", value: "Displayed in the Merch Room · not yet owned" });
      out.push({ label: "Classification", value: item.kind || "Collectible" });
      return out;
    }
    const owned = (state?.items || []).includes(id);
    if (!owned) {
      out.push({ label: "Availability", value: "Not yet in Fiji’s pocket" });
      out.push({ label: "Classification", value: item.kind || "Collectible" });
      return out;
    }
    out.push({ label: "Location", value: locationLabel(state, id) });
    if (isPlush(id)) {
      const custom = savedCustom(state, id), info = plushInfo(id), s = custom?.settings || {};
      if (custom) {
        out.push({ label: "Customization", value: (custom.source === "atelier" ? "Saved Atelier recipe · " : "Saved recipe · ") + custom.name });
        const textile = custom.fabric
          ? "Custom textile · " + custom.fabric
          : "Original textile · " + (PALETTE_NAMES[s.palette] || "specimen palette");
        out.push({ label: "Textile", value: textile, swatch: custom.fabric || info.color });
        if (custom.ink) out.push({ label: "Ink", value: "Custom ink · " + custom.ink, swatch: custom.ink });
        const applied = appliedSummary(custom);
        if (applied) out.push({ label: "Applied", value: applied });
      } else {
        out.push({ label: "Customization", value: "Original atelier finish" });
        out.push({ label: "Textile", value: "Original fabric · " + info.color, swatch: info.color });
      }
      out.push({ label: "Form", value: info.triangles.toLocaleString("en-US") + " triangles · " + info.spheres + " spheres · 0.5 m" });
    } else {
      out.push({ label: "Classification", value: item.kind || "Collectible" });
    }
    return out;
  }

  function dossierCode(state, id, kindOverride) {
    if (isPlush(id)) {
      const i = PLUSH_IDS.indexOf(id);
      return "Specimen " + String(i + 1).padStart(2, "0") + " / 05 · Ghost Claw" + (savedCustom(state, id) ? " · Saved Recipe" : "");
    }
    const item = window.TuesdayDisc?.items?.[id] || {};
    return String(kindOverride || item.kind || "Collectible").toUpperCase() + " · Relic";
  }

  // ---------- Studio portrait pipeline ----------
  function rgb(c) {
    if (Array.isArray(c)) {
      const v = c.slice(0, 3).map(Number);
      if (v.every(Number.isFinite)) return v.map(x => x > 1 ? clamp(x / 255, 0, 1) : clamp(x, 0, 1));
      return [1, 1, 1];
    }
    if (typeof c === "string") {
      const s = c.trim();
      if (/^#[0-9a-f]{3}$/i.test(s)) return [1, 3, 5].map(i => parseInt(s[i] + s[i], 16) / 255);
      if (/^#[0-9a-f]{6}$/i.test(s)) return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
    }
    return [1, 1, 1];
  }
  function mulMat(a, b) {
    const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function localMat(n) {
    const [ax, ay, az] = n.r || [0, 0, 0], [sx, sy, sz] = n.s || [1, 1, 1], [px, py, pz] = n.p || [0, 0, 0];
    const a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az);
    return [c * e * sx, (a * f + b * d * e) * sx, (b * f - a * d * e) * sx, 0,
      -c * f * sy, (a * e - b * d * f) * sy, (b * e + a * d * f) * sy, 0,
      d * sz, -b * c * sz, a * c * sz, 0, px, py, pz, 1];
  }
  const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const matPoint = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

  function collectTriangles(id, custom = null) {
    const G = window.Tuesday3D, M = window.TuesdayModels;
    if (!G || !M) return [];
    const root = G.group(), obj = M.object(G, root, id);
    if (custom && isPlush(id)) applyRecipe(root, id, custom, G, obj, { live: false });
    const tris = [];
    function walk(node, parent, opacity) {
      if (node.visible === false) return;
      const m = mulMat(parent, localMat(node));
      const op = opacity * (typeof node.opacity === "number" ? node.opacity : 1);
      if (node.vertices && node.vertices.length) {
        const texture = node.options?.texture;
        const skip = texture && String(texture).startsWith("sign|");
        if (!skip) {
          const vs = typeof node.vertices[0] === "number"
            ? Array.from({ length: node.vertices.length / 3 }, (_, i) => node.vertices.slice(i * 3, i * 3 + 3))
            : node.vertices;
          const vc = node.options?.vertexColors;
          for (let i = 0; i + 2 < vs.length; i += 3) {
            let c = rgb(node.color);
            if (vc && vc[i] && vc[i + 1] && vc[i + 2]) {
              const a = rgb(vc[i]), b = rgb(vc[i + 1]), d = rgb(vc[i + 2]);
              c = [0, 1, 2].map(k => (a[k] + b[k] + d[k]) / 3);
            }
            const tri = { p: [matPoint(m, vs[i]), matPoint(m, vs[i + 1]), matPoint(m, vs[i + 2])], c, opacity: op };
            if (node.recipeMat) { tri.mat = node.recipeMat; tri.local = [vs[i], vs[i + 1], vs[i + 2]]; }
            tris.push(tri);
          }
        }
      }
      for (const child of node.children || []) walk(child, m, op);
    }
    walk(root, IDENT, 1);
    return tris;
  }

  // ---------- Saved recipe transform and applied decoration ----------
  function recipeColor(c, inkRgb, fabricRgb) {
    const lum = c[0] * .299 + c[1] * .587 + c[2] * .114;
    if (inkRgb && lum < .34) { const f = clamp(lum / .2, .68, 1.28); return inkRgb.map(v => clamp(v * f, 0, 1)); }
    if (fabricRgb && lum >= .34) { const f = clamp(lum / .68, .72, 1.2); return fabricRgb.map(v => clamp(v * f, 0, 1)); }
    return null;
  }
  const TAU = Math.PI * 2;
  const hexOf = c => "#" + rgb(c).map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0")).join("");
  const metaFor = id => PLUSH_BY_ID[id] || PLUSHES[0];
  function isFabricColor(id, color) {
    const list = metaFor(id).fabric || [];
    for (const hex of list) {
      const ref = rgb(hex);
      if (Math.max(Math.abs(ref[0] - color[0]), Math.abs(ref[1] - color[1]), Math.abs(ref[2] - color[2])) < .022) return true;
    }
    return false;
  }

  // The Secret Plushie Lab textile bitmap, reproduced with the same seed and
  // pattern vocabulary so a saved recipe reads the same in both places.
  const patternCache = new Map();
  function patternTexture(baseHex, accentHex, inkHex, pattern, holo) {
    const key = [baseHex, accentHex, inkHex || "", pattern, Math.round(clamp(holo, 0, 1) * 20) / 20].join("|");
    if (patternCache.has(key)) return patternCache.get(key);
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64;
    const g = cv.getContext && cv.getContext("2d");
    let data = null, mask = null;
    if (g && g.createImageData && g.getImageData) {
      const mcv = document.createElement("canvas"); mcv.width = 128; mcv.height = 64;
      const mg = mcv.getContext && mcv.getContext("2d");
      g.fillStyle = baseHex; g.fillRect(0, 0, 128, 64);
      let seed = 401; const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
      for (let i = 0; i < 1800; i++) { g.fillStyle = rnd() > .5 ? "rgba(255,255,255,.082)" : "rgba(0,0,0,.078)"; g.fillRect(Math.floor(rnd() * 128), Math.floor(rnd() * 64), 1, 1); }
      const ink = inkHex || null;
      for (let i = 0; i < (pattern === "leopard" ? 37 : 17); i++) {
        const x = rnd() * 128, y = rnd() * 64, s = 3 + rnd() * 4;
        if (pattern === "plain") break;
        for (const dx of [-128, 0, 128]) {
          g.save(); g.translate(x + dx, y); const angle = rnd() * TAU; g.rotate(angle);
          if (pattern === "leopard") {
            g.fillStyle = ink || "#925d53";
            if (holo > 0) {
              const gr = g.createLinearGradient(-s, -s, s, s);
              ["#ffb7df", "#fff3bd", "#a3f5c4", "#7cdbff", "#c7a8f7"].forEach((c, k) => gr.addColorStop(k / 4, c));
              g.fillStyle = gr; g.globalAlpha = .35 + .65 * holo;
            }
            g.beginPath(); g.ellipse(0, 0, s, s * .65, 0, 0, TAU); g.fill();
            if (holo > 0 && mg) { mg.save(); mg.translate(x + dx, y); mg.rotate(angle); mg.fillStyle = "#fff"; mg.beginPath(); mg.ellipse(0, 0, s * .80, s * .48, 0, 0, TAU); mg.fill(); mg.restore(); }
            g.globalAlpha = 1; g.strokeStyle = ink || "#382535"; g.lineWidth = 2.1;
            g.beginPath(); g.ellipse(0, 0, s, s * .75, 0, .35, 3.2); g.stroke();
            g.beginPath(); g.ellipse(0, 0, s, s * .75, 0, 3.7, 5.8); g.stroke();
          } else if (pattern === "spots") {
            g.fillStyle = ink || accentHex; g.globalAlpha = .8; g.beginPath(); g.ellipse(0, 0, s, s * .7, 0, 0, TAU); g.fill();
          } else if (pattern === "stickers") {
            g.fillStyle = ink || ["#f2a4ce", "#a2e9df", "#f7e3a1", "#d6b1f6"][i % 4]; g.strokeStyle = "#fff1e2"; g.lineWidth = .8;
            g.beginPath();
            if (i % 2) { if (g.roundRect) g.roundRect(-s * .6, -s * .5, s * 1.2, s, 2); else g.rect(-s * .6, -s * .5, s * 1.2, s); }
            else g.arc(0, 0, s * .65, 0, TAU);
            g.fill(); g.stroke();
          } else {
            g.fillStyle = ink || accentHex; g.beginPath();
            for (let k = 0; k < 8; k++) { const a = k * TAU / 8, r = k % 2 ? s * .25 : s * .8; if (k) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
            g.closePath(); g.fill();
          }
          g.restore();
        }
      }
      data = g.getImageData(0, 0, 128, 64).data;
      if (mg && pattern === "leopard" && clamp(holo, 0, 1) > 0) mask = mg.getImageData(0, 0, 128, 64).data;
    } else {
      data = new Uint8ClampedArray(128 * 64 * 4); const c = rgb(baseHex);
      for (let i = 0; i < data.length; i += 4) { data[i] = c[0] * 255; data[i + 1] = c[1] * 255; data[i + 2] = c[2] * 255; data[i + 3] = 255; }
    }
    const entry = { data, mask };
    if (patternCache.size >= 64) patternCache.delete(patternCache.keys().next().value);
    patternCache.set(key, entry); return entry;
  }
  function samplePattern(tex, u, v) {
    const tx = ((Math.floor(u * 128) % 128) + 128) % 128, ty = clamp(Math.floor(v * 64), 0, 63), at = (ty * 128 + tx) * 4;
    return { r: tex.data[at] / 255, g: tex.data[at + 1] / 255, b: tex.data[at + 2] / 255, mask: tex.mask ? tex.mask[at + 3] / 255 : 0 };
  }
  function patternUV(p) { return [Math.atan2(p[0], p[2] + .01) / TAU + .5, clamp(p[1] / .5, 0, 1)]; }
  function triangleUV(points) {
    let uvs = points.map(patternUV); const us = uvs.map(q => q[0]);
    if (Math.max(...us) - Math.min(...us) > .5) uvs = uvs.map(q => [q[0] < .5 ? q[0] + 1 : q[0], q[1]]);
    return uvs;
  }

  // Shared optical finishes: Nacre Velvet, Holographic Feral, Opal Vinyl and
  // Microterminal CRT. The same spectral ramp runs in the portrait rasteriser
  // and in the live inspection mesh.
  const SPECTRAL_RAMP = [[1, .722, .863], [1, .937, .71], [.671, .961, .816], [.537, .859, 1], [.776, .682, 1], [1, .722, .863]];
  function spectral(x) {
    const t = ((x % 1) + 1) % 1 * (SPECTRAL_RAMP.length - 1), i = Math.min(SPECTRAL_RAMP.length - 2, Math.floor(t)), a = t - i;
    return [0, 1, 2].map(k => SPECTRAL_RAMP[i][k] + (SPECTRAL_RAMP[i + 1][k] - SPECTRAL_RAMP[i][k]) * a);
  }
  const STUDIO_VIEW = [0, Math.sin(.2), Math.cos(.2)];
  function finishColor(rgbIn, normal, finish, power, ctx = {}) {
    if (!finish || finish === "original" || power <= 0) return rgbIn;
    const vdir = ctx.viewDir || STUDIO_VIEW;
    let n = unit(normal && normal.length ? normal : [0, 0, 1]); if (dot(n, vdir) < 0) n = [-n[0], -n[1], -n[2]];
    const vx = n[0], vy = n[1], zz = Math.max(.06, Math.abs(dot(n, vdir))), rim = 1 - zz;
    const phase = ctx.phase ?? .18, r = spectral(.53 * vx + .32 * vy + .34 * rim + phase);
    const shine = Math.pow(Math.max(0, .20 * vx + .66 * vy + .72 * zz), 10);
    let col, mix, light = 0;
    if (finish === "nacre") { col = spectral(.53 * vx + .32 * vy + .34 * rim + phase * .45); mix = power * (.17 + .28 * rim); light = power * (.07 + .11 * shine); }
    else if (finish === "holo") {
      col = spectral(.53 * vx + .32 * vy + .34 * rim + phase); mix = power * (.13 + .28 * rim); light = power * (.06 + .16 * shine);
      if (ctx.mask > 0) { const shimmer = ctx.shimmer ?? .55; mix = Math.min(.92, mix + ctx.mask * power * (.32 + .34 * shimmer)); if (ctx.holoColor) col = ctx.holoColor; light += ctx.mask * power * shimmer * .09; }
    } else if (finish === "vinyl") { col = r; mix = power * (.18 + .35 * rim); light = power * .40 * shine; }
    else if (finish === "crt") { col = ctx.crtColor || spectral(.35 + (ctx.crtPos || 0) * .6 + phase); mix = power * .62; light = power * .06 + (ctx.sweep || 0) * power * .06; }
    else return rgbIn;
    const out = [0, 1, 2].map(k => clamp(rgbIn[k] * (1 - mix) + col[k] * mix + light, 0, 1));
    if (finish === "crt") { const scan = ctx.scan ?? 1; for (let k = 0; k < 3; k++) out[k] = clamp((out[k] + (ctx.sweep || 0) * .06) * scan, 0, 1); }
    return out;
  }
  function applyFinishes(rgbIn, normal, mat, ctx = {}) {
    let out = finishColor(rgbIn, normal, mat.finish, mat.materialPower, ctx);
    if (mat.overlay && mat.overlay !== "original") out = finishColor(out, normal, mat.overlay, mat.overlayPower, ctx);
    return out;
  }
  function materialFor(id, custom, origRgb) {
    const meta = metaFor(id);
    if (!isFabricColor(id, origRgb)) return { fabric: false, base: origRgb };
    const inkRgb = custom.ink ? rgb(custom.ink) : null, fabricRgb = custom.fabric ? rgb(custom.fabric) : null;
    const lum = origRgb[0] * .299 + origRgb[1] * .587 + origRgb[2] * .114;
    const base = custom.fabric
      ? (inkRgb && custom.pattern === "plain" && lum < .42 ? (recipeColor(origRgb, inkRgb, null) || inkRgb) : fabricRgb)
      : (custom.pattern === "plain" && inkRgb ? recipeColor(origRgb, inkRgb, null) || origRgb : origRgb);
    const holo = Math.max(custom.finish === "holo" ? custom.materialPower : 0, custom.overlay === "holo" ? custom.overlayPower : 0);
    const tex = custom.pattern !== "plain" ? patternTexture(hexOf(base), meta.accent, custom.ink || "", custom.pattern, holo) : null;
    return { fabric: true, base, baseHex: hexOf(base), tex, pattern: custom.pattern, finish: custom.finish, overlay: custom.overlay,
      materialPower: custom.materialPower, overlayPower: custom.overlayPower, holo, meta };
  }
  function finishContext(p, uv, mask, phase = .18) {
    const shimmer = .5 + .5 * Math.sin((uv[0] + uv[1]) * TAU * 2 - phase * TAU);
    return { viewDir: STUDIO_VIEW, phase, mask, shimmer,
      scan: Math.floor(p[1] / .014) % 2 === 0 ? .68 : 1,
      sweep: Math.max(0, 1 - Math.abs((((p[0] * 1.7 + p[1] * 2.3 + phase) % 1) + 1) % 1 - .5) * 8),
      crtPos: clamp(p[1] / .5, 0, 1), crtColor: spectral(.38 + p[1] * 1.8 + p[0] * 1.2 + phase), holoColor: spectral(uv[0] * 1.4 + uv[1] * 1.1 + phase) };
  }
  function haloPalette(custom) {
    const value = String(custom.haloColor || "rainbow").toLowerCase();
    if (isHex(value)) return [value];
    if (value === "custom" && custom.haloCustom) return [custom.haloCustom];
    const sets = {
      rainbow: ["#ffd4e6", "#ffebc2", "#d8f5cf", "#c4f1ec", "#cfdcff", "#c3b0f5", "#e3ccf5", "#ffd4e6"],
      pink: ["#ffbfe0", "#ffe0ef", "#f597cb"], mint: ["#a3f5c4", "#d5ffbd", "#7be7b5"],
      pearl: ["#fff8ed", "#e1e6fa", "#fffdf8"], violet: ["#c092f4", "#e8d6ff", "#a6a0ff"],
      blue: ["#7cdbff", "#c8faff", "#9cb9ff"], gold: ["#fff3a0", "#fffbe4", "#ffcf98"]
    };
    return sets[value] || sets.rainbow;
  }
  function haloColorAt(u, stops, blend = 1) {
    const x = (((u % 1) + 1) % 1) * stops.length, i = Math.floor(x) % stops.length, f = x - Math.floor(x);
    const a = rgb(stops[i]), b = rgb(stops[(i + 1) % stops.length]);
    return a.map((v, k) => clamp(v + (b[k] - v) * f * blend, 0, 1));
  }

  // Live inspection bakes the recipe into vertex colours once per node. This
  // keeps the single shared WebGL renderer unchanged and gives the pattern a
  // crisp 4×4 subdivision instead of one flat colour per original triangle.
  function bakeFabricNode(n, id, custom, info) {
    if (!info || !info.fabric) return;
    const old = n.vertices, pts = [], cols = [], N = 4;
    for (let ti = 0; ti + 2 < old.length; ti += 3) {
      const a = old[ti], b = old[ti + 1], c = old[ti + 2];
      const uvs = triangleUV([a, b, c]);
      let normal = cross(sub(b, a), sub(c, a)); normal = Math.hypot(normal[0], normal[1], normal[2]) > 1e-8 ? unit(normal) : [0, 0, 1];
      const grid = [];
      for (let i = 0; i <= N; i++) {
        grid[i] = grid[i] || [];
        for (let j = 0; j <= N - i; j++) {
          const w1 = i / N, w2 = j / N, w0 = 1 - w1 - w2;
          const p = [w0 * a[0] + w1 * b[0] + w2 * c[0], w0 * a[1] + w1 * b[1] + w2 * c[1], w0 * a[2] + w1 * b[2] + w2 * c[2]];
          const u = w0 * uvs[0][0] + w1 * uvs[1][0] + w2 * uvs[2][0], v = w0 * uvs[0][1] + w1 * uvs[1][1] + w2 * uvs[2][1];
          let col, mask = 0;
          if (info.tex) { const s = samplePattern(info.tex, u, v); col = [s.r, s.g, s.b]; mask = s.mask; }
          else col = info.base.slice();
          col = applyFinishes(col, normal, info, finishContext(p, [u, v], mask));
          grid[i][j] = { p, col };
        }
      }
      const emit = (x, y, z) => { pts.push(x.p, y.p, z.p); cols.push(x.col, y.col, z.col); };
      for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
        emit(grid[i][j], grid[i + 1][j], grid[i][j + 1]);
        if (i + j < N - 1) emit(grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
      }
    }
    n.vertices = pts; n.color = "#ffffff"; n.options = { ...n.options, vertexColors: cols };
  }

  // Small triangle/vertex-colour bag shared by all added recipe geometry.
  function makeBag() {
    const pts = [], cols = [];
    const toC = c => Array.isArray(c) && c.length === 3 ? c.map(Number) : rgb(c);
    function add(a, b, c, ca, cb, cc) { pts.push(a, b, c); cols.push(toC(ca), toC(cb), toC(cc)); }
    return {
      tri(a, b, c, col) { add(a, b, c, col, col, col); }, triCol(a, b, c, ca, cb, cc) { add(a, b, c, ca, cb, cc); },
      quad(a, b, c, d, col) { add(a, b, c, col, col, col); add(a, c, d, col, col, col); },
      quadCol(a, b, c, d, ca, cb, cc, cd) { add(a, b, c, ca, cb, cc); add(a, c, d, ca, cc, cd); },
      get empty() { return !pts.length; },
      emit(G, parent, extra = {}) { if (!pts.length) return null; return G.tri(parent, pts, "#ffffff", { ...extra, vertexColors: cols }); }
    };
  }
  function addTubeBag(bag, points, radii, colorAt, sides = 6, cap = true) {
    const rings = [];
    for (let i = 0; i < points.length; i++) {
      const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
      const tan = unit(sub(next, prev)), ref = Math.abs(tan[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
      const u = unit(cross(tan, ref)), v = cross(tan, u), ring = [];
      for (let j = 0; j < sides; j++) { const a = j / sides * TAU; ring.push([points[i][0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * radii[i], points[i][1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * radii[i], points[i][2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * radii[i]]); }
      rings.push(ring);
    }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides, a = rings[i][j], b = rings[i + 1][j], c = rings[i + 1][k], d = rings[i][k];
      const ca = colorAt(i, j), cb = colorAt(i + 1, j), cc = colorAt(i + 1, k), cd = colorAt(i, k);
      bag.quadCol(a, b, c, d, ca, cb, cc, cd);
    }
    if (cap) {
      const c0 = colorAt(0, 0), c1 = colorAt(points.length - 1, 0);
      for (let j = 1; j < sides - 1; j++) { bag.tri(points[0], rings[0][j], rings[0][j + 1], c0); bag.tri(points[points.length - 1], rings[rings.length - 1][j + 1], rings[rings.length - 1][j], c1); }
    }
  }
  function addBallBag(bag, c, r, col, sides = 8, rings = 4) {
    const at = (i, j) => { const a = TAU * i / sides, b = Math.PI * (j / rings - .5); return [c[0] + r[0] * Math.sin(a) * Math.cos(b), c[1] + r[1] * Math.sin(b), c[2] + r[2] * Math.cos(a) * Math.cos(b)]; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) bag.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), col);
  }
  function addTorusBag(bag, c, R, r, col, plane = "xy", seg = 10, tube = 4) {
    const U = plane === "xz" ? [1, 0, 0] : plane === "yz" ? [0, 0, 1] : [1, 0, 0];
    const V = plane === "xz" ? [0, 0, 1] : [0, 1, 0];
    const W = plane === "yz" ? [1, 0, 0] : plane === "xz" ? [0, 1, 0] : [0, 0, 1];
    const at = (a, b) => { const rr = R + r * Math.cos(b); return [c[0] + (U[0] * Math.cos(a) + V[0] * Math.sin(a)) * rr + W[0] * r * Math.sin(b), c[1] + (U[1] * Math.cos(a) + V[1] * Math.sin(a)) * rr + W[1] * r * Math.sin(b), c[2] + (U[2] * Math.cos(a) + V[2] * Math.sin(a)) * rr + W[2] * r * Math.sin(b)]; };
    for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) {
      const a = i / seg * TAU, b = (i + 1) / seg * TAU, cc = j / tube * TAU, dd = (j + 1) / tube * TAU;
      bag.quad(at(a, cc), at(b, cc), at(b, dd), at(a, dd), col);
    }
  }
  function earPointColor(id, custom, meta, origHex, p, normal) {
    const info = materialFor(id, custom, rgb(origHex)), uv = patternUV(p);
    let col, mask = 0;
    if (info.fabric && info.tex) { const s = samplePattern(info.tex, uv[0], uv[1]); col = [s.r, s.g, s.b]; mask = s.mask; }
    else col = (info.fabric ? info.base : rgb(origHex)).slice();
    if (info.fabric) col = applyFinishes(col, normal || [0, .2, .98], info, finishContext(p, uv, mask));
    return col;
  }
  function addEars(G, deco, id, custom, meta) {
    const style = custom.earStyle, lenFactor = clamp(custom.ears / 2.05, .55, 1.45), root = meta.crown;
    const tilt = custom.earAngle / 90, bend = custom.earAngle * Math.PI / 180 * .7;
    const outerHex = meta.fabric[0], accent = rgb(meta.accent), earColor = p => earPointColor(id, custom, meta, outerHex, p, [0, .2, .98]);
    let topExtra = 0;
    if (style === "ribbon" || style === "fin") {
      for (const side of [-1, 1]) {
        const asym = side === 1 ? 1 - custom.asym * .4 : 1 + custom.asym * .4;
        const centers = [], widths = [], n = style === "fin" ? 8 : 10;
        for (let i = 0; i <= n; i++) {
          const t = i / n, arch = Math.sin(t * Math.PI * .85);
          let x, y, zc, wd;
          if (style === "ribbon") {
            x = side * (root[0] * (.82 + .22 * custom.earPlacement) + (.075 * custom.earWide + .028 * custom.earPlacement) * (.35 * t + .65 * arch) + .018 * t) * asym;
            y = root[1] + .05 * arch * lenFactor - (.15 * clamp(custom.flop + tilt * .35, 0, 1.2) + .03) * t * t * lenFactor;
            zc = root[2] + .018 + .04 * arch + .028 * t;
            wd = .034 * custom.earWide * (.30 + .78 * Math.sin(Math.PI * Math.pow(t, .72)) + .12 * t) * (.9 + .1 * custom.earTip);
          } else {
            x = side * (root[0] + (.028 + .052 * t + .018 * Math.sin(t * Math.PI)) * custom.earWide * (1 + .12 * custom.earPlacement) + Math.sin(bend) * .07 * t) * asym;
            y = root[1] + .105 * lenFactor * t + .008 * Math.sin(t * Math.PI) * lenFactor + tilt * .022 * t;
            zc = root[2] + .014 + .012 * t;
            wd = .046 * custom.earWide * (Math.sin(Math.PI * Math.pow(t, .65)) * (1 - .36 * t) + .07) * (.85 + .15 * custom.earTip);
          }
          centers.push([x, y, zc]); widths.push(wd);
        }
        const bag = makeBag(), inner = makeBag();
        for (let i = 0; i < n; i++) {
          const p0 = centers[i], p1 = centers[i + 1];
          const d0 = unit([centers[Math.min(i + 1, n)][0] - centers[Math.max(i - 1, 0)][0], centers[Math.min(i + 1, n)][1] - centers[Math.max(i - 1, 0)][1], 0]);
          const d1 = unit([centers[Math.min(i + 2, n)][0] - centers[i][0], centers[Math.min(i + 2, n)][1] - centers[i][1], 0]);
          const corners = (p, d, w, zo) => [[p[0] - d[1] * w, p[1] + d[0] * w, p[2] + zo], [p[0] + d[1] * w, p[1] - d[0] * w, p[2] + zo]];
          const [l0f, r0f] = corners(p0, d0, widths[i] * .5, .006), [l1f, r1f] = corners(p1, d1, widths[i + 1] * .5, .006);
          const [l0b, r0b] = corners(p0, d0, widths[i] * .5, -.006), [l1b, r1b] = corners(p1, d1, widths[i + 1] * .5, -.006);
          bag.quadCol(l0f, r0f, r1f, l1f, earColor(l0f), earColor(r0f), earColor(r1f), earColor(l1f));
          bag.quad(l0b, l1b, r1b, r0b, earColor(p0));
          const [li0, ri0] = corners(p0, d0, widths[i] * .24, .0095), [li1, ri1] = corners(p1, d1, widths[i + 1] * .24, .0095);
          inner.quadCol(li0, ri0, ri1, li1, accent, accent, accent, accent);
        }
        bag.emit(G, deco); inner.emit(G, deco);
      }
      topExtra = style === "fin" ? .105 * lenFactor + .012 + Math.max(0, tilt) * .022 : .03;
    } else if (style === "antenna" || style === "horn") {
      const horn = style === "horn", pal = custom.metalFinish === "chrome" ? ["#f0f5ff", "#c7d4ef", "#9fe9ef"] : custom.metalFinish === "opal" ? ["#ffe0f2", "#d9d2ff", "#b8f6e9"] : ["#fff3df", meta.accent, meta.trim];
      for (const side of [-1, 1]) {
        const asym = side === 1 ? 1 - custom.asym * .35 : 1 + custom.asym * .35, L = (horn ? .125 : .095) * lenFactor * asym, pts = [], radii = [], colors = [], n = 8;
        const sway = Math.sin(bend) * L * .48, rise = Math.cos(bend) * L;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          if (horn) {
            pts.push([side * (root[0] + (.02 + .024 * custom.earWide + .018 * custom.earPlacement) * t + .018 * Math.sin(t * Math.PI * .7) * asym + sway * t), root[1] + rise * t + .04 * L * Math.sin(t * Math.PI * .5) - .016 * t * t, root[2] + .008 + .026 * t]);
            radii.push(.019 * custom.earWide * Math.pow(1 - t, .72) + .002);
            colors.push(rgb(pal[Math.min(pal.length - 1, Math.floor(t * pal.length))]));
          } else {
            pts.push([side * (root[0] * (.9 + .15 * custom.earPlacement) + (.018 + .014 * custom.earWide + .018 * custom.earPlacement) * t + .012 * Math.sin(t * Math.PI * .5) + sway * t), root[1] + rise * t + .04 * L * Math.sin(t * Math.PI * .5), root[2] + .01 + .014 * t]);
            radii.push(.0085 * custom.earWide * (1 - .35 * t) + .002);
            colors.push(earPointColor(id, custom, meta, outerHex, pts[pts.length - 1], [side * .2, .3, .9]));
          }
        }
        const bag = makeBag();
        addTubeBag(bag, pts, radii, i => colors[i], 6, true);
        if (!horn) addBallBag(bag, [pts[n][0], pts[n][1] + .012, pts[n][2]], [.016 * custom.earWide, .016, .016], custom.threadFinish !== "original" ? custom.threadColor : meta.accent, 8, 4);
        bag.emit(G, deco);
        const topY = rise + .04 * L - (horn ? .016 : 0);
        topExtra = Math.max(topExtra, topY + (horn ? -.012 : .03));
      }
    }
    return topExtra;
  }
  function addFangs(G, deco, meta) {
    const bag = makeBag(), topY = meta.mouthY + .012, z = meta.faceZ + .004, cream = "#fff8e8", shade = "#e9dfd2";
    for (const side of [-1, 1]) {
      const bx = side * .031, w = .013, bl = [bx - w, topY, z], br = [bx + w, topY, z + .002], apex = [bx, topY - .036, z + .016], back = [bx, topY + .002, z - .006];
      bag.tri(bl, br, apex, cream); bag.tri(bl, apex, back, cream); bag.tri(br, back, apex, shade); bag.tri(bl, back, br, shade);
    }
    bag.emit(G, deco);
  }
  function addClaws(G, deco, id, meta, custom) {
    if (id === "plushHaloFang") return;
    const pal = custom.metalFinish === "chrome" ? ["#f0f5ff", "#c7d4ef", "#9fe9ef"] : custom.metalFinish === "opal" ? ["#ffd9f0", "#d7c7ff", "#a8f4df"] : ["#96f7e9", "#9ae3f3", "#cfb6fc"];
    const bag = makeBag();
    for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
      const bx = side * meta.pawX + i * .018, by = meta.pawY + .022, bz = meta.pawZ + .002;
      const pts = [[bx, by, bz], [bx + i * .005, by - .018, bz + .018], [bx + i * .008, by - .034, bz + .034]];
      addTubeBag(bag, pts, [.0095, .0065, .0012], () => rgb(pal[i + 1]), 5, true);
    }
    bag.emit(G, deco);
  }
  function addChain(G, deco, id, meta, custom) {
    if (id === "plushHaloFang") return;
    const pal = custom.metalFinish === "chrome" ? ["#f2f6ff", "#c2d3ec", "#9ee8f2"] : custom.metalFinish === "opal" ? ["#ffe0f2", "#d9d2ff", "#b8f6e9"] : ["#e7ecf9", "#b5a9e4", "#8ee9e4"];
    const bag = makeBag(), bx = Math.min(.172, Math.max(.148, meta.pawX + .06));
    const centers = [[bx, .178, .036], [bx + .028, .155, .02], [bx + .052, .13, .004], [bx + .066, .103, -.02], [bx + .071, .076, -.044]];
    centers.forEach((c, i) => addTorusBag(bag, c, .019, .0055, pal[i % pal.length], i % 2 ? "yz" : "xy", 10, 4));
    bag.emit(G, deco);
  }
  // Saved sigil glyphs from the Secret Plushie Lab motif atlas.
  const loopP = (cx, cy, rx, ry, n = 24) => Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos(TAU * i / n), cy + ry * Math.sin(TAU * i / n)]);
  const mirrorP = paths => paths.concat(paths.map(p => p.map(([x, y]) => [-x, y])));
  function smoothP(points) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
      for (let j = 0; j < 7; j++) {
        const t = j / 7, t2 = t * t, t3 = t2 * t;
        out.push(b.map((v, k) => .5 * ((2 * v) + (-a[k] + c[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t2 + (-a[k] + 3 * v - 3 * c[k] + d[k]) * t3)));
      }
    }
    out.push(points[points.length - 1]); return out;
  }
  const organic = paths => paths.map(smoothP);
  const MOTIFS = {
    original: [[[0, -.94], [0, .94]], ...mirrorP([[[0, .8], [.24, .93], [.4, .72], [.18, .56], [.4, .4], [.2, .22], [0, .32]], [[0, .22], [.27, .08], [.2, -.1], [.32, -.3], [.08, -.44], [0, -.44]]])],
    thorn: [[[0, -.94], [0, .9]], ...mirrorP([[[0, .9], [.22, .62], [.48, .74], [.28, .4], [.48, .18], [.14, .24], [0, 0]], [[.22, .62], [.1, .3], [.32, .05]]])],
    orbit: [loopP(0, 0, .74, .74), [[0, .94], [.26, .1], [0, -.94], [-.26, .1], [0, .94]], ...mirrorP([[[.2, .1], [.5, .32], [.46, .62]], [[.15, -.18], [.42, -.32], [.36, -.58]]])],
    xenospinal: [[[0, -.94], [0, .94]], ...mirrorP([[[0, .82], [.20, .69], [.36, .87], [.29, .53], [.10, .39], [0, .44]], [[0, .41], [.30, .25], [.57, .46], [.45, .05], [.15, -.10], [0, 0]], [[0, -.05], [.27, -.22], [.45, -.07], [.33, -.46], [.10, -.59], [0, -.54]], [[0, -.55], [.18, -.68], [.25, -.88], [.04, -.79]]])],
    seraphic: [[[0, .94], [.14, .37], [0, .13], [-.14, .37], [0, .94]], [[0, .13], [.10, -.32], [0, -.94], [-.10, -.32], [0, .13]], ...mirrorP([[[0, .13], [.32, .57], [.70, .80], [.50, .37], [.92, .45], [.57, .08], [.77, -.25], [.30, -.12], [0, -.38]], [[.30, -.12], [.40, -.64], [.14, -.40]], [[.32, .57], [.24, .21], [.57, .08]]])],
    butterfly: [[[0, -.72], [0, .65]], ...mirrorP([[[0, .45], [.21, .86], [.65, .90], [.91, .58], [.75, .18], [.28, .05], [0, .22]], [[.28, .05], [.75, .18], [.81, -.28], [.48, -.73], [.14, -.47], [0, -.22]], [[.21, .86], [.42, .49], [.75, .18]], [[.42, .49], [.61, .65], [.77, .60]], [[.14, -.47], [.47, -.23], [.72, -.30]], [[0, .65], [.17, .92], [.35, .96]]])],
    astral: [loopP(0, 0, .71, .71), [[0, .80], [.15, .27], [.58, .19], [.22, -.10], [.33, -.58], [0, -.34], [-.33, -.58], [-.22, -.10], [-.58, .19], [-.15, .27], [0, .80]], [[0, -.79], [-.20, -.61], [-.29, -.45], [-.14, -.36], [0, -.45], [.14, -.36], [.29, -.45], [.20, -.61], [0, -.79]], [[.76, .54], [.91, .67], [.76, .80], [.61, .67], [.76, .54]], [[-.70, .55], [-.88, .39], [-.93, .14], [-.80, -.02], [-.70, -.07], [-.77, .19], [-.70, .55]]],
    abyssal: [[[0, .91], [.13, .63], [.12, .32], [0, .12], [-.12, .32], [-.13, .63], [0, .91]], ...mirrorP([[[0, .58], [.25, .80], [.60, .65], [.78, .35], [.67, .08], [.44, .02], [.33, .18], [.43, .34], [.58, .28]], [[0, .12], [.29, .26], [.43, .05], [.34, -.26], [.50, -.51], [.78, -.49], [.88, -.28], [.75, -.16], [.62, -.23]], [[0, .12], [.19, -.19], [.13, -.51], [.25, -.78], [.45, -.92]], [[.13, .63], [.38, .53], [.54, .43]]])],
    signal: [[[-.94, 0], [-.73, 0], [-.58, .28], [-.40, -.42], [-.16, .72], [.05, -.63], [.24, .34], [.43, -.17], [.60, .13], [.73, 0], [.94, 0]], [[-.83, .30], [-.83, .67], [-.37, .67], [-.24, .88], [.20, .88]], [[.83, -.30], [.83, -.67], [.37, -.67], [.24, -.88], [-.20, -.88]], loopP(-.83, .30, .075, .075, 10), loopP(.83, -.30, .075, .075, 10), [[.35, .88], [.56, .88]], [[.67, .88], [.88, .88]], [[-.35, -.88], [-.56, -.88]], [[-.67, -.88], [-.88, -.88]]],
    bloom: organic([[[0, -1], [.045, -.67], [-.035, -.28], [.04, .20], [0, .54], [0, .98]], ...mirrorP([[[0, .90], [.14, .76], [.18, .57], [.42, .66], [.60, .93]], [[.12, .65], [.32, .43], [.56, .44], [.78, .73], [.84, .91]], [[.10, .35], [.25, .16], [.48, .22], [.71, .39], [.91, .36]], [[.03, .06], [.21, -.08], [.47, -.04], [.67, .06]], [[.18, -.09], [.34, -.36], [.54, -.42], [.77, -.28], [.93, -.06]], [[.04, -.30], [.15, -.54], [.30, -.62], [.45, -.48]], [[.12, -.58], [.21, -.78], [.42, -.87], [.54, -.78]], [[.44, .50], [.49, .57], [.55, .71]], [[.51, -.43], [.61, -.61], [.79, -.66]]])]),
    exuvia: organic([[[0, .98], [.08, .57], [0, .31], [-.08, .57], [0, .98]], [[0, .22], [.07, -.25], [0, -.97]], ...mirrorP([[[.04, .63], [.21, .46], [.46, .69], [.77, .89], [.96, .76]], [[.16, .39], [.38, .34], [.66, .54], [.89, .62], [.67, .37], [.55, .22]], [[.05, .23], [.30, .08], [.56, .16], [.90, .13]], [[.13, .03], [.36, -.23], [.65, -.10], [.88, -.25], [.95, -.48]], [[.31, -.20], [.41, -.44], [.64, -.54], [.79, -.83]], [[.06, -.28], [.18, -.46], [.17, -.72], [.34, -.95]], [[.60, .31], [.76, .34], [.92, .45]], [[.54, -.44], [.63, -.66], [.60, -.88]]])]),
    mycelium: organic([[[0, .98], [-.06, .62], [.07, .20], [-.04, -.19], [.09, -.55], [0, -.96]], ...mirrorP([[[0, .69], [.23, .87], [.52, .85], [.74, .66], [.76, .42], [.55, .32], [.42, .44], [.52, .58]], [[.04, .36], [.27, .50], [.40, .25], [.28, .04], [.46, -.05], [.72, .12], [.94, .05]], [[.05, -.02], [.21, -.27], [.49, -.33], [.76, -.19], [.92, -.40], [.82, -.60], [.64, -.52]], [[.10, -.46], [.29, -.58], [.34, -.83], [.59, -.91], [.74, -.76]], [[.64, .74], [.82, .84], [.94, .70]], [[.45, -.34], [.48, -.54], [.61, -.69]]])])
  };
  function localPlushTris(id, G) {
    const Models = window.TuesdayModels;
    if (!Models) return [];
    const root = G.group(), obj = Models.object(G, root, id), out = [];
    (function walk(n, parent) {
      const m = mulMat(parent, localMat(n));
      if (n.vertices && n.vertices.length) {
        const vs = typeof n.vertices[0] === "number" ? Array.from({ length: n.vertices.length / 3 }, (_, i) => n.vertices.slice(i * 3, i * 3 + 3)) : n.vertices;
        for (let i = 0; i + 2 < vs.length; i += 3) out.push([matPoint(m, vs[i]), matPoint(m, vs[i + 1]), matPoint(m, vs[i + 2])]);
      }
      for (const c of n.children || []) walk(c, m);
    })(obj, IDENT);
    return out;
  }
  function surfaceAt(tris, x, y, side = 1) {
    let best = null;
    for (const t of tris) {
      const a = t[0], b = t[1], c = t[2];
      if (x < Math.min(a[0], b[0], c[0]) - 1e-6 || x > Math.max(a[0], b[0], c[0]) + 1e-6 || y < Math.min(a[1], b[1], c[1]) - 1e-6 || y > Math.max(a[1], b[1], c[1]) + 1e-6) continue;
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-10) continue;
      const w0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
      const w1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den, w2 = 1 - w0 - w1;
      if (w0 < -.001 || w1 < -.001 || w2 < -.001) continue;
      const z = w0 * a[2] + w1 * b[2] + w2 * c[2];
      if (best === null || (side > 0 ? z > best : z < best)) best = z;
    }
    return best;
  }
  function sigilItems(custom) {
    const base = MOTIFS[custom.sigilStyle] || MOTIFS.original, items = base.map(p => p.map(pt => pt.slice()));
    if (custom.sigilBranch > 0) {
      const spacing = custom.growthSpacing, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let ring = 0; ring < 3; ring++) {
        const life = clamp(custom.sigilBranch * 3 - ring, 0, 1); if (life <= 0) continue;
        const sc = (.52 - .07 * ring) * (.55 + .45 * life), shift = 1.04 * ring * spacing;
        for (const [dx, dy] of dirs) for (const p of base) items.push(p.map(([x, y]) => [dx ? dx * shift + x * sc : x * sc * .82, dy ? dy * shift + y * sc : y * sc * .82]));
      }
    }
    return items;
  }
  // Keep the default scale at 1 while letting the Lab’s larger values grow
  // smoothly instead of normalising every glyph into the same fixed box.
  function sigilGrow(scale) { return 2.5 * (1 - Math.exp(-scale / 1.6)) / (1 - Math.exp(-1 / 1.6)); }
  function sigilPaths(custom) {
    const angle = custom.sigilRotation * Math.PI / 180, co = Math.cos(angle), si = Math.sin(angle);
    const xOff = custom.sigilX * .32, yOff = custom.sigilY * .32, room = 1 - Math.hypot(xOff, yOff);
    const flip = String(custom.surfaceFlip || "none"), transformed = [];
    for (const path of sigilItems(custom)) {
      const copies = custom.sigilSymmetry === "paired"
        ? [path.map(([x, y]) => [x * .42 - .48, y * .75]), path.map(([x, y]) => [-x * .42 + .48, y * .75])]
        : [path.map(([x, y]) => [x * (custom.sigilSymmetry === "mirror" ? -1 : 1), y])];
      for (const copy of copies) transformed.push(copy.map(([x, y]) => {
        let rx = x * co - y * si, ry = x * si + y * co;
        if (flip === "x" || flip === "xy") rx = -rx; if (flip === "y" || flip === "xy") ry = -ry;
        return [rx, ry];
      }));
    }
    if (!transformed.length) return [];
    let extent = 0; for (const p of transformed) for (const [x, y] of p) extent = Math.max(extent, Math.hypot(x, y) + .06);
    const norm = Math.min(1, room / Math.max(.2, extent)), grow = sigilGrow(custom.sigilScale);
    return transformed.map(path => path.map(([x, y]) => [x * norm * grow + xOff, y * norm * grow + yOff]));
  }
  function sigilPatches(custom, meta, b) {
    const chestY = clamp(meta.crown[1] - .26, .12, .2);
    const chest = { cx: 0, cy: chestY, sx: .074, sy: .094, side: 1, fallback: b.chestZ * .95 };
    const back = { cx: 0, cy: chestY, sx: .074, sy: .094, side: -1, fallback: -b.chestZ * .95 };
    const forehead = { cx: 0, cy: meta.crown[1] - .012, sx: .062, sy: .034, side: 1, fallback: b.maxZ * .72 };
    const pawY = meta.pawY + .032;
    const paw = side => ({ cx: side * meta.pawX * .82, cy: pawY, sx: .027, sy: .019, side: 1, fallback: meta.pawZ + .004 });
    const region = custom.sigilRegion;
    if (region === "back") return [back];
    if (region === "forehead") return [forehead];
    if (region === "paws") return [paw(-1), paw(1)];
    if (region === "pawLeft") return [paw(-1)];
    if (region === "pawRight") return [paw(1)];
    if (region === "earLeft") return [{ cx: -(meta.crown[0] + .045), cy: meta.crown[1] + .02, sx: .032, sy: .04, side: 1, fallback: b.maxZ * .44 }];
    if (region === "earRight") return [{ cx: meta.crown[0] + .045, cy: meta.crown[1] + .02, sx: .032, sy: .04, side: 1, fallback: b.maxZ * .44 }];
    if (region === "tail") return [{ cx: meta.crown[0] * 2.2, cy: chestY - .02, sx: .045, sy: .06, side: 1, fallback: b.chestZ * .78 }];
    if (region === "wrap") return [{ ...chest, sx: .092, sy: .115 }, { ...back, sx: .092, sy: .115 }];
    if (region === "torso") return [{ ...chest, sx: .085, sy: .11 }];
    return [chest];
  }
  function densifyPath(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (let j = 0; j < n; j++) out.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]);
    }
    out.push(pts[pts.length - 1]); return out;
  }
  function threadColorAt(custom, meta, t, x, y) {
    const base = rgb(custom.threadFinish === "original" ? meta.thread : custom.threadColor);
    if (custom.threadFinish === "living" || custom.threadFinish === "spectral") {
      const sp = spectral(t * 1.6 + x * 2 + y * 1.3 + .18), mix = custom.threadPower * .84;
      return base.map((v, k) => clamp(v * (1 - mix) + sp[k] * mix, 0, 1));
    }
    if (custom.threadFinish === "metallic") {
      const band = .45 + .55 * Math.abs(Math.sin((x * 6 + y * 5) * TAU)), mix = custom.threadPower * .72;
      return base.map((v, k) => clamp(v * (1 - mix) + [.95, .97, 1][k] * band * mix, 0, 1));
    }
    return base;
  }
  function addSigil(G, deco, id, custom, meta, b, tris) {
    const paths = sigilPaths(custom), patches = sigilPatches(custom, meta, b);
    if (!paths.length || !patches.length) return;
    // Painted-on sigils: every ribbon point must land on the plush surface.
    // Points outside the silhouette are cropped, never bridged or floated off
    // the body, and the tiny relief keeps the ink flush like a tattoo.
    const bag = makeBag(), lift = .0012 + custom.threadRelief * .0014, half = .0026 * custom.threadWidth;
    const flushRun = (run, side) => {
      if (run.length < 2) return;
      let prev = null;
      for (let i = 0; i < run.length; i++) {
        const [x, y, z] = run[i], a = run[Math.max(0, i - 1)], c = run[Math.min(run.length - 1, i + 1)];
        let dx = c[0] - a[0], dy = c[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const zz = z + (side > 0 ? 1 : -1) * lift, L = [x - dy * half, y + dx * half, zz], R = [x + dy * half, y - dx * half, zz];
        const col = threadColorAt(custom, meta, i / Math.max(1, run.length - 1), x, y);
        if (prev) bag.quadCol(prev.L, prev.R, R, L, prev.col, prev.col, col, col);
        prev = { L, R, col };
      }
    };
    for (const patch of patches) for (const path of paths) {
      const mapped = path.map(([x, y]) => [patch.cx + x * patch.sx, patch.cy + y * patch.sy]), dense = densifyPath(mapped, .0055);
      let run = [];
      const startRun = sample => { flushRun(run, patch.side); run = sample ? [sample] : []; };
      for (const [x, y] of dense) {
        const z = surfaceAt(tris, x, y, patch.side);
        if (z === null) { startRun(null); continue; }
        const last = run[run.length - 1];
        if (last && Math.abs(z - last[2]) > .06) startRun(null);
        run.push([x, y, z]);
      }
      flushRun(run, patch.side);
    }
    bag.emit(G, deco);
  }
  function plushBounds(host) {
    let maxY = -Infinity, maxZ = -Infinity, chestZ = -Infinity;
    (function walk(n) {
      if (n.vertices && n.vertices.length) {
        const vs = typeof n.vertices[0] === "number"
          ? Array.from({ length: n.vertices.length / 3 }, (_, i) => n.vertices.slice(i * 3, i * 3 + 3))
          : n.vertices;
        for (const v of vs) {
          if (!Array.isArray(v)) continue;
          if (v[1] > maxY) maxY = v[1]; if (v[2] > maxZ) maxZ = v[2];
          if (v[1] > .15 && v[1] < .27 && v[2] > chestZ) chestZ = v[2];
        }
      }
      for (const c of n.children || []) walk(c);
    })(host);
    if (!Number.isFinite(maxY)) return { top: .5, maxZ: .14, chestZ: .12 };
    if (!Number.isFinite(chestZ)) chestZ = maxZ * .85;
    return { top: maxY, maxZ, chestZ };
  }
  function addBow(G, deco, meta, b) {
    const y = Math.min(.235, b.top * .47), z = b.chestZ + .018, w = .064, h = .03;
    const outer = meta.trim, inner = meta.accent;
    const bag = makeBag(), cOuter = rgb(outer), cIn = rgb(inner), dark = v => v.map(x => clamp(x * .72, 0, 1));
    for (const side of [-1, 1]) {
      const a = [side * w, y + h, z + .008], btm = [side * w * 1.06, y - h * .86, z], ci = [side * w * .05, y - h * .4, z + .03], di = [side * w * .05, y + h * .4, z + .03];
      bag.triCol(a, btm, ci, cOuter, dark(cOuter), cIn); bag.triCol(a, ci, di, cOuter, cIn, cOuter);
      const ia = [side * w * .72, y + h * .52, z + .016], ib = [side * w * .78, y - h * .5, z + .012], ic = [side * w * .16, y - h * .22, z + .034], id = [side * w * .16, y + h * .22, z + .034];
      bag.triCol(ia, ib, ic, cIn, dark(cIn), cOuter); bag.triCol(ia, ic, id, cIn, cOuter, cIn);
      const t0 = [side * .008, y - .006, z + .008], t1 = [side * .012, y - .006, z + .008], t2 = [side * .05, y - .052, z + .018], t3 = [side * .018, y - .044, z + .02];
      bag.triCol(t0, t1, t2, cOuter, dark(cOuter), cIn); bag.triCol(t0, t2, t3, cOuter, cIn, dark(cOuter));
    }
    addBallBag(bag, [0, y, z + .034], [.019, .019, .015], "#fff4f8", 8, 4);
    bag.emit(G, deco);
  }
  function addHalo(G, deco, custom, b, extra = 0) {
    const palette = haloPalette(custom), blend = custom.haloBlend ?? 1, N = 24, scale = custom.haloScale || 1;
    const radius = .128 * scale, thick = .019 * scale, height = .014 * scale, y = b.top + extra + .016 + .006 * scale, tilt = .42, ct = Math.cos(tilt), st = Math.sin(tilt);
    const tiltPoint = p => [p[0], y + p[1] * ct - p[2] * st, p[1] * st + p[2] * ct];
    const verts = [], vc = [], push = (points, col) => { const c = rgb(col); for (const p of points) { verts.push(tiltPoint(p)); vc.push(c); } };
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, c = (i + 1) / N * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(c), sb = Math.sin(c), col = haloColorAt(i / N, palette, blend);
      const glow = custom.haloGlow || 0, oa = [ca * radius, 0, sa * radius], ob = [cb * radius, 0, sb * radius], ia = [ca * (radius - thick), 0, sa * (radius - thick)], ib = [cb * (radius - thick), 0, sb * (radius - thick)];
      const oat = [ca * radius, height, sa * radius], obt = [cb * radius, height, sb * radius], iat = [ca * (radius - thick), height, sa * (radius - thick)], ibt = [cb * (radius - thick), height, sb * (radius - thick)];
      const litCol = col.map((v, k) => clamp(v + glow * .16 * (1 - v) + (k === 1 ? glow * .03 : 0), 0, 1));
      push([oa, ob, obt, oa, obt, oat], litCol); push([ia, ib, ibt, ia, ibt, iat], col.map(v => v * .86)); push([oat, obt, ibt, oat, ibt, iat], litCol);
    }
    const halo = G.tri(deco, verts, "#ffffff", { vertexColors: vc }); halo.recipeHalo = true;
  }
  function addRecipeDecor(G, host, custom, id) {
    if (!G || !host) return null;
    const deco = G.group(host), meta = metaFor(id), b = plushBounds(host);
    deco.recipeDecor = true; deco.dynamic = false;
    let extra = 0;
    if (custom.earStyle !== "native") extra = addEars(G, deco, id, custom, meta);
    if (custom.bow) addBow(G, deco, meta, b);
    if (custom.halo && !meta.nativeHalo) addHalo(G, deco, custom, b, extra);
    if (custom.fangs) addFangs(G, deco, meta);
    if (custom.claws) addClaws(G, deco, id, meta, custom);
    if (custom.chain) addChain(G, deco, id, meta, custom);
    if (custom.sigil) {
      let tris = []; try { tris = localPlushTris(id, G); } catch (e) { tris = []; }
      addSigil(G, deco, id, custom, meta, b, tris);
    }
    return deco;
  }
  // One transform for the portrait and the live turntable. Live inspection
  // bakes vertex colours; the portrait keeps material tags for per-pixel finish.
  function applyRecipe(root, id, custom, G, host, options = {}) {
    if (!root || !custom || !isPlush(id)) return;
    const live = options.live !== false, meta = metaFor(id), baked = custom.pattern !== "plain" || custom.finish !== "original" || custom.overlay !== "original";
    (function walk(n) {
      if (n.recipeDecor) return;
      if (n.vertices && n.vertices.length) {
        const orig = rgb(n.color), info = materialFor(id, custom, orig);
        if (info.fabric) {
          if (!baked) { n.color = info.base; delete n.recipeMat; }
          else if (live) bakeFabricNode(n, id, custom, info);
          else {
            n.color = info.base;
            n.recipeMat = { finish: custom.finish, overlay: custom.overlay, materialPower: custom.materialPower, overlayPower: custom.overlayPower, pattern: custom.pattern, base: info.base, tex: info.tex, holo: info.holo, meta };
          }
        }
      }
      for (const child of n.children || []) walk(child);
    })(root);
    if (custom.halo || custom.bow || custom.fangs || custom.claws || custom.chain || custom.sigil || custom.earStyle !== "native") addRecipeDecor(G, host || root, custom, id);
  }

  // Orthographic three-quarter studio view. A z-buffer keeps the real low-poly
  // silhouettes clean; soft key/fill light and a restrained pearl rim are baked
  // into the portrait instead of coming from per-slot live animation.
  function portraitCanvas(id, options = {}) {
    const S = options.size || 256, SS = options.supersample || 2, W = S * SS, H = S * SS;
    const custom = options.custom || null;
    const tris = collectTriangles(id, custom);
    const cv = document.createElement("canvas"); cv.width = cv.height = S;
    const ctx = cv.getContext("2d");
    if (!ctx) return cv;
    ctx.clearRect(0, 0, S, S);
    if (!tris.length) return cv;

    const yaw = .46, el = .2, cyw = Math.cos(yaw), syw = Math.sin(yaw), ce = Math.cos(el), se = Math.sin(el);
    const viewDir = [0, se, ce], L1 = unit([-.55, .74, .62]), L2 = unit([.68, .18, .52]), HV = unit([L1[0] + viewDir[0], L1[1] + viewDir[1], L1[2] + viewDir[2]]);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const view = tris.map(t => {
      const vp = t.p.map(p => {
        const x = p[0] * cyw + p[2] * syw, z = -p[0] * syw + p[2] * cyw, y = p[1];
        const up = y * ce - z * se, depth = y * se + z * ce;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, up); maxY = Math.max(maxY, up);
        return [x, up, depth];
      });
      return { ...t, vp, uv: t.mat ? triangleUV(t.local) : null, world: t.p.map(p => [p[0] * cyw + p[2] * syw, p[1], -p[0] * syw + p[2] * cyw]) };
    });
    const bw = Math.max(.001, maxX - minX), bh = Math.max(.001, maxY - minY);
    const scale = Math.min(S * .76 / bh, S * .84 / bw);
    const ox = S * .5 - (minX + maxX) * .5 * scale, oy = S * .5 + (minY + maxY) * .5 * scale;
    const hit = new Float32Array(W * H), zb = new Float32Array(W * H).fill(-Infinity), buf = new Float32Array(W * H * 3);
    const edge = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    const L3 = unit([.4, .35, -.82]);

    for (const t of view) {
      const n0 = unit(cross(sub(t.world[1], t.world[0]), sub(t.world[2], t.world[0])));
      let n = n0; if (dot(n, viewDir) < 0) n = [-n[0], -n[1], -n[2]];
      const key = Math.max(0, dot(n, L1)), fill = Math.max(0, dot(n, L2)), back = Math.max(0, dot(n, L3));
      const spec = Math.pow(Math.max(0, dot(n, HV)), 20) * .22;
      const fres = Math.pow(1 - Math.min(1, Math.abs(dot(n, viewDir))), 2.4) * .12;
      const mix = .5 + .5 * n[0];
      const pearl = [1 * (1 - mix) + .8 * mix, .88 * (1 - mix) + .97 * mix, .95 * (1 - mix) + 1 * mix];
      const shade = .63 + .43 * key + .15 * fill + .07 * back + .065 * (n[1] * .5 + .5);
      const col = [0, 1, 2].map(k => clamp(t.c[k] * shade + pearl[k] * spec + [.78, .94, 1][k] * fres, 0, 1));
      const p = t.vp.map(v => [(ox + v[0] * scale) * SS, (oy - v[1] * scale) * SS, v[2]]);
      const area = edge(p[0], p[1], p[2][0], p[2][1]);
      if (Math.abs(area) < 1e-7) continue;
      const x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0])));
      const x1 = Math.min(W - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0])));
      const y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1])));
      const y1 = Math.min(H - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1])));
      const inv = 1 / area;
      for (let y = y0; y <= y1; y++) {
        const py = y + .5;
        for (let x = x0; x <= x1; x++) {
          const px = x + .5;
          const w0 = edge(p[1], p[2], px, py) * inv, w1 = edge(p[2], p[0], px, py) * inv, w2 = edge(p[0], p[1], px, py) * inv;
          if (w0 < -1e-5 || w1 < -1e-5 || w2 < -1e-5) continue;
          const z = w0 * p[0][2] + w1 * p[1][2] + w2 * p[2][2];
          const at = y * W + x;
          if (z <= zb[at]) continue;
          zb[at] = z; hit[at] = clamp(t.opacity, 0, 1);
          if (t.mat) {
            const lx = w0 * t.local[0][0] + w1 * t.local[1][0] + w2 * t.local[2][0], ly = w0 * t.local[0][1] + w1 * t.local[1][1] + w2 * t.local[2][1], lz = w0 * t.local[0][2] + w1 * t.local[1][2] + w2 * t.local[2][2];
            const u = w0 * t.uv[0][0] + w1 * t.uv[1][0] + w2 * t.uv[2][0], v = w0 * t.uv[0][1] + w1 * t.uv[1][1] + w2 * t.uv[2][1];
            let base = t.c, mask = 0;
            if (t.mat.tex) { const sp = samplePattern(t.mat.tex, u, v); base = [sp.r, sp.g, sp.b]; mask = sp.mask; }
            const lit = [0, 1, 2].map(k => clamp(base[k] * shade + pearl[k] * spec * .45 + [.78, .94, 1][k] * fres * .5, 0, 1));
            const fc = applyFinishes(lit, n, t.mat, finishContext([lx, ly, lz], [u, v], mask));
            buf[at * 3] = fc[0]; buf[at * 3 + 1] = fc[1]; buf[at * 3 + 2] = fc[2];
          } else { buf[at * 3] = col[0]; buf[at * 3 + 1] = col[1]; buf[at * 3 + 2] = col[2]; }
        }
      }
    }

    const out = ctx.createImageData(S, S), od = out.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) {
        const at = (y * SS + dy) * W + (x * SS + dx), ha = hit[at];
        if (ha > 0) { r += buf[at * 3] * ha; g += buf[at * 3 + 1] * ha; b += buf[at * 3 + 2] * ha; a += ha; }
      }
      const di = (y * S + x) * 4;
      if (a > 0) { od[di] = Math.round(clamp(r / a, 0, 1) * 255); od[di + 1] = Math.round(clamp(g / a, 0, 1) * 255); od[di + 2] = Math.round(clamp(b / a, 0, 1) * 255); od[di + 3] = Math.round(clamp(a / (SS * SS), 0, 1) * 255); }
    }
    const temp = document.createElement("canvas"); temp.width = temp.height = S;
    const tctx = temp.getContext("2d"); tctx.putImageData(out, 0, 0);

    // Quiet petroleum studio bloom, grounded by a soft contact shadow.
    const aura = ctx.createRadialGradient(S * .5, S * .45, S * .05, S * .5, S * .46, S * .48);
    aura.addColorStop(0, "rgba(214,238,234,.12)"); aura.addColorStop(.55, "rgba(178,220,218,.04)"); aura.addColorStop(1, "rgba(178,220,218,0)");
    ctx.fillStyle = aura; ctx.fillRect(0, 0, S, S);
    const bottom = oy - minY * scale, width = bw * scale;
    const shadowR = Math.max(S * .11, width * .48);
    ctx.save(); ctx.translate(S * .5, bottom - S * .01); ctx.scale(1, .24);
    const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowR);
    sh.addColorStop(0, "rgba(0,8,10,.46)"); sh.addColorStop(.55, "rgba(0,8,10,.22)"); sh.addColorStop(1, "rgba(0,8,10,0)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, shadowR, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.drawImage(temp, 0, 0);
    return cv;
  }

  // Apply the same saved recipe to the shared live inspection turntable. The
  // host group receives cloned mesh colours and halo, bow or antenna decoration.
  function customizeRoot(root, id, state, host) {
    const custom = savedCustom(state, id);
    if (!custom || !isPlush(id) || !root || !custom.hasVisual) return custom;
    applyRecipe(root, id, custom, window.Tuesday3D, host);
    return custom;
  }

  function renderPortrait(id, custom) {
    const cv = portraitCanvas(id, { custom, size: 256 });
    return cv.toDataURL("image/png");
  }
  function portraitSync(id, state) {
    const base = basePortrait(id);
    if (!isPlush(id)) return base;
    const custom = savedCustom(state, id);
    if (!custom || !custom.hasVisual) return base;
    const key = id + "|" + custom.visualKey;
    if (cache.has(key)) return cache.get(key);
    try { const url = renderPortrait(id, custom); cache.set(key, url); return url; }
    catch (e) { console.warn("[Reliquary] portrait fallback for " + id, e); cache.set(key, base); return base; }
  }

  // Inventory opens at once with cached or base portraits. Missing custom
  // portraits render one at a time off the open path, then update the cards.
  const portraitQueue = [], pendingPortraits = new Set();
  let portraitTimer = 0;
  function runPortraitQueue() {
    portraitTimer = 0;
    const job = portraitQueue.shift();
    if (job) job();
    if (portraitQueue.length) portraitTimer = setTimeout(runPortraitQueue, 0);
  }
  function portrait(id, state) {
    const base = basePortrait(id);
    if (!isPlush(id)) return base;
    const custom = savedCustom(state, id);
    if (!custom || !custom.hasVisual) return base;
    const key = id + "|" + custom.visualKey;
    if (cache.has(key)) return cache.get(key);
    if (!pendingPortraits.has(key)) {
      pendingPortraits.add(key);
      portraitQueue.push(() => {
        pendingPortraits.delete(key);
        if (cache.has(key)) return;
        let url = base, fallback = false;
        try { url = renderPortrait(id, custom); }
        catch (e) { fallback = true; console.warn("[Reliquary] portrait fallback for " + id, e); }
        cache.set(key, url);
        try { window.dispatchEvent(new CustomEvent("reliquary-portrait", { detail: { id, key, url, fallback } })); } catch (_) {}
      });
      if (!portraitTimer) portraitTimer = setTimeout(runPortraitQueue, 24);
    }
    return base;
  }

  return {
    PLUSH_IDS, PORTRAITS, LAB_KEY, basePortrait, portrait, portraitSync, portraitCanvas, collectTriangles, customizeRoot,
    savedCustom, clearRecipeCache, plushInfo, sourceFor, recordAcquired, history, facts, styleSummary,
    group, isHome, isHeld, isStored, isPlush, badge, badgeClass, locationLabel, deskLocation, dossierCode, formatDate
  };
})();

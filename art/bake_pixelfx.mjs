// node art/bake_pixelfx.mjs ../pixelfx   (Node, Python + Pillow; see combat-effects.md)
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const game = fileURLToPath(new URL("../", import.meta.url));
const upstream = resolve(process.argv[2] || "../pixelfx");
const victory = process.argv.includes("--victory");
const campus = process.argv.includes("--campus");
const scholars = process.argv.includes("--scholars");
const barriers = process.argv.includes("--barriers");
const load = file => import(pathToFileURL(join(upstream, file)).href);
const { loadEffect } = await load("tools/lib/fxlib.mjs");
const { createFx, createFrame, clearFrame, composite } = await load("src/core/index.js");
const { encodePNG } = await load("tools/lib/png.mjs");
const palettes = {
  orbit: ["#161f48", "#254373", "#267ca6", "#479fca", "#61cdec", "#9cebff", "#ddf8ff", "#ffffff"],
  reaction: ["#27123a", "#48205c", "#79358a", "#b24bac", "#dd79c9", "#f3a3dc", "#ffdbef", "#fff7fc"],
  living: ["#102c29", "#215039", "#33764a", "#579c58", "#8cc368", "#bae17e", "#dff6ae", "#fff8da"],
  strata: ["#301e32", "#663443", "#9a4542", "#ce6740", "#ee924c", "#ffc36c", "#ffe4a0", "#fff9dd"],
};
const roofPalette = ["#261830", "#3d264f", "#63416b", "#886090", "#b684b1", "#d5a8cd", "#f2d4e5", "#fff2f6"];
// A time slice of each simulation is selected to match the game's release, flight or contact pose.
// Pivot offsets are relative to the upstream origin (often the feet of its stand-in actor).
const clips = [];
function clip(name, source, from, to, count, options = {}, dx = 0, dy = 0, layer) {
  clips.push({ name, source, from, to, count, options, dx, dy, layer });
}
if (campus) {
  clip("fieldEntry", "scifi/teleporter-pad", 0, 2.32, 16, {palette:palettes.orbit,seed:13});
  clip("fieldSlash", "melee/sword-slash", .012, .68, 13, {palette:palettes.orbit,radius:38,seed:12}, 16, -28);
  clip("fieldDash", "melee/thrust", .05, .59, 12, {palette:palettes.orbit,seed:3}, 66, -18);
  clip("fieldStep", "impacts/heavy-landing", .02, .86, 12, {palette:palettes.strata,stone:"#836c55"});
  clip("fieldLeap", "holy/feather-burst", .025, 1.38, 13, {palette:palettes.orbit,glow:"#80ccff"});
  clip("fieldHurt", "impacts/hit-spark", .012, .43, 10, {palette:palettes.strata,height:16,seed:6}, 0, -16);
  clip("fieldRift", "spawn/spawn-portal", .68, 2.75, 14, {palette:palettes.reaction,width:24,seed:12});
  clip("fieldPetals", "weather/cherry-blossoms", 0, 9.48, 18, {seed:5}, 0, 0, "front");
  clip("warmGeyser", "water/geyser", 1.32, 3.37, 14, {height:86, palette:palettes.strata});
  clip("coolGeyser", "water/geyser", 1.32, 3.37, 14, {height:86, palette:palettes.orbit});
  for (const [i,palette] of Object.values(palettes).entries()) {
    clip("fieldCharge"+i, "arcane/spell-charge", .12, 1.52, 12, {palette,seed:17+i});
    clip("fieldContact"+i, "impacts/crit-hit", .015, .83, 12, {palette,height:26,seed:20+i}, 0, -26);
  }
  // Impact layers sit on the floor behind the sprites; the existing foreground
  // art still marks the point of contact.
  clip("fieldSurge0","lightning/thunderclap",.20,1.73,16,{palette:palettes.orbit,seed:40});
  clip("fieldSurge1","arcane/mana-burst",.19,1.63,16,{palette:palettes.reaction,seed:41});
  clip("fieldSurge2","nature/healing-bloom",.62,3.12,16,{palette:palettes.living,seed:42});
  clip("fieldSurge3","impacts/ground-slam",.24,2.53,16,{palette:palettes.strata,reach:115,seed:43});
  clip("fieldSurge4","shadow/dark-explosion",.72,3.10,16,{palette:palettes.reaction,seed:44});
} else if (scholars) {
  clip("newtonEmbers", "fire/meteor", .50, 2.40, 16, {seed:22});
  clip("einsteinClock", "arcane/time-stop", .10, 3.48, 30, {palette:palettes.orbit,seed:27}, 0, -42);
  clip("lavoisierClash", "impacts/parry", .016, .92, 13, {height:0,seed:18});
  clip("mendeleevShards", "ice/icicle-fall", .51, 2.22, 16, {palette:palettes.reaction,seed:14});
  clip("mendelLash", "nature/vine-whip", .02, 1.36, 18, {palette:palettes.living}, 71);
  clip("darwinWings", "critters/butterfly", 0, 3.16, 18, {
    palette:["#261b31","#4d3443","#8e5044","#cb794e","#f7bc64","#ffe39b","#fff8d6"],
    spots:["#234540","#4c8c7b","#95d4a9","#fff3ad"],
  });
  clip("wegenerRubble", "nature/boulder", .49, 2.14, 16, {palette:palettes.strata,seed:16}, 110);
  clip("lehmannOrb", "arcane/arcane-orb", .18, 2.33, 16, {palette:palettes.strata}, 0, -52);
  clip("crossCut", "melee/double-slash", 0, .58, 12, {palette:palettes.orbit}, 55, -28);
} else if (barriers) {
  const colors = [...Object.values(palettes), roofPalette];
  for (const [i, palette] of colors.entries())
    clip("barrier" + i, "holy/divine-shield", 0, 2.27, 16, {palette}, 0, -22, "front");
} else if (victory) {
  clip("victoryPhysics", "lightning/thunderclap", .20, 1.68, 24, { palette: palettes.orbit });
  clip("victoryChemistry", "arcane/mana-burst", .19, 1.62, 24, { palette: palettes.reaction });
  clip("victoryBiology", "nature/healing-bloom", .39, 3.05, 26, { palette: palettes.living });
  clip("victoryEarth", "impacts/ground-slam", .28, 2.85, 25, { palette: palettes.strata, reach: 132 });
  clip("victoryRoof", "holy/holy-pillar", .15, 3.25, 28, { shafts: 9 });
} else {
  for (const [key, palette] of Object.entries(palettes))
    clip(key + "Seal", "arcane/rune-circle", 0, 3.75, 16, { palette });
  clip("gravity", "impacts/blunt-hit", 0, .77, 13, { warm: "#ffab4b", dust: "#d7aa70", height: 0 });
  clip("space", "lightning/zap-hit", .02, .8, 14, { palette: palettes.orbit });
  clip("restore", "holy/heal", .05, 1.78, 15);
  clip("prism", "ice/ice-shatter", .69, 2.08, 15, { palette: palettes.reaction }, 0, -16);
  clip("roots", "nature/root-snare", .10, 2.56, 18, { palette: palettes.living });
  clip("wings", "holy/feather-burst", .03, 1.65, 15, { palette: ["#535061","#568a86","#81c5b0","#ebcb75","#fff2b5","#fffce6"], glow: "#f6d270" });
  clip("fault", "nature/earth-spike", .31, 2.68, 18, { height: 53 });
  clip("core", "fire/fire-ring", .04, 2.62, 18);
  clip("quake", "nature/quake", .12, 2.46, 18, { reach: 90, glow: ["#703044", "#bc5146", "#f1934c", "#ffd888", "#fff4cf"] });
  clip("field", "scifi/emp-blast", .43, 1.18, 14, { palette: palettes.orbit, fringe: "#7de5ff" });
  clip("flask", "nature/acid-splash", .30, 2.02, 16, { palette: palettes.reaction });
  clip("thicket", "nature/thorns", .13, 1.99, 16, { palette: palettes.living, count: 3 });
  clip("meteor", "explosions/dirt-explosion", .10, 1.95, 16);
  clip("riftCharge", "shadow/hex-sigil", .15, 2.65, 17, {}, 0, -50);
  clip("riftBurst", "shadow/dark-explosion", .50, 2.61, 18, {}, 0, -54);
  clip("talons", "melee/claw-swipe", .03, .68, 12, { palette: palettes.orbit }, 0, -30);
  clip("dust", "impacts/heavy-landing", .04, 1.3, 13);
}

const rows = [];
let width = 0, height = 0;
const layout = {};
for (const c of clips) {
  const { mod, meta } = await loadEffect(c.source);
  const [w, h] = meta.size, [ox, oy] = meta.origin;
  const fx = createFx(mod, { ...c.options, x: ox, y: oy });
  const frame = createFrame(w, h);
  const frames = [];
  let tick = 0, left = w, top = h, right = 0, bottom = 0;
  for (let i = 0; i < c.count; i++) {
    const time = c.from + (c.to - c.from) * i / (c.count - 1);
    while (tick < Math.round(time * 60)) { fx.update(1 / 60); tick++; }
    clearFrame(frame);
    fx.draw(frame,c.layer);
    const pixels = composite(frame, new Uint8ClampedArray(w * h * 4), null);
    for (let pos = 0; pos < w * h; pos++) {
      // Quantize only the low-opacity light falloff. Solid pixels keep their original palette.
      const alpha = pos * 4 + 3;
      if (pixels[alpha] < 12) { pixels.fill(0, pos * 4, alpha + 1); continue; }
      if (pixels[alpha] < 245) pixels[alpha] = Math.min(255, Math.round(pixels[alpha] / 12) * 12);
      const x = pos % w, y = Math.floor(pos / w);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    frames.push(pixels);
  }
  const cw = right - left + 1, ch = bottom - top + 1;
  if (cw <= 0 || ch <= 0) throw Error("Empty clip " + c.name);
  // Wrap wide sequences to keep both atlas dimensions within mobile texture limits.
  const cols = Math.min(frames.length, Math.floor((campus ? 2304 : 2048) / cw));
  layout[c.name] = [height, cw, ch, ox + c.dx - left, oy + c.dy - top, cols, frames.length];
  rows.push({ frames, left, top, w, cw, ch, cols, y: height });
  width = Math.max(width, cols * cw);
  height += ch * Math.ceil(frames.length / cols);
}
const atlas = new Uint8Array(width * height * 4);
for (const row of rows) {
  row.frames.forEach((pixels, i) => {
    const x = (i % row.cols) * row.cw, y = row.y + Math.floor(i / row.cols) * row.ch;
    for (let dy = 0; dy < row.ch; dy++) {
      const start = ((row.top + dy) * row.w + row.left) * 4;
      atlas.set(pixels.subarray(start, start + row.cw * 4), ((y + dy) * width + x) * 4);
    }
  });
}
const out = join(game, "assets/combat");
const [filename, binds] = campus ? ["campus-fx", "campusClips"] :
  scholars ? ["scholar-source-fx", "scholarSourceClips"] :
  barriers ? ["barrier-fx", "barrierClips"] :
  victory ? ["victory-fx", "victoryClips"] : ["pixelfx", "spellClips"];
execFileSync("python", ["-c", "import io,sys; from PIL import Image; Image.open(io.BytesIO(sys.stdin.buffer.read())).save(sys.argv[1],lossless=True,method=5)", join(out, filename + ".webp")], { input: encodePNG(width, height, atlas) });
writeFileSync(join(out, filename + ".js"), "// Generated by art/bake_pixelfx.mjs. Row Y, cell W/H, pivot X/Y, columns, frames.\nconst " + binds + " = " + JSON.stringify(layout, null, 0).replaceAll("],", "],\n  ").replace("{", "{\n  ").replace("}", "\n}") + ";\n");
copyFileSync(join(upstream, "LICENSE"), join(game, "vendor/pixelfx-LICENSE.txt"));
console.log(clips.length + " clips, " + rows.reduce((sum, row) => sum + row.frames.length, 0) + " frames, " + width + "×" + height + ", " + readFileSync(join(out, filename + ".webp")).length + " bytes");

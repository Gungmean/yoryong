"use strict";

const wardColors = ["#ffab72", "#8adaff", "#ffd48e", "#d6b6ff", "#bde889", "#ffcb78", "#ffa86f", "#ffd27d"];
const wardShades = ["#502229", "#152644", "#38291d", "#30214a", "#213c2d", "#41291e", "#422a26", "#3d2940"];
const wardOriginY = .72;
const wardLens = $("field-lens");
const wardSpeech = $("ward-speech");
const wardTitle = $("ward-title");

function wardEase(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}

function wardActorPose(cast, time = cast.elapsed) {
  const {stage, launch, direction, spawn, stride} = cast;
  const t = clamp(time / launch, 0, 1);
  const i = stage.poses.findIndex(pose => pose[0] >= t);
  const [end, advance, lift, frame] = stage.poses[i];
  const [start, from, height, fromFrame] = stage.poses[Math.max(0, i - 1)];
  const weight = end === start ? 1 : wardEase((t - start) / (end - start));
  const land = wardEase((time - launch) / .32);
  const quiet = quietCombat();
  return {
    x: spawn + direction * stride * (from + (advance - from) * weight),
    y: GROUND - (quiet ? 0 : (height + (lift - height) * weight) * (1 - land)),
    frame: time > launch + .07 ? (land > .9 ? 2 : 7) : weight < .55 ? fromFrame : frame,
  };
}

function wardEffectPose(cast, time = cast.elapsed) {
  const {stage, direction, launch, boss} = cast;
  const source = wardActorPose(cast, launch);
  const t = clamp((time - launch) / stage.flight, 0, 1);
  const advance = t ** 1.16;
  const x = clamp(source.x + 26 * direction, 14, worldWidth - 14);
  const y = source.y - 43;
  const arc = quietCombat() ? 0 : Math.sin(t * Math.PI) * stage.rise;
  return {x:x + (boss.x - x) * advance, y:y + (boss.y - stage.aim - y) * advance - arc, t};
}

function wardZoom(cast) {
  if (quietCombat()) return 1;
  const width = clamp((W - 165) / 435, .06, 1);
  const enter = wardEase(cast.elapsed / .48);
  const handoff = wardEase((cast.elapsed - cast.launch) / cast.stage.flight);
  const exit = wardEase((cast.elapsed - cast.stage.impact - .43) / (cast.stage.tail - .43));
  return 1 + width * enter * (1 - exit) * (.34 - .14 * handoff);
}

function wardCameraTarget(cast) {
  const actor = wardActorPose(cast);
  const effect = wardEffectPose(cast);
  const handoff = wardEase((cast.elapsed - cast.launch + .05) / (cast.stage.flight * .83));
  const focus = actor.x + (effect.x - actor.x) * handoff + cast.direction * (13 + 12 * handoff);
  const back = wardEase((cast.elapsed - cast.stage.impact - .63) / (cast.stage.tail - .63));
  const target = focus - W / 2;
  return target + (cameraTarget() - target) * back;
}

function setWardDialogue(cast) {
  $("ward-speaker").textContent = scholars[cast.id][0];
  $("ward-line").textContent = cast.stage.line;
  wardTitle.textContent = wardTechniques[cast.id];
  const color = wardColors[cast.id];
  wardSpeech.style.setProperty("--ward-accent", color);
  wardTitle.style.setProperty("--ward-accent", color);
}

function drawWardPresentation(cast) {
  $("stage").toggleAttribute("data-ward-cinematic", Boolean(cast));
  if (!cast) {
    if (wardLens.style.transform) wardLens.style.transform = "";
    wardSpeech.hidden = wardTitle.hidden = true;
    return;
  }
  const zoom = wardZoom(cast);
  wardLens.style.transform = zoom === 1 ? "" : "scale(" + zoom.toFixed(4) + ")";
  const actor = wardActorPose(cast);
  wardSpeech.hidden = cast.elapsed < .26 || cast.elapsed >= cast.launch + .09;
  wardTitle.hidden = cast.elapsed < cast.launch + .10 || cast.elapsed > cast.stage.impact + .73;
  if (!wardSpeech.hidden) {
    const x = .5 + ((actor.x - cam) / W - .5) * zoom;
    const y = wardOriginY + ((actor.y - 78) / H - wardOriginY) * zoom;
    wardSpeech.style.setProperty("--ward-x", (100 * x).toFixed(2) + "%");
    wardSpeech.style.setProperty("--ward-y", (100 * y).toFixed(2) + "%");
  }
}

function drawWardTechniqueBack(cast) {
  if (!cast || quietCombat()) return;
  const opacity = wardEase(cast.elapsed / .5) * .29 * (1 - wardEase((cast.elapsed - cast.stage.impact - .40) / (cast.stage.tail - .40)));
  g.save();
  g.globalAlpha *= opacity;
  r(-18, 0, W + 36, H, wardShades[cast.id]);
  g.restore();
}

function drawWardSprite(id, x, y, height, dir, progress, impact, opacity = 1) {
  const width = 240, cellHeight = 128, frames = 12;
  const sheet = id < 4 ? assets.wardMotionA : assets.wardMotionB;
  if (!sheet.naturalWidth || opacity <= 0) return;
  const quiet = quietCombat();
  const frame = quiet ? (impact ? 3 : 9) : Math.min(frames - 1, Math.floor(progress * frames));
  const row = (id % 4) * 2 + Number(impact);
  const scale = clamp(2.02 * height / 170, 1.83, 2.32);
  g.save();
  g.globalAlpha *= opacity * (quiet ? (impact ? .73 * (1 - progress) : .65) : 1);
  drawFieldCell(sheet, frame * width, row * cellHeight, width, cellHeight,
    width / 2, 116, x, y, scale, scale, dir < 0);
  g.restore();
}

function drawWardActor(cast) {
  if (!cast) return;
  const actor = wardActorPose(cast);
  const {id, direction, elapsed, stage} = cast;
  const fade = wardEase(elapsed / .28) * (1 - wardEase((elapsed - stage.impact + .22) / .87));
  if (fade <= 0) return;
  const quiet = quietCombat(), flip = direction < 0;
  if (elapsed < 1.04) {
    const birth = elapsed / 1.04;
    spellClip(disciplineSeals[id >> 1], birth, cast.spawn - cam, GROUND, .97, (1 - birth) * .94, flip);
  }
  if (!quiet && elapsed > .42 && elapsed < cast.launch + .14) {
    g.save();
    for (const lag of [.15, .09]) {
      const trail = wardActorPose(cast, elapsed - lag);
      if (Math.abs(trail.x - actor.x) + Math.abs(trail.y - actor.y) < 5) continue;
      g.globalAlpha = fade * (lag > .1 ? .14 : .24);
      drawActor("scholar" + id, trail.frame, trail.x - cam, trail.y, 72, flip);
    }
    g.restore();
  }
  g.save();
  g.globalAlpha *= fade;
  shadow(actor.x - cam, GROUND + 1, clamp(21 - (GROUND - actor.y) / 6, 8, 21));
  drawActor("scholar" + id, actor.frame, actor.x - cam, actor.y, 72, flip);
  g.restore();
}

function drawWardTechniques(cast) {
  if (!cast) return;
  const {id, direction, boss, elapsed, stage, launch} = cast;
  if (elapsed >= stage.impact) {
    drawWardSprite(id, boss.x - cam, boss.y, boss.height, direction, (elapsed - stage.impact) / stage.tail, true);
    return;
  }
  if (elapsed < launch) return;
  const effect = wardEffectPose(cast);
  const flip = direction < 0;
  const finish = wardEase((effect.t - .34) / .66);
  if (!quietCombat()) {
    for (const lag of [.16, .11, .055]) {
      if (elapsed - lag < launch) continue;
      const echo = wardEffectPose(cast, elapsed - lag);
      combatSprite(id, Math.floor(elapsed * 18), echo.x - cam, echo.y, .57 - lag * 1.43, flip, .56 - lag * 1.6);
    }
  }
  combatSprite(id, Math.floor(elapsed * 18), effect.x - cam, effect.y, .59 + effect.t * .29, flip, 1 - finish * .23);
  drawWardSprite(id, effect.x - cam, boss.y, boss.height, direction, effect.t, false, finish * .90);
}

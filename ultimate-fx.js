"use strict";

const wardColors = ["#ffab72", "#8adaff", "#ffd48e", "#d6b6ff", "#bde889", "#ffcb78", "#ffa86f", "#ffd27d"];
const wardShades = ["#502229", "#152644", "#38291d", "#30214a", "#213c2d", "#41291e", "#422a26", "#3d2940"];
const wardAccentRows = {arrival:0, flight:1, wave:2, shatter:3};
// Windows are measured from protection breaking. The lead lines up each
// original simulation's impact frame (clock shatter, whip crack, etc.).
const wardSourceEffects = [
  {clip:"newtonEmbers", lead:.08, tail:1.06, anchor:"floor", scale:1.92, directional:true},
  {clip:"einsteinClock", lead:1.00, tail:.44, anchor:"aim", scale:2.34, forward:-110, lift:23},
  {clip:"lavoisierClash", lead:0, tail:.76, anchor:"aim", scale:2.44},
  {clip:"mendeleevShards", lead:.36, tail:1.03, anchor:"floor", scale:1.78},
  {clip:"mendelLash", lead:.58, tail:.87, anchor:"floor", scale:2.03, directional:true},
  {clip:"darwinWings", lead:.74, tail:.88, anchor:"flight", scale:1.55, directional:true},
  {clip:"wegenerRubble", lead:0, tail:1.18, anchor:"floor", scale:1.83, directional:true},
  {clip:"lehmannOrb", lead:.37, tail:.79, anchor:"aim", scale:2.24},
];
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
  const impact = cast.elapsed - cast.stage.impact;
  const kick = impact < 0 ? 0 : .078 * (1 - wardEase(impact / .25));
  return 1 + width * (enter * (1 - exit) * (.34 - .14 * handoff) + kick);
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
  const impactAge = cast.elapsed - cast.stage.impact;
  wardSpeech.hidden = cast.elapsed < .26 || impactAge >= .24;
  wardTitle.hidden = cast.elapsed < cast.launch + .10 || cast.elapsed > cast.stage.impact + .73;
  if (!wardSpeech.hidden) {
    const fade = wardEase((cast.elapsed - .24) / .18) * (1 - wardEase(impactAge / .24));
    wardSpeech.style.opacity = quietCombat() ? "1" : fade.toFixed(3);
  }
}

function wardAccent(id, name, progress, x, y, scaleX, scaleY, alpha, flip = false) {
  const sheet = assets.wardAccents, width = 160, height = 128;
  const screenX = x - cam, half = width / 2 * scaleX;
  if (!sheet.naturalWidth || alpha <= 0 || screenX + half < 0 || screenX - half > W) return;
  const frame = Math.min(7, Math.floor(clamp(progress, 0, 1) * 8));
  g.save();
  g.globalAlpha *= alpha;
  drawFieldCell(sheet, frame * width, (id * 4 + wardAccentRows[name]) * height, width, height,
    80, 94, screenX, y, scaleX, scaleY, flip);
  g.restore();
}

function drawWardSource(cast) {
  const {id, boss, direction, stage, elapsed} = cast;
  const {clip, lead, tail, anchor, scale, directional, forward = 0, lift = 0} = wardSourceEffects[id];
  const age = elapsed - stage.impact;
  if (age < -lead || age >= tail) return;
  const progress = (age + lead) / (tail + lead);
  const fadeIn = lead ? wardEase((age + lead) / Math.min(.11, lead)) : 1;
  const alpha = fadeIn * (1 - wardEase((age - tail * .54) / (tail * .46)));
  const flip = directional && direction < 0;
  if (anchor === "flight") {
    const pose = wardEffectPose(cast);
    spellClip(clip, progress, pose.x - cam + 28 * direction, pose.y - 34, scale, alpha, flip);
    spellClip(clip, (progress + .42) % 1, pose.x - cam - 45 * direction, pose.y + 18,
      scale * .76, alpha * .81, !flip);
    return;
  }
  const y = anchor === "floor" ? boss.y : boss.y - stage.aim;
  spellClip(clip, progress, boss.x + direction * forward - cam, y - lift, scale, alpha, flip);
}

function drawWardTechniqueBack(cast) {
  if (!cast || quietCombat()) return;
  const {id, elapsed, stage, boss, spawn, launch} = cast;
  const age = elapsed - stage.impact;
  const opacity = wardEase(elapsed / .5) * .42 * (1 - wardEase((age - .40) / (stage.tail - .40)));
  g.save();
  g.globalAlpha *= opacity;
  r(-18, 0, W + 36, H, wardShades[id]);
  if (age >= 0 && age < .24) {
    g.globalAlpha = .14 * (1 - wardEase(age / .24));
    r(-18, 0, W + 36, H, wardColors[id]);
  }
  g.restore();
  if (elapsed < 1.18) {
    const t = elapsed / 1.18;
    wardAccent(id, "arrival", t, spawn, GROUND, 2.16, 1.42, (1 - t) * .98);
  }
  if (elapsed > .54 && elapsed < launch + .18) {
    const actor = wardActorPose(cast);
    const buildup = wardEase((elapsed - .54) / .44);
    const fade = 1 - wardEase((elapsed - launch) / .18);
    wardAccent(id, "arrival", (elapsed * .9) % 1, actor.x, GROUND, 1.04, .70, buildup * fade * .66);
  }
  if (age >= 0 && age < 1.08) {
    const t = age / 1.08;
    const element=id>>1;
    const impactScale=[1.72,2.15,2.36,1.84][element];
    spellClip("fieldSurge"+element,t,boss.x-cam,boss.y,impactScale,(1-t)**.62*.60,cast.direction<0);
    wardAccent(id, "wave", t, boss.x, boss.y - 2, 5.80, 1.56, (1 - t) ** .68);
    if (age > .15) {
      const echo = (age - .15) / .93;
      wardAccent(id, "wave", echo, boss.x, boss.y + 4, 4.32, .90, (1 - echo) * .71);
    }
    if (age > .29) {
      const echo = (age - .29) / .79;
      wardAccent(id,"wave",echo,boss.x,boss.y+8,3.47,.59,(1-echo)*.49);
    }
  }
  // Keep the floor effects behind the actors. Lavoisier's spark is a contact flash.
  if (id !== 2) drawWardSource(cast);
}

function drawWardSprite(id, x, y, height, dir, progress, impact, opacity = 1) {
  const width = 240, cellHeight = 128, frames = 12;
  const sheet = id < 4 ? assets.wardMotionA : assets.wardMotionB;
  if (!sheet.naturalWidth || opacity <= 0) return;
  const quiet = quietCombat();
  const frame = quiet ? (impact ? 3 : 9) : Math.min(frames - 1, Math.floor(progress * frames));
  const row = (id % 4) * 2 + Number(impact);
  const scale = clamp(2.02 * height / 170, 1.83, 2.32) *
    (!quiet && impact ? 1.05 + .25 * (1 - wardEase(progress / .36)) : 1);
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
  reflectFieldActor("scholar"+id,actor.frame,actor.x-cam,actor.y,72,flip);
  drawFieldActor("scholar" + id, actor.frame, actor.x - cam, actor.y, 72, flip);
  g.restore();
}

function drawWardTechniques(cast) {
  if (!cast) return;
  const {id, direction, boss, elapsed, stage, launch} = cast;
  const quiet = quietCombat(), flip = direction < 0;
  if (elapsed >= stage.impact) {
    const age = elapsed - stage.impact;
    drawWardSprite(id, boss.x - cam, boss.y, boss.height, direction, age / stage.tail, true);
    if (!quiet && age < .80) {
      const t = age / .80;
      const scaleY = clamp(boss.height / 147, 1.16, 1.64);
      wardAccent(id, "shatter", t, boss.x, boss.y - boss.height * .50 + 27 * scaleY,
        1.99 + boss.half / 150, scaleY*1.24, Math.min(1, (1 - t) * 2.1), flip);
      if (id === 2) drawWardSource(cast);
      else if (age<.52) spellClip("fieldContact"+(id>>1),age/.52,boss.x-cam,boss.y-boss.height*.52,1.52,(1-age/.52)*.61,flip);
    }
    return;
  }
  if (elapsed < launch) {
    const buildup = wardEase((elapsed - launch + .52) / .52);
    if (buildup > 0 && !quiet) {
      const pose = wardActorPose(cast);
      wardAccent(id, "flight", Math.min(1, buildup + .1), pose.x + direction * 20, pose.y - 36,
        .44 + buildup * .32, .48 + buildup * .26, buildup * .72, flip);
    }
    return;
  }
  const effect = wardEffectPose(cast);
  const finish = wardEase((effect.t - .34) / .66);
  if (!quiet) {
    for (const lag of [.22, .15, .08]) {
      if (elapsed - lag < launch) continue;
      const echo = wardEffectPose(cast, elapsed - lag);
      wardAccent(id, "flight", (elapsed * 4 + lag) % 1, echo.x, echo.y,
        1.06 - lag * 1.7, .77 - lag * 1.37, .62 - lag * 1.62, flip);
    }
    wardAccent(id, "flight", (elapsed * 5) % 1, effect.x, effect.y, 1.74, 1.22, .98, flip);
  }
  const size = (quiet ? .59 : .72) + effect.t * .29;
  combatSprite(id, Math.floor(elapsed * 18), effect.x - cam, effect.y, size, flip, 1 - finish * .23);
  drawWardSprite(id, effect.x - cam, boss.y, boss.height, direction, effect.t, false, finish * .90);
}

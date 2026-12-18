"use strict";

// Individual pixel poses share a 144×152 cell and an anchor at (72, 112).
const scienceRows = {
  gravity: 0, collapse: 1, foam: 2, sunRoots: 3, shadeRoots: 4, pWave: 5,
  sWave: 6, shearStop: 7, moon: 8, reflection: 9, mirror: 10,
  sunshaft: 11, foamWake: 12, fracture: 13,
};

function scienceStamp(clip, frame, x, y, scaleX, scaleY, flip = false, alpha = 1) {
  const sheet = assets.scienceFX;
  if (!sheet.naturalWidth) return false;
  if (x + 72 * scaleX < 0 || x - 72 * scaleX > W || alpha <= 0) return true;
  g.save();
  g.globalAlpha *= alpha;
  drawFieldCell(sheet, (frame & 7) * 144, scienceRows[clip] * 152, 144, 152, 72, 112,
    x, y, scaleX, scaleY, flip);
  g.restore();
  return true;
}

function drawArcTarget(shot) {
  const x = shot.landingX - cam, left = x - shot.rx, width = shot.rx * 2;
  r(left, GROUND - 1, width, 5, "#5c4239aa");
  r(left, GROUND, width, 2, "#ffc990");
  for (const edge of [left, left + width - 2]) r(edge, GROUND - 4, 2, 8, "#ffe1ad");
}

function drawProjectileCourse(shot, color) {
  const points = Array.from({length:19}, (_, i) => {
    const {x, y} = projectilePoint(shot, shot.flight * i / 18);
    return [x - cam, y];
  });
  g.save();
  g.setLineDash([4, 5]);
  fxLine(points, "#293648ad", 3);
  fxLine(points, color, 1);
  g.restore();
  drawArcTarget(shot);
}

function threatLabel(text, x, y, color) {
  const size = 8;
  const height = Math.ceil(fieldFont(size)) + 4;
  const width = Math.ceil(ink.measureText(text).width / inkScaleX) + 10;
  const left = clamp(x - width / 2, 3, Math.max(3, W - width - 3));
  clearLetteringUnder(left, y, width, height);
  r(left, y, width, height, "#242a35e8");
  r(left + 1, y + height - 1, width - 2, 1, color);
  word(text, left + width / 2, y + height / 2, size, color);
}

function drawGrowthLamp(lamp) {
  const x = lamp.x - cam, {y, dir} = lamp;
  const light = "#ffe7a3", shade = "#624846";
  // The tip bends toward the brighter side of the seedling.
  path([[x - dir * 4, y + 5], [x - dir * 78, y + 48], [x - dir * 63, y + 85]], "#ffdf8c3d");
  r(x - 2, y - 23, 4, 21, shade);
  path([[x - 5, y - 4], [x + 5, y - 4], [x + 10, y + 7], [x - 10, y + 7]], shade);
  r(x - 9, y + 5, 18, 3, light);
  if (x >= 12 && x <= W - 12) threatLabel("빛", x, y - 34, light);
}

function drawTravelingWave(shot, frame) {
  const color = shot.wave === "P" ? "#c6eeff" : "#ffd192";
  const clip = shot.wave === "P" ? "pWave" : "sWave";
  const x = shot.x - cam;
  const drawn = scienceStamp(clip, quietCombat() ? 2 : frame, x, GROUND,
    shot.rx / 43, .66, shot.vx < 0);
  if (x >= 14 && x <= W - 14) threatLabel(shot.wave + "파", x, GROUND - 47, color);
  return drawn;
}

function drawGravityWake(zone, t, warning) {
  const quiet = quietCombat();
  const scale = warning && !quiet ? .80 + t * .64 : 1.60;
  const pose = quiet ? 2 : Math.floor(t * (warning ? 8 : 16));
  scienceStamp("gravity", pose, zone.x - cam, GROUND - 55, scale, scale, false,
    quiet ? .34 : warning ? .19 + t * .33 : .83);
}

function drawScienceBack() {
  for (const e of foes) {
    const field = e.warn > 0 && e.plan?.move.signature === "gravity" && e.plan.strikes[0];
    if (field) drawGravityWake(field, bossWarningProgress(e), true);
  }
  const quiet = quietCombat();
  for (const zone of bossZones) {
    if (zone.trial || zone.timer < 0) continue;
    const t = zone.timer / zone.linger;
    if (zone.field) drawGravityWake(zone, t, false);
    if (quiet) continue;
    const x = zone.x - cam, frame = Math.min(7, Math.floor(t * 8));
    const fade = Math.min(1, (1 - t) * 2.7);
    if (zone.collapse) {
      scienceStamp("fracture", frame, x, GROUND, 3.08, 1.26, false, fade * .97);
      spellClip("fieldSurge0",t,x,GROUND,1.24,fade*.58);
    } else if (zone.water) {
      scienceStamp("foamWake", frame, x, GROUND, 1.75, zone.height / 57, false, fade * .87);
    } else if (zone.lit && !zone.bend) {
      scienceStamp("sunshaft", frame, x, GROUND, 1.38, 1.83, false, fade * .89);
    } else if (zone.wave === "S") {
      scienceStamp("fracture",frame,x,GROUND,1.23,.58,zone.dir<0,fade*.61);
    }
  }
  for (const shot of shots) if (shot.gravity) drawArcTarget(shot);
  for (const e of effects) if (e.type === "scienceFx") drawScienceResidue(e);
}

function drawScienceStrike(zone, frame, opacity) {
  const {radius, height} = zone;
  const x = zone.x - cam, quiet = quietCombat();
  if (zone.wave) {
    return scienceStamp(zone.wave === "P" ? "pWave" : "sWave", frame, x, GROUND,
      radius / 65, height / 47, zone.dir < 0, opacity);
  }
  if (zone.warm != null && assets.campusFX.naturalWidth) {
    const t = quiet ? .21 : zone.timer / zone.linger;
    spellClip(zone.warm ? "warmGeyser" : "coolGeyser", t, x, GROUND, .96, opacity);
    return true;
  }
  const foam = zone.water || zone.warm != null;
  const clip = zone.collapse ? "collapse" : foam ? "foam"
    : zone.lit === true ? "sunRoots" : zone.lit === false ? "shadeRoots" : null;
  if (!clip) return false;
  const rise = zone.collapse ? 98 : foam ? 90 : 81;
  return scienceStamp(clip, frame, x, GROUND, radius / 64, height / rise,
    false, opacity * (quiet ? .74 : 1));
}

function drawScienceResidue(e) {
  const age = e.max - e.life - (e.delay || 0);
  if (age < 0 || (e.plan && !foes.some(boss => !boss.dying && boss.plan === e.plan))) return;
  const t = clamp(age / (e.max - (e.delay || 0)), 0, 1);
  const quiet = quietCombat();
  const alpha = Math.min(1, (1 - t) * 2.4) * (quiet ? .63 : 1);
  const frame = quiet ? 2 : Math.min(7, Math.floor(t * 8));
  const reflected = e.clip === "reflection" && !quiet;
  const scale = reflected ? 2.12 : 1;
  if (reflected) spellClip("fieldContact0",t,e.x-cam,e.y,.8,alpha*.62,e.dir<0);
  scienceStamp(e.clip, frame, e.x - cam, e.y, scale, scale * (e.slope ?? 1), e.dir < 0, alpha);
}

function drawMoonBolt(s, frame) {
  const dir = Math.sign(s.vx);
  const {x, y, span, slope} = s.mirror;
  if (!quietCombat()) {
    // Sample the two actual legs, leaving a V-shaped wake through the reflection.
    const travel = (s.x - x) * dir;
    for (let i = 10; i > 0; i--) {
      const position = travel - i * 8;
      if (position < -span) continue;
      const scale = .42 + (10 - i) * .060;
      scienceStamp("moon", frame + i, x + position * dir - cam, y - Math.abs(position) * slope,
        scale, scale, dir < 0, .77 - i * .058);
    }
  }
  return scienceStamp("moon", quietCombat() ? 2 : frame, s.x - cam, s.y, 1.15, 1.14, dir < 0);
}

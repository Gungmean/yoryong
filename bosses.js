"use strict";

const bossStats = [
  { height: 153, half: 58, hp: 560, oldHp: 160 },
  { height: 163, half: 55, hp: 630, oldHp: 178 },
  { height: 180, half: 67, hp: 700, oldHp: 196 },
  { height: 158, half: 81, hp: 760, oldHp: 214 },
  { height: 219, half: 82, hp: 1260, oldHp: 345 },
];

// Projectile heights are measured from the floor. Zones use the same x/width for
// their preview, active effect and damage so a safe gap stays safe.
const bolt = (height, delay = 0, reverse = false) => ({ height, delay, reverse });
const patch = (offset, radius, height, delay = 0, linger = .24) => ({ offset, radius, height, delay, linger });
const bossMoves = [
  [
    { name: "포물선 투척", hint: "중력이 구체를 아래로 당겨요. 낙하점에서 비켜요.", id: 0, lead: 1.28, rule: "projectile" },
    { name: "포물선 쌍발", hint: "옆으로 더 빠른 구체가 더 멀리 가요. 두 낙하점 사이로.", id: 0, lead: 1.42, rule: "projectile", spread: true },
    { name: "중력핵 붕괴", id: 0, lead: 5.05, signature: "gravity" },
    { name: "겹궤도", hint: "낮은 구체만 뛰어넘기", id: 0, lead: 1.0, bolts: [bolt(100), bolt(24, .3), bolt(100, .58)] },
  ],
  [
    { name: "온도와 반응 속도", hint: "같은 시약이라면 뜨거운 쪽이 먼저 분출해요.", id: 1, lead: 1.42, rule: "temperature" },
    { name: "시약 자리 바꾸기", hint: "이번에는 어느 쪽이 뜨거운지 온도 표식을 확인해요.", id: 1, lead: 1.42, rule: "temperature", swap: true },
    { name: "시약 연쇄 반응", id: 1, lead: 5.30, signature: "reaction" },
    { name: "급격한 기화", hint: "좁은 분출구 사이에 서기", id: 1, lead: 1.05,
      zones: [patch(-62, 24, 107, 0, .33), patch(62, 24, 107, 0, .33), patch(0, 30, 121, .60, .34)] },
  ],
  [
    { name: "빛을 향한 덩굴", hint: "줄기는 빛 쪽으로 굽어요. 등불 반대쪽으로.", id: 2, lead: 1.32, rule: "phototropism" },
    { name: "등불 바꾸기", hint: "등불이 바뀌면 줄기도 반대 방향으로 굽어요.", id: 2, lead: 1.32, rule: "phototropism", swap: true },
    { name: "숨 쉬는 덩굴", id: 2, lead: 4.85, signature: "light" },
    { name: "꽃가루 폭풍", hint: "윗바람은 바닥에서 피하기", id: 2, lead: .96, bolts: [bolt(99), bolt(99, .28), bolt(99, .56, true)] },
  ],
  [
    { name: "앞서가는 P파", hint: "P파가 먼저 와요. 액체층에서도 한 번은 뛰어요.", id: 3, lead: 1.18, rule: "seismicTravel" },
    { name: "뒤따르는 S파", hint: "S파는 액체층에서 멈춰요. 고체 바닥에는 두 파가 와요.", id: 3, lead: 1.28, rule: "seismicTravel", deep: true },
    { name: "외핵을 가르는 지진파", id: 3, lead: 3.40, signature: "seismic" },
    { name: "운석 폭격", hint: "표식 사이의 빈 지대로 이동", id: 3, lead: 1.18, zones: [patch(0, 54, 187), patch(-167, 45, 187, .31), patch(167, 45, 187, .58)] },
  ],
  [
    { name: "달빛 도탄", hint: "법선에서 잰 두 각은 같아요. 반사 경로도 피해요.", id: 0, lead: 1.38, rule: "reflection", angle: 45 },
    { name: "비스듬한 달빛", hint: "입사각이 커지면 반사각도 커져요. 빛이 지나는 선을 피해요.", id: 0, lead: 1.42, rule: "reflection", angle: 60 },
    { name: "청룡 횡단", hint: "청룡이 덮칠 때 더블 점프", id: 2, lead: 1.18, dash: 395 },
    { name: "월광 반사", id: 0, lead: 3.85, signature: "mirror" },
    { name: "청룡의 삼중 숨결", hint: "가운데를 비우고 낮은 숨결은 뛰어넘으세요", id: 1, lead: 1.37,
      zones: [patch(0, 69, 192, 0, .39), patch(-110, 53, 31, .56, .43), patch(110, 53, 31, .56, .43),
        patch(0, 66, 211, 1.11, .40)] },
    { name: "학교를 삼키는 균열", hint: "가운데 표식을 벗어나기", id: 0, lead: 1.31, zones: [patch(0, 120, 218), patch(-221, 54, 106, .43), patch(221, 54, 106, .68)] },
  ],
];

const bossZones = [];
function bossPhase(e) {
  return e.hp <= e.max * .5 ? 2 : 1;
}
function scienceRequired(e) {
  return e.boss && !e.scienceCleared && bossPhase(e) === 2;
}

function bossDamageFloor(e) {
  const scienceFloor = e.scienceCleared ? 0 : Math.min(e.hp, Math.ceil(e.max / 2));
  return Math.max(studyFloor(e), scienceFloor);
}

function bossWarningProgress(e) {
  return e.plan && e.warn > 0 ? 1 - e.warn / e.plan.move.lead : 0;
}
// A round uses each available move once. Between teaching the opening move
// and the next phase, spacing determines which remaining threat fits.
function chooseBossMove(e, phase) {
  const moves = bossMoves[e.kind];
  const opening = e.kind === 4 ? 3 : 2;
  const count = phase === 2 ? moves.length : opening;
  const phaseChanged = e.phase !== phase;
  if (phaseChanged || !e.remainingMoves?.length)
    e.remainingMoves = Array.from({ length: count }, (_, i) => i);
  const distance = Math.abs(player.x - e.x);
  const airborne = player.y < GROUND - 50;
  function fit(id) {
    const move = moves[id];
    if (id === e.lastMove) return -1;
    if (move.dash) return distance > 90 && distance < move.dash ? 4 : 0;
    if (move.bolts) return (move.bolts[0].height > 65) === airborne ? 3 : 1;
    return distance < 115 ? 4 : 2;
  }
  const index = phase === 2 && (!e.usedSignature || scienceRequired(e)) ? opening : phaseChanged ? 0
    : e.remainingMoves.reduce((best, id) => fit(id) > fit(best) ? id : best);
  e.remainingMoves = e.remainingMoves.filter(id => id !== index);
  e.phase = phase;
  e.lastMove = index;
  return moves[index];
}
function planBossMove(e) {
  const move = chooseBossMove(e, bossPhase(e));
  let dir = Math.sign(player.x - e.x) || e.dir;
  const limit = bossStats[e.kind].half;
  if (move.dash && Math.abs(clamp(e.x + dir * move.dash, limit, worldWidth - limit) - e.x) < 120) dir *= -1;
  const end = move.dash ? clamp(e.x + dir * move.dash, limit, worldWidth - limit) : e.x;
  const plan = {move, dir, start:e.x, end, strikes:[]};
  if (move.signature) {
    e.scienceRound ??= Math.floor(Math.random() * 6);
    plan.strikes = planScienceAttack(plan, e.scienceRound++);
  } else if (move.rule) {
    planStandardAttack(plan, e);
  } else {
    plan.strikes = (move.zones || []).map(zone => ({...zone, x:player.x + zone.offset}));
  }
  plan.strikes = plan.strikes.filter(zone => zone.x + zone.radius >= 17 && zone.x - zone.radius <= worldWidth - 17);
  const beats = [...new Set(plan.strikes.map(zone => zone.delay))].sort((a,b) => a-b);
  if (beats.length > 1) for (const zone of plan.strikes) zone.beat = beats.indexOf(zone.delay) + 1;
  return plan;
}

function gravityAcceleration(p, x) {
  const dx = x - p.x, dy = GROUND - 60 - (p.y - 22);
  const radius = Math.max(38, Math.hypot(dx, dy));
  // The core has a finite radius. Outside it the force follows 1/r².
  return 930 * (70 / radius) ** 2 * dx / radius;
}

function gravityDrift(p, dt, reading) {
  const field = bossZones.find(zone => zone.field && zone.timer >= 0);
  if (!field || p.dash > 0 || reading ||
      field.anchors?.some(station => Math.abs(p.x - station.x) <= field.anchorRadius)) return 0;
  return clamp((p.gravityVX + gravityAcceleration(p, field.x) * dt) * Math.exp(-dt * 6), -115, 115);
}

function pushBossShot(e, id, shot) {
  playEffect(bossBoltSounds[id]);
  shots.push({
    team: 1, rift: e.kind === 4, id, rx: 24, ry: 15,
    life: 4.8, dmg: e.kind === 4 ? 16 : 12, ...shot,
  });
}

function launchBossBolts(e, dt) {
  for (const pending of e.bolts) {
    pending.remaining -= dt;
    if (pending.remaining > 0) continue;
    const { height, reverse } = pending.bolt;
    const { id, dir } = pending;
    const aim = reverse ? -dir : dir;
    const speed = [230, 205, 212, 220][id];
    pushBossShot(e, id, {x:e.x + aim * e.half * .72, y:GROUND - height, vx:aim * speed, vy:0});
  }
  e.bolts = e.bolts.filter(pending => pending.remaining > 0);
}

function releaseBossMove(e) {
  const { move, dir, start, end, strikes, mirror, projectiles } = e.plan;
  if (move.signature) e.usedSignature = true;
  e.action = .47;
  e.dir = dir;
  combatEvent("bossRelease", e.x, e.y, .48, { id: move.id, dir, rift: e.kind === 4, scale: e.height / 120, rule:move.rule });
  for (const entry of move.bolts || []) e.bolts.push({ bolt: entry, dir, id: move.id, remaining: entry.delay });
  for (const shot of projectiles || []) pushBossShot(e, move.id, shot);
  if (mirror) {
    const {x, y, span, slope, speed} = mirror;
    pushBossShot(e, move.id, {mirror, x:x - dir * span, y:y - span * slope,
      vx:dir * speed, vy:speed * slope, rx:16, ry:11, life:2 * span / speed, visualOnly:Boolean(e.plan.trial)});
  }
  if (e.plan.shearStopAt) {
    const delay = e.plan.shearStopAt;
    combatEvent("scienceFx", e.plan.liquidX, GROUND, delay + .34,
      {clip:"shearStop", delay, dir, plan:e.plan});
  }
  for (const zone of strikes) {
    const cooling = zone.water != null && e.plan.trial?.stations.some(station => station.safe && station.x === zone.x);
    bossZones.push({
      ...zone, dir, id: move.id, rift: e.kind === 4, dmg: e.kind === 4 ? 19 : 14,
      timer: -zone.delay, hit: false, struck: false, visualOnly: Boolean(e.plan.trial), cooling,
    });
  }
  if (e.plan.trial) beginSciencePulse(e);
  if (move.dash) {
    e.rush = { start, end, elapsed: 0, duration: .65, hit: false, id: move.id };
    playEffect("bossRush");
  }
  if (!quietCombat() && move.dash) shake = Math.max(shake, e.kind === 4 ? 6 : 4);
}

function stepBoss(e, dt) {
  e.wardBreak = Math.max(0, (e.wardBreak || 0) - dt);
  if (e.wardCast) return;
  launchBossBolts(e, dt);
  if (e.rush) {
    const rush = e.rush, before = e.x;
    rush.elapsed += dt;
    const t = Math.min(1, rush.elapsed / rush.duration);
    e.x = rush.start + (rush.end - rush.start) * (t * t * (3 - 2 * t));
    const reach = bossStats[e.kind].half * .56;
    if (!rush.hit && player.y > GROUND - 39 &&
        player.x > Math.min(before, e.x) - reach && player.x < Math.max(before, e.x) + reach) {
      rush.hit = true;
      hurt(e.kind === 4 ? 22 : 17);
    }
    if (t === 1) { e.rush = null; e.time = 1.13; }
    return;
  }
  if (e.warn > 0) {
    e.warn = Math.max(0, e.warn - dt);
    if (!e.warn) {
      releaseBossMove(e);
      const recovery = e.phase === 2 ? (e.kind === 4 ? 1.30 : 1.55) : 2.05;
      const lastStrike = e.plan.strikes.reduce((last, zone) => Math.max(last, zone.delay + zone.linger), 0);
      const trial = e.plan.trial;
      const readout = trial ? trial.delay + sciencePulseLength + 1.45 : 0;
      e.time = Math.max(recovery, lastStrike + .28, readout);
    }
    return;
  }
  const dist = player.x - e.x;
  const reach = bossStats[e.kind].half;
  e.dir = Math.sign(dist) || e.dir;
  if (Math.abs(dist) > reach + 20 && e.slow <= 0)
    e.x = clamp(e.x + e.dir * (e.kind === 4 ? 42 : 27) * dt, reach, worldWidth - reach);
  if ((e.time -= dt) <= 0) {
    if (modal === "ward" || wardPrimed(e)) return;
    e.plan = planBossMove(e);
    e.dir = e.plan.dir;
    e.warn = e.plan.move.lead;
    playEffect(e.kind === 4 ? "bossWarningRoof" : "bossWarning");
  }
}

function stepBossZones(dt) {
  for (let i = bossZones.length - 1; i >= 0; i--) {
    const zone = bossZones[i];
    zone.timer += dt;
    if (zone.trial) {
      stepSciencePulse(zone);
      if (zone.timer >= zone.linger) bossZones.splice(i, 1);
      if (modal && modal !== "ward") return;
      continue;
    }
    if (zone.timer >= zone.linger) { bossZones.splice(i, 1); continue; }
    if (zone.timer < 0 || zone.field) continue;
    if (!zone.struck) {
      zone.struck = true;
      const strength = clamp(1.12 - Math.abs(zone.x - player.x) / 570, .38, 1);
      playEffect(zone.rift ? "impactRoof" : bossImpactSounds[zone.id], strength);
      if (!quietCombat() && zone.height > 40) shake = Math.max(shake, zone.rift || zone.collapse ? 7 : 4);
    }
    const altitude = GROUND - player.y;
    const center = zoneCenterAtHeight(zone, altitude);
    if (!zone.visualOnly && !zone.hit && !player.inv && Math.abs(player.x - center) < zone.radius && altitude < zone.height) {
      zone.hit = true;
      hurt(zone.dmg);
      if (modal && modal !== "ward") return;
    }
  }
}

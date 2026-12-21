"use strict";

// Attack previews and collisions use the same locked target, even when the
// player changes direction after the windup starts.
const hallMonsters = [
  { sprite: "hall-orb", name: "용수철 구슬", cue: "구슬 낙하", height: 39, half: 23, range: 92, speed: 38, lead: .67,
    aim(e, plan, target) {
      const flight = .64, gravity = 460;
      const x = e.x + e.dir * 16, y = GROUND - 26;
      plan.shot = {x, y, flight, gravity, landingX:target, life:flight + .08, rx:16, ry:8,
        vx:(target - x) / flight, vy:(GROUND - y) / flight - gravity * flight / 2};
    } },
  { sprite: "hall-flask", name: "발포 플라스크", cue: "기체 발생", height: 46, half: 20, range: 72, speed: 28, lead: .69,
    aim(_e, plan, target) {
      plan.zone = {x:target, radius:19, height:57, foam:true, delay:0, linger:.47};
    } },
  { sprite: "hall-sprout", name: "빛바라기 씨앗", cue: "빛을 향한 줄기", height: 47, half: 21, range: 66, speed: 33, lead: .74,
    aim(e, plan, target) {
      const x = clamp(target - e.dir * 13, 25, worldWidth - 25);
      const lampX = clamp(target + e.dir * 49, 22, worldWidth - 22);
      const bend = Math.sign(lampX - x) * Math.min(Math.abs(lampX - x), 35);
      plan.lamp = {x:lampX, y:GROUND - 101, dir:e.dir};
      plan.zone = {x, radius:18, height:70, bend, lit:true, delay:0, linger:.48};
    } },
  { sprite: "hall-strata", name: "지층 돌게", cue: "바닥을 타는 진동", height: 37, half: 26, range: 102, speed: 32, lead: .70,
    aim(e, plan) {
      plan.shot = {x:e.x + e.dir * 24, y:GROUND - 16, vx:e.dir * 170, vy:0, life:.76, rx:15, ry:12, wave:"P", hall:true};
    } },
];
for (const {sprite, height} of hallMonsters)
  actorSheets[sprite] = {cell:64, baseline:57, standingHeight:height, frames:12};

function stepHallFoe(e, dt) {
  const profile = hallMonsters[e.kind];
  if (e.warn > 0) {
    e.warn = Math.max(0, e.warn - dt);
    if (!e.warn) {
      const {shot, zone} = e.plan;
      e.action = .38;
      e.time = 1.6;
      if (shot) pushBossShot(e, e.kind, {...shot, dmg:5});
      if (zone) queueThreatZone({...zone, lamp:e.plan.lamp}, e.dir, e.kind, 5, false);
    }
    return;
  }
  if (e.action > 0) return;
  e.time -= dt;
  const dx = player.x - e.x;
  const inTerritory = Math.abs(player.x - e.home) < (e.chasing ? 245 : 215);
  e.chasing = inTerritory && Math.abs(dx) < (e.chasing ? 210 : 175);
  if (e.chasing && Math.abs(dx) < profile.range && player.y > GROUND - 48 && e.time <= 0) {
    e.dir = Math.sign(dx) || e.dir;
    e.warn = profile.lead;
    e.plan = {};
    profile.aim(e, e.plan, clamp(player.x, 22, worldWidth - 22));
    return;
  }
  const patrolX = e.home + Math.sin(clock * .9 + e.home) * 36;
  const travel = e.chasing ? Math.sign(dx) * Math.max(0, Math.abs(dx) - 32) : patrolX - e.x;
  if (Math.abs(travel) > 1 && e.slow <= 0) {
    e.dir = Math.sign(travel);
    e.x += e.dir * Math.min(Math.abs(travel), (e.chasing ? profile.speed : profile.speed * .69) * dt);
  }
}

function drawHallWarning(e) {
  const {shot, zone, lamp} = e.plan;
  if (lamp) drawGrowthLamp(lamp);
  if (zone) {
    drawBossZone({...zone, id:e.kind}, true, 1 - e.warn / hallMonsters[e.kind].lead);
  } else if (shot.gravity) {
    drawProjectileCourse(shot);
  } else {
    warningLane(shot.x - cam, shot.x + shot.vx * shot.life - cam, shot.y, "amber", shot.ry);
  }
}

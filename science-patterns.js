"use strict";

function projectilePoint(shot, time) {
  return {
    x: shot.x + shot.vx * time,
    y: shot.y + shot.vy * time + .5 * shot.gravity * time ** 2,
  };
}

function zoneCenterAtHeight(zone, altitude) {
  return zone.x + (zone.bend ?? 0) * clamp(altitude / zone.height, 0, 1);
}

function moonMirror(x, angle) {
  const slope = 1 / Math.tan(angle * Math.PI / 180);
  const span = Math.min(144, 150 / slope);
  return {x, y:GROUND - 18, span, slope, speed:340 / Math.hypot(1, slope)};
}

function planStandardAttack(plan, boss) {
  const {move, dir} = plan;
  switch (move.rule) {
    case "projectile": {
      const x = boss.x + dir * boss.half * .67, y = GROUND - 78;
      const center = clamp(player.x, move.spread ? 98 : 34, worldWidth - (move.spread ? 98 : 34));
      const landings = move.spread ? [center - 62, center + 62] : [center];
      const gravity = 345;
      plan.projectiles = landings.map((target, i) => {
        // Identical vertical launch speeds give equal flight times in the standard double throw.
        const flight = move.staggered ? (i === (dir < 0 ? 0 : 1) ? 1.32 : .73) : move.spread ? 1.16 : .93;
        return {x, y, vx:(target - x) / flight, vy:(GROUND - y) / flight - .5 * gravity * flight,
          gravity, flight, landingX:target, life:flight + .1, rx:24, ry:14};
      });
      break;
    }
    case "gravity": {
      const x = clamp(player.x + 34 * dir, 130, worldWidth - 130);
      plan.strikes = [
        {...patch(0, 122, 84, 0, .96), x, field:true},
        {...patch(0, 52, 126, .96, .38), x, collapse:true},
      ];
      break;
    }
    case "temperature": {
      if (move.pair) {
        const x = clamp(player.x, 126, worldWidth - 126);
        plan.strikes = [
          {...patch(0, 33, 91, 0, .46), x:x-89, warm:true, marker:"고온 · 먼저"},
          {...patch(0, 33, 91, 0, .46), x:x+89, warm:true, marker:"고온 · 먼저"},
          {...patch(0, 34, 91, .72, .43), x, warm:false, marker:"저온 · 나중"},
        ];
        break;
      }
      const center = clamp(player.x, 45, worldWidth - 45);
      const other = center + ((dir > 0 ? worldWidth - center : center) < 174 ? -dir : dir) * 124;
      plan.strikes = [center, other].map((x, i) => {
        const warm = i === Number(Boolean(move.swap));
        return {
          ...patch(0, 35, 91, warm ? 0 : .71, .50),
          x, warm,
          marker:warm ? "고온 · 먼저" : "저온 · 나중",
        };
      });
      break;
    }
    case "concentration": {
      const x = clamp(player.x, 108, worldWidth - 108);
      plan.strikes = [
        {...patch(0, 36, 91, .10, .48), x:x-58*dir, foam:true, concentrated:true, marker:"고농도 · 먼저"},
        {...patch(0, 36, 91, .77, .48), x:x+58*dir, foam:true, concentrated:false, marker:"저농도 · 나중"},
      ];
      break;
    }
    case "phototropism": {
      const x = clamp(player.x, 116, worldWidth - 116);
      if (move.twin) {
        plan.lamp = {x, y:GROUND-161, dir:0};
        plan.strikes = [-1,1].map(side =>
          ({...patch(0, 25, 133, 0, .64), x:x+56*side, bend:-49*side, lit:true}));
        break;
      }
      const lightDir = move.swap ? -dir : dir;
      plan.lamp = {x:x + lightDir * 94, y:GROUND - 161, dir:lightDir};
      plan.strikes = [{...patch(0, 29, 133, 0, .68), x, bend:lightDir * 65, lit:true}];
      break;
    }
    case "seismicTravel": {
      const roomAhead = dir > 0 ? worldWidth - boss.x : boss.x;
      if (roomAhead < boss.half * .58 + (move.deep ? 166 : 96) + 124) plan.dir = -dir;
      const aim = plan.dir, x = boss.x + aim * boss.half * .58;
      const stopX = x + aim * (move.deep ? 166 : 96);
      const far = aim > 0 ? worldWidth - x : x;
      plan.liquidX = stopX;
      plan.liquidEnd = stopX + aim * 104;
      plan.reflected = move.reflected;
      plan.projectiles = [
        {x, y:GROUND - 20, vx:aim * 320, vy:0, rx:20, ry:15, life:(far + 20) / 320, wave:"P"},
        {x, y:GROUND - 17, vx:aim * 173, vy:0, rx:22, ry:17,
          life:move.reflected ? 2 * Math.abs(stopX-x) / 173 : 1.1, wave:"S", stopX, incident:aim, reflect:move.reflected},
      ];
      break;
    }
    case "reflection":
      plan.mirror = {...moonMirror(clamp(player.x, 164, worldWidth - 164), move.angle), angle:move.angle};
      break;
  }
}

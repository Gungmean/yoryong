"use strict";

const campusMaterials = new Image();
campusMaterials.src = "assets/world/pixelcore-campus.webp";

// Albedo and emissive fixtures are shared by the Canvas and Three.js views.
const fieldMoods = {
  gate:       {shade:"#283044", fill:.12, light:"#ffdaaa", floor:0, finish:.18, metal:0, gloss:.07},
  hall:       {shade:"#343448", fill:.15, light:"#ffd28d", floor:1, finish:.22, metal:0, gloss:.15},
  classroom:  {shade:"#292e49", fill:.16, light:"#ffe4ae", floor:1, finish:.19, metal:0, gloss:.13},
  physics:    {shade:"#283a57", fill:.22, light:"#98e5ff", floor:2, finish:.22, metal:1, gloss:.16},
  chem:       {shade:"#432d52", fill:.22, light:"#ffc0ed", floor:2, finish:.22, metal:2, gloss:.18},
  bio:        {shade:"#29453e", fill:.20, light:"#d4ed9d", floor:1, finish:.18, metal:3, gloss:.14},
  earth:      {shade:"#463245", fill:.21, light:"#ffbc84", floor:2, finish:.21, metal:4, gloss:.15},
  "roof-night":{shade:"#29243e",fill:.12, light:"#cca9ff", floor:3, finish:.20, metal:5, gloss:.17},
  "roof-day":  {shade:"#3d374e",fill:.07, light:"#ffd795", floor:0, finish:.13, metal:0, gloss:.12},
};
let fieldMood = fieldMoods.gate;
const schoolLamps = new Map(), lightStamps = new Map();
let fieldEmitters = [];

function fieldMoodName() {
  if (scene.type === "floor") return "hall";
  if (scene.type === "arena" || scene.type === "roof") return furnishingTheme();
  return scene.type;
}

function fieldLightingSources() {
  const type = fieldMoodName();
  const key = [type,scene.floor,scene.room].join("/");
  const prior = schoolLamps.get(key);
  if (prior) return prior;
  const floor = scene.type === "floor";
  const lamps = floor
    ? [
      ...hallwaySections().filter(tile => !tile.door && tile.asset !== "stairhall" && tile.w >= 57 && tile.u >= .31 && tile.u <= .43)
        .map(tile => ({x:tile.x+tile.w*.47,y:124,size:Math.min(110,tile.w*.72),sun:true})),
      ...hallBays[scene.floor].filter(bay=>bay.type==="stair").map(bay=>({x:bay.x,y:155,size:88})),
    ]
    : ({
      gate: [{x:181,y:246,size:72},{x:548,y:255,size:62},{x:650,y:158,size:122,sun:true},{x:746,y:249,size:74}],
      classroom: [{x:160,y:129,size:115,sun:true},{x:405,y:137,size:84,sun:true},{x:858,y:139,size:112,sun:true}],
      physics: [{x:481,y:181,size:144},{x:801,y:212,size:86}],
      chem: [{x:481,y:183,size:147},{x:818,y:221,size:97}],
      bio: [{x:238,y:123,size:107,sun:true},{x:538,y:182,size:127}],
      earth: [{x:481,y:182,size:146},{x:829,y:217,size:96}],
      "roof-night": [{x:188,y:252,size:113,beacon:true},{x:532,y:214,size:184},{x:864,y:250,size:118,beacon:true}],
      "roof-day": [{x:255,y:147,size:153,sun:true},{x:813,y:175,size:196,sun:true}],
    })[type] || [];
  schoolLamps.set(key, lamps);
  return lamps;
}

function drawLabDisplay() {
  if (!campusMaterials.naturalWidth) return;
  const id=scene.subject, x=498-cam, y=112;
  if (x < -110 || x > W+110) return;
  g.drawImage(campusMaterials,id%2*192,264+Math.floor(id/2)*64,190,64,
    snapX(x-105),y,210,81);
  const time=sceneryPaused || quietCombat() ? 0 : sceneryTime;
  chalkExperiment(x-15,y+38,time,id);
}

function lightingStamp(color) {
  let node = lightStamps.get(color);
  if (node) return node;
  node = document.createElement("canvas");
  node.width = node.height = 48;
  const ctx = node.getContext("2d");
  const colorFalloff = ctx.createRadialGradient(24,24,0,24,24,24);
  colorFalloff.addColorStop(0,color);
  colorFalloff.addColorStop(.27,color+"d0");
  colorFalloff.addColorStop(.62,color+"53");
  colorFalloff.addColorStop(1,color+"00");
  ctx.fillStyle = colorFalloff;
  ctx.fillRect(0,0,48,48);
  lightStamps.set(color,node);
  return node;
}

function paintLight(color, x, y, width, height, alpha) {
  if (x + width/2 < 0 || x - width/2 > W || alpha <= 0) return;
  g.globalAlpha = alpha;
  g.drawImage(lightingStamp(color),snapX(x-width/2),snapY(y-height/2),Math.round(width),Math.round(height));
  g.globalAlpha = 1;
}

function drawCampusMetal(variant, kind, x, y, w, h) {
  if (!campusMaterials.naturalWidth) return false;
  g.drawImage(campusMaterials,variant*64,kind === "plate" ? 192 : 228,64,36,
    snapX(x-w/2),snapY(y),Math.round(w),Math.round(h));
  return true;
}

function drawFieldFloor() {
  if (!campusMaterials.naturalWidth) return;
  const span=192, y=scene.type==="gate" ? 295 : scene.type==="roof" ? 288 : 278;
  g.save();
  // Age and varnish live beneath the reflected lights; alternate the same
  // strip so its world edges meet without a scrolling repeat seam.
  g.globalAlpha = fieldMood.finish;
  for (let step=Math.floor(cam/span);step*span<cam+W;step++) {
    const x = snapX(step*span-cam);
    if (step%2) {
      g.save();
      g.translate(x+span,0);
      g.scale(-1,1);
      g.drawImage(campusMaterials,0,fieldMood.floor*48,192,48,0,y,span,H-y);
      g.restore();
    } else g.drawImage(campusMaterials,0,fieldMood.floor*48,192,48,x,y,span,H-y);
  }
  g.restore();
}

function lightFromWindow(light, x, color) {
  const {size,y}=light, floor=GROUND+9, width=size*.34, bias=scene.type==="roof" ? -64 : 53;
  g.globalAlpha=.077;
  path([[x-width,y-11],[x+width,y-11],[x+bias+width*1.31,floor],[x+bias-width*1.31,floor]],color);
  g.globalAlpha=.09;
  path([[x-width*.65,y-5],[x+width*.27,y+5],[x+bias+width*.52,floor],[x+bias-width*.91,floor]],color);
  g.globalAlpha=1;
  paintLight(color,x+bias,floor-3,size*2.22,34,.32);
}

function drawCampusLight(cast) {
  const name=fieldMoodName();
  fieldMood=fieldMoods[name] || fieldMoods.gate;
  const stage=$("stage");
  if (stage.dataset.fieldTone!==name) stage.dataset.fieldTone=name;
  g.globalAlpha=fieldMood.fill;
  r(-12,0,W+24,H,fieldMood.shade);
  g.globalAlpha=1;
  drawFieldFloor();
  if (scene.type==="arena") drawLabDisplay();
  fieldEmitters = [];
  const noMotion = sceneryPaused || quietCombat();
  if (scene.type==="gate" && !noMotion)
    for (const [x,phase] of [[170,.17],[844,.61]])
      spellClip("fieldPetals",(sceneryTime*.10+phase)%1,x-cam,294,.91,.58);
  for (const lamp of fieldLightingSources()) {
    const x=lamp.x-cam;
    if (x < -220 || x > W+220) continue;
    const color=fieldMood.light;
    if (lamp.sun) lightFromWindow(lamp,x,color);
    else {
      if (lamp.beacon) drawCampusMetal(fieldMood.metal,"beacon",x,lamp.y-17,47,28);
      paintLight(color,x,lamp.y,lamp.size*2.5,lamp.size*1.49,.32);
      paintLight(color,x+12,GROUND+3,lamp.size*2.1,32,.26);
    }
    fieldEmitters.push({x:lamp.x+(lamp.sun ? 38 : 0),y:lamp.sun ? 278 : lamp.y+44,color,radius:lamp.size*1.12,strength:.35});
    if (!noMotion && lamp.sun)
      for (let i=0;i<7;i++) {
        const t=(sceneryTime*.14+i*.23+lamp.x*.001)%1;
        const px=x+(i*31)%66-34+t*43, py=lamp.y+14+(1-t)*135;
        g.globalAlpha=Math.sin(t*Math.PI)*.43;
        r(px,py,i%4 ? 2 : 3,2,color);
      }
    g.globalAlpha=1;
  }
  if (quietCombat()) return;
  const accents = [];
  if (cast) {
    const lit = cast.elapsed >= cast.launch ? wardEffectPose(cast) : wardActorPose(cast);
    const age = cast.elapsed - cast.stage.impact;
    const surge = age >= 0 ? Math.max(.2,1-age) : .64;
    accents.push({x:lit.x,y:lit.y-(cast.elapsed<cast.launch ? 38 : 0),color:wardColors[cast.id],radius:198,strength:surge});
  } else {
    for (const e of foes) if (e.boss && e.warn>0) {
      accents.push({x:e.x,y:e.y-e.height*.53,color:bossSpriteColors[e.kind],radius:102,
        strength:.32+bossWarningProgress(e)*.26});
    }
    for (const zone of bossZones) if (zone.timer>=0 && Number.isFinite(zone.x)) {
      accents.push({x:zone.x,y:GROUND-zone.height*.40,color:bossSpriteColors[zone.rift ? 4 : zone.id],
        radius:zone.radius+41,strength:.43});
    }
    for (const fx of effects) if (["impact","wave","enemyImpact","bossRelease"].includes(fx.type)) {
      const hostile=fx.type==="enemyImpact"||fx.type==="bossRelease";
      accents.push({x:fx.x,y:fx.y-(fx.type==="bossRelease" ? 48 : 0),
        color:hostile ? bossSpriteColors[fx.rift ? 4 : fx.id] : (spellLight[fx.id] || "#ffe39b"),
        radius:fx.type==="wave"||fx.type==="bossRelease" ? 157 : 97,strength:Math.min(1,fx.life/fx.max)*.79});
    }
    for (const shot of shots) accents.push({x:shot.x,y:shot.y,
      color:shot.team ? bossSpriteColors[shot.rift ? 4 : shot.id] : spellLight[shot.id],
      radius:shot.rift ? 68 : 49,strength:.41});
  }
  for (const light of accents.filter(a=>a.color&&a.x+a.radius>=cam&&a.x-a.radius<=cam+W).slice(0,12)) {
    const {x,y,color,radius,strength}=light, ground=clamp(1-(GROUND-y)/202,0,1);
    paintLight(color,x-cam,y,radius*2.22,radius*1.80,.27*strength);
    if (ground>.10) paintLight(color,x-cam,GROUND+3,radius*2.66,33,ground*.52*strength);
    fieldEmitters.push(light);
  }
}

function actorLightLevel(x,y) {
  let level=0;
  for (const light of fieldEmitters) {
    const distance=Math.hypot((x-light.x)/light.radius,(y-light.y)/light.radius);
    level=Math.max(level,Math.max(0,1-distance)*light.strength);
  }
  return level;
}

function drawFieldActor(id,frame,x,y,height,flip) {
  const previous=g.filter;
  if (previous==="none") {
    const step=Math.round(actorLightLevel(x+cam,y-height*.54)*6);
    if (step>0) g.filter="brightness("+ (1+step*.054).toFixed(3) +")";
  }
  drawActor(id,frame,x,y,height,flip);
  if (g.filter!==previous) g.filter=previous;
}

function reflectFieldActor(id,frame,x,y,height,flip) {
  const baseline = GROUND, airborne = 1-clamp((baseline-y)/65,0,1);
  if (airborne<=0 || y>baseline || x < -170 || x > W+170) return;
  g.save();
  g.globalAlpha *= fieldMood.gloss * airborne;
  g.translate(0,baseline+2);
  g.scale(1,-.24);
  drawActor(id,frame,x,0,height,flip);
  g.restore();
}

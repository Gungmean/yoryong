// node art/bake_hall_monsters.mjs <pixelcore skill directory>
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

if (!process.argv[2]) throw Error("Pass the Pixelcore skill directory.");
const root = resolve(process.argv[2]);
const load = file => import(pathToFileURL(join(root, "assets/engine", file)).href);
const cell = 64, bottom = 57;
const { setFrame } = await load("core/scale.js");
setFrame(cell,cell);
const { PixelBuf, OCC_CAST } = await load("gfx/pixelbuf.js");
const { keyLight } = await load("gfx/lightenv.js");
const { shadeBuffer } = await load("gfx/shade.js");
const { bakeOcclusion } = await load("paint/rimbake.js");
const { shapeEllipse, shapePoly, formBevel, formRound, paintSurface } = await load("paint/surface.js");

const ramps = {
  outline: [0x263141, 0x344055],
  iris: [0x7ad4df, 0xa8edee, 0xeaffed],
  metal: [0x2a465a, 0x5c7c96, 0x98bed1, 0xc8e6ec],
  brass: [0x654540, 0xb17b44, 0xe0a95e, 0xffd496],
  glass: [0x37445e, 0x7595af, 0xbae4e0, 0xe4fff1],
  violet: [0x513650, 0xa95179, 0xdd78ac, 0xffafd6],
  cork: [0x64454a, 0xa46c57, 0xd99669, 0xf2c288],
  leaf: [0x30504c, 0x548047, 0x8bb85a, 0xccdf7a],
  seed: [0x594340, 0x986547, 0xd49b59, 0xedcd82],
  shale: [0x51434b, 0x867480, 0xaa9d9d, 0xd5c3b1],
  clay: [0x714645, 0xaa6653, 0xda9a6d, 0xf5be84],
};
const warm = keyLight({azimuth:140, elevation:54, intensity:.78, color:[1,.90,.76]});
const lighting = {...warm, ambient:{near:[.34,.38,.48],far:[.38,.40,.44]}, litClamp:.92};

function painter(buffer, {shift, lift, fold}) {
  let z = .69;
  const yAt = y => Math.round(bottom - (bottom - y) * fold);
  const paint = (shape, key, body, curve, emis = 0) => {
    const form = curve ? formRound({box:[shape.x,shape.y,shape.w,shape.h], depth:3}) : formBevel(shape,{width:2,tilt:.48});
    z -= .005;
    paintSurface(buffer, shape, form, {
      ramp:ramps[key], body, emis, occ:OCC_CAST, light:{receive:.86,gloss:key === "metal" || key === "glass" ? .55 : .13},
    }, {z});
  };
  return {
    poly(points, key, body = 1, anchored = false, emis = 0) {
      paint(shapePoly(points.map(([x,y]) => [x + (anchored ? 0 : shift), yAt(y + (anchored ? 0 : lift))])),
        key, body, false, emis);
    },
    oval(x, y, rx, ry, key, body = 1, emis = 0) {
      paint(shapeEllipse(x + shift, yAt(y + lift), rx, Math.max(1,Math.round(ry*fold))),key,body,true,emis);
    },
  };
}

function orb(p, pose) {
  const springTop = 40 + pose.lift;
  p.poly([[26,springTop],[35,springTop],[28,47],[37,48],[30,52],[37,53],[37,56],[23,56],[21,53],[30,49],[22,47]], "outline",1,true);
  p.poly([[28,springTop],[33,springTop],[25,47],[33,48],[27,52],[35,54],[24,54],[22,52],[29,49],[24,47]], "brass",2,true);
  p.poly([[20,53],[42,53],[44,57],[17,57]], "metal",1,true);
  p.oval(32,34,19,16,"outline");
  p.oval(32,33,17,15,"metal",1);
  p.poly([[30,20],[40,23],[46,29],[47,38],[41,44],[32,47],[35,43],[42,39],[42,31],[37,25]],"brass",2);
  p.poly([[17,30],[21,25],[29,23],[30,27],[23,29],[20,32]],"metal",3);
  p.poly([[16,34],[20,29],[30,30],[32,34],[29,40],[19,40]],"outline",0);
  p.oval(23,35,4,pose.hurt?2:4,"iris",1,112 + pose.power * 17);
  p.oval(37,26,2,2,"glass",2,32);
  p.oval(44,34,2,2,"glass",2);
  p.oval(38,43,2,2,"glass",2);
}

function flask(p, pose) {
  const ankle = 48 + Math.min(0,pose.lift);
  p.poly([[18 + pose.foot,ankle],[26,ankle],[27,55],[25 + pose.foot,57],[13 + pose.foot,57],[12 + pose.foot,54]],"outline",0,true);
  p.poly([[37 - pose.foot,ankle],[44,ankle],[51 - pose.foot,55],[49 - pose.foot,57],[37 - pose.foot,57]],"outline",0,true);
  p.poly([[17 + pose.foot,53],[23,52],[25 + pose.foot,55],[15 + pose.foot,55]],"cork",2,true);
  p.poly([[40,52],[45,52],[48 - pose.foot,55],[39 - pose.foot,55]],"cork",2,true);
  p.poly([[23,12],[39,12],[41,17],[38,20],[38,30],[49,46],[49,50],[44,53],[17,53],[13,50],[13,46],[23,30],[24,19],[21,16]],"outline");
  p.poly([[24,15],[38,15],[36,20],[36,31],[46,47],[45,50],[17,50],[16,47],[26,30],[26,20]],"glass",1);
  const surface = 34 - pose.power * 2;
  p.poly([[24,surface+3],[30,surface-1],[39,surface+2],[45,47],[41,50],[20,50],[17,47]],"violet",1);
  p.poly([[21,surface+6],[25,surface+2],[30,surface-1],[39,surface+2],[41,surface+4],[32,surface+3],[26,surface+4]],"violet",3);
  p.poly([[27,16],[35,16],[37,21],[25,21]],"cork",2);
  p.poly([[24,28],[28,26],[29,29],[25,36],[20,42],[19,40]],"glass",3);
  p.oval(27,43,2,2,"outline",0);
  p.oval(35,44,2,2,"outline",0);
  p.oval(35,27 - pose.power,3,3,"glass",2,48);
  p.oval(43,38 - pose.power,2,2,"violet",3,62);
  p.oval(30,10 - pose.power * 2,2 + Math.min(pose.power,1),2,"glass",2,56);
  if (pose.power >= 2) p.oval(39,8-pose.power,3,3,"violet",2,76);
}

function sprout(p, pose) {
  const swing = Math.max(-6, Math.min(6, 2 * pose.foot - 3 * pose.power));
  p.poly([[19+pose.foot,45],[35,46],[33,53],[22+pose.foot,57],[14+pose.foot,57],[15+pose.foot,53]],"outline",1,true);
  p.poly([[33,47],[44-pose.foot,48],[49-pose.foot,53],[49-pose.foot,57],[39-pose.foot,57],[34,53]],"outline",1,true);
  p.poly([[17+pose.foot,53],[22+pose.foot,51],[28,53],[24,55],[17+pose.foot,55]],"seed",1,true);
  p.poly([[38,52],[44-pose.foot,52],[47-pose.foot,55],[41-pose.foot,55]],"seed",1,true);
  p.poly([[27,40],[31,30],[30+swing,22],[28+swing,17],[31+swing,14],[36+swing,22],[37,29],[34,42]],"leaf",1);
  p.poly([[34+swing,19],[38+swing,12],[46+swing,8],[55+swing,9],[51+swing,17],[45+swing,24],[36+swing,26]],"outline");
  p.poly([[35+swing,22],[40+swing,13],[52+swing,10],[49+swing,17],[42+swing,23]],"leaf",2);
  p.poly([[28+swing,23],[19+swing,24],[14+swing,18],[11+swing,11],[18+swing,11],[26+swing,15],[31+swing,20]],"outline");
  p.poly([[27+swing,22],[19+swing,22],[15+swing,17],[13+swing,13],[18+swing,14],[24+swing,17]],"leaf",2);
  p.poly([[15+swing,15],[26+swing,20],[28+swing,21],[24+swing,20],[16+swing,17]],"leaf",3);
  p.oval(32,43,19,12,"outline",1);
  p.oval(31,42,17,10,"seed",2);
  p.poly([[28,32],[34,34],[38,38],[39,44],[36,50],[32,52],[34,46],[33,40],[29,36]],"seed",0);
  p.poly([[18,42],[23,37],[28,37],[28,40],[23,43],[24,48],[19,47]],"leaf",2);
  p.oval(24,43,2,pose.hurt?1:2,"outline",0);
  p.oval(31,44,2,pose.hurt?1:2,"outline",0);
}

function strata(p, pose) {
  p.poly([[10+pose.foot,46],[22,43],[24,48],[16+pose.foot,55],[7+pose.foot,57],[8+pose.foot,52]],"outline",0,true);
  p.poly([[42,43],[52-pose.foot,47],[59-pose.foot,55],[51-pose.foot,57],[42,51]],"outline",0,true);
  p.poly([[19-pose.foot,48],[27,48],[25-pose.foot,56],[15-pose.foot,57]],"clay",0,true);
  p.poly([[38,49],[43,48],[50+pose.foot,56],[43+pose.foot,57]],"clay",0,true);
  const pinch = pose.power;
  p.poly([[14,40],[12,33-pinch],[7,34-pinch],[5,39-pinch],[9,41-pinch],[6,43],[8,47],[14,47],[19,44]],"outline",0);
  p.poly([[7,37-pinch],[11,35-pinch],[14,38-pinch],[13,43],[10,45],[8,44],[11,41]],"clay",2);
  p.poly([[9,44],[12,32],[19,25],[29,24],[35,22],[42,25],[50,25],[56,31],[57,42],[52,49],[43,52],[21,51],[12,49]],"outline",0);
  p.poly([[13,42],[16,33],[21,27],[29,27],[35,24],[43,27],[50,27],[54,32],[53,42],[50,46],[42,49],[22,49]],"shale",2);
  p.poly([[14,38],[20,33],[29,35],[39,31],[54,34],[54,38],[40,36],[29,39],[19,37],[13,42]],"clay",2);
  p.poly([[13,43],[21,40],[30,43],[39,39],[53,40],[51,45],[40,44],[31,47],[23,44],[17,47]],"clay",1);
  p.poly([[30,25],[34,19],[40,23],[41,29],[35,33],[30,30]],"brass",2);
  p.poly([[21,39],[23,37],[31,38],[33,42],[31,47],[22,47],[19,44]],"outline",0);
  p.oval(24,42,2,pose.hurt?1:2,"brass",3,78 + pinch * 15);
  p.oval(30,43,2,pose.hurt?1:2,"brass",2,76);
}

// Two idle poses, two stride extremes, windup, release, hit and four
// diminishing held poses. The root stays on the same pixel row.
const poses = [
  [0,0,0,1], [0,-1,0,1], [-2,-2,0,1], [2,-3,0,1],
  [0,2,1,1], [0,4,2,1], [-3,-5,3,1], [-1,-2,1,1],
  [2,2,0,.89], [1,4,0,.69], [0,1,0,.53], [0,2,0,.32],
].map(([foot,lift,power,fold], i) => ({foot,lift,power,fold,shift:foot,hurt:i>=8}));

for (const [name, draw] of Object.entries({orb,flask,sprout,strata})) {
  const width = 4*cell, height = 3*cell;
  const atlas = new Uint8Array(width*height*4);
  for (const [frame, pose] of poses.entries()) {
    const buffer = new PixelBuf(cell,cell);
    draw(painter(buffer,pose),pose);
    bakeOcclusion(buffer,{reach:3,contact:.43,crevice:.38});
    const shaded = shadeBuffer(buffer,lighting).data;
    const left = frame%4*cell, top = Math.floor(frame/4)*cell;
    for (let y=0; y<cell; y++) for (let x=0; x<cell; x++) {
      const source = (y*cell+x)*4;
      if (buffer.aux[source] === 0) continue;
      atlas.set(shaded.subarray(source,source+4),((top+y)*width+left+x)*4);
    }
  }
  const target = fileURLToPath(new URL("../assets/actors/hall-"+name+".png",import.meta.url));
  execFileSync("python",["-c","from PIL import Image; import sys; Image.frombytes('RGBA',(int(sys.argv[2]),int(sys.argv[3])),sys.stdin.buffer.read()).save(sys.argv[1], optimize=True)",target,String(width),String(height)],{input:atlas});
  console.log(name, poses.length, "poses");
}

// node art/bake_pixelcore_campus.mjs <pixelcore skill folder>
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

if (!process.argv[2]) throw Error("Pass the Pixelcore skill directory.");
const root = resolve(process.argv[2]);
const load = file => import(pathToFileURL(join(root, "assets/engine", file)).href);
const { PixelBuf, OCC_CAST } = await load("gfx/pixelbuf.js");
const { keyLight } = await load("gfx/lightenv.js");
const { shadeBuffer } = await load("gfx/shade.js");
const { setFrame } = await load("core/scale.js");
const { bakeOcclusion } = await load("paint/rimbake.js");
const {
  shapeRect, shapePoly, formBevel, formPlane, formFlat, patternOf, paintSurface,
} = await load("paint/surface.js");

const width = 384, height = 392, floorWidth = 192, floorHeight = 48;
const atlas = new Uint8Array(width * height * 4);
const materials = [
  { ramp:[0x4b6073,0x607183,0x7d8790,0x9b9d9b], pattern:"tiles", cell:[27,13], gloss:.24 },
  { ramp:[0x574342,0x805a48,0xa67752,0xc59c6c], pattern:"boards", cell:[53,8], gloss:.46 },
  { ramp:[0x3e4a5c,0x586873,0x768785,0x93a09a], pattern:"tiles", cell:[45,24], gloss:.61 },
  { ramp:[0x302740,0x48405b,0x685671,0x89758a], pattern:"tiles", cell:[35,17], gloss:.53 },
];
const lamps = [
  [0x47343f,0x745a52,0xb28a60,0xffd395],
  [0x26394f,0x43627b,0x6ca9b8,0xb1edff],
  [0x432d50,0x71517b,0xae78a2,0xffc4ed],
  [0x2f463a,0x4a7053,0x83a16d,0xdeebab],
  [0x49333a,0x825343,0xc08359,0xffc489],
  [0x343252,0x5b4a77,0x987db1,0xd6b0fc],
];

function bake(buffer, x, y, warm = true) {
  bakeOcclusion(buffer, {reach:4, contact:.66, crevice:.50});
  const key = keyLight({azimuth:32, elevation:57, intensity:.71,
    color:warm ? [1,.82,.63] : [.76,.90,1]});
  const drawn = shadeBuffer(buffer, {...key, ambient:{near:[.35,.39,.53],far:[.35,.42,.51]}, litClamp:.88});
  for (let row=0;row<buffer.h;row++) for(let col=0;col<buffer.w;col++){
    const src=(row*buffer.w+col)*4, dest=((row+y)*width+col+x)*4;
    if (buffer.aux[src]===0) continue;
    atlas.set(drawn.data.subarray(src,src+4),dest);
    if (y<192) atlas[dest+3]=Math.round(255*Math.min(1,row/11,(buffer.h-1-row)/7));
  }
}

for (const [i, material] of materials.entries()) {
  const pb = new PixelBuf(floorWidth, floorHeight);
  setFrame(pb.w,pb.h);
  const face = formPlane({origin:[0, floorHeight],pitch:66, horizon:-74, depth:4, span:floorHeight});
  paintSurface(pb, shapeRect(0,0,pb.w,pb.h), face, {
    ramp:material.ramp, body:2, pattern:patternOf(material.pattern,{cell:material.cell,seed:85+i,relief:.28}),
    light:{receive:.74,gloss:material.gloss},
  }, {z:.44});
  bake(pb,0,i*floorHeight,i===1);
}

for (const [i, ramp] of lamps.entries()) {
  const pb = new PixelBuf(64,36);
  setFrame(pb.w,pb.h);
  const frame = shapePoly([[4,7],[56,7],[61,11],[61,27],[56,31],[4,31],[1,26],[1,12]]);
  paintSurface(pb,frame,formBevel(frame,{width:3,tilt:.55}),{ramp,body:1,occ:OCC_CAST},{z:.45});
  const inset = shapeRect(6,11,52,16);
  paintSurface(pb,inset,formBevel(inset,{width:2}),{ramp,body:0,light:{gloss:.38}},{z:.441});
  paintSurface(pb,shapeRect(9,9,46,2),formFlat(),{ramp,body:3,emis:130},{z:.429});
  for (const pos of [10,49])
    paintSurface(pb,shapeRect(pos,23,5,2),formFlat(),{ramp,body:2,emis:44},{z:.429});
  bake(pb,i*64,192,i===0 || i===4);

  const beacon = new PixelBuf(64,36);
  setFrame(beacon.w,beacon.h);
  const housing = shapePoly([[23,3],[40,3],[46,9],[46,29],[51,32],[51,35],[13,35],[13,32],[18,29],[18,9]]);
  paintSurface(beacon,housing,formBevel(housing,{width:3}),{ramp,body:1,occ:OCC_CAST},{z:.45});
  const pane = shapePoly([[24,8],[39,8],[42,13],[40,21],[23,21],[21,13]]);
  paintSurface(beacon,pane,formBevel(pane,{width:2}),{ramp,body:3,emis:110},{z:.429});
  paintSurface(beacon,shapeRect(23,12,18,2),formFlat(),{ramp,body:1},{z:.421});
  bake(beacon,i*64,228,i===0||i===4);
}

for (let i=0;i<4;i++) {
  const ramp=lamps[i+1], pb=new PixelBuf(190,64);
  setFrame(pb.w,pb.h);
  const outer=shapePoly([[8,0],[182,0],[189,6],[189,57],[183,63],[7,63],[0,56],[0,7]]);
  const glass=shapeRect(9,7,143,47);
  const controls=shapeRect(157,8,24,46);
  paintSurface(pb,outer,formBevel(outer,{width:4}),{
    ramp,body:1,occ:OCC_CAST,pattern:patternOf("streaks",{along:"u",seed:45+i,cell:9}),
  },{z:.45});
  paintSurface(pb,glass,formBevel(glass,{width:2}),{
    ramp:[0x172532,ramp[0],ramp[1]],body:0,light:{gloss:.32},
  },{z:.44});
  paintSurface(pb,controls,formBevel(controls,{width:2}),{ramp,body:0},{z:.44});
  for (let x=15;x<152;x+=11)
    paintSurface(pb,shapeRect(x,12,1,36),formFlat(),{ramp:[0x30424f],body:0},{z:.435});
  for (let y=15;y<52;y+=9)
    paintSurface(pb,shapeRect(13,y,135,1),formFlat(),{ramp:[0x314350],body:0},{z:.435});
  for (const [n,level] of [[0,3],[1,2],[2,2],[3,3]]) {
    paintSurface(pb,shapeRect(162,15+n*8,14-(n%3)*3,2),formFlat(),
      {ramp,body:level,emis:level===3 ? 86 : 0},{z:.427});
  }
  paintSurface(pb,shapeRect(18,56,132,2),formFlat(),{ramp,body:2},{z:.43});
  bake(pb,i%2*192,264+Math.floor(i/2)*64,i===3);
}

const target=fileURLToPath(new URL("../assets/world/pixelcore-campus.webp",import.meta.url));
execFileSync("python",["-c","from PIL import Image; import sys; Image.frombytes('RGBA',(int(sys.argv[2]),int(sys.argv[3])),sys.stdin.buffer.read()).save(sys.argv[1], lossless=True)",target,String(width),String(height)],
  {input:atlas});
console.log("Pixelcore campus materials and lights baked", width, height);

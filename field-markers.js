"use strict";

const fieldMarkRows = {ember:0, water:1, leaf:2, violet:3, amber:4, paper:5, safe:6};
const fieldMarkCells = {rail:0, cap:1, dash:2, arrow:3, corner:4, liquid:5, plaque:6, lamp:7};
const subjectMarkTones = ["water", "violet", "leaf", "amber", "violet"];

function fieldMark(mark, tone, x, y, w, h, flip = false) {
  const art = assets.fieldMarkers, cell = 32;
  if (!art.naturalWidth || x + w < 0 || x - w > W) return;
  drawFieldCell(art, fieldMarkCells[mark] * cell, fieldMarkRows[tone] * cell,
    cell, cell, flip ? cell : 0, 16, x, y, w / cell, h / cell, flip);
}

function floorMark(left, right, y, tone, tile = "rail") {
  if (right <= 0 || left >= W || right <= left) return;
  // Clip the repeating inlay to the world-space collision bounds.
  g.save();
  g.beginPath();
  g.rect(snapX(left), y - 14, snapX(right) - snapX(left), 28);
  g.clip();
  const begin = Math.max(0, Math.floor((0 - left) / 32));
  for (let x = left + begin * 32; x < Math.min(W, right); x += 32)
    fieldMark(tile, tone, x, y, 32, 24);
  fieldMark("cap", tone, left, y, 20, 24);
  fieldMark("cap", tone, right - 20, y, 20, 24, true);
  g.restore();
}

function traceMarks(points, tone, {gap = 9, width = 7, height = 10} = {}) {
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1];
    const dx = points[i][0] - x, dy = points[i][1] - y;
    const distance = Math.hypot(dx, dy);
    if (!distance) continue;
    for (; carry < distance; carry += gap) {
      const t = carry / distance;
      fieldMark("dash", tone, x + dx * t - width / 2, y + dy * t, width, height);
    }
    carry -= distance;
  }
}

function zoneCorners(left, right, top, floor, bend, tone) {
  const x0 = left + bend, x1 = right + bend;
  fieldMark("corner", tone, x0, top + 8, 17, 22);
  fieldMark("corner", tone, x1 - 17, top + 8, 17, 22, true);
  g.save();
  g.globalAlpha *= .68;
  traceMarks([[x0 + 1, top + 15], [left + 1, floor - 5]], tone, {gap:11, width:5});
  traceMarks([[x1 - 1, top + 15], [right - 1, floor - 5]], tone, {gap:11, width:5});
  g.restore();
}

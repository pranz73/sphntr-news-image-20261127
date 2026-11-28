// main.ts — draws one image summing up the world news of Friday 27 November 2026.
// Plain `node main.ts` (Node 22 runs TypeScript as-is). Node standard library only,
// no network. Deterministic: identical bytes on every run.
import fs from "node:fs";
import path from "node:path";
import { Canvas, encodePNG, textWidth } from "./render.mjs";

const W = 1024;
const H = 1024;
const M = 28; // outer margin

const PAPER = [246, 241, 229];
const PANEL = [255, 253, 246];
const INK = [26, 26, 26];
const RED = [163, 22, 33];
const BLUE = [31, 58, 147];
const GOLD = [212, 175, 55];
const GREY = [90, 86, 76];
const LIGHT = [232, 226, 210];
const GREEN = [34, 110, 72];
const ORANGE = [214, 106, 24];

function drawEUStars(cv, cx, cy, r, n, color, dotR) {
  for (let i = 0; i < n; i++) {
    const a = (-Math.PI / 2 + (i * 2 * Math.PI) / n);
    cv.fillCircle(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), dotR, color);
  }
}

// Map a 0..100 virtual box onto an art box (x, y, w, h) so every drawing
// stays inside its panel. X/Y map virtual coords; T scales line thickness.
function box2d(x, y, w, h) {
  const sx = w / 100, sy = h / 100;
  const s = Math.min(sx, sy);
  return {
    X: (u) => Math.round(x + u * sx),
    Y: (v) => Math.round(y + v * sy),
    T: (t) => Math.max(1, Math.round(t * s)),
  };
}

function drawLeadArt(cv, x, y, w, h) {
  // Left: a blue disc ringed with the twelve gold stars of the EU flag.
  const cx = x + Math.floor(w * 0.27);
  const cy = y + Math.floor(h * 0.42);
  const r = Math.floor(Math.min(w, h) * 0.30);
  cv.fillCircle(cx, cy, r, BLUE);
  cv.circle(cx, cy, r, INK, 3);
  drawEUStars(cv, cx, cy, Math.floor(r * 0.68), 12, GOLD, 6);
  // Right: a big gold coin, cracked — the loan that was not agreed.
  const ccx = x + Math.floor(w * 0.75);
  const ccy = cy;
  const cr = Math.floor(r * 0.92);
  cv.fillCircle(ccx, ccy, cr, GOLD);
  cv.circle(ccx, ccy, cr, INK, 3);
  cv.text("45BN", ccx - 46, ccy - 36, 4, INK);
  cv.text("EURO", ccx - 23, ccy + 34, 2, INK);
  // Thin zigzag crack down the lower half of the coin only.
  const crack = [[0, -6], [7, 12], [-7, 30], [7, 46], [-3, 60]];
  for (let i = 0; i + 1 < crack.length; i++) {
    cv.line(ccx + crack[i][0], ccy + crack[i][1], ccx + crack[i + 1][0], ccy + crack[i + 1][1], INK, 3);
  }
  // Small red cross mark and NO DEAL stamp under the coin, inside the box.
  const xy = ccy + cr + 12;
  cv.line(ccx - 46, xy, ccx - 22, xy + 24, RED, 4);
  cv.line(ccx - 22, xy, ccx - 46, xy + 24, RED, 4);
  cv.text("NO DEAL", ccx - 8, xy + 2, 3, RED);
}

function drawRefinery(cv, x, y, w, h) {
  // Oil refinery towers with a flame, and a missile streaking in from above.
  const B = box2d(x, y, w, h);
  const base = B.Y(92);
  cv.fillRect(B.X(8), B.Y(30), B.X(20) - B.X(8), base - B.Y(30), GREY);
  cv.fillRect(B.X(26), B.Y(12), B.X(38) - B.X(26), base - B.Y(12), INK);
  cv.fillRect(B.X(44), B.Y(42), B.X(56) - B.X(44), base - B.Y(42), GREY);
  cv.fillRect(B.X(62), B.Y(22), B.X(74) - B.X(62), base - B.Y(22), INK);
  cv.fillRect(B.X(6), B.Y(28), B.X(22) - B.X(6), B.T(2), INK);
  cv.fillRect(B.X(24), B.Y(10), B.X(40) - B.X(24), B.T(2), INK);
  cv.fillRect(B.X(42), B.Y(40), B.X(58) - B.X(42), B.T(2), INK);
  cv.fillRect(B.X(60), B.Y(20), B.X(76) - B.X(60), B.T(2), INK);
  // Flame on the tallest tower.
  cv.fillPoly(
    [[B.X(30), B.Y(12)], [B.X(34), B.Y(0)], [B.X(33), B.Y(6)], [B.X(38), B.Y(0)],
     [B.X(37), B.Y(7)], [B.X(29), B.Y(2)], [B.X(30), B.Y(8)]],
    ORANGE);
  // Missile streak from top right.
  cv.line(B.X(96), B.Y(4), B.X(76), B.Y(26), RED, B.T(3));
  cv.fillPoly(
    [[B.X(96), B.Y(4)], [B.X(84), B.Y(6)], [B.X(90), B.Y(16)]],
    RED);
  cv.line(B.X(70), B.Y(18), B.X(58), B.Y(30), RED, B.T(2));
  cv.line(B.X(76), B.Y(28), B.X(64), B.Y(40), RED, B.T(2));
}

function drawShip(cv, x, y, w, h) {
  // A cargo ship stopped dead, with a red prohibition ring over it.
  const B = box2d(x, y, w, h);
  const base = B.Y(72);
  cv.fillPoly(
    [[B.X(8), B.Y(52)], [B.X(92), B.Y(52)], [B.X(84), base], [B.X(16), base]],
    INK);
  cv.fillRect(B.X(28), B.Y(30), B.X(32) - B.X(28), B.Y(52) - B.Y(30), INK);
  cv.fillRect(B.X(28), B.Y(26), B.X(42) - B.X(28), B.Y(32) - B.Y(26), INK);
  cv.fillRect(B.X(46), B.Y(38), B.X(60) - B.X(46), B.Y(52) - B.Y(38), GREY);
  cv.fillRect(B.X(64), B.Y(38), B.X(78) - B.X(64), B.Y(52) - B.Y(38), GREY);
  // Sea lines.
  cv.hline(B.X(4), B.Y(80), B.X(96) - B.X(4), BLUE, B.T(2));
  cv.hline(B.X(16), B.Y(88), B.X(84) - B.X(16), BLUE, B.T(1));
  // Prohibition ring + slash (computed in pixels so the slash is a true diagonal).
  const cx = B.X(50), cy = B.Y(48);
  const rr = Math.round(40 * Math.min(w, h) / 100);
  cv.circle(cx, cy, rr, RED, B.T(4));
  const off = Math.round(rr * 0.7);
  cv.line(cx - off, cy + off, cx + off, cy - off, RED, B.T(4));
}

function drawDrones(cv, x, y, w, h) {
  // Three quadcopter drones in a night sky, with dotted flight paths.
  const B = box2d(x, y, w, h);
  const spots = [[25, 30], [55, 55], [80, 25]];
  for (const [u, v] of spots) {
    const cx = B.X(u), cy = B.Y(v);
    const arm = Math.round(16 * Math.min(w, h) / 100);
    const dot = Math.max(3, Math.round(7 * Math.min(w, h) / 100));
    cv.fillRect(cx - arm, cy - B.T(2), arm * 2, B.T(4), INK);
    cv.fillRect(cx - B.T(2), cy - arm, B.T(4), arm * 2, INK);
    cv.fillCircle(cx - arm, cy - arm, dot, GREY);
    cv.fillCircle(cx + arm, cy - arm, dot, GREY);
    cv.fillCircle(cx - arm, cy + arm, dot, GREY);
    cv.fillCircle(cx + arm, cy + arm, dot, GREY);
    cv.fillCircle(cx, cy, Math.max(2, dot - 1), RED);
  }
  // Dotted flight paths along the bottom.
  for (let i = 0; i < 9; i++) cv.fillRect(B.X(8 + i * 10), B.Y(88), B.T(4), B.T(2), GREY);
}

function drawStorm(cv, x, y, w, h) {
  // A dark storm cloud, lightning, and a house with its lights out.
  const B = box2d(x, y, w, h);
  const r = Math.min(w, h) / 100;
  const cy = B.Y(34);
  cv.fillCircle(B.X(28), cy, Math.round(13 * r), INK);
  cv.fillCircle(B.X(46), B.Y(26), Math.round(16 * r), INK);
  cv.fillCircle(B.X(64), cy, Math.round(13 * r), INK);
  cv.fillRect(B.X(16), cy, B.X(76) - B.X(16), Math.round(12 * r), INK);
  // Lightning bolt below the cloud.
  cv.fillPoly(
    [[B.X(48), B.Y(48)], [B.X(40), B.Y(48)], [B.X(46), B.Y(62)], [B.X(40), B.Y(62)],
     [B.X(54), B.Y(86)], [B.X(50), B.Y(66)], [B.X(58), B.Y(66)]],
    GOLD);
  // House, windows dark.
  const hx = B.X(66), hy = B.Y(92);
  cv.fillRect(hx, B.Y(72), B.X(96) - hx, hy - B.Y(72), GREY);
  cv.fillPoly([[B.X(62), B.Y(72)], [B.X(81), B.Y(58)], [B.X(100), B.Y(72)]], INK);
  cv.fillRect(B.X(71), B.Y(79), B.X(77) - B.X(71), B.Y(87) - B.Y(79), INK);
  cv.fillRect(B.X(85), B.Y(79), B.X(91) - B.X(85), B.Y(87) - B.Y(79), INK);
  // Rain, left side.
  for (let i = 0; i < 4; i++) {
    cv.line(B.X(8 + i * 9), B.Y(58), B.X(5 + i * 9), B.Y(72), BLUE, B.T(1));
  }
}

function drawVirus(cv, x, y, w, h) {
  // Three red virus cells with spikes.
  const B = box2d(x, y, w, h);
  const r = Math.min(w, h) / 100;
  const spots = [[24, 36, 13], [56, 58, 16], [82, 32, 11]];
  for (const [u, v, rr] of spots) {
    const cx = B.X(u), cy = B.Y(v), rad = Math.round(rr * r);
    for (let a = 0; a < 360; a += 30) {
      const radA = (a * Math.PI) / 180;
      cv.line(
        Math.round(cx + rad * Math.cos(radA)), Math.round(cy + rad * Math.sin(radA)),
        Math.round(cx + (rad + Math.round(7 * r)) * Math.cos(radA)),
        Math.round(cy + (rad + Math.round(7 * r)) * Math.sin(radA)),
        RED, B.T(2));
    }
    cv.fillCircle(cx, cy, rad, RED);
    cv.fillCircle(cx - Math.round(4 * r), cy - Math.round(4 * r), Math.max(2, Math.round(3 * r)), [255, 120, 120]);
  }
}

// A bordered story panel: kicker, headline, body text, and a picture area.
function panel(cv, x, y, w, h, kicker, headline, body, art, artFrac = 0.36) {
  cv.fillRect(x, y, w, h, PANEL);
  cv.rect(x, y, w, h, INK, 2);
  cv.fillRect(x, y, w, 26, INK);
  cv.text(kicker, x + 10, y + 7, 2, [255, 255, 255]);
  const artH = Math.floor(h * artFrac);
  art(cv, x + 6, y + 32, w - 12, artH);
  const tx = x + 12;
  const tw = w - 24;
  const ty = y + 32 + artH + 8;
  const headLines = headline.split("\n");
  let cy = ty;
  for (const ln of headLines) {
    cv.text(ln, tx, cy, 3, INK);
    cy += 7 * 3 + 5;
  }
  cv.paragraph(body, tx, cy + 2, tw, 2, INK, 4);
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });

  const cv = new Canvas(W, H);
  cv.fillRect(0, 0, W, H, PAPER);

  // ---- Masthead ----
  cv.hline(M, 26, W - 2 * M, INK, 4);
  cv.textCentered("THE WORLD TODAY", Math.floor(W / 2), 44, 9, INK);
  cv.hline(M, 122, W - 2 * M, INK, 2);
  cv.textCentered("FRIDAY, 27 NOVEMBER 2026", Math.floor(W / 2), 134, 4, RED);
  cv.hline(M, 168, W - 2 * M, INK, 4);

  // ---- Lead story: EU summit ----
  const leadY = 184;
  const leadH = 270;
  cv.fillRect(M, leadY, W - 2 * M, leadH, PANEL);
  cv.rect(M, leadY, W - 2 * M, leadH, INK, 3);
  cv.fillRect(M, leadY, W - 2 * M, 28, RED);
  cv.text("LEAD STORY  -  BRUSSELS", M + 12, leadY + 8, 2, [255, 255, 255]);
  const lx = M + 16;
  const lw = 560;
  let ly = leadY + 44;
  cv.text("EU SUMMIT FAILS", lx, ly, 5, INK); ly += 7 * 5 + 8;
  cv.text("TO AGREE 45BN-EURO", lx, ly, 5, INK); ly += 7 * 5 + 8;
  cv.text("UKRAINE LOAN", lx, ly, 5, INK); ly += 7 * 5 + 16;
  cv.paragraph(
    "European Union leaders ended their summit without agreement on a 45-billion-euro loan for Ukraine.",
    lx, ly, lw, 2, INK, 5);
  drawLeadArt(cv, M + 600, leadY + 36, W - 2 * M - 616, leadH - 44);

  // ---- Second row: two panels ----
  const row2Y = 470;
  const row2H = 240;
  const gap = 16;
  const colW = Math.floor((W - 2 * M - gap) / 2);
  panel(cv, M, row2Y, colW, row2H,
    "MIDDLE EAST",
    "MISSILE HITS ARAMCO\nREFINERY AT JAZAN",
    "A Houthi missile struck the Aramco oil refinery at Jazan. One person was killed.",
    drawRefinery);
  panel(cv, M + colW + gap, row2Y, colW, row2H,
    "GULF  -  IRAN BLOCKADE",
    "US DISABLES SECOND\nSHIP OVER BLOCKADE",
    "The United States disabled a second ship accused of breaking the blockade on Iran.",
    drawShip);

  // ---- Third row: three panels ----
  const row3Y = 726;
  const row3H = 210;
  const col3W = Math.floor((W - 2 * M - 2 * gap) / 3);
  panel(cv, M, row3Y, col3W, row3H,
    "UKRAINE",
    "RUSSIA LAUNCHES\n155 DRONES",
    "Russia launched 155 drones at Ukraine overnight.",
    drawDrones, 0.28);
  panel(cv, M + col3W + gap, row3Y, col3W, row3H,
    "UNITED STATES",
    "THANKSGIVING\nSTORM CUTS POWER",
    "A Thanksgiving storm cut power to hundreds of thousands of US homes.",
    drawStorm, 0.28);
  panel(cv, M + 2 * (col3W + gap), row3Y, col3W, row3H,
    "CONGO",
    "EBOLA CASES\nPASS 12,000",
    "The Ebola outbreak in Congo passed 12,000 cases.",
    drawVirus, 0.28);

  // ---- Briefs strip ----
  const stripY = 950;
  cv.fillRect(M, stripY, W - 2 * M, 50, INK);
  const brief =
    "IN BRIEF: EU loan talks fail | Missile hits Jazan refinery | Second ship disabled | " +
    "155 drones overnight | Storm cuts US power | Ebola passes 12,000";
  cv.paragraph(brief, M + 14, stripY + 8, W - 2 * M - 28, 2, [255, 255, 255], 6);

  const png = encodePNG(cv);
  fs.writeFileSync(path.join(outDir, "entry.png"), png);

  const html = [
    "<!doctype html>",
    "<html lang=\"en\">",
    "<head><meta charset=\"utf-8\">",
    "<title>The World Today — 27 November 2026</title>",
    "<style>body{background:#f6f1e5;font-family:Georgia,serif;text-align:center;margin:2em}" +
    "img{max-width:100%;height:auto;border:2px solid #1a1a1a}</style>",
    "</head>",
    "<body>",
    "<h1>The World Today — Friday, 27 November 2026</h1>",
    "<p>One image summing up the world news of Friday 27 November 2026.</p>",
    "<img src=\"entry.png\" alt=\"Front page: EU summit fails to agree 45bn-euro Ukraine loan; " +
    "missile hits Aramco refinery at Jazan; US disables second ship over Iran blockade; " +
    "Russia launches 155 drones; Thanksgiving storm cuts US power; Ebola cases pass 12,000 in Congo.\" width=\"1024\" height=\"1024\">",
    "</body>",
    "</html>",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(outDir, "index.html"), html);
  console.log("wrote entry.png (" + png.length + " bytes) and index.html to " + outDir);
}

main();

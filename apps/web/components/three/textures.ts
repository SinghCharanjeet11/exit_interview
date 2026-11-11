import * as THREE from "three";

const MONO = '"Cascadia Code", Consolas, "SF Mono", ui-monospace, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Stack Sans Text", "Segoe UI", system-ui, sans-serif';

function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, streak: [number, number, number], n = 220) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const y = Math.random() * h;
    ctx.strokeStyle = `rgba(${streak[0]}, ${streak[1]}, ${streak[2]}, ${0.05 + Math.random() * 0.12})`;
    ctx.lineWidth = 0.6 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / 120 + i) * 4);
    ctx.stroke();
  }
}

export function woodTexture(size = 512, base = "#1a110d") {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  grain(c.getContext("2d")!, size, size, base, [0, 0, 0], 160);
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ---------------- the code board ---------------- */

export const BOARD = { W: 2048, TOP: 300, LINE: 52, NUM_X: 250, CODE_X: 340, BOTTOM: 260 };

export function boardHeight(lines: number) {
  return BOARD.TOP + lines * BOARD.LINE + BOARD.BOTTOM;
}

/** Map a 1-based line index (within the board) to v in uv space (0 bottom, 1 top). */
export function lineToV(index: number, lines: number) {
  const h = boardHeight(lines);
  return 1 - (BOARD.TOP + (index - 0.5) * BOARD.LINE) / h;
}

export function vToLine(v: number, lines: number) {
  const y = (1 - v) * boardHeight(lines);
  return Math.floor((y - BOARD.TOP) / BOARD.LINE) + 1;
}

export function drawBoard(
  c: HTMLCanvasElement,
  opts: { title: string; lines: string[]; first: number; recorded: Set<number>; selected: number | null; hover: number | null },
) {
  const h = boardHeight(opts.lines.length);
  c.width = BOARD.W;
  c.height = h;
  const ctx = c.getContext("2d")!;
  grain(ctx, BOARD.W, h, "#2a1912", [12, 5, 2], 260);

  // aged inner panel
  ctx.fillStyle = "rgba(10, 6, 4, 0.55)";
  ctx.fillRect(90, 90, BOARD.W - 180, h - 180);
  ctx.strokeStyle = "rgba(196, 150, 92, 0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(70, 70, BOARD.W - 140, h - 140);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(92, 92, BOARD.W - 184, h - 184);

  // the board's old words, kept from the parlour game
  ctx.fillStyle = "rgba(226, 190, 130, 0.92)";
  ctx.font = `600 84px ${SERIF}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("YES", 150, 190);
  ctx.textAlign = "right";
  ctx.fillText("NO", BOARD.W - 150, 190);
  ctx.textAlign = "center";
  ctx.font = `italic 46px ${SERIF}`;
  ctx.fillStyle = "rgba(226, 190, 130, 0.75)";
  ctx.fillText(opts.title, BOARD.W / 2, 190);
  ctx.font = `600 76px ${SERIF}`;
  ctx.fillStyle = "rgba(226, 190, 130, 0.92)";
  ctx.fillText("GOOD BYE", BOARD.W / 2, h - 150);

  ctx.textAlign = "left";
  opts.lines.forEach((text, i) => {
    const n = opts.first + i;
    const y = BOARD.TOP + i * BOARD.LINE;
    const mid = y + BOARD.LINE / 2;
    if (n === opts.selected) {
      ctx.fillStyle = "rgba(177, 18, 38, 0.55)";
      ctx.fillRect(110, y + 3, BOARD.W - 220, BOARD.LINE - 6);
    } else if (n === opts.hover) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
      ctx.fillRect(110, y + 3, BOARD.W - 220, BOARD.LINE - 6);
    }
    if (opts.recorded.has(n)) {
      ctx.fillStyle = "#ff4a5e";
      ctx.beginPath();
      ctx.arc(196, mid, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = `34px ${MONO}`;
    ctx.fillStyle = opts.recorded.has(n) ? "#ff8090" : "rgba(226, 190, 130, 0.5)";
    ctx.textAlign = "right";
    ctx.fillText(String(n), BOARD.NUM_X + 50, mid);
    ctx.textAlign = "left";
    ctx.fillStyle = n === opts.selected ? "#fff4ea" : "rgba(240, 222, 200, 0.86)";
    ctx.fillText(text.replace(/\t/g, "  "), BOARD.CODE_X + 20, mid);
  });
}

export function makeBoardCanvas() {
  return document.createElement("canvas");
}

/* ---------------- tombstones ---------------- */

export function tombstoneTexture(file: string, share: number, busFactor: number, author: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 720;
  const ctx = c.getContext("2d")!;
  grain(ctx, 512, 720, "#8a857e", [40, 36, 32], 120);
  // moss and stains
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(${40 + Math.random() * 20}, ${48 + Math.random() * 20}, 30, ${0.05 + Math.random() * 0.1})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 512, 500 + Math.random() * 220, 10 + Math.random() * 40, 0, Math.PI * 2);
    ctx.fill();
  }
  const carve = (text: string, y: number, font: string) => {
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillText(text, 257, y + 2);
    ctx.fillStyle = "rgba(20,18,16,0.85)";
    ctx.fillText(text, 256, y);
  };
  carve("HERE LIES", 150, `600 40px ${SERIF}`);
  const name = file.split("/").pop() ?? file;
  const dir = file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : "";
  carve(name.length > 18 ? `${name.slice(0, 17)}…` : name, 230, `600 46px ${MONO}`);
  if (dir) carve(dir.length > 24 ? `…${dir.slice(-23)}` : dir, 280, `28px ${MONO}`);
  carve(`${Math.round(share * 100)}% written by the departed`, 380, `26px ${SANS}`);
  carve(`bus factor ${busFactor}`, 425, `26px ${SANS}`);
  carve(`last keeper: ${author.split(" ")[0]}`, 470, `italic 28px ${SERIF}`);
  carve("R.I.P.", 590, `600 44px ${SERIF}`);
  return texture(c);
}

/* ---------------- evidence cards ---------------- */

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  let line = "";
  let n = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i]!;
    if (ctx.measureText(test).width > maxW && line) {
      if (n === maxLines - 1) {
        ctx.fillText(`${line}…`, x, y + n * lineH);
        return;
      }
      ctx.fillText(line, x, y + n * lineH);
      line = words[i]!;
      n++;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y + n * lineH);
}

export function evidenceCardTexture(card: { kind: string; who: string; when: string; title: string; quote: string; id: string; final?: boolean }) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 640;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = card.final ? "#b11226" : "#141414";
  ctx.fillRect(0, 0, 1024, 640);
  ctx.strokeStyle = card.final ? "rgba(255,255,255,0.35)" : "#3a1a20";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 1020, 636);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  // id chip
  ctx.fillStyle = card.final ? "rgba(0,0,0,0.25)" : "#3a0d14";
  ctx.fillRect(56, 56, 96, 52);
  ctx.fillStyle = card.final ? "#ffffff" : "#ff8090";
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(card.id, 74, 66);
  ctx.fillStyle = card.final ? "#ffffff" : "#9a9a9a";
  ctx.font = `30px ${SANS}`;
  ctx.fillText(`${card.kind} · ${card.who} · ${card.when}`, 176, 66);
  ctx.fillStyle = "#f2f2f2";
  ctx.font = card.final ? `500 52px ${MONO}` : `500 44px ${SANS}`;
  wrap(ctx, card.title, 56, 150, 912, 60, 3);
  ctx.fillStyle = card.final ? "#ffe3e7" : "#c9c9c9";
  ctx.font = `italic 34px ${SERIF}`;
  wrap(ctx, card.quote, 56, 360, 912, 46, 5);
  return texture(c);
}

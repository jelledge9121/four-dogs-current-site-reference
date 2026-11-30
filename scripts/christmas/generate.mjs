import fs from "node:fs/promises";
import PDFDocument from "pdfkit";
import svgToPdf from "svg-to-pdfkit";
import sharp from "sharp";
import QRCode from "qrcode";
import { icons, paw } from "./icons.mjs";
// Preserve historical downloads on each deploy as editions are added.
const editions = (await fs.readdir("src/data/christmas"))
  .filter((name) => /^\d{4}\.json$/.test(name))
  .sort();
for (const filename of editions) {
  const config = JSON.parse(
    await fs.readFile("src/data/christmas/" + filename, "utf8"),
  );
  const { year, edition, url, decorations, tagline } = config;
  const out = `public/downloads/christmas/${year}`;
  await fs.mkdir(out, { recursive: true });
  const green = "#153f34",
    red = "#923947",
    gold = "#ad874c",
    cream = "#faf7ed";
  const text = (x, y, value, size, opts = {}) =>
    `<text x="${x}" y="${y}" text-anchor="${opts.anchor || "middle"}" fill="${opts.color || green}" font-family="${opts.serif ? "Times New Roman" : "Helvetica"}" font-weight="${opts.bold ? "bold" : "normal"}" font-size="${size}">${value}</text>`;
  const line = (x, y, X, Y, color = gold) =>
    `<path d="M${x} ${y}L${X} ${Y}" stroke="${color}" fill="none"/>`;
  const symbol = (x, y, s, d) =>
    `<g transform="translate(${x} ${y}) scale(${s})" stroke="${green}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${d}</g>`;
  const star = (x, y) =>
    `<path transform="translate(${x} ${y})" d="M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7" fill="${gold}"/>`;
  const logo = await sharp("public/images/logo.png")
    .resize(120)
    .png()
    .toBuffer();
  const brand = (x, y, s) =>
    `<image x="${x}" y="${y}" width="${s}" height="${s}" href="data:image/png;base64,${logo.toString("base64")}"/>`;
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" }).modules;
  let pixels = "";
  for (let y = 0; y < qr.size; y++)
    for (let x = 0; x < qr.size; x++)
      if (qr.get(y, x)) pixels += `M${x} ${y}h1v1h-1z`;
  const wrap = (str, max) =>
    str.split(" ").reduce((a, w) => {
      if (a.length && a.at(-1).length + w.length + 1 <= max)
        a[a.length - 1] += " " + w;
      else a.push(w);
      return a;
    }, []);
  let seed = year;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const doc = () =>
    new PDFDocument({
      autoFirstPage: false,
      compress: true,
      info: { Title: "Four Dogs Entertainment | Christmas Lights Bingo" },
    });
  const finish = (pdf, file) =>
    new Promise((resolve, reject) => {
      const chunks = [];
      pdf.on("data", (c) => chunks.push(c));
      pdf.on("error", reject);
      pdf.on("end", () =>
        fs.writeFile(file, Buffer.concat(chunks)).then(resolve, reject),
      );
      pdf.end();
    });
  const add = (pdf, svg, w, h) => {
    pdf.addPage({ size: [w, h], margin: 0 });
    svgToPdf(pdf, svg, 0, 0, { assumePt: true });
  };
  const svg = (w, h, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="white"/>${body}</svg>`;
  const pack = doc();
  for (let n = 1; n <= 10; n++) {
    const ids = decorations.map((_, i) => i);
    for (let i = 23; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    ids.splice(12, 0, -1);
    const no = String(n).padStart(2, "0");
    let b =
      brand(35, 24, 47) +
      text(92, 43, "FOUR DOGS ENTERTAINMENT", 10, {
        anchor: "start",
        bold: true,
      }) +
      text(92, 60, edition, 12, { anchor: "start", serif: true }) +
      text(574, 52, `CARD  ${no} / 10`, 11, {
        anchor: "end",
        bold: true,
        color: red,
      }) +
      line(36, 80, 576, 80);
    b +=
      text(306, 120, "The Doggone Christmas Lights", 33, {
        serif: true,
        bold: true,
      }) +
      text(306, 151, "B I N G O   C H A L L E N G E", 17, {
        bold: true,
        color: red,
      }) +
      text(36, 185, "Family name", 12, { anchor: "start" }) +
      line(111, 188, 566, 188);
    for (let i = 0; i < 25; i++) {
      const x = 36 + (i % 5) * 108,
        y = 203 + Math.floor(i / 5) * 94,
        id = ids[i];
      b +=
        `<rect x="${x}" y="${y}" width="108" height="94" stroke="#bcc7bb" fill="${id < 0 ? cream : "white"}"/>` +
        symbol(x + 34, y + 6, 0.84, id < 0 ? paw : icons[id]);
      const lines = wrap(id < 0 ? "Doggone Free Space" : decorations[id], 14);
      lines.forEach(
        (s, j) =>
          (b += text(
            x + 54,
            y + (lines.length === 1 ? 69 : 62) + j * 16,
            s,
            13.5,
            { bold: true, color: id < 0 ? red : green },
          )),
      );
    }
    b +=
      text(36, 700, "Five in a row wins.", 18, {
        anchor: "start",
        serif: true,
        bold: true,
      }) +
      text(36, 722, "Mark a row, column or diagonal. The middle is free.", 12, {
        anchor: "start",
      }) +
      text(
        36,
        743,
        "Passengers play. Drivers keep their eyes on the road.",
        11,
        { anchor: "start" },
      ) +
      text(36, 764, "4dogsentertainment.com/christmas-bingo", 11, {
        anchor: "start",
        color: red,
      }) +
      `<g transform="translate(499 695) scale(2)"><path d="${pixels}" fill="#10251c"/></g>`;
    const page = svg(612, 792, b),
      single = doc();
    add(single, page, 612, 792);
    add(pack, page, 612, 792);
    await finish(single, `${out}/card-${no}.pdf`);
    await sharp(Buffer.from(page), { density: 144 })
      .png({ palette: true })
      .toFile(`${out}/card-${no}.png`);
  }
  await finish(pack, `${out}/all-ten-cards.pdf`);
  let b =
    '<rect x="26" y="26" width="740" height="560" rx="3" fill="#fffdf6" stroke="#ad874c" stroke-width="2"/><rect x="35" y="35" width="722" height="542" fill="none" stroke="#ad874c"/>';
  b +=
    brand(361, 51, 70) +
    text(396, 144, "FOUR DOGS ENTERTAINMENT", 13, { bold: true }) +
    text(396, 172, edition, 17, { serif: true, color: red }) +
    star(150, 227) +
    star(642, 227) +
    text(396, 232, "Official Doggone", 39, { serif: true }) +
    text(396, 276, "Christmas Lights Bingo Champion", 38, {
      serif: true,
      bold: true,
    }) +
    text(396, 318, "Awarded to", 16) +
    line(150, 388, 642, 388) +
    text(
      396,
      423,
      "You spotted five in a row and made a Christmas memory worth keeping.",
      16,
      { serif: true },
    ) +
    text(396, 464, tagline, 16, { bold: true, color: red }) +
    symbol(374, 482, 0.9, icons[20]) +
    star(327, 505) +
    star(465, 505);
  const certificate = doc();
  add(certificate, svg(792, 612, b), 792, 612);
  await finish(certificate, `${out}/champion.pdf`);
}

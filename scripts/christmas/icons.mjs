// Original monoline illustrations. All symbols share a 48-unit drawing area.
const path = (d) => `<path d="${d}"/>`;
const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const snow = Array.from(
  { length: 6 },
  (_, i) =>
    `<g transform="rotate(${i * 60} 24 24)">${path("M24 24V4 M18 9l6 6 6-6")}</g>`,
).join("");
const bulb = (x, y, color) =>
  `<g transform="translate(${x},${y})"><path d="M0 0v4"/><path fill="${color}" d="M-2 4h4q5 9-2 12-7-3-2-12z"/></g>`;
const string = (colors) =>
  path("M3 13q19 10 42 0") +
  colors.map((c, i) => bulb(8 + i * 10, 15 + Math.sin(i) * 2, c)).join("");
export const icons = [
  path(
    "M8 21q3-14 14-17l17 10-7 1-11-5 M8 21h26v5H8z M12 26q-3 8 9 16 14-5 12-16 M15 32q5 6 9 1 5 4 8-2",
  ) +
    circle(40, 15, 3) +
    circle(17, 28, 1) +
    circle(27, 28, 1),
  circle(24, 32, 10) +
    circle(24, 16, 7) +
    path("M14 10h20 M19 9V3h10v7 M14 29l-8-7 M34 29l8-7 M23 17l8 2-7 1") +
    circle(24, 31, 1) +
    circle(24, 36, 1),
  path(
    "M14 19l-4-7V3 M10 11L5 7 M12 15l3-6 M34 19l4-7V3 M38 11l5-4 M36 15l-3-6 M15 22l-8-5q0 9 8 10 M32 22l9-5q0 9-8 10 M15 21q8-8 18 0l-3 12-6 8-7-8z",
  ) + circle(24, 35, 2),
  path(
    "M12 40l11-28q4-10 12-4 7 5 2 15l-6-2q4-7 1-8-2-1-4 4L18 42z M17 28l5 5 M21 18l5 5 M26 8l4 4 M35 9l-2 5",
  ),
  circle(24, 23, 16) +
    circle(24, 23, 9) +
    path("M23 34l-8-5v10l8-4 9 4V29z M21 36l-3 8 M27 36l3 8"),
  path(
    "M4 21L24 5l20 16 M8 20v23h32V20 M14 29l7 9h7l7-9z M18 41l5-5 M30 41l-5-5",
  ) + circle(24, 26, 3),
  path("M5 34V19h17v8h15v-9h-5v-4h10v4h-2v15H5 M6 15h15 M10 20v6h7v-6") +
    [10, 23, 36].map((x) => circle(x, 37, 4)).join(""),
  path(
    "M17 17q-7-12 6-14 13 1 8 14l9 1q7 3 1 8l-10-2 6 13q3 7-4 7l-10-11-7 10q-7 3-8-4l6-15-8 3q-7-4-2-8z",
  ) +
    circle(21, 12, 1) +
    circle(27, 12, 1) +
    circle(24, 22, 1) +
    circle(24, 27, 1),
  path(
    "M15 15V4h18v11z M13 16h22 M16 17v12l7 4 9-5V17 M13 43V32l10 3 11-4v12z M18 24l5-2 6 2 M19 27h9 M17 37h13",
  ) + circle(24, 9, 2),
  path("M24 3l6 13 14 2-10 11 2 15-12-7-13 7 2-15L3 18l15-2z"),
  snow,
  path(
    "M3 9q20 5 42 0 M7 10v11 M13 11v24 M20 12v16 M26 12v28 M33 11v18 M40 10v14",
  ),
  path(
    "M15 27q-10-6-5-16Q16 0 24 7q12-7 17 4 5 11-8 17l-7 4-2 6-3-6z M24 37q-8 5-1 7 M15 15q0-5 4-6",
  ),
  path(
    "M5 30V18q0-9 10-9h18q9 0 9 10v11z M6 28h16V18q0-8-7-9 M23 30v13h5V30 M30 22V7h10v6H30 M8 22l4-4 5 4",
  ),
  string(["#963b42", "#c59a46", "#216555", "#ae5052"]),
  path(
    "M4 18q9 0 10 10h17l7-15h5l-4 18q-1 5-9 5H14q-8-4-10-18z M14 36v4 M31 36v4 M7 40h30q6 0 7-5",
  ),
  circle(24, 14, 4) +
    path(
      "M18 7q7-6 13 0-6 3-13 0z M20 20l-7 20h22l-7-20z M17 27Q1 24 5 13q9 1 14 10 M31 27q16-3 12-14-9 1-14 10",
    ),
  path(
    "M20 20L5 11v22l15-8 M28 20l15-9v22l-15-8 M19 18h10v10H19z M19 28l-8 13 8-2 4-11 M28 28l9 13-8-2-4-11",
  ),
  string(["#48789a", "#48789a", "#48789a", "#48789a"]),
  circle(24, 29, 14) +
    path("M19 15v-5h10v5 M24 10V7q-1-6 5-4 M11 27q13 8 26 0 M11 32q13 8 26 0"),
  path("M24 3l-9 13h5L9 28h8L5 39h38L31 28h8L28 16h5z M21 40v5h6v-5"),
  path(
    "M6 22h36v7H6z M9 29v13h30V29 M21 22v20h6V22 M24 21Q5 20 12 11q6-7 12 10z M24 21q4-16 12-11 8 8-12 11z",
  ),
  string(["#fff", "#fff", "#fff", "#fff"]),
  path("M18 41V13h12v28z M14 42h20 M18 21l12-7 M18 31l12-7 M18 40l12-7") +
    circle(24, 8, 5),
];
export const paw =
  '<g fill="#923947" stroke="none">' +
  circle(11, 17, 4) +
  circle(20, 10, 4) +
  circle(30, 11, 4) +
  circle(38, 18, 4) +
  path("M12 33q0-5 7-12 6-6 12 2 10 11 3 15-5 2-10-1-10 5-12-4z") +
  "</g>";

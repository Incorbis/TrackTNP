/** Isometric projection helpers. x runs down-right, y runs down-left, z runs up. */
export const C = 0.866;
export const S = 0.5;

export const pt = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z];
export const poly = (...points) => points.map((p) => pt(...p).map((n) => n.toFixed(1)).join(",")).join(" ");
export const path = (...points) => `M${points.map((p) => pt(...p).map((n) => n.toFixed(1)).join(" ")).join("L")}`;

/** Three visible faces of a box whose near corner is (x + w, y + d). */
export const box = (x, y, z, w, d, h) => ({
  top: poly([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]),
  left: poly([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]),
  right: poly([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]),
});

/** SVG transforms that lay text on each face of a box. */
export const onTop = (x, y, z) => `matrix(${C} ${S} ${-C} ${S} ${pt(x, y, z).join(" ")})`;
export const onLeft = (x, y, z) => `matrix(${C} ${S} 0 1 ${pt(x, y, z).join(" ")})`;
export const onRight = (x, y, z) => `matrix(${C} ${-S} 0 1 ${pt(x, y, z).join(" ")})`;

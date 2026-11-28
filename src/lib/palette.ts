// One pastel pair per 3x3 box: soft background tint + a readable saturated
// font color for the numbers the player types into that box.
export interface BoxColor {
  bg: string;
  font: string;
  ring: string;
}

export const BOX_COLORS: BoxColor[] = [
  { bg: "#FFE4EC", font: "#E8558F", ring: "#F7B6CF" }, // rosa
  { bg: "#FFE8D9", font: "#E07A3F", ring: "#F5C7A3" }, // pêssego
  { bg: "#FFF6D1", font: "#C99A12", ring: "#EEDD8A" }, // amarelo
  { bg: "#DFFCE4", font: "#3FAE63", ring: "#A6E6B8" }, // menta
  { bg: "#D7F7F4", font: "#1E9E95", ring: "#9CE4DD" }, // ciano
  { bg: "#DCEFFF", font: "#2E86DE", ring: "#A9D1FB" }, // céu
  { bg: "#E3E3FF", font: "#6C63D9", ring: "#C2BFF5" }, // periwinkle
  { bg: "#F0E3FF", font: "#9B5FD1", ring: "#D9C2F5" }, // lavanda
  { bg: "#FFE0F0", font: "#D9418E", ring: "#F5B9D9" }, // chiclete
];

export function boxIndexForCell(index: number): number {
  const r = Math.floor(index / 9);
  const c = index % 9;
  return Math.floor(r / 3) * 3 + Math.floor(c / 3);
}

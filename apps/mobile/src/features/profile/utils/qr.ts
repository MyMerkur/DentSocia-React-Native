// QR matrisini saf JS ile üretir (qrcode çekirdeği, Buffer/canvas gerektirmez).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const QRCodeCore = require("qrcode/lib/core/qrcode") as {
  create: (text: string, options?: { errorCorrectionLevel?: string }) => { modules: { size: number; get: (row: number, col: number) => number } };
};

export function buildQrMatrix(text: string): { size: number; dark: boolean[][] } {
  const { modules } = QRCodeCore.create(text, { errorCorrectionLevel: "M" });
  const dark: boolean[][] = [];
  for (let row = 0; row < modules.size; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < modules.size; col += 1) line.push(modules.get(row, col) === 1);
    dark.push(line);
  }
  return { size: modules.size, dark };
}

// PDF/HTML için tek <svg> dizesi.
export function buildQrSvg(text: string, pixels = 96): string {
  const { size, dark } = buildQrMatrix(text);
  let path = "";
  dark.forEach((line, row) =>
    line.forEach((cell, col) => {
      if (cell) path += `M${col},${row}h1v1h-1z`;
    }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}

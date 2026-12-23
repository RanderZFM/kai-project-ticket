import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  color?: string;
}

export default function QrCodeSvg({
  value,
  size = 116,
  color = '#1E2E68',
}: QrCodeSvgProps) {
  const gridSize = 21;

  // Deterministic hash from value string so QR pattern updates with booking code
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const isFinderArea = (r: number, c: number) => {
    const topLeft = r < 8 && c < 8;
    const topRight = r < 8 && c >= gridSize - 8;
    const bottomLeft = r >= gridSize - 8 && c < 8;
    return topLeft || topRight || bottomLeft;
  };

  const isFinderDark = (r: number, c: number, baseR: number, baseC: number) => {
    const lr = r - baseR;
    const lc = c - baseC;
    if (lr < 0 || lr > 6 || lc < 0 || lc > 6) return false;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      let dark = false;
      if (isFinderArea(r, c)) {
        dark =
          isFinderDark(r, c, 0, 0) ||
          isFinderDark(r, c, 0, gridSize - 7) ||
          isFinderDark(r, c, gridSize - 7, 0);
      } else if (r === 6 || c === 6) {
        dark = (r + c) % 2 === 0;
      } else {
        const mix = Math.imul(seed ^ (r * 37 + c * 101), 2246822519);
        dark = ((mix >>> 13) & 3) !== 0 && ((r * 17 + c * 31 + (mix & 7)) % 2 === 0);
      }
      if (dark) {
        cells.push({ r, c });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`QR Code ${value}`}
      className="block"
    >
      <rect width={gridSize} height={gridSize} fill="#FFFFFF" />
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c + 0.06}
          y={r + 0.06}
          width={0.88}
          height={0.88}
          rx={0.18}
          fill={color}
        />
      ))}
    </svg>
  );
}

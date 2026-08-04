interface QrCodeProps {
  value: string;
  size?: number;
  className?: string;
}

/** Deterministic decorative QR-style matrix (prototype visual, not a scannable code). */
export function QrCode({ value, size = 200, className }: QrCodeProps) {
  const cells = 25;
  let seed = 0;
  for (let i = 0; i < value.length; i++) seed = (seed * 31 + value.charCodeAt(i)) % 100000;

  const rand = (i: number) => {
    const x = Math.sin(seed + i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);

  const modules: { r: number; c: number }[] = [];
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if (isFinder(r, c)) continue;
      if (rand(r * cells + c) > 0.52) modules.push({ r, c });
    }
  }

  const unit = size / cells;

  const finder = (r: number, c: number) => (
    <g key={`f-${r}-${c}`}>
      <rect
        x={c * unit}
        y={r * unit}
        width={unit * 7}
        height={unit * 7}
        rx={unit * 2}
        fill="currentColor"
      />
      <rect
        x={(c + 1) * unit}
        y={(r + 1) * unit}
        width={unit * 5}
        height={unit * 5}
        rx={unit * 1.4}
        className="fill-card"
      />
      <rect
        x={(c + 2) * unit}
        y={(r + 2) * unit}
        width={unit * 3}
        height={unit * 3}
        rx={unit}
        fill="currentColor"
      />
    </g>
  );

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={`Suzhi Pay QR code for ${value}`}
    >
      {finder(0, 0)}
      {finder(0, cells - 7)}
      {finder(cells - 7, 0)}
      {modules.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c * unit + unit * 0.12}
          y={r * unit + unit * 0.12}
          width={unit * 0.76}
          height={unit * 0.76}
          rx={unit * 0.24}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

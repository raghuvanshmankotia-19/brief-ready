/**
 * Geometric pixel-cityline divider inspired by the CodeWarriors India 2026 poster skyline.
 * Renders crisp inline SVG rectangles with zero external image requests.
 */
export function CitylineDivider() {
  const buildings = [
    { x: 0, w: 66, h: 30, fill: '#361c4d', win: '#f3cf5a', cols: 3, rows: 2 },
    { x: 70, w: 82, h: 48, fill: '#121014', win: '#ea6a47', cols: 4, rows: 3 },
    { x: 156, w: 72, h: 24, fill: '#ea6a47', win: '#fbf3e7', cols: 4, rows: 1 },
    { x: 232, w: 90, h: 44, fill: '#121014', win: '#f3cf5a', cols: 4, rows: 3 },
    { x: 326, w: 96, h: 40, fill: '#f3cf5a', win: '#ffffff', cols: 5, rows: 2 },
    { x: 426, w: 68, h: 32, fill: '#361c4d', win: '#ea6a47', cols: 3, rows: 2 },
    { x: 498, w: 88, h: 52, fill: '#ea6a47', win: '#fbf3e7', cols: 4, rows: 3 },
    { x: 590, w: 78, h: 36, fill: '#121014', win: '#f3cf5a', cols: 4, rows: 2 },
    { x: 672, w: 86, h: 46, fill: '#361c4d', win: '#ebe2f7', cols: 4, rows: 3 },
    { x: 762, w: 92, h: 28, fill: '#f3cf5a', win: '#121014', cols: 5, rows: 2 },
    { x: 858, w: 94, h: 50, fill: '#ea6a47', win: '#fbf3e7', cols: 4, rows: 3 },
    { x: 956, w: 84, h: 34, fill: '#361c4d', win: '#f3cf5a', cols: 4, rows: 2 },
    { x: 1044, w: 76, h: 44, fill: '#121014', win: '#ea6a47', cols: 4, rows: 3 },
    { x: 1124, w: 76, h: 30, fill: '#f3cf5a', win: '#ffffff', cols: 4, rows: 2 },
  ];

  return (
    <div
      aria-hidden="true"
      className="no-print w-full overflow-hidden border-b-[3px] border-[#121014] bg-[#fbf3e7] leading-none"
    >
      <svg
        viewBox="0 0 1200 58"
        preserveAspectRatio="xMidYMax slice"
        className="block h-10 w-full sm:h-12"
      >
        {buildings.map((b) => {
          const y = 58 - b.h;
          const padX = 10;
          const padY = 8;
          const usableW = b.w - padX * 2;
          const usableH = b.h - padY * 2;
          const stepX = b.cols > 1 ? usableW / (b.cols - 1) : 0;
          const stepY = b.rows > 1 ? usableH / (b.rows - 1) : 0;

          const windows = [];
          for (let r = 0; r < b.rows; r++) {
            for (let c = 0; c < b.cols; c++) {
              windows.push(
                <rect
                  key={`${r}-${c}`}
                  x={b.x + padX + c * stepX - 3}
                  y={y + padY + r * stepY - 2.5}
                  width={6}
                  height={5}
                  fill={b.win}
                  opacity="0.92"
                />,
              );
            }
          }

          return (
            <g key={b.x}>
              <rect
                x={b.x}
                y={y}
                width={b.w}
                height={b.h}
                fill={b.fill}
                stroke="#121014"
                strokeWidth="2"
              />
              {windows}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

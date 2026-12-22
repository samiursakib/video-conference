const Logo = ({ width = 400, height = 400 }) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="n_gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: "#FFBB89" }} />{" "}
          <stop offset="100%" style={{ stopColor: "#FF853D" }} />{" "}
        </linearGradient>
      </defs>
      <path
        d="M120 180 C 100 200, 100 240, 120 260 L 120 300 L 160 260 C 180 240, 180 200, 160 180 Z"
        fill="#F1CDB8"
      />{" "}
      <path
        d="M200 120 C 180 140, 180 180, 200 200 L 200 240 L 240 200 C 260 180, 260 140, 240 120 Z"
        fill="url(#n_gradient)"
      />
      <path
        d="M280 180 C 260 200, 260 240, 280 260 L 280 300 L 320 260 C 340 240, 340 200, 320 180 Z"
        fill="#F1CDB8"
      />
      <text
        x="50%"
        y="360"
        font-family="'Segoe UI', Roboto, sans-serif"
        font-size="28"
        font-weight="bold"
        text-anchor="middle"
        fill="#FFBB89"
      >
        NEXUS GROVE
      </text>
    </svg>
  );
};

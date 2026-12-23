export default function OrbitKitten() {
  return (
    <svg
      role="img"
      aria-label="A kitten in a space helmet orbiting a planet"
      viewBox="0 0 400 148"
      width="100%"
    >
      <defs>
        <linearGradient id="sky" x2="1" y2="1">
          <stop stopColor="#101426" />
          <stop offset="1" stopColor="#203749" />
        </linearGradient>
        <radialGradient id="visor" cx=".42" cy=".7" r=".7">
          <stop stopColor="#142337" />
          <stop offset=".82" stopColor="#213f54" />
          <stop offset="1" stopColor="#5f94ac" />
        </radialGradient>
        <path id="spark" d="M0-6 1-1 6 0 1 1 0 6-1 1-6 0-1-1Z" />
      </defs>
      <rect width="400" height="148" rx="12" fill="url(#sky)" />
      <g fill="#c6f8ff">
        {[
          [23, 49],
          [71, 117],
          [112, 25],
          [264, 108],
          [315, 50],
          [377, 89],
        ].map(([x, y]) => (
          <use key={x} href="#spark" x={x} y={y} />
        ))}
        {[
          [40, 107],
          [88, 36],
          [123, 70],
          [21, 21],
          [265, 45],
          [347, 22],
          [356, 127],
          [305, 120],
          [279, 22],
          [97, 99],
        ].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r="1.3" />
        ))}
      </g>
      <g transform="translate(58 61) rotate(-25)">
        <circle r="17" fill="#ac92f4" />
        <path d="M-17 0Q0 5 17 0M-15 7Q0 12 15 7" stroke="#725aac" strokeWidth="4" fill="none" />
        <path d="M-16-5C-59 1-13 12 24 5Q45 0 16-5" stroke="#e3cbff" strokeWidth="3" fill="none" />
      </g>
      <g transform="translate(200 72) rotate(7)">
        <rect
          x="-30"
          y="35"
          width="60"
          height="25"
          rx="11"
          fill="#92a6b5"
          stroke="#e2eff4"
          strokeWidth="4"
        />
        <rect x="-65" y="-13" width="130" height="35" rx="9" fill="#92a6b5" />
        <circle r="55" fill="url(#visor)" stroke="#e2eff4" strokeWidth="7" />
        <path
          d="M-41-23Q-29-43-9-45"
          fill="none"
          stroke="#b5f3ff"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M-35-6-34-33Q-33-36-14-20Q0-24 14-20Q33-36 34-33L35-6C56 53-56 53-35-6"
          fill="#ffa661"
        />
        <path d="M-30-10-30-26-18-16M30-10 30-26 18-16" fill="#fa807d" />
        <path d="M-12-20-7-9-5-22M-3-22 0-6 4-22M7-21 9-11 14-20" fill="#cf6436" />
        <ellipse cy="19" rx="21" ry="14" fill="#fff0cd" />
        {[-1, 1].map((i) => (
          <g key={i} transform={"scale(" + i + " 1)"}>
            <ellipse cx="16" cy="1" rx="6" ry="8" fill="#291e29" />
            <circle cx="14" cy="-2" r="2.5" fill="white" />
            <path
              d="M0 13Q6 21 10 14M24 13 43 9M23 17 40 20"
              fill="none"
              stroke="#492b32"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <ellipse cx="22" cy="45" rx="13" ry="9" fill="#ffe3bd" />
            <path d="M18 47V53M25 47V53" stroke="#ca8b63" strokeWidth="2" />
          </g>
        ))}
        <path d="M-5 9Q0 6 5 9L0 14Z" fill="#b94752" />
      </g>
      <text x="288" y="85" fill="#90f8d3" fontSize="18" fontFamily="monospace">
        meow.
      </text>
    </svg>
  )
}

const castle = (x: number, y: number, s: number, flag: string) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path fill="#b9b4c9" d="M0 200V60h20V40h16v20h16V40h16v20h16v50h90V60h16V40h16v20h16V40h16v20h20v140z" />
    <path fill="#a29cb6" d="M85 200V50h12V30h14v20h14V30h14v20h11v150z" />
    <path fill="#8a3f55" d="M-4 42 42-14 88 42ZM156 42l46-56 46 56ZM78 32l37-62 37 62Z" />
    <path fill="#3d3354" d="M102 200v-40a20 20 0 0 1 40 0v40zM35 85h14v26H35zM195 85h14v26h-14z" />
    <path stroke="#3d3354" strokeWidth="3" d="M115-30v-36" /><path className="flag" fill={flag} d="M116-66l42 10-42 14z" />
  </g>
);

export default function Backdrop() {
  return (
    <svg className="backdrop" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#3f7fd1" /><stop offset="1" stopColor="#ffd9a1" /></linearGradient></defs>
      <rect width="1200" height="700" fill="url(#sky)" />
      {[[80, 90, 70], [520, 60, 100], [900, 150, 85]].map(([x, y, t]) => (
        <g key={x} className="cloud" style={{ animationDuration: `${t}s` }} fill="#fff" opacity=".9">
          <ellipse cx={x} cy={y} rx="80" ry="28" /><ellipse cx={x - 15} cy={y - 18} rx="42" ry="32" /><ellipse cx={x + 30} cy={y - 10} rx="36" ry="24" />
        </g>
      ))}
      <path fill="#7f8fc0" d="M0 520 200 240l130 170 170-250 210 290 160-200 160 230 170-160v380H0z" />
      <path fill="#fff" d="m200 240-42 60 30-10 18 18 14-16 24 12zM500 160l-46 68 32-12 20 20 16-18 30 14z" />
      <path fill="#77b86b" d="M0 500q180-90 380-10t420 0 400-20v230H0z" />
      {castle(70, 330, 1.1, '#e5484d')}{castle(870, 350, 0.95, '#2f7de1')}
      <path fill="#4f9a50" d="M0 590q250-70 520-10t680-30v150H0z" />
      <path fill="#d9b77a" d="M520 700q120-90 40-130h50q120 50 70 130z" />
    </svg>
  );
}

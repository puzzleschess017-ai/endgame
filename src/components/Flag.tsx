import { useId } from 'react';
import type { LangCode } from '../i18n';

/** The five points of a star centred on (cx, cy), radius r, turned by `rotate` degrees (0: a point straight up). */
function star(cx: number, cy: number, r: number, rotate = 0): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.382;
    const angle = ((rotate - 90 + i * 36) * Math.PI) / 180;
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return points.join(' ');
}

function stripes(colors: string[], vertical = false) {
  const size = 20 / colors.length;
  const width = 30 / colors.length;
  return colors.map((color, i) =>
    vertical ? (
      <rect key={i} x={i * width} y={0} width={width} height={20} fill={color} />
    ) : (
      <rect key={i} x={0} y={i * size} width={30} height={size} fill={color} />
    ),
  );
}

/** The flag shown next to a language in the language menu (drawn here, so it looks the same on every system). */
export default function Flag({ code, className = 'w-5 h-[14px]' }: { code: LangCode; className?: string }) {
  const id = useId().replace(/:/g, '');
  let body: React.ReactNode;
  switch (code) {
    case 'en':
      body = (
        <>
          <clipPath id={`${id}t`}>
            <path d="M15,10 h15 v10 z v10 h-15 z h-15 v-10 z v-10 h15 z" />
          </clipPath>
          <rect width="30" height="20" fill="#012169" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#fff" strokeWidth="4" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2.4" clipPath={`url(#${id}t)`} />
          <path d="M15,0 v20 M0,10 h30" stroke="#fff" strokeWidth="6" />
          <path d="M15,0 v20 M0,10 h30" stroke="#C8102E" strokeWidth="3.6" />
        </>
      );
      break;
    case 'ru':
      body = stripes(['#fff', '#0039A6', '#D52B1E']);
      break;
    case 'sr':
      body = stripes(['#C6363C', '#0C4076', '#fff']);
      break;
    case 'tr':
      body = (
        <>
          <rect width="30" height="20" fill="#E30A17" />
          <circle cx="11" cy="10" r="5" fill="#fff" />
          <circle cx="12.25" cy="10" r="4" fill="#E30A17" />
          <polygon points={star(17.6, 10, 2.2, -90)} fill="#fff" />
        </>
      );
      break;
    case 'fa':
      body = (
        <>
          {stripes(['#239F40', '#fff', '#DA0000'])}
          <circle cx="15" cy="10" r="2" fill="none" stroke="#DA0000" strokeWidth="0.9" />
        </>
      );
      break;
    case 'de':
      body = stripes(['#000', '#DD0000', '#FFCE00']);
      break;
    case 'fr':
      body = stripes(['#0055A4', '#fff', '#EF4135'], true);
      break;
    case 'es':
      body = (
        <>
          <rect width="30" height="20" fill="#AA151B" />
          <rect y="5" width="30" height="10" fill="#F1BF00" />
        </>
      );
      break;
    case 'hi':
      body = (
        <>
          {stripes(['#FF9933', '#fff', '#138808'])}
          <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.7" />
          <circle cx="15" cy="10" r="0.6" fill="#000080" />
        </>
      );
      break;
    case 'ja':
      body = (
        <>
          <rect width="30" height="20" fill="#fff" />
          <circle cx="15" cy="10" r="6" fill="#BC002D" />
        </>
      );
      break;
    case 'zh':
      body = (
        <>
          <rect width="30" height="20" fill="#EE1C25" />
          <polygon points={star(5, 5, 3)} fill="#FFFF00" />
          <polygon points={star(10, 2, 1, 23)} fill="#FFFF00" />
          <polygon points={star(12, 4, 1, 45)} fill="#FFFF00" />
          <polygon points={star(12, 7, 1, 70)} fill="#FFFF00" />
          <polygon points={star(10, 9, 1, 20)} fill="#FFFF00" />
        </>
      );
      break;
    case 'pt':
      body = (
        <>
          <rect width="30" height="20" fill="#009C3B" />
          <polygon points="15,2.5 27,10 15,17.5 3,10" fill="#FFDF00" />
          <circle cx="15" cy="10" r="4.4" fill="#002776" />
          <path d="M10.8,9.2 Q15,7.6 19.2,10.6" stroke="#fff" strokeWidth="0.8" fill="none" />
        </>
      );
      break;
  }
  return (
    <svg
      viewBox="0 0 30 20"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`${className} shrink-0 rounded-[3px] ring-1 ring-white/20`}
    >
      {body}
    </svg>
  );
}

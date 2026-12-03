import { memo, useId, type ReactElement } from 'react';
import type { PlantArt as Art } from '../types';
import { PHOTOS, photoSrc } from '../data/photos';

/** Hand-built SVG plant portraits, one friendly illustration style for every plant. */

const POTS: Record<Art['pot'], { body: string; rim: string; shade: string }> = {
  terracotta: { body: '#BC8763', rim: '#A9734F', shade: '#9E6A48' },
  cream: { body: '#EEE5D4', rim: '#DFD2BB', shade: '#D3C4AA' },
  sage: { body: '#AEBCA4', rim: '#98A98E', shade: '#8C9D82' },
  charcoal: { body: '#4C524D', rim: '#3C413D', shade: '#323633' },
};

function rng(seedStr: string) {
  let a = 0;
  for (let i = 0; i < seedStr.length; i++) a = (a * 31 + seedStr.charCodeAt(i)) | 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const leafPath = (len: number, w: number) =>
  `M0 0 C ${w} ${-len * 0.25}, ${w} ${-len * 0.7}, 0 ${-len} C ${-w} ${-len * 0.7}, ${-w} ${-len * 0.25}, 0 0 Z`;

const heartPath = (s: number) =>
  `M0 0 C ${s * 0.9} ${-s * 0.3}, ${s * 0.8} ${-s * 1.05}, 0 ${-s * 0.75} C ${-s * 0.8} ${-s * 1.05}, ${-s * 0.9} ${-s * 0.3}, 0 0 Z`;

type P = [number, number];
const quad = (a: P, c: P, b: P, t: number): P => [
  (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t ** 2 * b[0],
  (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t ** 2 * b[1],
];
const quadAngle = (a: P, c: P, b: P, t: number) => {
  const dx = 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]);
  const dy = 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI + 90; // degrees, 0 = pointing up
};


function Leaf({ x, y, len, w, angle, fill, children }: { x: number; y: number; len: number; w: number; angle: number; fill: string; children?: ReactElement | ReactElement[] }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d={leafPath(len, w)} fill={fill} />
      {children}
    </g>
  );
}

function Flower({ x, y, r, color, center }: { x: number; y: number; r: number; color: string; center: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={0} cy={-r * 0.62} rx={r * 0.48} ry={r * 0.62} fill={color} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.28} fill={center} />
    </g>
  );
}

function drawPlant(art: Art, seed: string, uid: string): { back: ReactElement[]; front: ReactElement[] } {
  const r = rng(seed);
  const { leaf, leafDark, accent } = art;
  const out: ReactElement[] = [];
  const front: ReactElement[] = [];
  let n0 = 0;
  const k = (n: string) => `${n}-${n0++}`;

  switch (art.form) {
    case 'sword': {
      const angles = [-22, -11, -2, 8, 18, 27, -30];
      angles.forEach((a, i) => {
        const len = 82 + r() * 36 - Math.abs(a) * 0.6;
        out.push(
          <Leaf key={k('s')} x={100 + a * 0.5} y={150} len={len} w={10 + r() * 3} angle={a} fill={i % 2 ? leaf : leafDark}>
            <path d={`M0 -6 L0 ${-len + 10}`} stroke={accent} strokeWidth={6} strokeDasharray="3 7" opacity={0.35} />
          </Leaf>,
        );
      });
      break;
    }
    case 'trailing': {
      const vines: [P, P, P][] = [
        [[78, 148], [40, 160], [44, 214]],
        [[122, 148], [168, 156], [158, 206]],
        [[90, 148], [70, 175], [72, 218]],
      ];
      vines.forEach((v) => {
        front.push(<path key={k('v')} d={`M${v[0]} Q${v[1]} ${v[2]}`} stroke={leafDark} strokeWidth={2} fill="none" />);
        for (let t = 0.12; t <= 1; t += 0.17) {
          const [x, y] = quad(v[0], v[1], v[2], t);
          const side = Math.round(t * 10) % 2 ? 1 : -1;
          front.push(
            <g key={k('h')} transform={`translate(${x} ${y}) rotate(${quadAngle(v[0], v[1], v[2], t) + side * 70})`}>
              <path d={heartPath(15 + r() * 4)} fill={r() > 0.5 ? leaf : leafDark} />
              <path d="M0 0 L0 -8" stroke={accent} strokeWidth={3} opacity={0.5} />
            </g>,
          );
        }
      });
      (
        [
          [-58, 26, 20],
          [-30, 44, 24],
          [-8, 58, 26],
          [14, 40, 25],
          [36, 52, 23],
          [60, 24, 20],
          [2, 22, 22],
        ] as const
      ).forEach(([a, h, s], i) =>
        out.push(
          <g key={k('t')} transform={`translate(${100 + a * 0.3} 150) rotate(${a})`}>
            <path d={`M0 0 Q ${a > 0 ? -6 : 6} ${-h / 2} 0 ${-h}`} stroke={leafDark} strokeWidth={2} fill="none" />
            <g transform={`translate(0 ${-h + 4}) rotate(${a * 0.3})`}>
              <path d={heartPath(s)} fill={i % 2 ? leafDark : leaf} />
              <path d={`M0 0 L0 ${-s * 0.55}`} stroke={accent} strokeWidth={3.5} opacity={0.5} />
            </g>
          </g>,
        ),
      );
      break;
    }
    case 'split': {
      const leaves = [
        { a: -44, l: 58, L: 58, w: 34 },
        { a: 38, l: 64, L: 60, w: 35 },
        { a: -8, l: 80, L: 62, w: 37 },
        { a: 66, l: 30, L: 44, w: 26 },
        { a: -72, l: 26, L: 42, w: 25 },
      ];
      leaves.forEach(({ a, l, L, w }, i) => {
        const rad = ((a - 90) * Math.PI) / 180;
        const x = 100 + Math.cos(rad) * l;
        const y = 150 + Math.sin(rad) * l;
        const id = `${uid}-m${i}`;
        const shape = `M0 ${-0.1 * L} C ${0.35 * w} ${0.12 * L}, ${1.05 * w} ${0.05 * L}, ${w} ${-0.45 * L} C ${0.95 * w} ${-0.85 * L}, ${0.3 * w} ${-L}, 0 ${-L} C ${-0.3 * w} ${-L}, ${-0.95 * w} ${-0.85 * L}, ${-w} ${-0.45 * L} C ${-1.05 * w} ${0.05 * L}, ${-0.35 * w} ${0.12 * L}, 0 ${-0.1 * L} Z`;
        out.push(<path key={k('st')} d={`M100 150 Q${100 + (x - 100) * 0.25} ${150 - l * 0.55} ${x} ${y}`} stroke={leafDark} strokeWidth={3} fill="none" strokeLinecap="round" />);
        out.push(
          <g key={k('ml')} transform={`translate(${x} ${y}) rotate(${a * 0.9})`}>
            <mask id={id} maskUnits="userSpaceOnUse" x={-w * 1.3} y={-L * 1.2} width={w * 2.6} height={L * 1.5}>
              <path d={shape} fill="#fff" />
              {[0.22, 0.4, 0.58, 0.75].map((t) => (
                <g key={t} stroke="#000" strokeWidth={L * 0.045} strokeLinecap="round" fill="none">
                  <path d={`M${w * 1.1} ${-L * (t + 0.08)} Q ${w * 0.6} ${-L * (t + 0.02)} ${w * 0.3} ${-L * t}`} />
                  <path d={`M${-w * 1.1} ${-L * (t + 0.08)} Q ${-w * 0.6} ${-L * (t + 0.02)} ${-w * 0.3} ${-L * t}`} />
                </g>
              ))}
              {L > 55 &&
                [0.32, 0.55].map((t) => (
                  <g key={`h${t}`} fill="#000">
                    <ellipse cx={w * 0.17} cy={-L * t} rx={L * 0.02} ry={L * 0.045} />
                    <ellipse cx={-w * 0.17} cy={-L * t} rx={L * 0.02} ry={L * 0.045} />
                  </g>
                ))}
            </mask>
            <g mask={`url(#${id})`}>
              <path d={shape} fill={i % 2 ? leafDark : leaf} />
              <path d={`M0 ${-0.08 * L} L0 ${-L * 0.96}`} stroke={i % 2 ? leaf : leafDark} strokeWidth={1.6} opacity={0.7} />
            </g>
          </g>,
        );
      });
      break;
    }
    case 'zz':
    case 'pinnate': {
      const zz = art.form === 'zz';
      const stems: [P, P, P][] = zz
        ? [
            [[96, 150], [70, 100], [52, 52]],
            [[100, 150], [100, 90], [108, 34]],
            [[104, 150], [132, 104], [150, 60]],
            [[98, 150], [80, 120], [64, 92]],
            [[102, 150], [124, 128], [142, 104]],
          ]
        : [
            [[100, 150], [96, 100], [80, 40]],
            [[100, 150], [106, 96], [124, 44]],
            [[100, 150], [100, 110], [100, 60]],
            [[100, 150], [76, 120], [56, 86]],
            [[100, 150], [126, 120], [146, 90]],
          ];
      stems.forEach((st) => {
        out.push(<path key={k('z')} d={`M${st[0]} Q${st[1]} ${st[2]}`} stroke={zz ? leafDark : '#6B5A3E'} strokeWidth={zz ? 3.4 : 2} fill="none" />);
        const step = zz ? 0.14 : 0.11;
        for (let t = 0.22; t <= 1.001; t += step) {
          const [x, y] = quad(st[0], st[1], st[2], t);
          const ang = quadAngle(st[0], st[1], st[2], t);
          const len = zz ? 15 + t * 4 : 11;
          const w = zz ? 6.5 : 4.2;
          [-1, 1].forEach((side) =>
            out.push(<Leaf key={k('zl')} x={x} y={y} len={len} w={w} angle={ang + side * (zz ? 52 : 62)} fill={side > 0 ? leaf : leafDark} />),
          );
        }
        const [ex, ey] = st[2];
        out.push(<Leaf key={k('tip')} x={ex} y={ey + 2} len={zz ? 16 : 12} w={zz ? 6.5 : 4.2} angle={quadAngle(st[0], st[1], st[2], 1)} fill={leaf} />);
      });
      break;
    }
    case 'herb':
    case 'flowering': {
      const big = art.form === 'flowering';
      const cy = big ? 98 : 108;
      const rx = big ? 54 : 44;
      const ry = big ? 46 : 38;
      for (let i = 0; i < 5; i++) {
        out.push(<path key={k('hs')} d={`M100 150 L${100 + (i - 2) * 14} ${cy + 10}`} stroke={leafDark} strokeWidth={2.4} />);
      }
      const n = big ? 46 : 52;
      for (let i = 0; i < n; i++) {
        const t = r() * Math.PI * 2;
        const d = Math.sqrt(r());
        const x = 100 + Math.cos(t) * rx * d;
        const y = cy + Math.sin(t) * ry * d;
        out.push(<Leaf key={k('hl')} x={x} y={y + 8} len={big ? 22 : 16} w={big ? 8.5 : 7} angle={(x - 100) * 1.4 + (r() - 0.5) * 40} fill={i % 3 ? leaf : leafDark} />);
      }
      if (!big && accent) {
        [[78, 72], [100, 60], [124, 70], [140, 92], [62, 94]].forEach(([x, y]) => {
          for (let j = 0; j < 4; j++) out.push(<circle key={k('fs')} cx={x} cy={y - j * 5} r={2.6 - j * 0.3} fill={accent} />);
        });
      }
      if (big && accent) {
        const center = accent === '#FBF8EF' ? '#E8D88C' : '#F1C75B';
        const fr = accent === '#FBF8EF' ? 7 : accent === '#B4467E' ? 9 : 12;
        const count = accent === '#FBF8EF' ? 11 : accent === '#B4467E' ? 12 : 6;
        for (let i = 0; i < count; i++) {
          const t = r() * Math.PI * 2;
          const d = 0.35 + r() * 0.62;
          out.push(<Flower key={k('fl')} x={100 + Math.cos(t) * rx * d} y={cy + Math.sin(t) * ry * d} r={fr} color={accent} center={center} />);
        }
      }
      break;
    }
    case 'rosette': {
      const angles = [-72, -52, -32, -14, 4, 22, 40, 58, 74, -4, 12];
      angles.forEach((a, i) => {
        const len = 70 - Math.abs(a) * 0.35 + r() * 10;
        out.push(
          <Leaf key={k('r')} x={100} y={150} len={len} w={9} angle={a} fill={i % 2 ? leaf : leafDark}>
            {[0.3, 0.5, 0.7].map((t) => (
              <ellipse key={t} cx={(r() - 0.5) * 6} cy={-len * t} rx={1.6} ry={2.6} fill={accent} opacity={0.75} />
            ))}
          </Leaf>,
        );
      });
      break;
    }
    case 'grass': {
      const spider = !!accent;
      const blades = spider ? 18 : 16;
      for (let i = 0; i < blades; i++) {
        const spread = (i / (blades - 1) - 0.5) * 2;
        const h = spider ? 60 + r() * 20 : 90 + r() * 40;
        const end: P = [100 + spread * (spider ? 82 : 52), 150 - h + Math.abs(spread) * (spider ? 52 : 28)];
        const ctrl: P = [100 + spread * (spider ? 30 : 12), 150 - h * 0.9];
        out.push(
          <path key={k('g')} d={`M${100 + spread * 6} 150 Q${ctrl} ${end}`} stroke={i % 2 ? leaf : leafDark} strokeWidth={spider ? 5 : 4} fill="none" strokeLinecap="round" />,
        );
        if (spider) out.push(<path key={k('gs')} d={`M${100 + spread * 6} 150 Q${ctrl} ${end}`} stroke={accent} strokeWidth={1.4} fill="none" strokeLinecap="round" />);
      }
      if (spider) {
        [[-1, 44, 196], [1, 158, 186]].forEach(([, x, y]) => {
          front.push(<path key={k('ru')} d={`M100 140 Q${x} ${110} ${x} ${y}`} stroke="#C9C79A" strokeWidth={1.4} fill="none" />);
          for (let j = 0; j < 6; j++) {
            front.push(<Leaf key={k('pl')} x={x} y={y + 2} len={14} w={2.8} angle={-70 + j * 28} fill={leaf} />);
          }
        });
      }
      break;
    }
    case 'fern': {
      for (let i = 0; i < 9; i++) {
        const spread = (i / 8 - 0.5) * 2;
        const end: P = [100 + spread * 92, 150 - 70 + Math.abs(spread) * 72];
        const ctrl: P = [100 + spread * 40, 40 + Math.abs(spread) * 20];
        const a: P = [100 + spread * 4, 150];
        out.push(<path key={k('f')} d={`M${a} Q${ctrl} ${end}`} stroke={leafDark} strokeWidth={1.8} fill="none" />);
        for (let t = 0.12; t < 0.98; t += 0.055) {
          const [x, y] = quad(a, ctrl, end, t);
          const ang = quadAngle(a, ctrl, end, t);
          const len = 13 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 3;
          out.push(<Leaf key={k('fl')} x={x} y={y} len={len} w={3} angle={ang - 70} fill={leaf} />);
          out.push(<Leaf key={k('fr')} x={x} y={y} len={len} w={3} angle={ang + 70} fill={i % 2 ? leaf : leafDark} />);
        }
      }
      break;
    }
    case 'coin': {
      const pts: [number, number, number][] = [
        [60, 92, 15], [84, 66, 17], [112, 58, 18], [138, 80, 16], [148, 112, 13], [52, 122, 12], [96, 96, 14], [122, 108, 13], [76, 118, 12],
      ];
      out.push(<path key={k('cs')} d="M100 150 L100 110" stroke={leafDark} strokeWidth={4} />);
      pts.forEach(([x, y, s], i) => {
        out.push(<path key={k('cp')} d={`M100 ${118 + (i % 3) * 8} Q${(100 + x) / 2} ${y + 14} ${x} ${y}`} stroke={leafDark} strokeWidth={1.6} fill="none" />);
        out.push(<circle key={k('cc')} cx={x} cy={y} r={s} fill={i % 2 ? leaf : leafDark} />);
        out.push(<circle key={k('cd')} cx={x} cy={y} r={2} fill={art.tint} opacity={0.7} />);
      });
      break;
    }
    case 'lily': {
      [-56, -36, -18, 0, 18, 38, 58, -8, 10].forEach((a, i) => {
        const len = 78 - Math.abs(a) * 0.4 + r() * 8;
        out.push(<path key={k('ls')} d={`M100 150 L${100 + Math.sin((a * Math.PI) / 180) * len * 0.3} ${150 - len * 0.3}`} stroke={leafDark} strokeWidth={2} />);
        out.push(
          <g key={k('ll')} transform={`translate(100 150) rotate(${a}) translate(0 ${-len * 0.28})`}>
            <path d={leafPath(len * 0.75, 14)} fill={i % 2 ? leaf : leafDark} />
            <path d={`M0 0 L0 ${-len * 0.7}`} stroke={art.tint} strokeWidth={1} opacity={0.5} />
          </g>,
        );
      });
      [[-10, 112], [16, 104]].forEach(([a, h]) => {
        out.push(<path key={k('sp')} d={`M100 150 L${100 + a * 0.8} ${150 - h}`} stroke={leafDark} strokeWidth={2.2} />);
        out.push(
          <g key={k('sf')} transform={`translate(${100 + a * 0.8} ${150 - h + 4}) rotate(${a * 0.6})`}>
            <path d={leafPath(34, 12)} fill={accent} />
            <ellipse cx={0} cy={-13} rx={3} ry={8} fill="#E7DDB0" />
          </g>,
        );
      });
      break;
    }
    case 'spikes': {
      for (let i = 0; i < 26; i++) {
        const a = (r() - 0.5) * 110;
        out.push(<Leaf key={k('lb')} x={100 + a * 0.2} y={150} len={22 + r() * 10} w={2.6} angle={a} fill={leaf} />);
      }
      for (let i = 0; i < 11; i++) {
        const spread = (i / 10 - 0.5) * 2;
        const top: P = [100 + spread * 56, 52 + Math.abs(spread) * 26 + r() * 10];
        out.push(<path key={k('ls')} d={`M${100 + spread * 8} 146 Q${100 + spread * 20} 110 ${top}`} stroke={leafDark} strokeWidth={1.6} fill="none" />);
        for (let j = 0; j < 6; j++) {
          out.push(<ellipse key={k('lf')} cx={top[0] + spread * j * 1.2} cy={top[1] + j * 5} rx={3.4 - j * 0.1} ry={4} fill={accent} opacity={1 - j * 0.06} />);
        }
      }
      break;
    }
    case 'palm': {
      const fronds: [P, P][] = [
        [[64, 70], [30, 108]],
        [[90, 50], [70, 34]],
        [[112, 52], [134, 30]],
        [[138, 72], [172, 104]],
        [[100, 70], [102, 44]],
        [[76, 96], [44, 140]],
        [[124, 98], [160, 140]],
      ];
      fronds.forEach(([c, e], fi) => {
        const a: P = [100, 150];
        out.push(<path key={k('p')} d={`M${a} Q${c} ${e}`} stroke={leafDark} strokeWidth={2} fill="none" />);
        for (let t = 0.3; t < 1; t += 0.07) {
          const [x, y] = quad(a, c, e, t);
          const ang = quadAngle(a, c, e, t);
          [-1, 1].forEach((side) =>
            out.push(<Leaf key={k('pl')} x={x} y={y} len={20 * (1.15 - t * 0.6)} w={2.8} angle={ang + side * 58 + 18} fill={(fi + side) % 2 ? leaf : leafDark} />),
          );
        }
      });
      break;
    }
    case 'needles': {
      for (let i = 0; i < 9; i++) {
        const spread = (i / 8 - 0.5) * 2;
        const top: P = [100 + spread * 46, 50 + Math.abs(spread) * 34 + r() * 14];
        const base: P = [100 + spread * 8, 150];
        out.push(<path key={k('n')} d={`M${base} L${top}`} stroke="#7A6A50" strokeWidth={2.4} />);
        for (let t = 0.12; t < 1; t += 0.07) {
          const x = base[0] + (top[0] - base[0]) * t;
          const y = base[1] + (top[1] - base[1]) * t;
          const ang = (Math.atan2(top[1] - base[1], top[0] - base[0]) * 180) / Math.PI + 90;
          [-1, 1].forEach((side) => out.push(<Leaf key={k('nl')} x={x} y={y} len={13} w={1.8} angle={ang + side * 40} fill={side > 0 ? leaf : leafDark} />));
          if (accent && r() > 0.86) out.push(<circle key={k('nf')} cx={x + 5} cy={y - 3} r={2.4} fill={accent} />);
        }
      }
      break;
    }
  }
  return { back: out, front };
}

export const PlantArt = memo(function PlantArt({ art, seed, label, className }: { art: Art; seed: string; label?: string; className?: string }) {
  const uid = useId().replace(/:/g, '');
  // A real photo when we have one for this plant; the illustration otherwise.
  if (PHOTOS[seed]) {
    return (
      <img
        src={photoSrc(seed)}
        className={`plant-photo${className ? ` ${className}` : ''}`}
        alt={label ?? ''}
        aria-hidden={label ? undefined : true}
        loading="lazy"
        decoding="async"
      />
    );
  }
  const pot = POTS[art.pot];
  const { back, front } = drawPlant(art, seed, uid);
  return (
    <svg
      viewBox="0 0 200 220"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <ellipse cx="100" cy="210" rx="56" ry="6" fill="#1F2A22" opacity="0.08" />
      {back}
      <path d="M60 156 L140 156 L131 206 Q130 210 126 210 L74 210 Q70 210 69 206 Z" fill={pot.body} />
      <path d="M60 156 L140 156 L138 166 L62 166 Z" fill={pot.shade} opacity="0.35" />
      <rect x="54" y="144" width="92" height="15" rx="4" fill={pot.rim} />
      <ellipse cx="100" cy="146" rx="40" ry="3" fill="#3B2C20" opacity="0.35" />
      {front}
    </svg>
  );
});

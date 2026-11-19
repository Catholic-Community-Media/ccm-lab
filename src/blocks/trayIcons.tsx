import type { ReactNode } from 'react'

// Wireframe sketches for the module tray (like eCatholic's "Add section" tiles): a light-blue frame, grey shapes, a blue accent.
// Decorative only (aria-hidden): the module name under each tile is the accessible label. Editor chrome is always light.
const FRAME = '#8fb4e3'
const BG = '#f4f8fe'
const GREY = '#cdd5e0'
const MID = '#a7b3c4'
const BLUE = '#9dbbea'

const Frame = ({ children }: { children: ReactNode }) => (
  <svg className="pe-tile__art" viewBox="0 0 120 70" width="120" height="70" aria-hidden="true" focusable="false">
    <rect x="1" y="1" width="118" height="68" rx="5" fill={BG} stroke={FRAME} strokeWidth="1.5" />
    {children}
  </svg>
)
const Lines = ({ x, y, w, n = 3, gap = 8, last = 0.6 }: { x: number; y: number; w: number; n?: number; gap?: number; last?: number }) => (
  <>{Array.from({ length: n }, (_, i) => <rect key={i} x={x} y={y + i * gap} width={i === n - 1 ? w * last : w} height="4" rx="2" fill={GREY} />)}</>
)
const Picture = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx="3" fill={BLUE} />
    <circle cx={x + w * 0.26} cy={y + h * 0.3} r={Math.min(w, h) * 0.1} fill={BG} />
    <path d={`M${x} ${y + h} L${x + w * 0.38} ${y + h * 0.5} L${x + w * 0.6} ${y + h * 0.78} L${x + w * 0.76} ${y + h * 0.58} L${x + w} ${y + h} Z`} fill={BG} opacity=".85" />
  </>
)
const Play = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <>
    <circle cx={cx} cy={cy} r={r} fill={BG} />
    <path d={`M${cx - r * 0.3} ${cy - r * 0.5} L${cx + r * 0.55} ${cy} L${cx - r * 0.3} ${cy + r * 0.5} Z`} fill={MID} />
  </>
)
const Pill = ({ x, y, w, fill = MID }: { x: number; y: number; w: number; fill?: string }) => <rect x={x} y={y} width={w} height="10" rx="5" fill={fill} />

export const TRAY_ICONS: Record<string, ReactNode> = {
  Text: <Frame><rect x="14" y="14" width="40" height="6" rx="3" fill={MID} /><Lines x={14} y={28} w={92} n={4} gap={9} /></Frame>,
  TextImage: <Frame><Lines x={12} y={16} w={50} n={5} gap={9} /><Picture x={70} y={14} w={38} h={42} /></Frame>,
  Columns: <Frame><rect x="12" y="12" width="45" height="46" rx="3" fill="none" stroke={BLUE} strokeWidth="1.5" /><rect x="63" y="12" width="45" height="46" rx="3" fill="none" stroke={BLUE} strokeWidth="1.5" /><Lines x={18} y={20} w={33} n={4} gap={9} /><Lines x={69} y={20} w={33} n={4} gap={9} /></Frame>,
  Image: <Frame><Picture x={12} y={10} w={96} h={50} /></Frame>,
  Buttons: <Frame><Pill x={14} y={30} w={44} fill={BLUE} /><Pill x={64} y={30} w={44} fill={GREY} /></Frame>,
  Links: <Frame>{[16, 29, 42].map((y) => <g key={y}><rect x="14" y={y} width="62" height="5" rx="2.5" fill={BLUE} /><path d={`M100 ${y - 1} l5 3.5 l-5 3.5`} fill="none" stroke={MID} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></g>)}<rect x="14" y="55" width="40" height="3" rx="1.5" fill={GREY} /></Frame>,
  Documents: <Frame>{[16, 46].map((x) => <g key={x}><path d={`M${x} 12 h22 l9 9 v33 h-31 Z`} fill="#fff" stroke={MID} strokeWidth="1.5" strokeLinejoin="round" /><path d={`M${x + 22} 12 v9 h9`} fill="none" stroke={MID} strokeWidth="1.5" strokeLinejoin="round" /><rect x={x + 5} y="36" width="21" height="4" rx="2" fill={BLUE} /><rect x={x + 5} y="44" width="14" height="3" rx="1.5" fill={GREY} /></g>)}<Lines x={84} y={22} w={24} n={3} gap={9} /></Frame>,
  People: <Frame>{[26, 60, 94].map((cx) => <g key={cx}><circle cx={cx} cy="26" r="10" fill={BLUE} /><rect x={cx - 13} y="43" width="26" height="4" rx="2" fill={MID} /><rect x={cx - 9} y="51" width="18" height="3" rx="1.5" fill={GREY} /></g>)}</Frame>,
  SideNav: <Frame><rect x="1" y="1" width="36" height="68" rx="5" fill="#e6effb" />{[14, 25, 36, 47].map((y, i) => <rect key={y} x="9" y={y} width={i === 1 ? 22 : 18} height="5" rx="2.5" fill={i === 1 ? MID : BLUE} />)}<rect x="46" y="14" width="40" height="6" rx="3" fill={MID} /><Lines x={46} y={28} w={62} n={4} gap={9} /></Frame>,
  YouTube: <Frame><rect x="14" y="10" width="92" height="50" rx="4" fill={BLUE} /><rect x="42" y="23" width="36" height="24" rx="7" fill={MID} /><path d="M56 29 L68 35 L56 41 Z" fill={BG} /></Frame>,
  Vimeo: <Frame><rect x="14" y="10" width="92" height="50" rx="4" fill={BLUE} /><Play cx={60} cy={35} r={13} /><rect x="14" y="53" width="60" height="7" fill={MID} opacity=".7" /><rect x="14" y="55" width="30" height="3" rx="1.5" fill={BG} /></Frame>,
  LatestVideos: <Frame>{[8, 43, 78].map((x) => <g key={x}><rect x={x} y="14" width="34" height="26" rx="3" fill={BLUE} /><Play cx={x + 17} cy={27} r={7} /><rect x={x} y="45" width="30" height="4" rx="2" fill={MID} /><rect x={x} y="53" width="20" height="3" rx="1.5" fill={GREY} /></g>)}</Frame>,
  GoogleMap: <Frame><path d="M1 46 L40 30 L78 44 L119 24 V64 a5 5 0 0 1 -5 5 H6 a5 5 0 0 1 -5 -5 Z" fill="#e6effb" /><path d="M1 46 L40 30 L78 44 L119 24" fill="none" stroke={GREY} strokeWidth="3" /><path d="M60 9 a11 11 0 0 1 11 11 c0 8 -11 22 -11 22 S49 28 49 20 A11 11 0 0 1 60 9 Z" fill={MID} /><circle cx="60" cy="20" r="4" fill={BG} /></Frame>,
  Donate: <Frame><path d="M60 38 c-14 -9 -17 -15 -17 -20 a8.5 8.5 0 0 1 17 -3 a8.5 8.5 0 0 1 17 3 c0 5 -3 11 -17 20 Z" fill={BLUE} /><Pill x={38} y={46} w={44} fill={MID} /></Frame>,
  PrayerIntentions: <Frame><path d="M60 10 a10 10 0 0 1 10 10 c0 8 -10 14 -10 14 s-10 -6 -10 -14 a10 10 0 0 1 10 -10 Z" fill={BLUE} /><Pill x={34} y={42} w={52} fill={MID} /><Pill x={44} y={54} w={32} fill={GREY} /></Frame>,
  UpcomingEvents: <Frame><rect x="22" y="10" width="76" height="52" rx="4" fill="#fff" stroke={BLUE} strokeWidth="1.5" /><rect x="22" y="10" width="76" height="11" rx="4" fill={BLUE} />{[0, 1, 2, 3].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={28 + c * 17} y={27 + r * 16} width="13" height="11" rx="2" fill={c === 1 && r === 0 ? MID : GREY} />))}</Frame>,
  TodayInTheChurch: <Frame><rect x="22" y="10" width="76" height="52" rx="4" fill="#fff" stroke={BLUE} strokeWidth="1.5" /><rect x="22" y="10" width="76" height="7" rx="3" fill={MID} /><rect x="30" y="25" width="50" height="6" rx="2" fill={BLUE} /><rect x="30" y="37" width="36" height="4" rx="2" fill={GREY} /><rect x="30" y="46" width="42" height="4" rx="2" fill={GREY} /></Frame>,
  LatestNews: <Frame>{[0, 1].map((c) => <g key={c}><rect x={22 + c * 40} y="10" width="36" height="22" rx="3" fill={c === 0 ? MID : GREY} /><rect x={22 + c * 40} y="36" width="34" height="5" rx="2" fill={BLUE} /><rect x={22 + c * 40} y="45" width="28" height="4" rx="2" fill={GREY} /><rect x={22 + c * 40} y="53" width="20" height="4" rx="2" fill={GREY} /></g>)}</Frame>,
  Form: <Frame><rect x="30" y="10" width="60" height="8" rx="3" fill={MID} /><rect x="30" y="22" width="60" height="8" rx="3" fill={MID} /><rect x="30" y="34" width="60" height="8" rx="3" fill={MID} /><Pill x={30} y={48} w={26} fill={BLUE} /></Frame>,
  Embed: <Frame><path d="M45 22 l-14 13 l14 13 M75 22 l14 13 l-14 13" fill="none" stroke={MID} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M65 18 l-10 34" stroke={BLUE} strokeWidth="4" strokeLinecap="round" /></Frame>,
  Headline: <Frame><Picture x={6} y={6} w={108} h={58} /><rect x="6" y="6" width="108" height="58" rx="3" fill="#1f2f66" opacity=".55" /><rect x="20" y="20" width="62" height="8" rx="4" fill="#fff" /><rect x="20" y="33" width="46" height="4" rx="2" fill="#fff" opacity=".7" /><Pill x={20} y={44} w={26} fill="#f5b700" /></Frame>,
  Cards: <Frame>{[7, 43, 79].map((x) => <g key={x}><rect x={x} y="10" width="34" height="50" rx="3" fill="#fff" stroke={BLUE} strokeWidth="1.2" /><Picture x={x + 3} y={13} w={28} h={18} /><rect x={x + 4} y="36" width="24" height="4" rx="2" fill={MID} /><rect x={x + 4} y="44" width="26" height="3" rx="1.5" fill={GREY} /><rect x={x + 4} y="51" width="14" height="3" rx="1.5" fill={BLUE} /></g>)}</Frame>,
}

/** Module labels as the config names them, so a drag preview (which Puck labels by name, not type) still finds its sketch. */
export const TRAY_LABELS: Record<string, string> = {
  Text: 'Text', TextImage: 'Text + image', Columns: 'Columns', Image: 'Image', Buttons: 'Buttons', Links: 'Links', Documents: 'Documents (PDFs)',
  People: 'People (staff)', SideNav: 'Side menu', YouTube: 'YouTube video or playlist', Vimeo: 'Vimeo video', LatestVideos: 'Latest videos',
  GoogleMap: 'Map', Donate: 'Zeffy form', Embed: 'Embed (admins)', Headline: 'Headline', Cards: 'Cards', Form: 'Form', PrayerIntentions: 'Prayer intentions', UpcomingEvents: 'Upcoming events', LatestNews: 'Latest news', TodayInTheChurch: 'Today in the Church',
}

/**
 * Puck's `drawerItem` override: a sketch above Puck's own item (name + drag handle). Puck's item stays the child, so the
 * drag handle, drag preview and keyboard drag behave exactly as before. Module-level so its identity never changes.
 */
export function TrayItem({ children, name }: { children: ReactNode; name: string }) {
  const type = Object.hasOwn(TRAY_ICONS, name) ? name : Object.keys(TRAY_LABELS).find((k) => TRAY_LABELS[k] === name)
  return (
    <div className="pe-tile">
      {type ? TRAY_ICONS[type] : null}
      {children}
    </div>
  )
}

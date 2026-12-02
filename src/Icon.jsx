import { brandImageProps } from './branding.js'

const shapes = {
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></>,
  queue: <><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></>,
  clock: <><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
  moon: <path d="M20.9 13.2A9 9 0 0 1 10.8 3.1a9 9 0 1 0 10.1 10.1Z"/>,
  monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  bolt: <path d="M13 2 4 14h7l-1 8 10-12h-7l1-8Z"/>,
  play: <path d="m9 5 11 7-11 7V5Z" fill="currentColor" strokeLinejoin="round"/>,
  pause: <><path d="M9 5v14m6-14v14" strokeWidth="2.8"/></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  filter: <><path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="8" cy="7" r="1.4" fill="currentColor"/></>,
  file: <><path d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h4M9 12h5m-5 4h5"/></>,
  book: <><path d="M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13"/><path d="M8 7h7m-7 4h5"/></>,
  inbox: <><path d="M4 5h16l2 9v5H2v-5l2-9Z"/><path d="M2 14h6l2 3h4l2-3h6"/></>,
  water: <path d="M12 3c2.8 4.1 5.8 7.5 5.8 11.2a5.8 5.8 0 1 1-11.6 0C6.2 10.5 9.2 7.1 12 3Z"/>,
  walk: <><circle cx="14" cy="4.5" r="1.8"/><path d="m6 21 4-6 3 2 1 4m-5-8 2-5 4 4h4M7 12l4-4"/></>,
  shield: <><path d="M12 22s7-3.3 7-10V5l-7-3-7 3v7c0 6.7 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/></>,
  edit: <><path d="m14 5 5 5M5 19l4-.8 11-11a2 2 0 0 0-3-3l-11 11L5 19Z"/></>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/></>,
  bold: <><path d="M7 4h6a4 4 0 0 1 0 8H7V4Zm0 8h7a4 4 0 0 1 0 8H7v-8Z"/></>,
  italic: <path d="M11 4h8M5 20h8M15 4 9 20"/>,
  underline: <path d="M6 4v7a6 6 0 0 0 12 0V4M4 21h16"/>,
  heading: <path d="M5 5v14M19 5v14M5 12h14"/>,
  checklist: <><path d="m3 6 2 2 4-4m3 3h9m-9 10h9"/><rect x="3" y="14" width="6" height="6" rx="1"/></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2"/></>,
  download: <path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>,
  upload: <path d="M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5"/>,
  heart: <path d="M12 20 4 12a4.7 4.7 0 0 1 8-4 4.7 4.7 0 0 1 8 4l-8 8Z"/>,
}

export default function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {Object.hasOwn(shapes, name) ? shapes[name] : shapes.file}
    </svg>
  )
}

export function BrandImage({ kind, size = 28, alt = '' }) {
  return (
    <span className="brand-art" style={{ '--brand-art-height': size + 'px' }} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      <img className="brand-art-light" {...brandImageProps(kind, 'light')} alt="" />
      <img className="brand-art-dark" {...brandImageProps(kind, 'dark')} alt="" />
    </span>
  )
}

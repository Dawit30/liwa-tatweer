"use client";

import { CAT_COLOR, GEO, dunes, pois, roadNodes, roads, zones, type Pt } from "@/lib/festivalMap";

/**
 * Tilted, heading-up view of the festival map, drawn as plain SVG with a small
 * perspective camera in JS (no tiles, no WebGL, works offline). Zones lie on the
 * ground; dunes, tents and buildings are raised so the scene reads as 3D.
 */

type V3 = [number, number, number]; // forward, right, up (map units, relative to the camera target)

const NEAR = 4;
const PITCH = (32 * Math.PI) / 180;

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Small stable hash so scenery doesn't jump between renders. */
const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/**
 * The perspective camera of the tilted view: it sits behind and above `center`,
 * looking along `heading`. Shared by the renderer and by MapView (taps and drags).
 */
export function camera3D(center: Pt, heading: number, w: number, h: number, zoom: number) {
  const a = ((heading - GEO.rotation) * Math.PI) / 180;
  const fx = Math.sin(a), fy = -Math.cos(a); // forward in map coords
  const rx = Math.cos(a), ry = Math.sin(a); // right in map coords
  const dist = 170 / zoom; // camera distance from the target
  const camBack = dist * Math.cos(PITCH);
  const camUp = dist * Math.sin(PITCH);
  const focal = Math.max(w, h) * 0.95;
  const cx = w / 2;
  const cy = h * 0.62;
  const cosP = Math.cos(PITCH), sinP = Math.sin(PITCH);
  const toV = (p: Pt, z = 0): V3 => {
    const dx = p[0] - center[0], dy = p[1] - center[1];
    return [dx * fx + dy * fy, dx * rx + dy * ry, z];
  };
  const depth = (v: V3) => (v[0] + camBack) * cosP - (v[2] - camUp) * sinP;
  const proj = (v: V3): [number, number] => {
    const d = depth(v);
    const up = (v[0] + camBack) * sinP + (v[2] - camUp) * cosP;
    return [cx + (focal * v[1]) / d, cy - (focal * up) / d];
  };
  /** Screen pixel to the map point on the ground under it (null above the horizon). */
  const unproject = (sx: number, sy: number): Pt | null => {
    const u = -(sy - cy) / focal;
    const den = sinP - u * cosP;
    if (den <= 0.02) return null;
    const d = camUp / den;
    const fwd = -camBack + d * cosP + u * d * sinP;
    const right = ((sx - cx) / focal) * d;
    return [center[0] + fwd * fx + right * rx, center[1] + fwd * fy + right * ry];
  };
  return { toV, depth, proj, unproject, cx, cy, focal };
}

export function Map3D(props: {
  center: Pt;
  heading: number; // degrees from north, clockwise
  w: number;
  h: number;
  zoom: number; // 1 = default; larger = closer
  path: Pt[] | null;
  destId: string | null;
  me: Pt | null;
  live: boolean;
  label: (id: string) => string;
}) {
  const { center, w, h } = props;
  const { toV, depth, proj, cy, focal } = camera3D(center, props.heading, w, h, props.zoom);

  /** Clip a polygon to the near plane, then project. */
  const clipProj = (poly: V3[]): [number, number][] | null => {
    const out: V3[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const dp = depth(p) - NEAR, dq = depth(q) - NEAR;
      if (dp >= 0) out.push(p);
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]);
      }
    }
    return out.length >= 2 ? out.map(proj) : null;
  };
  const pts = (s: [number, number][]) => s.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const far = (v: V3) => depth(v) > 1600;

  // Horizon line (where the ground meets the sky).
  const horizon = cy - focal * Math.tan(PITCH);

  /* ground: zones, roads, route */
  const ground: React.ReactNode[] = [];
  zones.forEach((z, i) => {
    const s = clipProj(z.pts.map((p) => toV(p)));
    if (s && s.length > 2) ground.push(<polygon key={`z${i}`} points={pts(s)} fill={CAT_COLOR[z.cat]} opacity={0.8} />);
  });
  roads.forEach(([ka, kb]) => {
    const s = clipProj([toV(roadNodes[ka], 0.05), toV(roadNodes[kb], 0.05)]);
    if (s) ground.push(<polyline key={ka + kb} points={pts(s)} stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.95} />);
  });
  if (props.path && props.path.length > 1) {
    const segs: [number, number][][] = [];
    for (let i = 1; i < props.path.length; i++) {
      const s = clipProj([toV(props.path[i - 1], 0.1), toV(props.path[i], 0.1)]);
      if (s) segs.push(s);
    }
    segs.forEach((s, i) => ground.push(<polyline key={`rw${i}`} points={pts(s)} stroke="#fff" strokeWidth={10} strokeLinecap="round" fill="none" />));
    segs.forEach((s, i) =>
      ground.push(<polyline key={`r${i}`} className="fmap-route" points={pts(s)} stroke="#3E6B48" strokeWidth={6} strokeLinecap="round" strokeDasharray="14 9" fill="none" />),
    );
  }

  /* raised scenery: faces sorted far to near */
  type Face = { d: number; node: React.ReactNode };
  const faces: Face[] = [];
  const light = (nx: number, ny: number) => 0.78 + 0.22 * (nx * -0.6 + ny * -0.8); // light from the north-west

  // Dunes: a ring of 8 points rising to a soft ridge.
  dunes.forEach((du, di) => {
    const ring: Pt[] = [];
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * Math.PI * 2;
      const stretch = 1 + 0.35 * Math.cos(t); // elongated east-west like real dunes
      ring.push([du.at[0] + Math.cos(t) * du.r * stretch, du.at[1] + Math.sin(t) * du.r * 0.6]);
    }
    const peak: V3 = toV([du.at[0] - du.r * 0.15, du.at[1] - du.r * 0.1], du.h);
    if (far(peak)) return;
    for (let k = 0; k < 8; k++) {
      const p = ring[k], q = ring[(k + 1) % 8];
      const tri = [toV(p), toV(q), peak];
      const s = clipProj(tri);
      if (!s || s.length < 3) continue;
      const mx = (p[0] + q[0]) / 2 - du.at[0], my = (p[1] + q[1]) / 2 - du.at[1];
      const len = Math.hypot(mx, my) || 1;
      faces.push({
        d: (depth(tri[0]) + depth(tri[1]) + depth(tri[2])) / 3,
        node: <polygon key={`d${di}-${k}`} points={pts(s)} fill={shade("#E3C793", light(mx / len, my / len))} />,
      });
    }
  });

  // Buildings at facilities and activities, tents at camps.
  pois.forEach((p) => {
    if (p.cat === "parking") return;
    const v0 = toV(p.at);
    if (depth(v0) < 45 || far(v0)) return;
    const hv = hash(p.id);
    const col = CAT_COLOR[p.cat];
    if (p.cat === "accommodation") {
      // tent: pyramid
      const r = 7;
      const base: Pt[] = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => [p.at[0] + x, p.at[1] + y]);
      const top = toV(p.at, 10);
      base.forEach((b, k) => {
        const c = base[(k + 1) % 4];
        const tri = [toV(b), toV(c), top];
        const s = clipProj(tri);
        if (!s || s.length < 3) return;
        const nx = (b[0] + c[0]) / 2 - p.at[0], ny = (b[1] + c[1]) / 2 - p.at[1];
        faces.push({
          d: (depth(tri[0]) + depth(tri[1]) + depth(tri[2])) / 3,
          node: <polygon key={`t${p.id}${k}`} points={pts(s)} fill={shade("#F4EEDF", light(nx / r, ny / r))} stroke={shade(col, 0.9)} strokeWidth={0.6} />,
        });
      });
      return;
    }
    // building: box
    const r = p.cat === "hub" ? 8 : 5 + (hv % 3);
    const bh = p.cat === "hub" ? 14 : 6 + (hv % 9);
    const base: Pt[] = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => [p.at[0] + x, p.at[1] + y]);
    base.forEach((b, k) => {
      const c = base[(k + 1) % 4];
      const quad = [toV(b), toV(c), toV(c, bh), toV(b, bh)];
      const s = clipProj(quad);
      if (!s || s.length < 3) return;
      const nx = (b[0] + c[0]) / 2 - p.at[0], ny = (b[1] + c[1]) / 2 - p.at[1];
      faces.push({
        d: quad.reduce((sum, v) => sum + depth(v), 0) / 4,
        node: <polygon key={`w${p.id}${k}`} points={pts(s)} fill={shade(col, light(nx / r, ny / r) * 0.95)} />,
      });
    });
    const roof = base.map((b) => toV(b, bh));
    const s = clipProj(roof);
    if (s && s.length > 2)
      faces.push({ d: roof.reduce((sum, v) => sum + depth(v), 0) / 4 - 0.5, node: <polygon key={`f${p.id}`} points={pts(s)} fill={shade(col, 1.35)} /> });
  });
  faces.sort((x, y) => y.d - x.d);

  /* destination pin and labels (billboards) */
  const dest = pois.find((p) => p.id === props.destId);
  let destPin: React.ReactNode = null;
  if (dest) {
    const v = toV(dest.at, 18);
    if (depth(v) > NEAR) {
      const [x, y] = proj(v);
      const s = Math.max(0.7, Math.min(1.8, 260 / depth(v)));
      destPin = (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 0 C-4 -8 -12 -12 -12 -22 A12 12 0 1 1 12 -22 C12 -12 4 -8 0 0Z" fill="#BF6440" stroke="#fff" strokeWidth={2.5} />
          <circle cy={-22} r={5} fill="#fff" />
          <text y={-40} textAnchor="middle" fontSize={13} fontWeight={700} fill="#2C3520" stroke="#FAF7F1" strokeWidth={4} paintOrder="stroke">
            {props.label(dest.id)}
          </text>
        </g>
      );
    }
  }
  const labels = pois
    .filter((p) => p.id !== props.destId && p.cat !== "parking")
    .map((p) => ({ p, v: toV(p.at, 16) }))
    .filter(({ v }) => depth(v) > NEAR + 10 && depth(v) < 320)
    .sort((x, y) => depth(y.v) - depth(x.v))
    .slice(-8)
    .map(({ p, v }) => {
      const [x, y] = proj(v);
      return (
        <text key={`l${p.id}`} x={x} y={y} textAnchor="middle" fontSize={11} fontWeight={700} fill="#2C3520" stroke="#FAF7F1" strokeWidth={3} paintOrder="stroke" opacity={0.9}>
          {props.label(p.id)}
        </text>
      );
    });

  /* me: an arrow pointing up the screen (heading-up) */
  let meNode: React.ReactNode = null;
  if (props.me) {
    const v = toV(props.me, 0.2);
    if (depth(v) > NEAR) {
      const [x, y] = proj(v);
      meNode = (
        <g transform={`translate(${x} ${y})`}>
          <ellipse rx={18} ry={7} fill="#2F7DE1" opacity={0.18} />
          <path d="M0 -20 L11 6 L0 0 L-11 6 Z" fill={props.live ? "#2F7DE1" : "#7B8794"} stroke="#fff" strokeWidth={2.5} strokeLinejoin="round" />
        </g>
      );
    }
  }

  // North marker for the compass badge.
  const northDeg = -(props.heading - GEO.rotation);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="fmap-3d" aria-hidden="true">
      <defs>
        <linearGradient id="f3sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFD9EE" />
          <stop offset="1" stopColor="#F6E9D2" />
        </linearGradient>
        <linearGradient id="f3haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6E9D2" stopOpacity="1" />
          <stop offset="1" stopColor="#F6E9D2" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill="#EBDDBF" />
      {ground}
      {faces.map((f) => f.node)}
      {labels}
      {destPin}
      {meNode}
      {/* sky and distance haze */}
      <rect width={w} height={Math.max(0, horizon)} fill="url(#f3sky)" />
      <rect y={Math.max(0, horizon) - 1} width={w} height={60} fill="url(#f3haze)" />
      <g transform={`translate(${w - 64} ${h - 30})`}>
        <circle r={14} fill="#fff" opacity={0.92} />
        <g transform={`rotate(${northDeg})`}>
          <path d="M0 -10 L4 0 L-4 0 Z" fill="#BF6440" />
          <path d="M0 10 L4 0 L-4 0 Z" fill="#9AA09A" />
        </g>
      </g>
    </svg>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import {
  CAT_COLOR,
  CAT_LABEL,
  GEO,
  GUIDE_T,
  MAP_H,
  MAP_T,
  MAP_W,
  ONSITE_RADIUS_M,
  bearing,
  distM,
  geoToMap,
  getPoi,
  nextTarget,
  pathLength,
  pointAlong,
  pois,
  progressOn,
  roadNodes,
  roads,
  route,
  turnsOf,
  zones,
  type Cat,
  type Poi,
  type Pt,
} from "@/lib/festivalMap";
import { hubMapsUrl } from "@/lib/data";
import { num } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { TopBar } from "@/components/ui";
import { GuideAvatar, GuideFigure } from "@/components/map/GuideAvatar";
import { Map3D, camera3D } from "@/components/map/Map3D";
import { useGuideVoice } from "@/components/map/useGuideVoice";
import { soonClip } from "@/lib/guideAudio";

const CAL_KEY = "liwa:mapcal";
const GUIDE_KEY = "liwa:mapguide";
const WALK_M_PER_MIN = 78; // about 1.3 m/s
const ARRIVE_M = 15;
/** Farther than this from the planned route counts as off route (GPS accuracy can raise it). */
const OFF_ROUTE_M = 30;
/** A demo position moved farther than this is a jump, not a stray: plan again quietly. */
const JUMP_M = 150;
/** Voice guide: warn this far before a turn, then say "now" this close to it. */
const SOON_M = 60;
const NOW_M = 15;
const CATS: Cat[] = ["hub", "activation", "facility", "accommodation", "parking"];

type Source = "gps" | "demo" | null;
type GpsState = "idle" | "locating" | "live" | "offsite" | "denied";
type View = { x: number; y: number; w: number };

/** Relative turn in degrees, -180..180 (negative = left). */
const rel = (target: number, heading: number) => ((target - heading + 540) % 360) - 180;

interface OrientationEventIOS extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}
type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

export function MapView() {
  const { tr, lang, showToast } = useStore();
  const params = useSearchParams();

  const [destId, setDestId] = useState<string | null>(() => (getPoi(params.get("to")) ? params.get("to") : null));
  const [cat, setCat] = useState<Cat | "all">("all");
  const [query, setQuery] = useState("");

  // position, in map units
  const [rawGps, setRawGps] = useState<Pt | null>(null);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [gps, setGps] = useState<GpsState>("idle");
  const [demoPos, setDemoPos] = useState<Pt | null>(null);
  const [cal, setCal] = useState<Pt>([0, 0]);
  const [calibrating, setCalibrating] = useState(false);

  // heading, degrees from north
  const [compass, setCompass] = useState<number | null>(null);
  const [course, setCourse] = useState<number | null>(null);
  const [needsCompassTap, setNeedsCompassTap] = useState(false);

  const [sim, setSim] = useState(false);
  const [ar, setAr] = useState(false);

  // Demo mode (simulated walk, tapped position) wins over GPS until "show my location" is pressed,
  // so a GPS fix arriving mid-simulation can't yank the dot back.
  const [demoMode, setDemoMode] = useState(false);
  const live = gps === "live" && rawGps !== null && !demoMode;
  const pos: Pt | null = live ? [rawGps[0] + cal[0], rawGps[1] + cal[1]] : demoPos;
  const source: Source = live ? "gps" : demoPos ? "demo" : null;
  const heading = compass ?? course;
  const dest = getPoi(destId);

  /* ---------- calibration (saved per phone) ---------- */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CAL_KEY) || "null");
      if (Array.isArray(saved) && saved.length === 2) setCal([Number(saved[0]) || 0, Number(saved[1]) || 0]);
    } catch {
      /* ignore */
    }
  }, []);
  const saveCal = (c: Pt) => {
    setCal(c);
    try {
      localStorage.setItem(CAL_KEY, JSON.stringify(c));
    } catch {
      /* ignore */
    }
  };

  /* ---------- live GPS ---------- */
  const watchId = useRef<number | null>(null);
  const startGps = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGps("denied");
      return;
    }
    if (watchId.current !== null) return;
    setGps("locating");
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const u = geoToMap(p.coords.latitude, p.coords.longitude);
        const centre: Pt = [MAP_W / 2, MAP_H / 2];
        if (distM(u, centre) > ONSITE_RADIUS_M) {
          setGps("offsite");
          setRawGps(null);
          return;
        }
        setGps("live");
        setRawGps(u);
        setAccuracyM(p.coords.accuracy);
        if (p.coords.heading !== null && !Number.isNaN(p.coords.heading) && (p.coords.speed ?? 0) > 0.6) setCourse(p.coords.heading);
      },
      (err) => setGps(err.code === err.PERMISSION_DENIED ? "denied" : "offsite"),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
    );
  }, []);
  useEffect(() => {
    startGps();
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    };
  }, [startGps]);

  /* ---------- compass ---------- */
  const listening = useRef(false);
  const listenCompass = useCallback(() => {
    if (listening.current) return;
    listening.current = true;
    const screenAngle = () => (typeof screen !== "undefined" && screen.orientation ? screen.orientation.angle : 0);
    // Sensors fire ~60 times a second; re-rendering the map that often froze phones (most of all
    // the 3D view). Smooth the reading and commit it at most ~8 times a second, and only when it moves.
    let smooth: number | null = null;
    let shown: number | null = null;
    let last = 0;
    const push = (raw: number) => {
      const h = ((raw % 360) + 360) % 360;
      smooth = smooth === null ? h : (smooth + rel(h, smooth) * 0.3 + 360) % 360;
      const now = performance.now();
      if (now - last < 120) return;
      if (shown !== null && Math.abs(rel(smooth, shown)) < 2) return;
      last = now;
      shown = smooth;
      setCompass(Math.round(smooth));
    };
    const onIOS = (e: Event) => {
      const h = (e as OrientationEventIOS).webkitCompassHeading;
      if (typeof h === "number") push(h + screenAngle());
    };
    const onAbs = (e: Event) => {
      const a = (e as DeviceOrientationEvent).alpha;
      if (typeof a === "number") push(360 - a + screenAngle());
    };
    window.addEventListener("deviceorientation", onIOS);
    window.addEventListener("deviceorientationabsolute", onAbs);
  }, []);
  useEffect(() => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;
    const ctor = DeviceOrientationEvent as OrientationCtor;
    if (typeof ctor.requestPermission === "function") setNeedsCompassTap(true);
    else listenCompass();
  }, [listenCompass]);
  const askCompass = async () => {
    const ctor = DeviceOrientationEvent as OrientationCtor;
    try {
      if ((await ctor.requestPermission?.()) === "granted") {
        setNeedsCompassTap(false);
        listenCompass();
      }
    } catch {
      setNeedsCompassTap(false);
    }
  };

  /* ---------- route: a planned path, followed until the walker strays ---------- */
  const [plan, setPlan] = useState<{ pts: Pt[]; dest: string; n: number; kind: "start" | "reroute" | "jump" } | null>(null);
  const planN = useRef(0);
  const [offNotice, setOffNotice] = useState(0);
  const posKey = pos ? `${pos[0].toFixed(1)},${pos[1].toFixed(1)}` : "";
  useEffect(() => {
    if (!pos || !dest) {
      setPlan(null);
      return;
    }
    if (!plan || plan.dest !== dest.id) {
      setPlan({ pts: route(pos, dest.at), dest: dest.id, n: ++planN.current, kind: "start" });
      return;
    }
    const pr = progressOn(plan.pts, pos);
    const offM = pr.off * GEO.mPerU;
    const leftM = (pr.total - pr.along) * GEO.mPerU;
    const limitM = Math.max(OFF_ROUTE_M, source === "gps" ? (accuracyM ?? 0) * 1.2 : 0);
    if (offM > limitM && leftM > ARRIVE_M) {
      const jump = source === "demo" && !sim && offM > JUMP_M;
      setPlan({ pts: route(pos, dest.at), dest: dest.id, n: ++planN.current, kind: jump ? "jump" : "reroute" });
      if (!jump) setOffNotice(Date.now());
    }
  }, [posKey, dest?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!offNotice) return;
    const t = setTimeout(() => setOffNotice(0), 4000);
    return () => clearTimeout(t);
  }, [offNotice]);

  const activePlan = plan && dest && plan.dest === dest.id ? plan : null;
  const prog = activePlan && pos ? progressOn(activePlan.pts, pos) : null;
  const path = activePlan && pos && prog ? [pos, ...activePlan.pts.slice(prog.seg + 1)] : null;
  const remainingM = prog ? (prog.total - prog.along + prog.off) * GEO.mPerU : null;
  const arrived = remainingM !== null && remainingM < ARRIVE_M;
  const target = path ? nextTarget(path) : null;
  const targetBearing = pos && target ? bearing(pos, target) : null;
  const turn = targetBearing !== null && heading !== null ? rel(targetBearing, heading) : null;
  const turns = useMemo(() => (activePlan ? turnsOf(activePlan.pts) : []), [activePlan]);

  const wasArrived = useRef(false);
  useEffect(() => {
    if (arrived && !wasArrived.current && dest) {
      showToast(`${tr(MAP_T.arrived)}: ${tr(dest.name)}`);
      setSim(false);
    }
    wasArrived.current = arrived;
  }, [arrived, dest, showToast, tr]);

  /* ---------- voice guide ---------- */
  const [guideHidden, setGuideHidden] = useState(false);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(GUIDE_KEY) || "null");
      if (g) {
        setGuideHidden(!!g.hidden);
        setMuted(!!g.muted);
      }
    } catch {
      /* ignore */
    }
  }, []);
  const saveGuide = (hidden: boolean, mute: boolean) => {
    setGuideHidden(hidden);
    setMuted(mute);
    try {
      localStorage.setItem(GUIDE_KEY, JSON.stringify({ hidden, muted: mute }));
    } catch {
      /* ignore */
    }
  };
  const voice = useGuideVoice(lang === "ar" ? "ar" : "en", muted || guideHidden);

  const fill = (t: string, vars: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
  const spokenDist = (m: number) =>
    m >= 1000
      ? `${num(Math.round(m / 100) / 10, lang)} ${lang === "ar" ? "كيلومتر" : "kilometres"}`
      : `${num(Math.round(m / 10) * 10, lang)} ${lang === "ar" ? "متر" : "metres"}`;

  // Fire each line once, at the right moment along the planned route (not on every GPS tick).
  const spoken = useRef<{ n: number; fired: Set<string>; arrived: boolean }>({ n: -1, fired: new Set(), arrived: false });
  useEffect(() => {
    if (!activePlan || !prog || !dest) return;
    const st = spoken.current;
    const say = (t: string, opts: Parameters<typeof voice.say>[1] = {}) => {
      if (!guideHidden) voice.say(t, opts);
    };
    if (st.n !== activePlan.n) {
      st.n = activePlan.n;
      st.fired = new Set();
      st.arrived = false;
      if (activePlan.kind === "start" && remainingM !== null && remainingM >= ARRIVE_M)
        say(
          fill(tr(GUIDE_T.intro), {
            place: tr(dest.name),
            dist: spokenDist(remainingM),
            min: num(Math.max(1, Math.round(remainingM / WALK_M_PER_MIN)), lang),
          }),
          { interrupt: true, server: true, clip: "intro" },
        );
      else if (activePlan.kind === "reroute") say(tr(GUIDE_T.offRoute), { interrupt: true, clip: "off-route" });
    }
    if (arrived) {
      if (!st.arrived) {
        st.arrived = true;
        say(fill(tr(GUIDE_T.arrived), { place: tr(dest.name) }), { interrupt: true, server: true, clip: "arrived" });
      }
      return;
    }
    for (const t of turns) {
      const dM = (t.at - prog.along) * GEO.mPerU;
      if (dM < -5) continue;
      if (dM <= NOW_M) {
        if (!st.fired.has(`now${t.i}`)) {
          st.fired.add(`now${t.i}`).add(`soon${t.i}`);
          say(tr(t.dir === "left" ? GUIDE_T.nowLeft : GUIDE_T.nowRight), { clip: `now-${t.dir}` });
        }
        break;
      }
      if (dM <= SOON_M) {
        if (!st.fired.has(`soon${t.i}`) && dM > NOW_M + 10) {
          st.fired.add(`soon${t.i}`);
          const n = Math.round(dM / 10) * 10;
          say(fill(tr(t.dir === "left" ? GUIDE_T.soonLeft : GUIDE_T.soonRight), { n: num(n, lang) }), { clip: soonClip(t.dir, n) });
        }
        break;
      }
      break; // only the next turn matters
    }
  }, [posKey, activePlan?.n, arrived]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- tilted heading-up view ---------- */
  const [tilt, setTilt] = useState(false);
  const [zoom3, setZoom3] = useState(1);
  const center3Ref = useRef<Pt>([MAP_W / 2, MAP_H / 2]);
  const heading3Ref = useRef(0);

  /* ---------- simulated walk ---------- */
  const simPath = useRef<Pt[] | null>(null);
  const simD = useRef(0);
  useEffect(() => {
    if (!sim) return;
    if (!dest) {
      setSim(false);
      return;
    }
    if (!pos) return; // demo start is being placed; runs again once it is
    simPath.current = path ?? route(pos, dest.at);
    simD.current = 0;
    const id = setInterval(() => {
      const p = simPath.current!;
      simD.current += 0.9; // ~22 m/s: sped up for demos, slow enough for the voice guide
      const here = pointAlong(p, simD.current);
      const ahead = pointAlong(p, simD.current + 6);
      if (here[0] !== ahead[0] || here[1] !== ahead[1]) setCourse(bearing(here, ahead));
      setDemoPos(here);
      if (simD.current >= pathLength(p)) setSim(false);
    }, 120);
    return () => clearInterval(id);
  }, [sim, pos === null]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Make sure there is a position to simulate or point from: GPS, the demo dot, or a demo start. */
  const ensurePos = (): Pt | null => {
    if (pos) return pos;
    if (!dest) return null;
    // No GPS fix and no tapped position: start the demo from the pickup hub (or the north gate when that is the goal).
    const start: Pt = dest.id === "hub" ? roadNodes.C : getPoi("hub")!.at;
    setDemoMode(true);
    setDemoPos(start);
    return start;
  };
  const startSim = () => {
    if (pos) setDemoPos(pos);
    else if (!ensurePos()) return;
    // Simulation drives the demo dot; GPS updates are ignored until "show my location".
    setDemoMode(true);
    setSim(true);
  };
  const openAr = () => {
    if (ensurePos()) setAr(true);
  };

  /* ---------- view: pan + zoom ---------- */
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 390, h: 380 });
  const ratio = size.h / size.w;
  const [view, setView] = useState<View>({ x: 0, y: 0, w: MAP_W });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 390, h: el.clientHeight || 380 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const clampView = useCallback(
    (v: View): View => {
      const w = Math.max(90, Math.min(MAP_W * 1.15, v.w));
      const h = w * ratio;
      const x = Math.max(-w * 0.4, Math.min(MAP_W - w * 0.6, v.x));
      const y = Math.max(-h * 0.4, Math.min(MAP_H - h * 0.6, v.y));
      return { x, y, w };
    },
    [ratio],
  );
  /** Overview: most of the site, centred. Phones are portrait and the site is wide, so it starts a little zoomed in. */
  const fitAll = useCallback(() => {
    const w = Math.min(MAP_W, Math.max(640, MAP_H / ratio));
    setView({ x: (MAP_W - w) / 2, y: MAP_H / 2 + 20 - (w * ratio) / 2, w });
  }, [ratio]);
  useEffect(() => fitAll(), [fitAll]);

  const focus = useCallback(
    (pts: Pt[]) => {
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const pad = 40;
      const bw = Math.max(...xs) - Math.min(...xs) + pad * 2;
      const bh = Math.max(...ys) - Math.min(...ys) + pad * 2;
      const w = Math.max(160, bw, bh / ratio);
      const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
      const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
      setView(clampView({ x: cx - w / 2, y: cy - (w * ratio) / 2, w }));
    },
    [clampView, ratio],
  );

  const zoom = (f: number, at?: Pt) => {
    setView((v) => {
      const c: Pt = at ?? [v.x + v.w / 2, v.y + (v.w * ratio) / 2];
      const w = v.w * f;
      return clampView({ x: c[0] - (c[0] - v.x) * f, y: c[1] - (c[1] - v.y) * f, w });
    });
  };

  const toMap = (clientX: number, clientY: number): Pt => {
    const el = svg.current;
    const ctm = el?.getScreenCTM();
    if (!el || !ctm) return [0, 0];
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return [p.x, p.y];
  };

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; pinch: number | null }>({ moved: false, pinch: null });
  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = { moved: false, pinch: null };
  };
  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    const k = view.w / size.w;
    if (pointers.current.size === 1) {
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      if (!gesture.current.moved && Math.hypot(dx, dy) < 4) return;
      gesture.current.moved = true;
      setView((v) => clampView({ ...v, x: v.x - dx * k, y: v.y - dy * k }));
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (gesture.current.pinch) zoom(gesture.current.pinch / d, toMap((a.x + b.x) / 2, (a.y + b.y) / 2));
      gesture.current.pinch = d;
      gesture.current.moved = true;
    }
  };
  const onUp = (e: RPointerEvent<SVGSVGElement>) => {
    const wasTap = pointers.current.size === 1 && !gesture.current.moved;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current.pinch = null;
    if (!wasTap) return;
    tapAt(toMap(e.clientX, e.clientY), view.w / size.w);
  };
  /** A tap on the map at map point `at`; `k` = map units per screen pixel there. */
  const tapAt = (at: Pt, k: number) => {
    const hit = pois.find((p) => Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) < 14 * k);
    if (calibrating) {
      if (rawGps) {
        saveCal([at[0] - rawGps[0], at[1] - rawGps[1]]);
        showToast(tr(MAP_T.calibrated));
      }
      setCalibrating(false);
    } else if (hit) {
      setDestId(hit.id);
    } else if (!live) {
      setSim(false);
      setDemoMode(true);
      setDemoPos(at);
    }
  };

  /* 3D view gestures: drag to look around, pinch to zoom, tap to pick a place or set the demo position. */
  const [pan3, setPan3] = useState<Pt>([0, 0]);
  const rect = () => box.current?.getBoundingClientRect();
  const cam3 = () => camera3D(center3Ref.current, heading3Ref.current, size.w, size.h, zoom3);
  const onDown3 = (e: RPointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("button, .fguide")) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = { moved: false, pinch: null };
  };
  const onMove3 = (e: RPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    const r = rect();
    if (!prev || !r) return;
    const cur = { x: e.clientX, y: e.clientY };
    if (pointers.current.size === 1) {
      if (!gesture.current.moved && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 6) return;
      gesture.current.moved = true;
      const c = cam3();
      const a = c.unproject(prev.x - r.left, prev.y - r.top);
      const b = c.unproject(cur.x - r.left, cur.y - r.top);
      if (a && b) setPan3((p) => [Math.max(-600, Math.min(600, p[0] + a[0] - b[0])), Math.max(-600, Math.min(600, p[1] + a[1] - b[1]))]);
    } else if (pointers.current.size === 2) {
      const others = [...pointers.current.entries()].filter(([id]) => id !== e.pointerId).map(([, v]) => v);
      const o = others[0];
      const d = Math.hypot(cur.x - o.x, cur.y - o.y);
      if (gesture.current.pinch) {
        const f = d / gesture.current.pinch;
        setZoom3((z) => Math.max(0.3, Math.min(4, z * f)));
      }
      gesture.current.pinch = d;
      gesture.current.moved = true;
    }
    pointers.current.set(e.pointerId, cur);
  };
  const onUp3 = (e: RPointerEvent<HTMLDivElement>) => {
    const wasTap = pointers.current.size === 1 && !gesture.current.moved && pointers.current.has(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current.pinch = null;
    const r = rect();
    if (!wasTap || !r) return;
    const c = cam3();
    const at = c.unproject(e.clientX - r.left, e.clientY - r.top);
    if (!at) return;
    const near = c.unproject(e.clientX - r.left + 1, e.clientY - r.top);
    const k = near ? Math.max(0.3, Math.hypot(near[0] - at[0], near[1] - at[1])) : 1;
    // Set the demo position here; centring follows the dot, so forget any look-around pan.
    if (!hitsPoi(at, k)) setPan3([0, 0]);
    tapAt(at, k);
  };
  const hitsPoi = (at: Pt, k: number) => pois.some((p) => Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) < 14 * k);
  const onWheel = (e: React.WheelEvent<SVGSVGElement>) => zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, toMap(e.clientX, e.clientY));

  // Frame the route when a destination is picked.
  useEffect(() => {
    if (!dest) return;
    focus(pos ? [pos, dest.at] : [dest.at]);
  }, [dest?.id, source]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- list ---------- */
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pois
      .filter((p) => cat === "all" || p.cat === cat)
      .filter((p) => !q || p.name.en.toLowerCase().includes(q) || p.name.ar.includes(query.trim()))
      .map((p) => ({ p, d: pos ? distM(pos, p.at) : null }))
      .sort((a, b) => (a.d !== null && b.d !== null ? a.d - b.d : 0));
  }, [cat, query, pos?.[0], pos?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- copy helpers ---------- */
  const fmtDist = (m: number) =>
    m >= 1000 ? `${num(Math.round(m / 100) / 10, lang)} ${tr(MAP_T.km)}` : `${num(Math.round(m / 5) * 5, lang)} ${tr(MAP_T.m)}`;
  const instruction =
    arrived ? tr(MAP_T.arrived)
    : turn === null ? null
    : Math.abs(turn) < 25 ? tr(MAP_T.ahead)
    : Math.abs(turn) > 140 ? tr(MAP_T.behind)
    : turn < 0 ? tr(MAP_T.turnLeft)
    : tr(MAP_T.turnRight);

  const k = view.w / size.w; // map units per screen pixel
  const showLabels = view.w < 520;

  const minutesLeft = remainingM !== null ? Math.max(1, Math.round(remainingM / WALK_M_PER_MIN)) : null;
  const arriveAt =
    minutesLeft !== null
      ? new Date(Date.now() + minutesLeft * 60000).toLocaleTimeString(lang === "ar" ? "ar-AE" : "en-GB", { hour: "2-digit", minute: "2-digit" })
      : "";
  const guideVisible = !guideHidden;
  const base3: Pt = pos ?? dest?.at ?? [MAP_W / 2, MAP_H / 2];
  const center3: Pt = [base3[0] + pan3[0], base3[1] + pan3[1]];
  const heading3 = heading ?? targetBearing ?? 0;
  center3Ref.current = center3;
  heading3Ref.current = heading3;

  const status =
    calibrating ? tr(MAP_T.calibrateOn)
    : offNotice ? tr(GUIDE_T.offNotice)
    : gps === "locating" ? tr(MAP_T.locating)
    : gps === "offsite" && !demoPos ? tr(MAP_T.offsite)
    : gps === "denied" && !demoPos ? tr(MAP_T.noGps)
    : null;

  return (
    <main className="page fmap-page">
      <TopBar title={tr(MAP_T.title)} back="/" />

      <div
        className={`fmap${tilt ? " tilted" : ""}`}
        ref={box}
        dir="ltr"
        onPointerDown={tilt ? onDown3 : undefined}
        onPointerMove={tilt ? onMove3 : undefined}
        onPointerUp={tilt ? onUp3 : undefined}
        onPointerCancel={tilt ? (e) => pointers.current.delete(e.pointerId) : undefined}
      >
        {tilt ? (
          <Map3D
            center={center3}
            heading={heading3}
            w={size.w}
            h={size.h}
            zoom={zoom3}
            path={path}
            destId={destId}
            me={pos}
            live={source === "gps"}
            label={(id) => tr(getPoi(id)!.name)}
          />
        ) : (
        <svg
          ref={svg}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.w * ratio}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
          onWheel={onWheel}
          role="img"
          aria-label={tr(MAP_T.title)}
        >
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="#EFE4CF" />
          {zones.map((z, i) => (
            <polygon key={i} points={z.pts.map((p) => p.join(",")).join(" ")} fill={CAT_COLOR[z.cat]} opacity={0.82} />
          ))}
          <g stroke="#fff" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {roads.map(([a, b]) => (
              <line key={a + b} x1={roadNodes[a][0]} y1={roadNodes[a][1]} x2={roadNodes[b][0]} y2={roadNodes[b][1]} strokeWidth={Math.max(5, 3 * k)} />
            ))}
          </g>

          {path && (
            <>
              <polyline points={path.map((p) => p.join(",")).join(" ")} fill="none" stroke="#fff" strokeWidth={9 * k} strokeLinecap="round" strokeLinejoin="round" />
              <polyline
                className="fmap-route"
                points={path.map((p) => p.join(",")).join(" ")}
                fill="none"
                stroke="#3E6B48"
                strokeWidth={5 * k}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${10 * k} ${7 * k}`}
              />
            </>
          )}

          {pois.map((p) =>
            showLabels || p.id === destId || p.cat === "hub" ? (
              <PoiPin key={p.id} poi={p} k={k} on={p.id === destId} label={tr(p.name)} />
            ) : (
              <circle key={p.id} cx={p.at[0]} cy={p.at[1]} r={4.5 * k} fill="#fff" stroke={CAT_COLOR[p.cat]} strokeWidth={2.5 * k} />
            ),
          )}

          {pos && (
            <g transform={`translate(${pos[0]} ${pos[1]})`}>
              {source === "gps" && accuracyM !== null && <circle r={accuracyM / GEO.mPerU} fill="#2F7DE1" opacity={0.12} />}
              {heading !== null && (
                <path
                  d={`M0 0 L${-14 * k} ${-34 * k} A${36 * k} ${36 * k} 0 0 1 ${14 * k} ${-34 * k} Z`}
                  fill="#2F7DE1"
                  opacity={0.28}
                  transform={`rotate(${heading})`}
                />
              )}
              <circle r={9 * k} fill="#fff" />
              <circle r={6.5 * k} fill={source === "gps" ? "#2F7DE1" : "#7B8794"} className={source === "gps" ? "fmap-pulse" : ""} />
            </g>
          )}
        </svg>
        )}

        <div className="fmap-ctrls">
          <button className="fmap-btn" onClick={() => (tilt ? setZoom3((z) => Math.min(4, z * 1.4)) : zoom(1 / 1.4))} aria-label={tr(MAP_T.zoomIn)}>+</button>
          <button className="fmap-btn" onClick={() => (tilt ? setZoom3((z) => Math.max(0.3, z / 1.4)) : zoom(1.4))} aria-label={tr(MAP_T.zoomOut)}>−</button>
          <button
            className={`fmap-btn fmap-btn-txt${tilt ? " on" : ""}`}
            onClick={() => setTilt((t) => !t)}
            aria-label={tilt ? tr(GUIDE_T.view2d) : tr(GUIDE_T.view3d)}
            title={tilt ? tr(GUIDE_T.view2d) : tr(GUIDE_T.view3d)}
          >
            {tilt ? "2D" : "3D"}
          </button>
          <button
            className="fmap-btn"
            aria-label={tr(MAP_T.locate)}
            onClick={() => {
              startGps();
              setPan3([0, 0]);
              if (demoMode && gps === "live") {
                // Back to real GPS.
                setSim(false);
                setDemoMode(false);
                setDemoPos(null);
                return;
              }
              if (pos) setView(clampView({ x: pos[0] - 90, y: pos[1] - 90 * ratio, w: 180 }));
              else fitAll();
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>
          </button>
        </div>

        <span className={`fmap-src${source === "gps" ? " live" : ""}`}>
          {source === "gps" ? tr(MAP_T.live) : source === "demo" ? tr(MAP_T.demo) : tr(MAP_T.approx)}
        </span>
        {status && <p className={`fmap-status${guideVisible ? " with-guide" : ""}`} dir={lang === "ar" ? "rtl" : "ltr"}>{status}</p>}

        {guideVisible ? (
          <GuideAvatar
            text={voice.caption || tr(GUIDE_T.hello)}
            speaking={voice.speaking}
            lipsync={voice.lipsync}
            faceRef={voice.faceRef}
            onTalk={() => voice.say(tr(GUIDE_T.hello), { interrupt: true, clip: "hello" })}
            muted={muted}
            note={!voice.hasVoice && !muted && voice.caption ? tr(GUIDE_T.noVoice) : null}
            label={tr(GUIDE_T.name)}
            muteLabel={muted ? tr(GUIDE_T.unmute) : tr(GUIDE_T.mute)}
            hideLabel={tr(GUIDE_T.hide)}
            onMute={() => saveGuide(false, !muted)}
            onHide={() => saveGuide(true, muted)}
            rtl={lang === "ar"}
          />
        ) : (
          <button className="fguide-show" onClick={() => saveGuide(false, muted)} aria-label={tr(GUIDE_T.show)} title={tr(GUIDE_T.show)}>
            <GuideFigure size={40} />
          </button>
        )}
      </div>

      <section className="fmap-sheet">
        {dest ? (
          <div className="fmap-dest">
            <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
              <i className="fmap-dot" style={{ background: CAT_COLOR[dest.cat] }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b className="fmap-name">{tr(dest.name)}</b>
                <small className="muted">
                  {tr(CAT_LABEL[dest.cat])}
                  {remainingM !== null && !arrived && (
                    <>
                      {" · "}
                      {fmtDist(remainingM)} · <b className="fmap-eta">{num(minutesLeft ?? 1, lang)} {tr(GUIDE_T.minLeft)}</b> · {tr(GUIDE_T.arriveBy)} {arriveAt}
                    </>
                  )}
                  {arrived && (
                    <>
                      {" · "}
                      <b className="fmap-eta">{tr(MAP_T.arrived)}</b>
                    </>
                  )}
                </small>
              </div>
              <button className="fmap-x" onClick={() => { setDestId(null); setSim(false); }} aria-label={tr(MAP_T.close)}>×</button>
            </div>

            {pos && (
              <div className="fmap-guide">
                <Arrow turn={turn ?? (targetBearing ?? 0)} size={44} arrived={arrived} />
                <span>{instruction ?? (needsCompassTap ? tr(MAP_T.compass) : tr(MAP_T.noHeading))}</span>
              </div>
            )}
            {!pos && <p className="fmap-hint">{status ?? tr(MAP_T.locating)}</p>}

            <div className="row" style={{ gap: 10, marginTop: 12 }}>
              <button className="btn sm" style={{ flex: 1 }} onClick={openAr}>
                {tr(MAP_T.arView)}
              </button>
              {sim ? (
                <button className="btn ghost sm" style={{ flex: 1 }} onClick={() => setSim(false)}>{tr(MAP_T.stopSim)}</button>
              ) : (
                <button className="btn ghost sm" style={{ flex: 1 }} disabled={arrived} onClick={startSim}>{tr(MAP_T.simulate)}</button>
              )}
            </div>
            {needsCompassTap && (
              <button className="fmap-link" onClick={askCompass}>{tr(MAP_T.compass)}</button>
            )}
          </div>
        ) : (
          <>
            <h3 className="fmap-h">{tr(MAP_T.where)}</h3>
            <label className="search" style={{ margin: 0 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6F7062" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr(MAP_T.search)} aria-label={tr(MAP_T.search)} />
              {query && <button className="clear" onClick={() => setQuery("")} aria-label={tr(MAP_T.close)}>×</button>}
            </label>
            <div className="filters fmap-chips">
              <button className={cat === "all" ? "on" : ""} onClick={() => setCat("all")}>{tr(MAP_T.all)}</button>
              {CATS.map((c) => (
                <button key={c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>
                  <i className="fmap-dot sm" style={{ background: CAT_COLOR[c] }} />
                  {tr(CAT_LABEL[c])}
                </button>
              ))}
            </div>
            <p className="fmap-hint">{tr(MAP_T.tapHint)}</p>
            <ul className="fmap-list">
              {list.map(({ p, d }) => (
                <li key={p.id}>
                  <button onClick={() => setDestId(p.id)}>
                    <i className="fmap-dot" style={{ background: CAT_COLOR[p.cat] }} />
                    <span>{tr(p.name)}</span>
                    {d !== null && <small>{fmtDist(d)}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {gps === "offsite" && !sim && (
          <a className="fmap-link" href={hubMapsUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block" }}>
            {tr(MAP_T.drive)}
          </a>
        )}

        {live && (
          <div className="row" style={{ gap: 14, marginTop: 14, flexWrap: "wrap" }}>
            <button className="fmap-link" onClick={() => setCalibrating((c) => !c)}>{tr(MAP_T.calibrate)}</button>
            {(cal[0] !== 0 || cal[1] !== 0) && (
              <button className="fmap-link" onClick={() => saveCal([0, 0])}>{tr(MAP_T.resetCal)}</button>
            )}
          </div>
        )}
      </section>

      {ar && dest && pos && (
        <ArView
          onClose={() => setAr(false)}
          name={tr(dest.name)}
          distance={remainingM !== null ? fmtDist(remainingM) : ""}
          minutes={minutesLeft !== null ? `${num(minutesLeft, lang)} ${tr(GUIDE_T.minLeft)}` : ""}
          turn={turn}
          northBearing={targetBearing}
          instruction={instruction}
          arrived={arrived}
          needsCompassTap={needsCompassTap}
          askCompass={askCompass}
        />
      )}
    </main>
  );
}

function PoiPin({ poi, k, on, label }: { poi: Poi; k: number; on: boolean; label: string | null }) {
  const s = (on ? 1.15 : poi.cat === "hub" ? 1 : 0.8) * k;
  const color = CAT_COLOR[poi.cat];
  return (
    <g transform={`translate(${poi.at[0]} ${poi.at[1]})`} className="fmap-pin">
      <g transform={`scale(${s})`}>
        <path d="M0 0 C-3 -6 -9 -9 -9 -16 A9 9 0 1 1 9 -16 C9 -9 3 -6 0 0Z" fill={on ? "#BF6440" : "#fff"} stroke={color} strokeWidth={2} />
        <circle cy={-16} r={4.6} fill={on ? "#fff" : color} />
      </g>
      {label && (
        <text
          y={6 * k + 9 * k}
          textAnchor="middle"
          fontSize={10 * k}
          fontWeight={700}
          fill="#2C3520"
          stroke="#FAF7F1"
          strokeWidth={3 * k}
          paintOrder="stroke"
          style={{ pointerEvents: "none" }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

function Arrow({ turn, size, arrived }: { turn: number; size: number; arrived?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="fmap-arrow">
      <circle cx="24" cy="24" r="23" fill={arrived ? "#3E6B48" : "#2C3520"} />
      {arrived ? (
        <path d="M14 25l7 7 13-15" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M24 9 L35 33 L24 27 L13 33 Z" fill="#fff" transform={`rotate(${turn} 24 24)`} style={{ transition: "transform .3s" }} />
      )}
    </svg>
  );
}

/** Camera view with a floor arrow pointing along the route. */
function ArView(props: {
  onClose: () => void;
  name: string;
  distance: string;
  minutes: string;
  turn: number | null;
  northBearing: number | null;
  instruction: string | null;
  arrived: boolean;
  needsCompassTap: boolean;
  askCompass: () => void;
}) {
  const { tr } = useStore();
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<"on" | "off" | "starting">("starting");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play().catch(() => undefined);
        }
        setCamera("on");
      } catch {
        setCamera("off");
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Without a compass the arrow shows the map direction (north up) instead.
  const angle = props.turn ?? props.northBearing ?? 0;

  // Render over the whole phone frame, above the bottom navigation.
  const host = typeof document !== "undefined" ? document.querySelector(".device") : null;
  const node = (
    <div className="fmap-ar" role="dialog" aria-label={tr(MAP_T.arView)}>
      <video ref={video} playsInline muted autoPlay className={camera === "on" ? "" : "hide"} />
      <div className="fmap-ar-top">
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>{props.name}</b>
          <small>
            {props.arrived ? tr(MAP_T.arrived) : `${props.distance} · ${props.minutes}`}
          </small>
        </div>
        <button className="fmap-x light" onClick={props.onClose} aria-label={tr(MAP_T.close)}>×</button>
      </div>

      <div className="fmap-ar-stage">
        {props.arrived ? (
          <Arrow turn={0} size={140} arrived />
        ) : (
          <div className="fmap-ar-floor">
            <svg viewBox="0 0 100 140" width="170" height="238" style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
              <defs>
                <linearGradient id="arg" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#3E6B48" stopOpacity=".35" />
                  <stop offset="1" stopColor="#7FD18C" />
                </linearGradient>
              </defs>
              <path d="M50 4 L92 62 L64 56 L64 136 L36 136 L36 56 L8 62 Z" fill="url(#arg)" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
        )}
      </div>

      <div className="fmap-ar-bottom">
        <p>{props.instruction ?? tr(MAP_T.noHeading)}</p>
        {camera === "off" && <small>{tr(MAP_T.noCamera)}</small>}
        {props.needsCompassTap && (
          <button className="btn sm" onClick={props.askCompass}>{tr(MAP_T.compass)}</button>
        )}
      </div>
    </div>
  );
  return host ? createPortal(node, host) : node;
}

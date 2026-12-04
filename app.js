/* GHOST — Private Live Location Sharing, Saved Places & Route Navigation */
const CFG_ROOT = globalThis.GHOST_CONFIG || {};

const SUPABASE_CFG = CFG_ROOT.supabase || {
  url: "https://pgdwsngrcnvjupvuaxjr.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBnZHdzbmdyY252anVwdnVheGpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2MTgwODUsImV4cCI6MjEwNzE5NDA4NX0.99BFfWCW_R3pjp2MWDBp0j4ZjX7t_jO4IA_0G2rUA1o"
};

const ROUTING_CFG = CFG_ROOT.routing || {
  openRouteServiceApiKey: "PASTE_YOUR_ORS_API_KEY_OPTIONAL",
  orsBaseUrl: "https://api.openrouteservice.org/v2/directions",
  footBaseUrl: "https://routing.openstreetmap.de/routed-foot/route/v1",
  carBaseUrl: "https://routing.openstreetmap.de/routed-car/route/v1",
  fallbackBaseUrl: "https://router.project-osrm.org/route/v1",
  timeoutMs: 10000
};

const GEOCODE_CFG = CFG_ROOT.geocoding || {
  reverseUrl: "https://nominatim.openstreetmap.org/reverse",
  searchUrl: "https://nominatim.openstreetmap.org/search",
  photonReverseUrl: "https://photon.komoot.io/reverse",
  photonSearchUrl: "https://photon.komoot.io/api"
};

const APP_CFG = {
  appName: "GHOST",
  defaultMapType: "satellite",
  defaultCloseZoom: 18,
  defaultMapCenter: [9.0765, 7.3986],
  defaultOverviewZoom: 14,
  maxRoadRouteMeters: 4500000,
  mapTilesUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  mapTilesFallbackUrl: "https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
  mapAttribution: "&copy; OpenStreetMap contributors",
  reverseGeocodeUrl: GEOCODE_CFG.reverseUrl,
  photonReverseUrl: GEOCODE_CFG.photonReverseUrl,
  routingBaseUrl: ROUTING_CFG.fallbackBaseUrl,
  locationThrottleMs: 2000,
  minMoveMetersForSync: 4,
  heartbeatSyncMs: 8000,
  geocodeMinMoveMeters: 15,
  geocodeThrottleMs: 10000,
  routeRecalcMeters: 35,
  offRouteThresholdMeters: 42,
  routeThrottleMs: 9000,
  arrivalDistanceMeters: 22,
  maxArrivalAccuracyMeters: 45,
  staleThresholdMs: 35000,
  viewerPollIntervalMs: 5000,
  poorAccuracyMeters: 60,
  moderateAccuracyMeters: 20,
  minBootDurationMs: 650,
  ...(CFG_ROOT.app || {})
};

const MAP_TILE_LAYERS = {
  satellite: {
    label: "Satellite",
    primary: {
      url: "https://mt{s}.google.com/vt/lyrs=y&hl=en&x={x}&y={y}&z={z}",
      options: { subdomains: ["0", "1", "2", "3"], maxZoom: 21, maxNativeZoom: 20, attribution: "&copy; Google Maps" }
    },
    fallbacks: [
      {
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        options: { maxZoom: 21, maxNativeZoom: 19, attribution: "&copy; Esri World Imagery" }
      },
      {
        url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png",
        options: { subdomains: "abcd", maxZoom: 21, maxNativeZoom: 20, zIndex: 2, attribution: "&copy; CARTO" }
      },
      {
        url: "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        options: { maxZoom: 21, maxNativeZoom: 19, zIndex: 3 }
      }
    ]
  },
  street: {
    label: "Street",
    primary: {
      url: "https://mt{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}",
      options: { subdomains: ["0", "1", "2", "3"], maxZoom: 21, maxNativeZoom: 20, attribution: "&copy; Google Maps" }
    },
    fallbacks: [
      {
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        options: { maxZoom: 21, maxNativeZoom: 19, attribution: "&copy; OpenStreetMap contributors" }
      }
    ]
  },
  terrain: {
    label: "Terrain",
    primary: {
      url: "https://mt{s}.google.com/vt/lyrs=p&hl=en&x={x}&y={y}&z={z}",
      options: { subdomains: ["0", "1", "2", "3"], maxZoom: 21, maxNativeZoom: 20, attribution: "&copy; Google Maps" }
    },
    fallbacks: [
      {
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        options: { maxZoom: 21, maxNativeZoom: 19, attribution: "&copy; OpenStreetMap contributors" }
      }
    ]
  }
};

const LS_KEYS = {
  users: "ghost_users_v1",
  session: "ghost_auth_session_v1",
  sessions: "ghost_live_sessions_v1",
  locations: "ghost_live_locations_v1",
  savedPlaces: "ghost_saved_places_v1",
  placeShares: "ghost_place_shares_v1",
  pwaDismissed: "ghost_pwa_dismissed",
  supaProfiles: "ghost_supa_profiles_v1"
};

const state = {
  supabase: null,
  configured: false,
  user: null,
  profile: null,
  supabaseProfileBlocked: false,
  supabaseDbBlocked: false,
  _manualAuthInFlight: false,
  activeView: "auth",
  dashboardSubview: "home",
  authPanel: "login",
  notificationsEnabled: true,
  isOnline: typeof navigator !== "undefined" ? navigator.onLine !== false : true,
  deferredInstallPrompt: null,
  confirmAction: null,
  localBc: null,
  tickerId: null,
  owner: {
    session: null,
    sharingPhase: "offline",
    watchId: null,
    permissionStatus: "unknown",
    permissionWatcher: null,
    lastPosition: null,
    lastSentPosition: null,
    lastSentAt: 0,
    lastGeocodeAt: 0,
    lastGeocodePos: null,
    geoInfo: null,
    isSyncing: false,
    pendingPosition: null,
    channel: null,
    expirationTimer: null,
    selectedPreset: "until_stopped",
    mapType: APP_CFG.defaultMapType,
    map: null,
    pinMode: false,
    pendingPin: null,
    editingPlaceId: null,
    selectedPlaceId: null,
    searchDebounceId: null,
    searchToken: 0,
    savedPlaces: [],
    savedPlacesSyncError: null
  },
  viewer: {
    token: null,
    status: "idle",
    personName: "",
    targetPos: null,
    expiresAt: null,
    channel: null,
    pollTimer: null,
    waitTimer: null,
    realtimeActive: false,
    watchId: null,
    selfPos: null,
    routeMode: "driving",
    lastRouteAt: 0,
    lastRouteTarget: null,
    lastRouteSelf: null,
    routeActive: false,
    routeMeta: null,
    mapType: APP_CFG.defaultMapType,
    map: null,
    _pendingRouteRequest: false
  },
  place: {
    token: null,
    modeSource: "link", // "link" | "saved"
    status: "idle", // "idle" | "loading" | "active" | "revoked" | "expired" | "deleted" | "invalid" | "service_error"
    errorDetail: null,
    destination: null,
    selfPos: null,
    startSource: null, // "gps" | "manual"
    manualPickMode: false,
    watchId: null,
    routeMode: "walking",
    navPhase: "ready", // "ready" | "calculating" | "navigating" | "paused" | "arrived" | "error"
    followSelf: true,
    routeCoords: null,
    routeMeta: null,
    lastRouteAt: 0,
    lastRouteSelf: null,
    recalcInFlight: false,
    mapType: APP_CFG.defaultMapType,
    map: null
  },
  admin: { stats: null, users: [] }
};

// ============================================================================
// 1. DOM, NATIVE GEO BRIDGE & PURE HELPERS
// ============================================================================
const $ = (id) => document.getElementById(id);
const txt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
const hide = (id, cond) => { const el = $(id); if (el) el.classList.toggle("hidden", Boolean(cond)); };
const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

function getGeoProvider() {
  const bridgeName = CFG_ROOT.nativeBridgeGlobalName || "GhostNativeGeo";
  const bridge = globalThis[bridgeName];
  if (bridge && typeof bridge.watchPosition === "function" && typeof bridge.clearWatch === "function") {
    return bridge;
  }
  return typeof navigator !== "undefined" && navigator.geolocation ? navigator.geolocation : null;
}

function requestCurrentPositionOnce(options = { enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 }) {
  return new Promise((resolve, reject) => {
    const geo = getGeoProvider();
    if (!geo || typeof geo.getCurrentPosition !== "function") {
      reject({ code: 2, message: "Geolocation is unavailable on this device." });
      return;
    }
    try {
      geo.getCurrentPosition(resolve, reject, options);
    } catch (err) {
      reject({ code: 1, message: err?.message || "Location request failed." });
    }
  });
}

function isSupabaseConfigured() {
  const url = String(SUPABASE_CFG.url || "").trim();
  const key = String(SUPABASE_CFG.anonKey || "").trim();
  return Boolean(url && key && !url.includes("PASTE_YOUR_") && !key.includes("PASTE_YOUR_") && /^https:\/\/.+/.test(url) && key.length > 20);
}

function safePushUrl(urlString) { try { window.history.pushState({}, "", urlString); } catch {} }
function readStorage(key, fallback) { try { const r = window.localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch { return fallback; } }
function writeStorage(key, val) { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch {} }
function syntheticEmail(u) { return u.includes("@") ? u.toLowerCase() : `u_${u.toLowerCase()}@ghost-auth.app`; }
function getDisplayUsername(p) { return (p && (p.username || p.display_name)) || "User"; }

function isDbPermissionOrSchemaError(err) {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || err.details || "").toLowerCase();
  return code === "42501" || code === "42P01" || code === "42883" || code === "PGRST205" || code === "PGRST202" ||
    msg.includes("permission denied") || msg.includes("does not exist") || msg.includes("could not find the table") || msg.includes("could not find the function");
}

function formatDbSyncError(err, actionLabel = "sync saved places") {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return `No internet connection to ${actionLabel}. Check your connection and retry.`;
  }
  const code = String(err?.code || "");
  const msg = String(err?.message || err?.details || "").toLowerCase();
  if (code === "42501" || msg.includes("permission denied")) {
    return `Database permissions need attention in Supabase (run the updated database.sql in Supabase SQL Editor).`;
  }
  if (code === "42P01" || code === "42883" || code === "PGRST205" || code === "PGRST202" || msg.includes("does not exist") || msg.includes("could not find the")) {
    return `Saved Places tables or functions are missing in Supabase (run database.sql in Supabase SQL Editor).`;
  }
  if (code === "23503") {
    return `Your account profile row is missing in Supabase. Run database.sql or sign out and sign back in.`;
  }
  if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("network") || msg.includes("timeout")) {
    return `Network error while trying to ${actionLabel}. Check your connection and retry.`;
  }
  return err?.message || `Unable to ${actionLabel}.`;
}

function deriveUsernameFromAuthUser(user) {
  const meta = user?.user_metadata?.username || user?.user_metadata?.display_name;
  if (meta && String(meta).trim()) return String(meta).trim();
  const email = String(user?.email || "");
  const m = email.match(/^u_([a-z0-9_]+)@ghost-auth\.app$/i);
  if (m) return m[1];
  if (email.includes("@")) return email.split("@")[0].replace(/[^A-Za-z0-9_]/g, "_") || "User";
  return "User";
}

function readSupabaseProfileCache(userId) {
  const map = readStorage(LS_KEYS.supaProfiles, {});
  return (userId && map[userId]) || null;
}

function writeSupabaseProfileCache(userId, patch) {
  if (!userId || !patch) return;
  const map = readStorage(LS_KEYS.supaProfiles, {});
  map[userId] = { ...(map[userId] || {}), ...patch };
  writeStorage(LS_KEYS.supaProfiles, map);
}

function buildFallbackProfile(user) {
  if (!user?.id) return null;
  const uname = deriveUsernameFromAuthUser(user);
  const cached = readSupabaseProfileCache(user.id) || {};
  const lower = String(cached.username || uname).toLowerCase();
  return {
    id: user.id,
    username: cached.username || uname,
    display_name: cached.display_name || cached.username || uname,
    role: cached.role || user?.app_metadata?.role || user?.user_metadata?.role || (lower === "admin" || lower === "ghostadmin" ? "admin" : "user"),
    account_status: cached.account_status || "active",
    default_expiration: cached.default_expiration || "until_stopped",
    notifications_enabled: cached.notifications_enabled !== false,
    location_permission_status: cached.location_permission_status || "unknown",
    permission_updated_at: cached.permission_updated_at || user.created_at || new Date().toISOString(),
    created_at: user.created_at || new Date().toISOString(),
    last_seen_at: new Date().toISOString()
  };
}

function validateUsername(raw) {
  const c = String(raw || "").trim();
  if (!c) return { ok: false, value: "", error: "Please enter your username." };
  if (c.length < 4) return { ok: false, value: c, error: "Your username must contain at least 4 characters." };
  if (c.length > 24 || !/^[A-Za-z0-9_]+$/.test(c)) return { ok: false, value: c, error: "Username must be 4–24 characters using only letters, numbers, or underscores." };
  return { ok: true, value: c, error: null };
}

function validateRegistrationFields(uRaw, pwd, confirmPwd) {
  const u = validateUsername(uRaw);
  if (!u.ok) return { ok: false, error: u.error };
  if (!pwd) return { ok: false, error: "Please enter your password." };
  if (pwd.length < 6) return { ok: false, error: "Your password must contain at least 6 characters." };
  if (pwd !== confirmPwd) return { ok: false, error: "Your passwords do not match." };
  return { ok: true, username: u.value, password: pwd };
}

function generateSecureToken(len = 24) {
  const bytes = new Uint8Array(len);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (globalThis.crypto?.subtle && globalThis.TextEncoder) {
    try {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {}
  }
  let h1 = 0x811c9dc5, h2 = 0xdeadbeef;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

function extractLiveTokenFromInput(raw) {
  const t = String(raw || "").trim();
  if (!t) return null;
  if (/(?:[?&#]place=|\/place\/)/i.test(t) && !/(?:[?&#]live=|\/live\/)/i.test(t)) return null;
  const embeddedUrl = t.match(/(https?|file):\/\/[^\s"'<>]+/i);
  const candidates = embeddedUrl ? [t, embeddedUrl[0]] : [t];
  for (const cand of candidates) {
    try {
      if (/^(https?|file):\/\//i.test(cand)) {
        const p = new URL(cand);
        const q = p.searchParams.get("live");
        if (q && /^[A-Za-z0-9_-]{16,}$/.test(q.trim())) return q.trim();
        const hm = (p.hash || "").match(/live=([A-Za-z0-9_-]{16,})/);
        if (hm) return hm[1];
        const pm = p.pathname.match(/\/live\/([A-Za-z0-9_-]{16,})/);
        if (pm) return pm[1];
        if (p.searchParams.get("place")) return null;
      }
    } catch {}
  }
  const qm = t.match(/(?:[?&#]live=|\/live\/)([A-Za-z0-9_-]{16,})/);
  if (qm) return qm[1];
  const bare = t.replace(/^[^A-Za-z0-9_-]+|[^A-Za-z0-9_-]+$/g, "");
  return /^[A-Za-z0-9_-]{16,}$/.test(bare) ? bare : null;
}

function extractPlaceTokenFromInput(raw) {
  const t = String(raw || "").trim();
  if (!t) return null;
  const embeddedUrl = t.match(/(https?|file):\/\/[^\s"'<>]+/i);
  const candidates = embeddedUrl ? [t, embeddedUrl[0]] : [t];
  for (const cand of candidates) {
    try {
      if (/^(https?|file):\/\//i.test(cand)) {
        const p = new URL(cand);
        const q = p.searchParams.get("place");
        if (q && /^[A-Za-z0-9_-]{16,}$/.test(q.trim())) return q.trim();
        const hm = (p.hash || "").match(/place=([A-Za-z0-9_-]{16,})/);
        if (hm) return hm[1];
        const pm = p.pathname.match(/\/place\/([A-Za-z0-9_-]{16,})/);
        if (pm) return pm[1];
      }
    } catch {}
  }
  const qm = t.match(/(?:[?&#]place=|\/place\/)([A-Za-z0-9_-]{16,})/);
  return qm ? qm[1] : null;
}

function extractLinkTargetFromInput(raw) {
  const placeTok = extractPlaceTokenFromInput(raw);
  if (placeTok) return { type: "place", token: placeTok };
  const liveTok = extractLiveTokenFromInput(raw);
  if (liveTok) return { type: "live", token: liveTok };
  return null;
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const r = (d) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distancePointToSegmentMeters(pLat, pLng, aLat, aLng, bLat, bLng) {
  const midLatRad = (((aLat + bLat) / 2) * Math.PI) / 180;
  const mPerDegLat = 111320;
  const mPerDegLng = Math.max(1e-6, 111320 * Math.cos(midLatRad));
  const ax = 0, ay = 0;
  const bx = (bLng - aLng) * mPerDegLng;
  const by = (bLat - aLat) * mPerDegLat;
  const px = (pLng - aLng) * mPerDegLng;
  const py = (pLat - aLat) * mPerDegLat;
  const abLenSq = bx * bx + by * by;
  if (abLenSq <= 1e-9) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / abLenSq));
  const projX = ax + t * bx;
  const projY = ay + t * by;
  return Math.hypot(px - projX, py - projY);
}

function distanceToRouteMeters(lat, lng, routeCoords) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Array.isArray(routeCoords) || routeCoords.length < 2) {
    return { distanceMeters: Infinity, segmentIndex: 0 };
  }
  let minD = Infinity;
  let bestIdx = 0;
  for (let i = 0; i < routeCoords.length - 1; i++) {
    const [aLat, aLng] = routeCoords[i];
    const [bLat, bLng] = routeCoords[i + 1];
    const d = distancePointToSegmentMeters(lat, lng, aLat, aLng, bLat, bLng);
    if (d < minD) {
      minD = d;
      bestIdx = i;
    }
  }
  return { distanceMeters: minD, segmentIndex: bestIdx };
}

function computeRouteProgress({ lat, lng, routeCoords, totalDistanceMeters, totalDurationSeconds }) {
  if (!Array.isArray(routeCoords) || routeCoords.length < 2) {
    return { remainingMeters: totalDistanceMeters || 0, remainingSeconds: totalDurationSeconds || 0, passedIndex: 0, offRouteMeters: Infinity };
  }
  const { distanceMeters, segmentIndex } = distanceToRouteMeters(lat, lng, routeCoords);
  const segNext = routeCoords[segmentIndex + 1];
  let remAlongRoute = segNext ? haversineMeters(lat, lng, segNext[0], segNext[1]) : 0;
  for (let i = segmentIndex + 1; i < routeCoords.length - 1; i++) {
    remAlongRoute += haversineMeters(routeCoords[i][0], routeCoords[i][1], routeCoords[i + 1][0], routeCoords[i + 1][1]);
  }
  let fullGeomLen = 0;
  for (let i = 0; i < routeCoords.length - 1; i++) {
    fullGeomLen += haversineMeters(routeCoords[i][0], routeCoords[i][1], routeCoords[i + 1][0], routeCoords[i + 1][1]);
  }
  const denom = fullGeomLen > 1 ? fullGeomLen : Math.max(1, totalDistanceMeters || 1);
  const ratio = Math.max(0, Math.min(1, remAlongRoute / denom));
  const scaledDistance = Number.isFinite(totalDistanceMeters) && totalDistanceMeters > 0
    ? Math.min(totalDistanceMeters, Math.round(totalDistanceMeters * ratio))
    : Math.round(remAlongRoute);
  const scaledDuration = Number.isFinite(totalDurationSeconds) && totalDurationSeconds > 0
    ? Math.max(0, Math.round(totalDurationSeconds * ratio))
    : 0;
  return {
    remainingMeters: scaledDistance,
    remainingSeconds: scaledDuration,
    passedIndex: segmentIndex,
    offRouteMeters: distanceMeters
  };
}

function isOffRoute({ lat, lng, routeCoords, thresholdMeters = APP_CFG.offRouteThresholdMeters }) {
  if (!Array.isArray(routeCoords) || routeCoords.length < 2) return false;
  const { distanceMeters } = distanceToRouteMeters(lat, lng, routeCoords);
  return Number.isFinite(distanceMeters) && distanceMeters > thresholdMeters;
}

function hasArrivedAtDestination({
  lat,
  lng,
  accuracyMeters,
  destLat,
  destLng,
  arrivalDistanceMeters = APP_CFG.arrivalDistanceMeters,
  maxArrivalAccuracyMeters = APP_CFG.maxArrivalAccuracyMeters
}) {
  if (![lat, lng, destLat, destLng].every(Number.isFinite)) return false;
  const acc = Number.isFinite(accuracyMeters) && accuracyMeters >= 0 ? accuracyMeters : Infinity;
  if (acc > maxArrivalAccuracyMeters) return false;
  const dist = haversineMeters(lat, lng, destLat, destLng);
  return dist <= arrivalDistanceMeters;
}

function filterSavedPlaces(places, query) {
  const list = Array.isArray(places) ? places : [];
  const q = String(query || "").trim().toLowerCase();
  if (!q) return list;
  const terms = q.split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    const hay = [p.name, p.description, p.address_label, p.area_name, p.city, p.state].filter(Boolean).join(" ").toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}

function formatShortDistance(m) {
  if (!Number.isFinite(m) || m < 0) return "";
  if (m < 1000) return `${Math.round(m)} m`;
  const km = Number((m / 1000).toFixed(1));
  return `${km.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}

function formatDistance(m) {
  if (!Number.isFinite(m) || m < 0) return "Distance unavailable";
  return `${formatShortDistance(m)} away`;
}

function formatRouteDistance(m) {
  return formatShortDistance(m);
}

function buildGeodesicPoints(lat1, lon1, lat2, lon2, steps = 48) {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return { segments: [], midpoint: null };
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const normLon = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;

  const φ1 = toRad(lat1), λ1 = toRad(lon1);
  const φ2 = toRad(lat2), λ2 = toRad(lon2);
  const x1 = Math.cos(φ1) * Math.cos(λ1), y1 = Math.cos(φ1) * Math.sin(λ1), z1 = Math.sin(φ1);
  const x2 = Math.cos(φ2) * Math.cos(λ2), y2 = Math.cos(φ2) * Math.sin(λ2), z2 = Math.sin(φ2);

  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);
  const rawPoints = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (omega < 1e-6) {
      rawPoints.push([lat1 + (lat2 - lat1) * t, normLon(lon1 + (lon2 - lon1) * t)]);
    } else {
      const sinOmega = Math.sin(omega);
      const a = Math.sin((1 - t) * omega) / sinOmega;
      const b = Math.sin(t * omega) / sinOmega;
      const x = a * x1 + b * x2;
      const y = a * y1 + b * y2;
      const z = a * z1 + b * z2;
      const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
      const lon = normLon(toDeg(Math.atan2(y, x)));
      rawPoints.push([lat, lon]);
    }
  }

  const midpoint = rawPoints[Math.floor(rawPoints.length / 2)] || [lat1, lon1];
  const segments = [[]];
  for (let i = 0; i < rawPoints.length; i++) {
    const pt = rawPoints[i];
    if (i > 0 && Math.abs(pt[1] - rawPoints[i - 1][1]) > 180) {
      segments.push([pt]);
    } else {
      segments[segments.length - 1].push(pt);
    }
  }
  return { segments: segments.filter((s) => s.length >= 2), midpoint };
}

function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "";
  if (sec < 45) return "< 1 min";
  const mins = Math.max(1, Math.round(sec / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60), rem = mins % 60;
  return rem > 0 ? `${h} hr ${rem} min` : `${h} hr`;
}

function formatSharingDuration(startedIso) {
  const ms = startedIso ? Date.parse(startedIso) : NaN;
  if (!Number.isFinite(ms)) return "00:00";
  const sec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}h ${p(m)}m` : `${p(m)}:${p(s)}`;
}

function formatAccuracy(m) {
  if (!Number.isFinite(m) || m < 0) return "Unavailable";
  const r = Math.round(m);
  return r <= APP_CFG.moderateAccuracyMeters ? `±${r} m (Excellent)` : r <= APP_CFG.poorAccuracyMeters ? `±${r} m (Moderate)` : `±${r} m (Low)`;
}

function formatRelativeTime(isoOrMs) {
  if (!isoOrMs) return "Never";
  const ts = typeof isoOrMs === "number" ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ts)) return "Unknown";
  const ds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (ds < 3) return "Just now";
  if (ds < 60) return `${ds}s ago`;
  const dm = Math.floor(ds / 60);
  if (dm < 60) return dm === 1 ? "1 min ago" : `${dm} min ago`;
  const dh = Math.floor(dm / 60);
  if (dh < 24) return dh === 1 ? "1 hr ago" : `${dh} hr ago`;
  const days = Math.floor(dh / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

function formatMemberDate(iso) {
  const ts = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(ts) ? new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";
}

function formatExpirationText(expiresIso) {
  if (!expiresIso) return "Until stopped";
  const expMs = Date.parse(expiresIso);
  if (!Number.isFinite(expMs)) return "Until stopped";
  const diff = expMs - Date.now();
  if (diff <= 0) return "Expired";
  const mins = Math.ceil(diff / 60000);
  if (mins < 60) return `In ${mins} min`;
  const h = Math.floor(mins / 60), rem = mins % 60;
  return rem > 0 ? `In ${h}h ${rem}m` : `In ${h}h`;
}

function computeExpirationIso(preset) {
  const now = Date.now();
  const map = { "1h": 3600000, "6h": 21600000, "24h": 86400000 };
  return map[preset] ? new Date(now + map[preset]).toISOString() : null;
}

function resolveShareBaseHref(hrefOverride = null) {
  const configured = String(APP_CFG.publicSiteUrl || "").trim();
  if (configured && /^https:\/\/.+/i.test(configured) && !configured.includes("PASTE_YOUR_")) {
    return configured;
  }
  if (hrefOverride) return String(hrefOverride);
  if (typeof window !== "undefined" && window.location?.href) return window.location.href;
  return "";
}

function buildShareUrl(token, hrefOverride = null) {
  const raw = resolveShareBaseHref(hrefOverride);
  if (!raw) return `?live=${encodeURIComponent(token)}`;
  const u = new URL(raw);
  if (u.protocol === "file:") {
    throw new Error("Cannot generate a cross-device link from a local file:// page. Host GHOST on HTTPS or set app.publicSiteUrl in config.js.");
  }
  u.search = "";
  u.hash = "";
  if (/\/index\.html$/i.test(u.pathname)) u.pathname = u.pathname.replace(/index\.html$/i, "");
  u.searchParams.set("live", token);
  return u.toString();
}

function buildPlaceShareUrl(token, hrefOverride = null) {
  const raw = resolveShareBaseHref(hrefOverride);
  if (!raw) return `?place=${encodeURIComponent(token)}`;
  const u = new URL(raw);
  if (u.protocol === "file:") {
    throw new Error("Cannot generate a cross-device place link from a local file:// page. Host GHOST on HTTPS or set app.publicSiteUrl in config.js.");
  }
  u.search = "";
  u.hash = "";
  if (/\/index\.html$/i.test(u.pathname)) u.pathname = u.pathname.replace(/index\.html$/i, "");
  u.searchParams.set("place", token);
  return u.toString();
}

function formatGeocodeDisplay(geo) {
  if (!geo) return { primary: "Approximate area unavailable", secondary: "" };
  const primary = geo.location_label || geo.address_label || geo.area_name || geo.city || geo.state || geo.country || "Approximate area unavailable";
  const parts = [];
  const pushUnique = (val) => {
    const clean = String(val || "").trim();
    if (!clean) return;
    const low = clean.toLowerCase();
    if (low === String(primary).trim().toLowerCase()) return;
    if (!parts.some((p) => p.toLowerCase() === low || p.toLowerCase().includes(low))) parts.push(clean);
  };
  pushUnique(geo.area_name);
  pushUnique(geo.city);
  pushUnique(geo.state);
  if (parts.length < 2) pushUnique(geo.country);
  return { primary, secondary: parts.join(", ") };
}

function escapeHtml(v) { const d = document.createElement("div"); d.textContent = v == null ? "" : String(v); return d.innerHTML; }

async function copyTextConfirmed(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  if (typeof document !== "undefined" && document.execCommand) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) return true;
  }
  throw new Error("Clipboard permission is unavailable in this browser.");
}

// ============================================================================
// 2. NOTIFICATIONS & MODALS
// ============================================================================
const TOAST_ICONS = {
  success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
  error: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
  warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
};
const TOAST_TITLES = { success: "Success", error: "Attention", warning: "Notice", info: "GHOST" };

function showNotification(message, variant = "info", title = null, force = false) {
  if (!force && !state.notificationsEnabled && variant === "info") return;
  const region = $("toast-region");
  if (!region) return;
  while (region.children.length >= 3) region.firstElementChild.remove();

  const item = document.createElement("div");
  item.className = `toast-item is-${variant}`;
  item.setAttribute("role", variant === "error" ? "alert" : "status");
  item.innerHTML = `<div class="toast-icon-wrap" aria-hidden="true">${TOAST_ICONS[variant] || TOAST_ICONS.info}</div><div class="toast-body"><div class="toast-heading"></div><div class="toast-message"></div></div><button type="button" class="toast-close-btn" aria-label="Dismiss notification"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>`;
  item.querySelector(".toast-heading").textContent = title || TOAST_TITLES[variant] || "GHOST";
  item.querySelector(".toast-message").textContent = message;

  const dismiss = () => {
    if (!item.parentNode || item.classList.contains("is-leaving")) return;
    item.classList.add("is-leaving");
    window.setTimeout(() => item.remove(), 200);
  };
  item.querySelector(".toast-close-btn").addEventListener("click", dismiss);
  region.appendChild(item);
  window.setTimeout(dismiss, 4500);
}

function openModal(id) {
  const m = $(id);
  if (!m) return;
  m.classList.remove("hidden");
  m.querySelector("input, textarea, select, button:not([data-close-modal])")?.focus();
}

function closeModal(id) {
  hide(id, true);
  if (id === "modal-confirm") state.confirmAction = null;
}

function openConfirmModal({ title, message, confirmLabel = "Confirm", onConfirm }) {
  txt("confirm-modal-title", title);
  txt("confirm-modal-message", message);
  txt("confirm-modal-ok-btn", confirmLabel);
  state.confirmAction = onConfirm;
  openModal("modal-confirm");
}

// ============================================================================
// 3. LOCAL & SUPABASE DATA ADAPTER
// ============================================================================
function emitLocalBroadcast(event, payload) {
  if (state.localBc) try { state.localBc.postMessage({ event, payload }); } catch {}
}

const LocalStore = {
  users: () => readStorage(LS_KEYS.users, []),
  saveUsers: (v) => writeStorage(LS_KEYS.users, v),
  sessions: () => readStorage(LS_KEYS.sessions, []),
  saveSessions: (v) => writeStorage(LS_KEYS.sessions, v),
  locations: () => readStorage(LS_KEYS.locations, {}),
  saveLocations: (v) => writeStorage(LS_KEYS.locations, v),
  places: () => readStorage(LS_KEYS.savedPlaces, []),
  savePlaces: (v) => writeStorage(LS_KEYS.savedPlaces, v),
  placeShares: () => readStorage(LS_KEYS.placeShares, []),
  savePlaceShares: (v) => writeStorage(LS_KEYS.placeShares, v),

  async getSession() {
    const s = readStorage(LS_KEYS.session, null);
    if (!s?.userId) return null;
    const u = this.users().find((x) => x.id === s.userId);
    return u ? { user: { id: u.id } } : null;
  },

  async register(username, password) {
    const users = this.users();
    const lower = username.toLowerCase();
    if (users.some((u) => u.username.toLowerCase() === lower)) throw new Error("This username is already taken.");
    const salt = generateSecureToken(12), passwordHash = await hashPassword(password, salt), now = new Date().toISOString();
    const user = {
      id: `local_${generateSecureToken(12)}`, username, display_name: username,
      role: users.length === 0 || lower === "admin" || lower === "ghostadmin" ? "admin" : "user",
      account_status: "active", default_expiration: "until_stopped", notifications_enabled: true,
      location_permission_status: "unknown", permission_updated_at: now, created_at: now, last_seen_at: now, salt, passwordHash
    };
    users.push(user); this.saveUsers(users); writeStorage(LS_KEYS.session, { userId: user.id });
    return { user: { id: user.id } };
  },

  async login(username, password) {
    const users = this.users();
    const u = users.find((x) => x.username.toLowerCase() === username.toLowerCase());
    if (!u || (await hashPassword(password, u.salt)) !== u.passwordHash) throw new Error("Incorrect username or password.");
    if (u.account_status === "disabled") throw new Error("This account has been disabled by an administrator.");
    u.last_seen_at = new Date().toISOString(); this.saveUsers(users); writeStorage(LS_KEYS.session, { userId: u.id });
    return { user: { id: u.id } };
  },

  signOut() { try { window.localStorage.removeItem(LS_KEYS.session); } catch {} },

  getProfile(userId) {
    const u = this.users().find((x) => x.id === userId);
    if (!u) throw new Error("Account profile not found.");
    const { passwordHash: _p, salt: _s, ...pub } = u;
    return pub;
  },

  updateProfile(userId, patch) {
    const users = this.users(), idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error("Profile not found.");
    if (patch.username && users.some((u, i) => i !== idx && u.username.toLowerCase() === patch.username.toLowerCase())) {
      throw new Error("This username is already taken.");
    }
    users[idx] = { ...users[idx], ...patch }; this.saveUsers(users);
    const { passwordHash: _p, salt: _s, ...pub } = users[idx];
    return pub;
  },

  getActiveOwnerSession(userId) {
    return this.sessions().filter((s) => s.user_id === userId && s.is_active).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] || null;
  },

  createLiveSession(userId, preset) {
    const now = new Date().toISOString();
    const list = this.sessions().map((s) => (s.user_id === userId && s.is_active ? { ...s, is_active: false, status: "stopped", ended_at: now } : s));
    const created = {
      id: `sess_${generateSecureToken(12)}`, user_id: userId, share_token: generateSecureToken(24),
      is_active: true, status: "active", duration_preset: preset, started_at: now, created_at: now,
      expires_at: computeExpirationIso(preset), last_heartbeat_at: now, device_platform: "web"
    };
    list.push(created); this.saveSessions(list);
    return created;
  },

  stopOwnerSession(userId, sessionId = null) {
    const now = new Date().toISOString();
    let token = null;
    const list = this.sessions().map((s) => {
      if (s.user_id === userId && s.is_active && (!sessionId || s.id === sessionId)) {
        token = s.share_token;
        return { ...s, is_active: false, status: "stopped", ended_at: now };
      }
      return s;
    });
    this.saveSessions(list);
    if (token) emitLocalBroadcast("session_ended", { token, status: "stopped" });
  },

  ensureSessionMirror(session) {
    if (!session?.id || !session?.share_token) return;
    const list = this.sessions();
    const idx = list.findIndex((s) => s.id === session.id || s.share_token === session.share_token);
    if (idx === -1) list.push({ ...session });
    else list[idx] = { ...list[idx], ...session };
    this.saveSessions(list);
  },

  upsertLocation(session, payload) {
    this.ensureSessionMirror(session);
    const locs = this.locations();
    locs[session.id] = payload;
    this.saveLocations(locs);
    this.saveSessions(this.sessions().map((s) => (s.id === session.id ? { ...s, last_heartbeat_at: payload.recorded_at } : s)));
    emitLocalBroadcast("location_update", { token: session.share_token, status: "active", display_name: getDisplayUsername(state.profile), ...payload, expires_at: session.expires_at });
  },

  getSharedLocation(token) {
    const sess = this.sessions().find((s) => s.share_token === token);
    if (!sess) return { status: "invalid" };
    if (sess.expires_at && Date.parse(sess.expires_at) <= Date.now()) return { status: "expired" };
    if (!sess.is_active || sess.status !== "active") return { status: sess.status === "expired" ? "expired" : "stopped" };
    const owner = this.users().find((u) => u.id === sess.user_id) || readSupabaseProfileCache(sess.user_id);
    if (owner?.account_status === "disabled") return { status: "stopped" };
    const loc = this.locations()[sess.id];
    const display_name = getDisplayUsername(owner);
    return loc ? { status: "active", display_name, expires_at: sess.expires_at, ...loc } : { status: "waiting", display_name, expires_at: sess.expires_at };
  },

  listSavedPlaces(userId) {
    if (!userId) return [];
    const shares = this.placeShares();
    return this.places()
      .filter((p) => p.user_id === userId)
      .map((p) => {
        if (p.is_local_only) {
          return { ...p, share: null, latestShare: null };
        }
        const activeShare = shares.find((s) => s.place_id === p.id && s.user_id === userId && !s.is_revoked && (!s.expires_at || Date.parse(s.expires_at) > Date.now())) || null;
        const latestShare = shares.filter((s) => s.place_id === p.id && s.user_id === userId).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] || null;
        return { ...p, share: activeShare, latestShare };
      })
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  },

  createSavedPlace(userId, input, { createShare = true, isLocalOnly = false } = {}) {
    if (!userId) throw new Error("Sign in to save places.");
    const now = new Date().toISOString();
    const id = `plc_${generateSecureToken(12)}`;
    const record = {
      id,
      user_id: userId,
      name: String(input.name || "").trim(),
      description: String(input.description || "").trim(),
      latitude: Number(input.latitude),
      longitude: Number(input.longitude),
      address_label: input.address_label || null,
      area_name: input.area_name || null,
      city: input.city || null,
      state: input.state || null,
      country: input.country || null,
      is_local_only: Boolean(isLocalOnly),
      created_at: now,
      updated_at: now
    };
    const places = this.places();
    places.push(record);
    this.savePlaces(places);

    let share = null;
    if (createShare && !isLocalOnly) {
      share = {
        id: `sh_${generateSecureToken(12)}`,
        place_id: id,
        user_id: userId,
        share_token: generateSecureToken(24),
        is_revoked: false,
        expires_at: null,
        created_at: now,
        revoked_at: null
      };
      const shares = this.placeShares();
      shares.push(share);
      this.savePlaceShares(shares);
    }
    return { ...record, share, latestShare: share };
  },

  updateSavedPlace(userId, placeId, patch) {
    const places = this.places();
    const idx = places.findIndex((p) => p.id === placeId && p.user_id === userId);
    if (idx === -1) throw new Error("Saved place not found or access denied.");
    places[idx] = {
      ...places[idx],
      name: String(patch.name || places[idx].name).trim(),
      description: String(patch.description ?? places[idx].description).trim(),
      updated_at: new Date().toISOString()
    };
    this.savePlaces(places);
    return this.listSavedPlaces(userId).find((p) => p.id === placeId);
  },

  deleteSavedPlace(userId, placeId) {
    const places = this.places();
    const target = places.find((p) => p.id === placeId && p.user_id === userId);
    if (!target) throw new Error("Saved place not found or access denied.");
    this.savePlaces(places.filter((p) => p.id !== placeId));
    this.savePlaceShares(this.placeShares().filter((s) => s.place_id !== placeId));
    return true;
  },

  ensurePlaceShare(userId, placeId) {
    const places = this.places();
    const target = places.find((p) => p.id === placeId && p.user_id === userId);
    if (!target) throw new Error("Saved place not found or access denied.");
    const shares = this.placeShares();
    const existing = shares.find((s) => s.place_id === placeId && s.user_id === userId && !s.is_revoked && (!s.expires_at || Date.parse(s.expires_at) > Date.now()));
    if (existing) return existing;
    const created = {
      id: `sh_${generateSecureToken(12)}`,
      place_id: placeId,
      user_id: userId,
      share_token: generateSecureToken(24),
      is_revoked: false,
      expires_at: null,
      created_at: new Date().toISOString(),
      revoked_at: null
    };
    shares.push(created);
    this.savePlaceShares(shares);
    return created;
  },

  revokePlaceShare(userId, placeId) {
    const places = this.places();
    if (!places.some((p) => p.id === placeId && p.user_id === userId)) throw new Error("Saved place not found or access denied.");
    const now = new Date().toISOString();
    let changed = false;
    const next = this.placeShares().map((s) => {
      if (s.place_id === placeId && s.user_id === userId && !s.is_revoked) {
        changed = true;
        return { ...s, is_revoked: true, revoked_at: now };
      }
      return s;
    });
    this.savePlaceShares(next);
    return changed;
  },

  getSharedPlace(token) {
    const clean = String(token || "").trim();
    if (!clean || clean.length < 16) return { status: "invalid" };
    const share = this.placeShares().find((s) => s.share_token === clean);
    if (!share) return { status: "invalid" };
    if (share.is_revoked) return { status: "revoked" };
    if (share.expires_at && Date.parse(share.expires_at) <= Date.now()) return { status: "expired" };
    const owner = this.users().find((u) => u.id === share.user_id) || readSupabaseProfileCache(share.user_id);
    if (owner?.account_status === "disabled") return { status: "revoked" };
    const place = this.places().find((p) => p.id === share.place_id);
    if (!place) return { status: "deleted" };
    return {
      status: "active",
      place_id: place.id,
      name: place.name,
      description: place.description || "",
      latitude: place.latitude,
      longitude: place.longitude,
      address_label: place.address_label,
      area_name: place.area_name,
      city: place.city,
      state: place.state,
      country: place.country,
      expires_at: share.expires_at,
      created_at: place.created_at
    };
  },

  adminOverview() {
    const users = this.users(), now = Date.now();
    const active = this.sessions().filter((s) => s.is_active && (!s.expires_at || Date.parse(s.expires_at) > now));
    const sharers = new Set(active.map((s) => s.user_id));
    return {
      stats: { total_accounts: users.length, active_links: active.length, active_sharers: sharers.size, not_sharing_count: Math.max(0, users.length - sharers.size) },
      users: users.map((u) => ({ id: u.id, username: u.username, display_name: u.display_name, role: u.role, account_status: u.account_status, created_at: u.created_at, last_seen_at: u.last_seen_at, is_sharing: sharers.has(u.id) }))
    };
  },

  adminSetStatus(targetId, newStatus) {
    this.saveUsers(this.users().map((u) => (u.id === targetId ? { ...u, account_status: newStatus } : u)));
    if (newStatus === "disabled") this.stopOwnerSession(targetId, null);
  }
};

// ============================================================================
// 4. NAVIGATION & PERSISTENT SHELL UI
// ============================================================================
function setActiveView(viewName, subview = null) {
  state.activeView = viewName;
  if (subview) state.dashboardSubview = subview;
  for (const v of ["auth", "dashboard", "saved", "place", "settings", "viewer", "admin"]) {
    hide(`view-${v}`, v !== viewName);
  }
  if (viewName === "dashboard") $("view-dashboard")?.setAttribute("data-subview", state.dashboardSubview);
  updateNavigationUI();

  if (viewName === "dashboard") {
    initOwnerMapIfNeeded();
    window.setTimeout(() => state.owner.map?.invalidateSize(), 140);
  }
  if (viewName === "saved") renderSavedPlacesView();
  if (viewName === "place") window.setTimeout(() => state.place.map?.invalidateSize(), 140);
  if (viewName === "viewer") window.setTimeout(() => state.viewer.map?.invalidateSize(), 140);
}

function updateNavigationUI() {
  const loggedIn = Boolean(state.user && state.profile);
  const isAdmin = Boolean(state.profile?.role === "admin");
  const isPublicGuestView = !loggedIn && (state.activeView === "viewer" || state.activeView === "place");
  // Keep main navigation mounted across ALL views whenever logged in so nav/footer never vanish!
  const showNav = loggedIn && state.activeView !== "auth";

  hide("top-nav", !showNav);
  hide("top-user-chip", !loggedIn);
  hide("top-visitor-chip", !isPublicGuestView);
  hide("nav-admin-btn", !isAdmin);
  hide("mobile-bottom-nav", !showNav);
  hide("bottom-nav-admin-btn", !isAdmin);
  document.body.classList.toggle("has-bottom-nav", showNav);

  const cur = state.activeView === "dashboard"
    ? state.dashboardSubview
    : state.activeView === "place"
      ? "saved"
      : state.activeView;
  document.querySelectorAll("[data-nav]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-nav") === cur));

  if (state.profile) {
    const u = getDisplayUsername(state.profile);
    txt("top-user-name", u); txt("top-user-avatar", u.charAt(0).toUpperCase());
    txt("owner-greeting", u); txt("owner-avatar-badge", u.charAt(0).toUpperCase());
  }

  const pill = $("top-status-pill");
  if (pill) {
    pill.classList.remove("is-off", "is-acquiring", "is-live", "is-stale");
    if (state.owner.sharingPhase === "live") {
      const stale = !state.isOnline || (state.owner.lastSentAt > 0 && Date.now() - state.owner.lastSentAt > APP_CFG.staleThresholdMs);
      pill.classList.add(stale ? "is-stale" : "is-live");
      txt("top-status-text", stale ? "Reconnecting" : "Sharing");
    } else if (state.owner.sharingPhase === "acquiring") {
      pill.classList.add("is-acquiring"); txt("top-status-text", "Locating");
    } else {
      pill.classList.add("is-off"); txt("top-status-text", "Off");
    }
  }
}

function updateNetworkBanner() {
  hide("network-banner", state.isOnline);
  if (!state.isOnline) {
    const t = state.activeView === "viewer" && state.viewer.targetPos
      ? `Last update ${formatRelativeTime(state.viewer.targetPos.recordedAt)}`
      : state.owner.lastSentAt ? `Last synced ${formatRelativeTime(state.owner.lastSentAt)}` : "";
    txt("network-banner-detail", t);
  }
}

function syncMapTypeSwitcherUI(targetKey, mapType) {
  if (typeof document === "undefined") return;
  document.querySelectorAll(`.map-type-btn[data-map-target="${targetKey}"]`).forEach((btn) => {
    const active = btn.getAttribute("data-map-type") === mapType;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

// ============================================================================
// 5. UNIFIED LEAFLET MAP CONTROLLER
// ============================================================================
class GhostMapController {
  constructor(containerId, initialMapType = APP_CFG.defaultMapType, options = {}) {
    this.containerId = containerId;
    this.targetKey = containerId.startsWith("viewer") ? "viewer" : containerId.startsWith("place") ? "place" : "owner";
    this.mapType = MAP_TILE_LAYERS[initialMapType] ? initialMapType : APP_CFG.defaultMapType;
    this.statePillId = options.statePillId || null;
    this.onMapPick = typeof options.onMapPick === "function" ? options.onMapPick : null;
    this.onUserDrag = typeof options.onUserDrag === "function" ? options.onUserDrag : null;

    this.map = this.targetMarker = this.targetCircle = this.selfMarker = this.selfCircle = null;
    this.tempMarker = this.destMarker = null;
    this.savedLayerGroup = null;
    this.routeLine = this.routeLineCasing = this.distanceLine = this.distanceLineCasing = this.distanceLabelMarker = null;
    this.baseLayers = [];
    this.targetLatLng = this.selfLatLng = this.currentTargetLatLng = this.animFrameId = null;
    this.hasCenteredOnce = false;
    this.hasFitBothOnce = false;
    this.followTarget = true;
    this._lastLabel = null;
    this._routeSummary = null;
    this._layerToken = 0;
    this._holdTimer = null;
    this._holdFired = false;
  }

  _setStatePill(msg) {
    if (!this.statePillId) return;
    txt(this.statePillId, msg || "");
    hide(this.statePillId, !msg);
  }

  ensureInit(lat = APP_CFG.defaultMapCenter[0], lng = APP_CFG.defaultMapCenter[1], zoom = APP_CFG.defaultOverviewZoom) {
    if (this.map) return true;
    if (typeof globalThis.L === "undefined") {
      this._setStatePill("Map library failed to load. Check your internet connection.");
      return false;
    }
    const container = $(this.containerId);
    if (!container) return false;
    this.map = globalThis.L.map(container, { zoomControl: true, attributionControl: true, maxZoom: 21 }).setView([lat, lng], zoom);
    this.savedLayerGroup = globalThis.L.layerGroup().addTo(this.map);

    this.map.on("dragstart", () => {
      this.followTarget = false;
      this.onUserDrag?.();
    });

    this.map.on("click", (e) => {
      if (this._holdFired) { this._holdFired = false; return; }
      this.onMapPick?.(e.latlng.lat, e.latlng.lng, "click");
    });

    this.map.on("contextmenu", (e) => {
      this.onMapPick?.(e.latlng.lat, e.latlng.lng, "hold");
    });

    const cancelHold = () => {
      if (this._holdTimer) { window.clearTimeout(this._holdTimer); this._holdTimer = null; }
    };
    this.map.on("mousedown", (e) => {
      cancelHold();
      this._holdFired = false;
      this._holdTimer = window.setTimeout(() => {
        this._holdFired = true;
        this.onMapPick?.(e.latlng.lat, e.latlng.lng, "hold");
      }, 550);
    });
    this.map.on("mouseup dragstart zoomstart", cancelHold);

    this.applyBaseLayer(this.mapType);
    syncMapTypeSwitcherUI(this.targetKey, this.mapType);
    return true;
  }

  _clearBaseLayers() {
    if (!this.map || !this.baseLayers.length) return;
    this.baseLayers.forEach((l) => this.map.removeLayer(l));
    this.baseLayers = [];
  }

  applyBaseLayer(type) {
    if (!this.map) return;
    const cfg = MAP_TILE_LAYERS[type] || MAP_TILE_LAYERS.satellite;
    this._clearBaseLayers();
    this._setStatePill("Loading map tiles...");
    const token = ++this._layerToken;
    const primary = globalThis.L.tileLayer(cfg.primary.url, { zIndex: 1, ...cfg.primary.options });
    let errCount = 0;
    let switched = false;
    let settled = false;

    primary.on("load", () => {
      if (token !== this._layerToken) return;
      settled = true;
      this._setStatePill("");
    });

    primary.on("tileerror", () => {
      if (switched || token !== this._layerToken || !this.map) return;
      errCount += 1;
      if (errCount < 3) return;
      switched = true;
      this._clearBaseLayers();
      this._setStatePill(navigator.onLine !== false ? "Switching to backup map tiles..." : "Offline — cached map tiles shown where available.");
      cfg.fallbacks.forEach((fb, idx) => {
        const layer = globalThis.L.tileLayer(fb.url, { zIndex: idx + 1, ...fb.options }).addTo(this.map);
        if (idx === 0) {
          layer.on("load", () => { if (token === this._layerToken) this._setStatePill(""); });
          layer.on("tileerror", () => { if (token === this._layerToken && navigator.onLine === false) this._setStatePill("Offline — map tiles unavailable."); });
        }
        this.baseLayers.push(layer);
      });
    });

    window.setTimeout(() => {
      if (!settled && token === this._layerToken) this._setStatePill("");
    }, 2400);

    primary.addTo(this.map);
    this.baseLayers.push(primary);
  }

  setMapType(type) {
    const next = MAP_TILE_LAYERS[type] ? type : APP_CFG.defaultMapType;
    this.mapType = next;
    syncMapTypeSwitcherUI(this.targetKey, next);
    if (this.map) this.applyBaseLayer(next);
  }

  invalidateSize() { this.map?.invalidateSize(); }

  setTargetLocation(lat, lng, accuracy, label = "Live Position") {
    if (!this.ensureInit(lat, lng, APP_CFG.defaultCloseZoom)) return;
    const ll = [lat, lng];
    this.targetLatLng = { lat, lng };
    const displayLabel = String(label || "Live Position");
    const icon = globalThis.L.divIcon({ className: "ghost-marker-wrap", html: `<div class="ghost-live-pin"><div class="ghost-live-pin-core"></div></div>`, iconSize: [24, 24], iconAnchor: [12, 12] });
    if (!this.targetMarker) {
      this.targetMarker = globalThis.L.marker(ll, { icon, zIndexOffset: 200 }).addTo(this.map);
      this.targetMarker.bindTooltip(displayLabel, { permanent: true, direction: "top", offset: [0, -14], className: "ghost-place-tooltip" });
      this._lastLabel = displayLabel;
      this.targetCircle = globalThis.L.circle(ll, { radius: Math.max(5, Number(accuracy) || 15), color: "#16A34A", fillColor: "#16A34A", fillOpacity: 0.14, weight: 1.5 }).addTo(this.map);
      this.currentTargetLatLng = { lat, lng };
      if (!this.hasCenteredOnce) { this.map.setView(ll, APP_CFG.defaultCloseZoom, { animate: false }); this.hasCenteredOnce = true; }
      this.updateConnectionLine();
      return;
    }
    if (displayLabel && displayLabel !== this._lastLabel) {
      this.targetMarker.setTooltipContent(displayLabel);
      this._lastLabel = displayLabel;
    }
    if (this.followTarget && this.map) {
      const c = this.map.getCenter();
      if (haversineMeters(c.lat, c.lng, lat, lng) > 6) {
        this.map.panTo(ll, { animate: true, duration: 0.45 });
      }
    }
    const start = { ...this.currentTargetLatLng }, end = { lat, lng }, t0 = performance.now();
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 600), e = 1 - (1 - p) ** 3;
      const cur = [start.lat + (end.lat - start.lat) * e, start.lng + (end.lng - start.lng) * e];
      this.currentTargetLatLng = { lat: cur[0], lng: cur[1] };
      this.targetMarker?.setLatLng(cur);
      if (this.targetCircle) { this.targetCircle.setLatLng(cur); this.targetCircle.setRadius(Math.max(5, Number(accuracy) || 15)); }
      this.updateConnectionLine();
      this.animFrameId = p < 1 ? requestAnimationFrame(step) : null;
    };
    this.animFrameId = requestAnimationFrame(step);
  }

  setSelfLocation(lat, lng, accuracy, { panIfFollowing = false } = {}) {
    if (!this.ensureInit(lat, lng, APP_CFG.defaultCloseZoom)) return;
    this.selfLatLng = { lat, lng };
    const icon = globalThis.L.divIcon({ className: "ghost-marker-wrap", html: `<div class="ghost-viewer-pin"><div class="ghost-viewer-pin-core"></div></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
    if (!this.selfMarker) {
      this.selfMarker = globalThis.L.marker([lat, lng], { icon, zIndexOffset: 240 }).addTo(this.map);
      this.selfMarker.bindTooltip("Your location", { direction: "top", offset: [0, -12], className: "ghost-place-tooltip" });
      this.selfCircle = globalThis.L.circle([lat, lng], { radius: Math.max(5, Number(accuracy) || 15), color: "#EAB308", fillColor: "#FACC15", fillOpacity: 0.16, weight: 1.5 }).addTo(this.map);
    } else {
      this.selfMarker.setLatLng([lat, lng]);
      if (this.selfCircle) { this.selfCircle.setLatLng([lat, lng]); this.selfCircle.setRadius(Math.max(5, Number(accuracy) || 15)); }
    }
    if (panIfFollowing && this.followTarget && this.map) {
      this.map.panTo([lat, lng], { animate: true, duration: 0.4 });
    }
    this.updateConnectionLine();
  }

  setDestinationMarker(lat, lng, name = "Destination") {
    if (!this.ensureInit(lat, lng, APP_CFG.defaultCloseZoom)) return;
    this.targetLatLng = { lat, lng };
    this.currentTargetLatLng = { lat, lng };
    const icon = globalThis.L.divIcon({
      className: "ghost-marker-wrap",
      html: `<div class="ghost-dest-pin"><div class="ghost-dest-pin-core"></div></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 26]
    });
    if (!this.destMarker) {
      this.destMarker = globalThis.L.marker([lat, lng], { icon, zIndexOffset: 230 }).addTo(this.map);
      this.destMarker.bindTooltip(String(name), { permanent: true, direction: "top", offset: [0, -24], className: "ghost-place-tooltip" });
      if (!this.hasCenteredOnce) {
        this.map.setView([lat, lng], APP_CFG.defaultCloseZoom, { animate: false });
        this.hasCenteredOnce = true;
      }
    } else {
      this.destMarker.setLatLng([lat, lng]);
      this.destMarker.setTooltipContent(String(name));
    }
  }

  setTempPin(lat, lng, label = "Pinned Spot") {
    if (!this.ensureInit(lat, lng, Math.max(17, APP_CFG.defaultCloseZoom))) return;
    const icon = globalThis.L.divIcon({
      className: "ghost-marker-wrap",
      html: `<div class="ghost-temp-pin"><div class="ghost-temp-pin-core"></div></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    if (!this.tempMarker) {
      this.tempMarker = globalThis.L.marker([lat, lng], { icon, zIndexOffset: 260 }).addTo(this.map);
      this.tempMarker.bindTooltip(label, { permanent: true, direction: "top", offset: [0, -14], className: "ghost-place-tooltip" });
    } else {
      this.tempMarker.setLatLng([lat, lng]);
      this.tempMarker.setTooltipContent(label);
    }
  }

  clearTempPin() {
    if (this.map && this.tempMarker) this.map.removeLayer(this.tempMarker);
    this.tempMarker = null;
  }

  setSavedPlaceMarkers(places, onSelectPlace) {
    if (!this.map || !this.savedLayerGroup) return;
    this.savedLayerGroup.clearLayers();
    if (!Array.isArray(places)) return;
    for (const p of places) {
      if (!Number.isFinite(p.latitude) || !Number.isFinite(p.longitude)) continue;
      const icon = globalThis.L.divIcon({
        className: "ghost-marker-wrap",
        html: `<div class="ghost-saved-pin"><div class="ghost-saved-pin-core"></div></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 24]
      });
      const m = globalThis.L.marker([p.latitude, p.longitude], { icon, zIndexOffset: 170 }).addTo(this.savedLayerGroup);
      m.bindTooltip(String(p.name || "Saved Place"), { permanent: true, direction: "top", offset: [0, -22], className: "ghost-place-tooltip" });
      m.on("click", () => onSelectPlace?.(p));
    }
  }

  focusPoint(lat, lng, zoom = APP_CFG.defaultCloseZoom) {
    if (!this.ensureInit(lat, lng, zoom)) return;
    this.followTarget = false;
    this.map.flyTo([lat, lng], Math.max(this.map.getZoom(), zoom), { duration: 0.45 });
  }

  _clearDistanceOverlay() {
    if (!this.map) return;
    [this.distanceLine, this.distanceLineCasing, this.distanceLabelMarker].forEach((l) => l && this.map.removeLayer(l));
    this.distanceLine = this.distanceLineCasing = this.distanceLabelMarker = null;
  }

  _setDistanceBadge(latLng, labelText) {
    if (!this.map || !latLng || !labelText) return;
    const html = `<div class="ghost-distance-pill">${escapeHtml(labelText)}</div>`;
    if (!this.distanceLabelMarker) {
      const icon = globalThis.L.divIcon({ className: "ghost-distance-marker-wrap", html, iconSize: [0, 0] });
      this.distanceLabelMarker = globalThis.L.marker(latLng, { icon, interactive: false, keyboard: false, zIndexOffset: 300 }).addTo(this.map);
    } else {
      this.distanceLabelMarker.setLatLng(latLng);
      this.distanceLabelMarker.setIcon(globalThis.L.divIcon({ className: "ghost-distance-marker-wrap", html, iconSize: [0, 0] }));
    }
  }

  updateConnectionLine() {
    if (!this.map || !this.selfLatLng || (!this.targetLatLng && !this.currentTargetLatLng)) return;
    const exactT = this.targetLatLng || this.currentTargetLatLng;
    const visT = this.currentTargetLatLng || this.targetLatLng;
    const s = this.selfLatLng;

    if (this.routeLine) {
      [this.distanceLine, this.distanceLineCasing].forEach((l) => l && this.map.removeLayer(l));
      this.distanceLine = this.distanceLineCasing = null;
      if (this._routeSummary?.midpoint && this._routeSummary?.label) {
        this._setDistanceBadge(this._routeSummary.midpoint, this._routeSummary.label);
      }
      return;
    }

    if (this.targetKey === "place") {
      this._clearDistanceOverlay();
      return;
    }

    const { segments, midpoint } = buildGeodesicPoints(s.lat, s.lng, visT.lat, visT.lng, 48);
    if (!segments.length) return;
    const latLngs = segments.length === 1 ? segments[0] : segments;

    if (!this.distanceLineCasing) {
      this.distanceLineCasing = globalThis.L.polyline(latLngs, { color: "#0f172a", weight: 6, opacity: 0.55, lineCap: "round", interactive: false }).addTo(this.map);
    } else {
      this.distanceLineCasing.setLatLngs(latLngs);
    }
    if (!this.distanceLine) {
      this.distanceLine = globalThis.L.polyline(latLngs, { color: "#facc15", weight: 3.5, opacity: 0.96, dashArray: "8 8", lineCap: "round", interactive: false }).addTo(this.map);
    } else {
      this.distanceLine.setLatLngs(latLngs);
    }

    const meters = haversineMeters(s.lat, s.lng, exactT.lat, exactT.lng);
    this._setDistanceBadge(midpoint, formatShortDistance(meters));
  }

  setRouteCoordinates(coords, meta = null, { fit = true } = {}) {
    if (!this.map || !Array.isArray(coords) || coords.length < 2) return;
    this.clearRoute();
    if (fit) this.followTarget = false;
    this.routeLineCasing = globalThis.L.polyline(coords, { color: "#ffffff", weight: 9, opacity: 0.9, lineJoin: "round", lineCap: "round" }).addTo(this.map);
    this.routeLine = globalThis.L.polyline(coords, { color: "#16a34a", weight: 5.5, opacity: 0.98, lineJoin: "round", lineCap: "round" }).addTo(this.map);
    const mid = coords[Math.floor(coords.length / 2)];
    const label = meta ? `${formatRouteDistance(meta.distanceMeters)}${meta.durationSeconds ? ` · ${formatDuration(meta.durationSeconds)}` : ""}` : null;
    this._routeSummary = mid && label ? { midpoint: mid, label } : null;
    this.updateConnectionLine();
    if (fit) this.map.fitBounds(this.routeLine.getBounds(), { padding: [52, 52], maxZoom: 19 });
  }

  fitRouteBounds() {
    if (!this.map) return;
    if (this.routeLine) {
      this.followTarget = false;
      this.map.fitBounds(this.routeLine.getBounds(), { padding: [52, 52], maxZoom: 19 });
    } else if (this.destMarker && this.selfMarker) {
      this.followTarget = false;
      this.map.fitBounds(globalThis.L.featureGroup([this.destMarker, this.selfMarker]).getBounds(), { padding: [56, 56], maxZoom: APP_CFG.defaultCloseZoom });
    }
  }

  clearRoute() {
    if (!this.map) return;
    [this.routeLine, this.routeLineCasing].forEach((l) => l && this.map.removeLayer(l));
    this.routeLine = this.routeLineCasing = this._routeSummary = null;
    this._clearDistanceOverlay();
    this.updateConnectionLine();
  }

  recenterOnTarget() {
    this.followTarget = true;
    const marker = this.targetMarker || this.destMarker;
    if (this.map && marker) this.map.flyTo(marker.getLatLng(), Math.max(this.map.getZoom(), APP_CFG.defaultCloseZoom), { duration: 0.45 });
  }

  recenterOnSelf() {
    this.followTarget = true;
    if (this.map && this.selfMarker) this.map.flyTo(this.selfMarker.getLatLng(), Math.max(this.map.getZoom(), APP_CFG.defaultCloseZoom), { duration: 0.45 });
  }

  fitBoth() {
    this.followTarget = false;
    this.hasFitBothOnce = true;
    if (!this.map || (!this.targetMarker && !this.destMarker) || !this.selfMarker) return;
    const layers = [this.targetMarker || this.destMarker, this.selfMarker];
    if (this.distanceLine) layers.push(this.distanceLine);
    if (this.routeLine) layers.push(this.routeLine);
    this.map.fitBounds(globalThis.L.featureGroup(layers).getBounds(), { padding: [56, 56], maxZoom: APP_CFG.defaultCloseZoom });
  }

  clearLiveTargetOnly() {
    if (this.animFrameId) { cancelAnimationFrame(this.animFrameId); this.animFrameId = null; }
    if (!this.map) return;
    [this.targetMarker, this.targetCircle].forEach((l) => l && this.map.removeLayer(l));
    this.targetMarker = this.targetCircle = this.currentTargetLatLng = this.targetLatLng = null;
    this._lastLabel = null;
  }

  clearAllLayers() {
    if (this.animFrameId) { cancelAnimationFrame(this.animFrameId); this.animFrameId = null; }
    if (!this.map) return;
    [this.targetMarker, this.targetCircle, this.selfMarker, this.selfCircle, this.destMarker, this.tempMarker, this.routeLine, this.routeLineCasing, this.distanceLine, this.distanceLineCasing, this.distanceLabelMarker].forEach((l) => l && this.map.removeLayer(l));
    this.targetMarker = this.targetCircle = this.selfMarker = this.selfCircle = this.destMarker = this.tempMarker = this.routeLine = this.routeLineCasing = this.distanceLine = this.distanceLineCasing = this.distanceLabelMarker = null;
    this.currentTargetLatLng = this.targetLatLng = this.selfLatLng = this._routeSummary = null;
    this.hasCenteredOnce = false;
    this.hasFitBothOnce = false;
    this.followTarget = true;
    this._lastLabel = null;
  }
}

// ============================================================================
// 6. GEOCODING, PUBLIC SEARCH & REAL PEDESTRIAN/ROAD ROUTING
// ============================================================================
function cleanPoiName(raw) {
  const s = String(raw || "").trim().replace(/\s+/g, " ");
  if (!s || s.length < 2 || s.length > 60) return null;
  if (/^\d+[A-Za-z]?$/.test(s)) return null;
  return s;
}

function pickNominatimDetails(d) {
  if (!d) return null;
  const a = d.address || {};
  const isRoadFeature = d.category === "highway" || d.addresstype === "road" || (d.type === "residential" && d.category === "highway");
  const addrPlace = a.building || a.house_name || a.marketplace || a.mall || a.commercial || a.retail || a.amenity || a.shop || a.office || a.leisure || a.tourism || a.healthcare || a.craft || a.historic || a.man_made || a.industrial || a.estate || null;
  const residentialPlace = cleanPoiName(a.estate || a.residential || a.allotments);
  const featureName = !isRoadFeature ? (d.name || d.namedetails?.["name:en"] || d.namedetails?.name || null) : null;
  let place = cleanPoiName(addrPlace) || cleanPoiName(featureName);
  const street = cleanPoiName(a.road || a.pedestrian || a.footway || a.path || a.cycleway || (isRoadFeature ? d.name : null));
  const area = cleanPoiName(a.neighbourhood || a.suburb || a.quarter || a.hamlet || a.city_district || a.residential || a.allotments);
  const city = cleanPoiName(a.city || a.town || a.village || a.municipality || a.county);
  const reg = cleanPoiName(a.state || a.region || a.state_district);
  const country = cleanPoiName(a.country);
  if (!place && !isRoadFeature && d.display_name) {
    const first = cleanPoiName(d.display_name.split(",")[0]);
    if (first && first !== street && first !== area && first !== city && first !== reg && first !== country) place = first;
  }
  return { place, residentialPlace, street, area, city, state: reg, country };
}

function pickBestPhotonFeature(fc, lat, lon) {
  const feats = Array.isArray(fc?.features) ? fc.features : [];
  let bestPoi = null, bestScore = -Infinity;
  let fallbackArea = null, fallbackStreet = null, fallbackCity = null, fallbackState = null, fallbackCountry = null;

  for (const f of feats) {
    const p = f?.properties || {};
    const coords = f?.geometry?.coordinates;
    const dist = Array.isArray(coords) && coords.length >= 2 ? haversineMeters(lat, lon, coords[1], coords[0]) : 180;
    const key = String(p.osm_key || "").toLowerCase();
    const val = String(p.osm_value || "").toLowerCase();
    const typ = String(p.type || "").toLowerCase();
    const name = cleanPoiName(p.name);

    if (!fallbackStreet && p.street) fallbackStreet = cleanPoiName(p.street);
    if (!fallbackArea && (p.district || p.locality)) fallbackArea = cleanPoiName(p.district || p.locality);
    if (!fallbackCity && (p.city || p.county)) fallbackCity = cleanPoiName(p.city || p.county);
    if (!fallbackState && p.state) fallbackState = cleanPoiName(p.state);
    if (!fallbackCountry && p.country) fallbackCountry = cleanPoiName(p.country);

    if (!name || key === "highway" || typ === "street" || key === "boundary") continue;
    if (["city", "town", "village", "municipality", "state", "country", "region", "county"].includes(val) || ["city", "town", "village", "state", "country", "county"].includes(typ)) continue;

    let priority = 20;
    if (val === "marketplace" || /market|estate|plaza|mall|square|court|gardens|quarters|phase/i.test(name)) priority = 96;
    else if (["amenity", "shop", "mall", "building", "healthcare", "office", "leisure", "tourism", "historic"].includes(key)) priority = 82;
    else if (key === "landuse" && ["residential", "commercial", "retail", "industrial", "education", "institutional"].includes(val)) priority = 85;
    else if (key === "place" && ["neighbourhood", "quarter", "suburb", "hamlet", "isolated_dwelling", "locality", "allotments"].includes(val)) priority = 68;
    else if (typ === "house" || p.housenumber) priority = 60;

    const score = priority - dist * 0.25;
    if (dist <= 350 && score > bestScore) {
      bestScore = score;
      bestPoi = { name, dist, street: cleanPoiName(p.street), area: cleanPoiName(p.district || p.locality), city: cleanPoiName(p.city || p.county), state: cleanPoiName(p.state), country: cleanPoiName(p.country) };
    }
  }
  return { bestPoi, fallbackArea, fallbackStreet, fallbackCity, fallbackState, fallbackCountry };
}

function buildReverseGeocodeResult(nominatimData, photonData, lat, lon) {
  const nom = pickNominatimDetails(nominatimData);
  const pho = pickBestPhotonFeature(photonData, lat, lon);
  const place = nom?.place || pho.bestPoi?.name || nom?.residentialPlace || null;
  const street = nom?.street || pho.bestPoi?.street || pho.fallbackStreet || null;
  const area = nom?.area || pho.bestPoi?.area || pho.fallbackArea || null;
  const city = nom?.city || pho.bestPoi?.city || pho.fallbackCity || null;
  const reg = nom?.state || pho.bestPoi?.state || pho.fallbackState || null;
  const country = nom?.country || pho.bestPoi?.country || pho.fallbackCountry || null;

  const location_label = place || street || area || city || reg || country || null;
  if (!location_label) return null;

  let area_name = null;
  if (area && area.toLowerCase() !== location_label.toLowerCase()) area_name = area;
  else if (street && street.toLowerCase() !== location_label.toLowerCase()) area_name = street;

  return { location_label, area_name, city, state: reg, country };
}

async function reverseGeocode(lat, lon) {
  const c = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = c ? window.setTimeout(() => c.abort(), 7500) : null;
  try {
    const nomUrl = `${APP_CFG.reverseGeocodeUrl}?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&extratags=1&namedetails=1`;
    const phoUrl = `${APP_CFG.photonReverseUrl}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&radius=0.35&limit=10`;
    const [nomRes, phoRes] = await Promise.allSettled([
      fetch(nomUrl, { signal: c?.signal, headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null)),
      fetch(phoUrl, { signal: c?.signal, headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null))
    ]);
    const nomData = nomRes.status === "fulfilled" ? nomRes.value : null;
    const phoData = phoRes.status === "fulfilled" ? phoRes.value : null;
    return buildReverseGeocodeResult(nomData, phoData, lat, lon);
  } catch { return null; } finally { if (t) window.clearTimeout(t); }
}

async function searchPublicPlaces(query) {
  const q = String(query || "").trim();
  if (q.length < 2 || !state.isOnline) return [];
  const c = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = c ? window.setTimeout(() => c.abort(), 6500) : null;
  try {
    const phoUrl = `${GEOCODE_CFG.photonSearchUrl}?q=${encodeURIComponent(q)}&limit=5`;
    const nomUrl = `${GEOCODE_CFG.searchUrl}?format=jsonv2&q=${encodeURIComponent(q)}&addressdetails=1&limit=5`;
    const [phoRes, nomRes] = await Promise.allSettled([
      fetch(phoUrl, { signal: c?.signal, headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null)),
      fetch(nomUrl, { signal: c?.signal, headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null))
    ]);
    const out = [];
    const seen = new Set();
    const pushItem = (item) => {
      if (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) return;
      const key = `${item.name.toLowerCase()}:${item.latitude.toFixed(3)}:${item.longitude.toFixed(3)}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(item);
    };

    if (phoRes.status === "fulfilled" && Array.isArray(phoRes.value?.features)) {
      for (const f of phoRes.value.features) {
        const coords = f?.geometry?.coordinates;
        const p = f?.properties || {};
        if (!Array.isArray(coords) || coords.length < 2 || !p.name) continue;
        const sub = [p.street, p.district || p.locality, p.city || p.county, p.state, p.country].filter(Boolean).join(", ");
        pushItem({
          source: "public",
          name: p.name,
          subtitle: sub || `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`,
          latitude: Number(coords[1]),
          longitude: Number(coords[0]),
          address_label: p.name,
          area_name: p.district || p.street || null,
          city: p.city || p.county || null,
          state: p.state || null,
          country: p.country || null
        });
      }
    }
    if (nomRes.status === "fulfilled" && Array.isArray(nomRes.value)) {
      for (const d of nomRes.value) {
        const lat = Number(d.lat), lon = Number(d.lon);
        const name = d.name || String(d.display_name || "").split(",")[0];
        if (!name) continue;
        pushItem({
          source: "public",
          name,
          subtitle: d.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
          latitude: lat,
          longitude: lon,
          address_label: name,
          area_name: d.address?.suburb || d.address?.road || null,
          city: d.address?.city || d.address?.town || null,
          state: d.address?.state || null,
          country: d.address?.country || null
        });
      }
    }
    return out.slice(0, 6);
  } catch { return []; } finally { if (t) window.clearTimeout(t); }
}

async function fetchOrsRoute(fromLat, fromLon, toLat, toLon, mode, apiKey, signal) {
  const profile = mode === "walking" ? "foot-walking" : "driving-car";
  const url = `${ROUTING_CFG.orsBaseUrl}/${profile}/geojson`;
  const res = await fetch(url, {
    method: "POST",
    signal,
    headers: {
      Authorization: apiKey,
      "Content-Type": "application/json",
      Accept: "application/geo+json, application/json"
    },
    body: JSON.stringify({ coordinates: [[fromLon, fromLat], [toLon, toLat]] })
  });
  if (!res.ok) throw new Error(`ORS status ${res.status}`);
  const payload = await res.json();
  const feat = payload?.features?.[0];
  const coords = feat?.geometry?.coordinates;
  const sum = feat?.properties?.summary;
  if (!Array.isArray(coords) || coords.length < 2) throw new Error("No route geometry from ORS.");
  return {
    provider: "openrouteservice",
    coordinates: coords.map(([lng, lat]) => [lat, lng]),
    distanceMeters: Number(sum?.distance) || 0,
    durationSeconds: Number(sum?.duration) || 0
  };
}

async function fetchOsrmEndpoint(baseUrl, profile, fromLat, fromLon, toLat, toLon, signal) {
  const url = `${baseUrl}/${profile}/${fromLon},${fromLat};${toLon},${toLat}?overview=full&geometries=geojson&steps=true`;
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Routing status ${res.status}`);
  const payload = await res.json();
  if (!payload || payload.code !== "Ok" || !payload.routes?.length) throw new Error("No route found.");
  const best = payload.routes[0];
  return {
    provider: "osrm",
    coordinates: best.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    distanceMeters: best.distance,
    durationSeconds: best.duration
  };
}

async function fetchRoadRoute(fromLat, fromLon, toLat, toLon, mode = "walking") {
  if (![fromLat, fromLon, toLat, toLon].every(Number.isFinite)) {
    throw new Error("Invalid start or destination coordinates.");
  }
  const c = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = c ? window.setTimeout(() => c.abort(), ROUTING_CFG.timeoutMs || 10000) : null;
  try {
    const orsKey = String(ROUTING_CFG.openRouteServiceApiKey || "").trim();
    if (orsKey && !orsKey.startsWith("PASTE_YOUR_")) {
      try {
        return await fetchOrsRoute(fromLat, fromLon, toLat, toLon, mode, orsKey, c?.signal);
      } catch {}
    }
    const primaryBase = mode === "walking" ? ROUTING_CFG.footBaseUrl : ROUTING_CFG.carBaseUrl;
    const profile = mode === "walking" ? "foot" : "driving";
    try {
      return await fetchOsrmEndpoint(primaryBase, profile, fromLat, fromLon, toLat, toLon, c?.signal);
    } catch (primaryErr) {
      if (ROUTING_CFG.fallbackBaseUrl && ROUTING_CFG.fallbackBaseUrl !== primaryBase) {
        return await fetchOsrmEndpoint(ROUTING_CFG.fallbackBaseUrl, profile, fromLat, fromLon, toLat, toLon, c?.signal);
      }
      throw primaryErr;
    }
  } finally {
    if (t) window.clearTimeout(t);
  }
}

// ============================================================================
// 7. AUTHENTICATION & PERMISSIONS
// ============================================================================
function switchAuthPanel(panel) {
  state.authPanel = panel;
  hide("auth-panel-login", panel !== "login");
  hide("auth-panel-register", panel !== "register");
  ["login-password", "reg-password", "reg-confirm-password"].forEach((id) => {
    const inp = $(id); if (inp) inp.type = "password";
    const btn = document.querySelector(`[data-toggle-password="${id}"]`);
    if (btn) {
      btn.setAttribute("aria-pressed", "false"); btn.setAttribute("aria-label", "Show password");
      btn.querySelector(".icon-eye")?.classList.remove("hidden"); btn.querySelector(".icon-eye-off")?.classList.add("hidden");
    }
  });
}

async function loadUserProfile() {
  const authUser = state.user;
  if (!authUser) return null;
  let data = null;
  if (state.supabase) {
    if (!state.supabaseProfileBlocked) {
      const res = await state.supabase.from("profiles").select("*").eq("id", authUser.id).maybeSingle();
      if (!res.error && res.data) {
        data = res.data;
        state.supabase.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", authUser.id).then(() => undefined, () => undefined);
      } else if (!res.error && !res.data) {
        const uname = deriveUsernameFromAuthUser(authUser);
        const seed = { id: authUser.id, username: uname, display_name: uname, role: "user", account_status: "active", default_expiration: "until_stopped", notifications_enabled: true };
        const up = await state.supabase.from("profiles").upsert(seed, { onConflict: "id" }).select("*").maybeSingle();
        if (!up.error && up.data) data = up.data;
        else {
          if (isDbPermissionOrSchemaError(up.error)) state.supabaseProfileBlocked = true;
          data = buildFallbackProfile(authUser);
        }
      } else {
        if (isDbPermissionOrSchemaError(res.error)) state.supabaseProfileBlocked = true;
        data = buildFallbackProfile(authUser);
      }
    } else {
      data = buildFallbackProfile(authUser);
    }
    writeSupabaseProfileCache(authUser.id, { ...data, last_seen_at: new Date().toISOString() });
  } else {
    data = LocalStore.getProfile(authUser.id);
    LocalStore.updateProfile(authUser.id, { last_seen_at: new Date().toISOString() });
  }
  state.profile = data;
  state.notificationsEnabled = data.notifications_enabled !== false;
  if (data.account_status === "disabled") {
    await stopOwnerSharing(false);
    if (state.supabase) await state.supabase.auth.signOut().catch(() => undefined);
    else LocalStore.signOut();
    state.user = state.profile = null;
    setActiveView("auth");
    showNotification("This account has been disabled by an administrator.", "error", "Account Disabled", true);
    return null;
  }
  return data;
}

async function handleAuthenticatedSession(session, { navigate = true, rethrow = false } = {}) {
  const qs = new URLSearchParams(window.location.search);
  const hasExternalLink = Boolean(qs.get("live") || qs.get("place"));
  if (!session?.user) {
    state.user = state.profile = null;
    state.owner.savedPlaces = [];
    state.supabaseProfileBlocked = false;
    state.supabaseDbBlocked = false;
    if (!hasExternalLink && state.activeView !== "viewer" && state.activeView !== "place") setActiveView("auth");
    return false;
  }
  const isSameUserReady = Boolean(state.user?.id === session.user.id && state.profile);
  state.user = session.user;
  try {
    const profile = await loadUserProfile();
    if (!profile) return false;
    const expSel = $("share-expiration-select");
    if (expSel) expSel.value = profile.default_expiration || "until_stopped";
    if (!isSameUserReady) {
      await loadSavedPlacesForOwner();
      await restoreOwnerActiveSession();
      await syncBrowserPermissionState();
      populateSettingsView();
    }
    if (navigate && !hasExternalLink && state.activeView !== "viewer" && state.activeView !== "place" && (!isSameUserReady || state.activeView === "auth")) {
      setActiveView("dashboard", "home");
    } else {
      updateNavigationUI();
    }
    return true;
  } catch (err) {
    if (rethrow) throw err;
    showNotification(err.message || "Unable to load your GHOST profile.", "error", "Profile Error", true);
    setActiveView("auth");
    return false;
  }
}

function formatPermissionLabel(p) {
  return ({ granted: "Allowed", denied: "Blocked", prompt: "Ask on use", unavailable: "Unavailable" })[p] || "Unknown";
}

async function syncBrowserPermissionState(explicit = null) {
  let perm = explicit;
  if (!perm) {
    if (!getGeoProvider()) perm = "unavailable";
    else if (navigator.permissions?.query) {
      try {
        const res = await navigator.permissions.query({ name: "geolocation" });
        perm = res.state;
        if (!state.owner.permissionWatcher) {
          state.owner.permissionWatcher = res;
          res.onchange = () => {
            syncBrowserPermissionState(res.state);
            if (res.state === "denied" && state.owner.sharingPhase !== "offline") handleGeolocationRevoked();
          };
        }
      } catch { perm = "unknown"; }
    } else perm = "unknown";
  }
  state.owner.permissionStatus = perm;
  txt("settings-perm-text", formatPermissionLabel(perm));
  if (state.user && ["unknown", "granted", "denied", "prompt", "unavailable"].includes(perm)) {
    const patch = { location_permission_status: perm, permission_updated_at: new Date().toISOString() };
    if (state.supabase) {
      writeSupabaseProfileCache(state.user.id, patch);
      if (!state.supabaseProfileBlocked) state.supabase.from("profiles").update(patch).eq("id", state.user.id).then(() => undefined).catch(() => undefined);
    } else try { LocalStore.updateProfile(state.user.id, patch); } catch {}
  }
}

// ============================================================================
// 8. OWNER LIVE LOCATION SHARING & INTERACTIVE MAP / SAVED PLACES
// ============================================================================
function initOwnerMapIfNeeded() {
  if (!state.owner.map) {
    state.owner.map = new GhostMapController("owner-map-canvas", state.owner.mapType, {
      statePillId: "owner-map-state-pill",
      onMapPick: handleOwnerMapPick
    });
  }
  const latestSaved = state.owner.savedPlaces[0];
  const center = state.owner.lastPosition
    ? [state.owner.lastPosition.latitude, state.owner.lastPosition.longitude]
    : latestSaved
      ? [latestSaved.latitude, latestSaved.longitude]
      : APP_CFG.defaultMapCenter;
  const zoom = state.owner.lastPosition || latestSaved ? Math.min(17, APP_CFG.defaultCloseZoom) : APP_CFG.defaultOverviewZoom;
  state.owner.map.ensureInit(center[0], center[1], zoom);
  refreshOwnerMapSavedMarkers();
}

function refreshOwnerMapSavedMarkers() {
  if (!state.owner.map?.map) return;
  state.owner.map.setSavedPlaceMarkers(state.owner.savedPlaces, (place) => {
    selectSavedPlaceOnMap(place);
  });
}

function renderOwnerDashboardState() {
  const phase = state.owner.sharingPhase;
  const pill = $("owner-status-pill"), hero = $("owner-hero-icon"), mapBtn = $("owner-map-toggle-share-btn");
  pill?.classList.remove("is-off", "is-acquiring", "is-live", "is-stale");
  hero?.classList.remove("is-off", "is-acquiring", "is-live");

  if (phase === "offline") {
    pill?.classList.add("is-off"); hero?.classList.add("is-off");
    txt("owner-status-text", "Location sharing is off");
    txt("owner-status-heading", "Location sharing is off");
    txt("owner-status-desc", "Your live location stays private until you start sharing.");
    hide("btn-start-sharing", false); if ($("btn-start-sharing")) $("btn-start-sharing").disabled = false;
    hide("btn-open-shared-link", false); hide("btn-stop-sharing", true);
    hide("owner-telemetry-section", true); hide("owner-link-card", true);
    hide("owner-recenter-btn", true);
    if (!state.owner.pinMode && !state.owner.selectedPlaceId) txt("owner-map-coords", "Tap Pin Location or search saved places");
    if (mapBtn) { mapBtn.className = "btn btn-secondary btn-sm"; mapBtn.textContent = "Start Sharing"; }
  } else if (phase === "acquiring") {
    pill?.classList.add("is-acquiring"); hero?.classList.add("is-acquiring");
    txt("owner-status-text", "Acquiring GPS");
    txt("owner-status-heading", "Waiting for GPS fix...");
    txt("owner-status-desc", "Your live link will activate as soon as a valid position is received.");
    hide("btn-start-sharing", true); hide("btn-open-shared-link", true); hide("btn-stop-sharing", false);
    hide("owner-telemetry-section", true); hide("owner-link-card", true);
    hide("owner-recenter-btn", true);
    txt("owner-map-coords", "Acquiring GPS fix...");
    if (mapBtn) { mapBtn.className = "btn btn-danger btn-sm"; mapBtn.textContent = "Cancel"; }
  } else {
    const stale = !state.isOnline || (state.owner.lastSentAt > 0 && Date.now() - state.owner.lastSentAt > APP_CFG.staleThresholdMs);
    pill?.classList.add(stale ? "is-stale" : "is-live"); hero?.classList.add("is-live");
    txt("owner-status-text", stale ? "Reconnecting" : "Live");
    txt("owner-status-heading", stale ? "Reconnecting..." : "Your location is being shared");
    txt("owner-status-desc", stale ? "Connection interrupted. Syncing your latest position automatically." : "Only people with your private link can see your live position.");
    hide("btn-start-sharing", true); hide("btn-open-shared-link", true); hide("btn-stop-sharing", false);
    hide("owner-telemetry-section", false); hide("owner-recenter-btn", false);
    if (mapBtn) { mapBtn.className = "btn btn-danger btn-sm"; mapBtn.textContent = "Stop"; }

    if (state.owner.session) {
      txt("owner-share-url", buildShareUrl(state.owner.session.share_token));
      hide("owner-link-card", false);
      txt("owner-duration-text", formatSharingDuration(state.owner.session.started_at));
      txt("owner-expires-text", formatExpirationText(state.owner.session.expires_at));
    }
    if (state.owner.lastPosition) {
      const pos = state.owner.lastPosition, geo = formatGeocodeDisplay(state.owner.geoInfo);
      txt("owner-area-text", geo.secondary ? `${geo.primary} · ${geo.secondary}` : geo.primary);
      txt("owner-accuracy-text", formatAccuracy(pos.accuracy));
      txt("owner-updated-text", formatRelativeTime(state.owner.lastSentAt || pos.timestamp));
      hide("owner-accuracy-warning", !(pos.accuracy > APP_CFG.poorAccuracyMeters));
      txt("owner-map-coords", `${pos.latitude.toFixed(5)}, ${pos.longitude.toFixed(5)}`);
    }
  }
  updateNavigationUI();
  txt("settings-sharing-status", phase === "live" ? "Sharing live" : phase === "acquiring" ? "Starting..." : "Off");
}

function setOwnerError(msg) { txt("owner-error-box", msg || ""); hide("owner-error-box", !msg); }

function handleGeolocationRevoked() {
  const msg = "Location permission was revoked in your browser settings. Sharing has ended.";
  setOwnerError(msg); showNotification(msg, "warning", "Permission Revoked", true); stopOwnerSharing(false);
}

function handleOwnerGeoError(err) {
  let msg = "Unable to access your device location.";
  if (err?.code === 1) {
    syncBrowserPermissionState("denied");
    msg = window.location.protocol === "file:"
      ? "Browser blocked GPS on a local file:// URL. Allow location access or host over HTTPS."
      : "Location permission is required to start sharing.";
    if (state.owner.sharingPhase === "live") stopOwnerSharing(false);
  } else if (err?.code === 2) {
    syncBrowserPermissionState("unavailable");
    msg = "Device GPS is currently unavailable. Turn on Location services and try again.";
  } else if (err?.code === 3) {
    msg = "GPS request timed out. Move near a window or outdoors and try again.";
  }
  if (state.owner.sharingPhase === "acquiring") {
    clearOwnerWatcher(); state.owner.sharingPhase = "offline"; renderOwnerDashboardState();
  }
  setOwnerError(msg); showNotification(msg, "error", "Location Error", true);
}

function clearOwnerWatcher() {
  const geo = getGeoProvider();
  if (state.owner.watchId !== null && geo) { geo.clearWatch(state.owner.watchId); state.owner.watchId = null; }
  if (state.owner.expirationTimer) { window.clearTimeout(state.owner.expirationTimer); state.owner.expirationTimer = null; }
}

function scheduleSessionExpirationCheck(expiresIso) {
  if (state.owner.expirationTimer) { window.clearTimeout(state.owner.expirationTimer); state.owner.expirationTimer = null; }
  if (!expiresIso) return;
  const rem = Date.parse(expiresIso) - Date.now();
  if (rem <= 0) return stopOwnerSharing(true, "This live location link has expired.");
  state.owner.expirationTimer = window.setTimeout(() => stopOwnerSharing(true, "This live location link has expired."), Math.min(rem, 2147483000));
}

function buildOwnerSnapshotPayload() {
  const sess = state.owner.session;
  if (!sess || !sess.is_active) return null;
  const base = {
    token: sess.share_token,
    display_name: getDisplayUsername(state.profile),
    expires_at: sess.expires_at || null
  };
  const p = state.owner.lastPosition;
  if (!p) return { ...base, status: "waiting" };
  return {
    ...base,
    status: "active",
    latitude: p.latitude,
    longitude: p.longitude,
    accuracy: p.accuracy,
    speed: p.speed,
    heading: p.heading,
    location_label: state.owner.geoInfo?.location_label || null,
    area_name: state.owner.geoInfo?.area_name || null,
    city: state.owner.geoInfo?.city || null,
    state: state.owner.geoInfo?.state || null,
    country: state.owner.geoInfo?.country || null,
    recorded_at: new Date(state.owner.lastSentAt || p.timestamp || Date.now()).toISOString()
  };
}

function joinOwnerBroadcastChannel(token) {
  if (!state.supabase || !token) return;
  if (state.owner.channel) state.supabase.removeChannel(state.owner.channel);
  const ch = state.supabase.channel(`ghost-live:${token}`, { config: { broadcast: { self: false } } });
  state.owner.channel = ch;
  ch.on("broadcast", { event: "request_snapshot" }, () => {
    const snap = buildOwnerSnapshotPayload();
    if (snap && state.owner.session?.share_token === token) {
      ch.send({ type: "broadcast", event: "location_update", payload: snap });
    }
  });
  ch.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      const snap = buildOwnerSnapshotPayload();
      if (snap && snap.status === "active" && state.owner.session?.share_token === token) {
        ch.send({ type: "broadcast", event: "location_update", payload: snap });
      }
    }
  });
}

async function createOrReuseOwnerSession(preset) {
  if (state.owner.session?.is_active) return state.owner.session;
  let data = null;
  if (state.supabase && !state.supabaseDbBlocked) {
    const stopRes = await state.supabase.from("live_sessions").update({ is_active: false, status: "stopped", ended_at: new Date().toISOString() }).eq("user_id", state.user.id).eq("is_active", true);
    if (stopRes.error && isDbPermissionOrSchemaError(stopRes.error)) {
      state.supabaseDbBlocked = true;
    } else {
      const res = await state.supabase.from("live_sessions").insert({ user_id: state.user.id, share_token: generateSecureToken(24), is_active: true, status: "active", duration_preset: preset, expires_at: computeExpirationIso(preset), device_platform: "web" }).select("*").single();
      if (!res.error && res.data) {
        data = res.data;
        LocalStore.ensureSessionMirror(data);
        joinOwnerBroadcastChannel(data.share_token);
      } else if (isDbPermissionOrSchemaError(res.error)) {
        state.supabaseDbBlocked = true;
      } else if (res.error) throw res.error;
    }
  }
  if (!data) {
    data = LocalStore.createLiveSession(state.user.id, preset);
    if (state.supabase) joinOwnerBroadcastChannel(data.share_token);
  }
  state.owner.session = data;
  scheduleSessionExpirationCheck(data.expires_at);
  return data;
}

async function handleOwnerPositionFix(geoPos) {
  const { latitude, longitude, accuracy, speed, heading } = geoPos.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
  setOwnerError(""); syncBrowserPermissionState("granted");

  const pos = { latitude, longitude, accuracy: Number.isFinite(accuracy) ? accuracy : 25, speed: Number.isFinite(speed) ? speed : null, heading: Number.isFinite(heading) ? heading : null, timestamp: geoPos.timestamp || Date.now() };
  state.owner.lastPosition = pos;
  initOwnerMapIfNeeded();
  const placeLabel = state.owner.geoInfo?.location_label || "Your Live Position";
  state.owner.map.setTargetLocation(pos.latitude, pos.longitude, pos.accuracy, placeLabel);

  if (state.owner.sharingPhase !== "live") {
    try {
      await createOrReuseOwnerSession(state.owner.selectedPreset);
      state.owner.sharingPhase = "live";
      await syncOwnerLocationToBackend(pos, true);
      renderOwnerDashboardState();
      showNotification("Live location sharing is now active.", "success", "Sharing Live", true);
    } catch (err) {
      setOwnerError(err.message || "Failed to start live session.");
      showNotification(err.message || "Failed to start live session.", "error", "Session Error", true);
      clearOwnerWatcher(); state.owner.sharingPhase = "offline"; renderOwnerDashboardState();
    }
    return;
  }

  renderOwnerDashboardState();
  const elapsed = Date.now() - state.owner.lastSentAt;
  const moved = state.owner.lastSentPosition ? haversineMeters(state.owner.lastSentPosition.latitude, state.owner.lastSentPosition.longitude, pos.latitude, pos.longitude) : Infinity;
  const improved = state.owner.lastSentPosition && pos.accuracy < state.owner.lastSentPosition.accuracy * 0.6;
  if ((moved >= APP_CFG.minMoveMetersForSync && elapsed >= APP_CFG.locationThrottleMs) || elapsed >= APP_CFG.heartbeatSyncMs || (improved && elapsed >= APP_CFG.locationThrottleMs)) {
    syncOwnerLocationToBackend(pos, false);
  }
}

async function syncOwnerLocationToBackend(pos, forceGeocode = false) {
  if (!state.user || !state.owner.session) return;
  if (!state.isOnline && state.supabase) return renderOwnerDashboardState();
  if (state.owner.isSyncing) { state.owner.pendingPosition = pos; return; }
  state.owner.isSyncing = true;
  try {
    const movedGeo = state.owner.lastGeocodePos ? haversineMeters(state.owner.lastGeocodePos.latitude, state.owner.lastGeocodePos.longitude, pos.latitude, pos.longitude) : Infinity;
    if (state.isOnline && (forceGeocode || !state.owner.geoInfo || (movedGeo >= APP_CFG.geocodeMinMoveMeters && Date.now() - state.owner.lastGeocodeAt >= APP_CFG.geocodeThrottleMs))) {
      const geo = await reverseGeocode(pos.latitude, pos.longitude);
      if (geo) {
        state.owner.geoInfo = geo; state.owner.lastGeocodeAt = Date.now(); state.owner.lastGeocodePos = { latitude: pos.latitude, longitude: pos.longitude };
        if (state.owner.map && state.owner.lastPosition) {
          state.owner.map.setTargetLocation(state.owner.lastPosition.latitude, state.owner.lastPosition.longitude, state.owner.lastPosition.accuracy, geo.location_label || "Your Live Position");
        }
      }
    }
    const recorded_at = new Date().toISOString();
    const payload = {
      session_id: state.owner.session.id, user_id: state.user.id, latitude: pos.latitude, longitude: pos.longitude, accuracy: pos.accuracy,
      speed: pos.speed, heading: pos.heading, location_label: state.owner.geoInfo?.location_label || null, area_name: state.owner.geoInfo?.area_name || null,
      city: state.owner.geoInfo?.city || null, state: state.owner.geoInfo?.state || null, country: state.owner.geoInfo?.country || null, recorded_at
    };
    if (state.supabase && !state.supabaseDbBlocked && !String(state.owner.session.id).startsWith("sess_")) {
      const { error } = await state.supabase.from("live_locations").upsert(payload, { onConflict: "session_id" });
      if (error) {
        if (isDbPermissionOrSchemaError(error)) {
          state.supabaseDbBlocked = true;
          LocalStore.upsertLocation(state.owner.session, payload);
        } else if (String(error.message).toLowerCase().includes("row-level security")) {
          return await stopOwnerSharing(false, "Your live session was revoked or expired.");
        } else throw error;
      } else {
        LocalStore.upsertLocation(state.owner.session, payload);
        await state.supabase.from("live_sessions").update({ last_heartbeat_at: recorded_at }).eq("id", state.owner.session.id).then(() => undefined, () => undefined);
      }
      state.owner.channel?.send({ type: "broadcast", event: "location_update", payload: { token: state.owner.session.share_token, status: "active", display_name: getDisplayUsername(state.profile), ...payload, expires_at: state.owner.session.expires_at } });
    } else {
      LocalStore.upsertLocation(state.owner.session, payload);
      state.owner.channel?.send({ type: "broadcast", event: "location_update", payload: { token: state.owner.session.share_token, status: "active", display_name: getDisplayUsername(state.profile), ...payload, expires_at: state.owner.session.expires_at } });
    }
    state.owner.lastSentPosition = pos; state.owner.lastSentAt = Date.now(); renderOwnerDashboardState();
  } catch (err) {
    setOwnerError(err.message || "Failed to sync live location.");
  } finally {
    state.owner.isSyncing = false;
    if (state.owner.pendingPosition) { const next = state.owner.pendingPosition; state.owner.pendingPosition = null; syncOwnerLocationToBackend(next, false); }
  }
}

function beginLocationWatch(preset) {
  const geo = getGeoProvider();
  if (!geo) { syncBrowserPermissionState("unavailable"); return showNotification("Your browser does not support device geolocation.", "error", "Unavailable", true); }
  setOwnerError(""); clearOwnerWatcher();
  state.owner.selectedPreset = preset || "until_stopped";
  state.owner.sharingPhase = "acquiring";
  renderOwnerDashboardState();
  try {
    state.owner.watchId = geo.watchPosition(handleOwnerPositionFix, handleOwnerGeoError, { enableHighAccuracy: true, timeout: 15000, maximumAge: 1500 });
  } catch (err) { handleOwnerGeoError({ code: 1, message: err.message }); }
}

async function restoreOwnerActiveSession() {
  if (!state.user) return;
  let active = null;
  if (state.supabase && !state.supabaseDbBlocked) {
    const { data, error } = await state.supabase.from("live_sessions").select("*").eq("user_id", state.user.id).eq("is_active", true).order("created_at", { ascending: false }).limit(1);
    if (error && isDbPermissionOrSchemaError(error)) {
      state.supabaseDbBlocked = true;
      active = LocalStore.getActiveOwnerSession(state.user.id);
    } else {
      active = data?.[0] || LocalStore.getActiveOwnerSession(state.user.id);
    }
  } else {
    active = LocalStore.getActiveOwnerSession(state.user.id);
  }
  if (!active) { state.owner.session = null; state.owner.sharingPhase = "offline"; return renderOwnerDashboardState(); }
  if (active.expires_at && Date.parse(active.expires_at) <= Date.now()) {
    if (state.supabase && !state.supabaseDbBlocked) await state.supabase.rpc("stop_my_live_session", { p_session_id: active.id }).then(() => undefined, () => undefined);
    LocalStore.stopOwnerSession(state.user.id, active.id);
    state.owner.session = null; state.owner.sharingPhase = "offline"; return renderOwnerDashboardState();
  }
  state.owner.session = active; state.owner.selectedPreset = active.duration_preset || "until_stopped";
  if (state.supabase) joinOwnerBroadcastChannel(active.share_token);
  scheduleSessionExpirationCheck(active.expires_at);
  if (navigator.permissions?.query) {
    try {
      const perm = await navigator.permissions.query({ name: "geolocation" });
      if (perm.state === "granted") return beginLocationWatch(state.owner.selectedPreset);
    } catch {}
  }
  state.owner.sharingPhase = "offline"; renderOwnerDashboardState();
  setOwnerError("Previous active session found. Tap START SHARING to resume GPS or end it.");
  hide("btn-stop-sharing", false);
}

async function stopOwnerSharing(notifyToast = true, customMessage = null) {
  clearOwnerWatcher();
  const sess = state.owner.session, ch = state.owner.channel;
  if (ch) {
    try { await ch.send({ type: "broadcast", event: "session_ended", payload: { status: customMessage ? "expired" : "stopped" } }); } catch {}
    state.supabase?.removeChannel(ch); state.owner.channel = null;
  }
  if (state.user) {
    if (state.supabase && !state.supabaseDbBlocked && sess && !String(sess.id).startsWith("sess_")) {
      try {
        const rpcRes = await state.supabase.rpc("stop_my_live_session", { p_session_id: sess?.id || null });
        if (rpcRes.error && sess) await state.supabase.from("live_sessions").update({ is_active: false, status: "stopped", ended_at: new Date().toISOString() }).eq("id", sess.id).then(() => undefined, () => undefined);
      } catch {
        if (sess) await state.supabase.from("live_sessions").update({ is_active: false, status: "stopped", ended_at: new Date().toISOString() }).eq("id", sess.id).then(() => undefined, () => undefined);
      }
    }
    LocalStore.stopOwnerSession(state.user.id, sess?.id || null);
  }
  state.owner.session = state.owner.lastPosition = state.owner.lastSentPosition = state.owner.geoInfo = state.owner.pendingPosition = null;
  state.owner.sharingPhase = "offline"; state.owner.lastSentAt = 0;
  state.owner.map?.clearLiveTargetOnly();
  renderOwnerDashboardState();
  if (customMessage) { setOwnerError(customMessage); showNotification(customMessage, "warning", "Session Ended", true); }
  else if (notifyToast) showNotification("Your location sharing has ended.", "success", "Sharing Stopped", true);
}

// ============================================================================
// 8B. SAVED PLACES, PINNING & MAP SEARCH (ACCOUNT HOLDERS)
// ============================================================================
async function loadSavedPlacesForOwner() {
  if (!state.user) {
    state.owner.savedPlaces = [];
    state.owner.savedPlacesSyncError = null;
    return [];
  }
  const localBackups = LocalStore.listSavedPlaces(state.user.id).filter((p) => p.is_local_only || isSupabaseConfigured());
  if (state.supabase) {
    try {
      const [pRes, sRes] = await Promise.all([
        state.supabase.from("saved_places").select("*").eq("user_id", state.user.id).order("created_at", { ascending: false }),
        state.supabase.from("place_shares").select("*").eq("user_id", state.user.id).order("created_at", { ascending: false })
      ]);
      if (pRes.error) throw pRes.error;
      if (sRes.error) throw sRes.error;
      const shares = sRes.data || [];
      const cloudList = (pRes.data || []).map((p) => {
        const activeShare = shares.find((s) => s.place_id === p.id && !s.is_revoked && (!s.expires_at || Date.parse(s.expires_at) > Date.now())) || null;
        const latestShare = shares.find((s) => s.place_id === p.id) || null;
        return { ...p, is_local_only: false, share: activeShare, latestShare };
      });
      const unsyncedOnly = localBackups.map((p) => ({ ...p, is_local_only: true, share: null, latestShare: null }));
      state.owner.savedPlacesSyncError = null;
      state.owner.savedPlaces = [...cloudList, ...unsyncedOnly];
      updateSavedPlacesSummaryUI();
      refreshOwnerMapSavedMarkers();
      return state.owner.savedPlaces;
    } catch (err) {
      state.owner.savedPlacesSyncError = formatDbSyncError(err, "load saved places");
      const preserved = localBackups.map((p) => ({ ...p, is_local_only: true, share: null, latestShare: null }));
      state.owner.savedPlaces = preserved;
      updateSavedPlacesSummaryUI();
      refreshOwnerMapSavedMarkers();
      return state.owner.savedPlaces;
    }
  }
  state.owner.savedPlacesSyncError = null;
  state.owner.savedPlaces = LocalStore.listSavedPlaces(state.user.id);
  updateSavedPlacesSummaryUI();
  refreshOwnerMapSavedMarkers();
  return state.owner.savedPlaces;
}

function updateSavedPlacesSummaryUI() {
  const n = state.owner.savedPlaces.length;
  txt("dashboard-saved-count-badge", `${n} saved`);
  if (state.owner.savedPlacesSyncError) {
    txt("saved-sync-error-text", state.owner.savedPlacesSyncError);
    hide("saved-sync-error-banner", false);
  } else {
    hide("saved-sync-error-banner", true);
  }
  if (state.activeView === "saved") renderSavedPlacesView();
}

function activatePinMode(enable) {
  state.owner.pinMode = Boolean(enable);
  const canvas = $("owner-map-canvas");
  if (canvas) canvas.classList.toggle("is-pinning", state.owner.pinMode);
  hide("owner-pin-banner", !state.owner.pinMode);
  if (state.owner.pinMode) {
    closeSelectedPlaceCard();
    initOwnerMapIfNeeded();
    if (!state.owner.pendingPin) {
      txt("pin-banner-title", "Pin Location Mode");
      txt("pin-banner-coords", "Click or tap & hold on the map, or tap Use Current GPS");
      if ($("pin-confirm-btn")) $("pin-confirm-btn").disabled = true;
    }
  } else {
    state.owner.pendingPin = null;
    state.owner.map?.clearTempPin();
    if ($("pin-confirm-btn")) $("pin-confirm-btn").disabled = true;
  }
}

async function selectPendingPinCoordinates(lat, lng, sourceLabel = "Selected spot") {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  if (!state.owner.pinMode) activatePinMode(true);
  initOwnerMapIfNeeded();
  const pin = {
    latitude: Number(lat),
    longitude: Number(lng),
    address_label: null,
    area_name: null,
    city: null,
    state: null,
    country: null
  };
  state.owner.pendingPin = pin;
  state.owner.map.setTempPin(pin.latitude, pin.longitude, sourceLabel);
  txt("pin-banner-title", sourceLabel);
  txt("pin-banner-coords", `${pin.latitude.toFixed(6)}, ${pin.longitude.toFixed(6)} · Resolving area...`);
  if ($("pin-confirm-btn")) $("pin-confirm-btn").disabled = false;

  if (state.isOnline) {
    const geo = await reverseGeocode(pin.latitude, pin.longitude);
    if (geo && state.owner.pendingPin?.latitude === pin.latitude && state.owner.pendingPin?.longitude === pin.longitude) {
      pin.address_label = geo.location_label;
      pin.area_name = geo.area_name;
      pin.city = geo.city;
      pin.state = geo.state;
      pin.country = geo.country;
      const disp = formatGeocodeDisplay(geo);
      const areaLine = disp.secondary ? `${disp.primary} · ${disp.secondary}` : disp.primary;
      txt("pin-banner-coords", `${areaLine} (${pin.latitude.toFixed(5)}, ${pin.longitude.toFixed(5)})`);
      txt("pin-modal-area-text", areaLine);
    }
  }
}

function handleOwnerMapPick(lat, lng, kind) {
  if (state.owner.pinMode || kind === "hold") {
    selectPendingPinCoordinates(lat, lng, kind === "hold" ? "Pinned by Hold" : "Pinned Location");
    state.owner.map?.focusPoint(lat, lng, Math.max(state.owner.map?.map?.getZoom() || 17, 17));
  }
}

async function useGpsForPin() {
  try {
    showNotification("Requesting current GPS coordinates...", "info", "GPS Fix");
    const geoPos = await requestCurrentPositionOnce();
    const { latitude, longitude, accuracy } = geoPos.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error("Invalid GPS fix.");
    syncBrowserPermissionState("granted");
    await selectPendingPinCoordinates(latitude, longitude, `Current GPS (±${Math.round(accuracy || 15)}m)`);
    state.owner.map?.focusPoint(latitude, longitude, APP_CFG.defaultCloseZoom);
    if (!$("modal-pin-place").classList.contains("hidden")) {
      txt("pin-modal-coords-text", `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
      txt("pin-modal-area-text", `Current GPS (±${Math.round(accuracy || 15)} m)`);
    }
  } catch (err) {
    const msg = err?.code === 1
      ? "Location permission denied. Allow GPS access or click on the map to choose coordinates."
      : err?.code === 2
        ? "GPS is currently unavailable. Turn on location services or tap a point on the map."
        : "Timed out waiting for GPS. Try again or tap directly on the map.";
    showNotification(msg, "error", "GPS Unavailable", true);
  }
}

function openPinPlaceModalForCreate() {
  const pin = state.owner.pendingPin;
  if (!pin) return showNotification("Tap a location on the map or use GPS first.", "warning", "Select Location", true);
  state.owner.editingPlaceId = null;
  txt("modal-pin-title", "Save Pinned Location");
  txt("pin-place-submit-btn", "Save Location");
  $("pin-place-name").value = "";
  $("pin-place-description").value = "";
  const disp = formatGeocodeDisplay(pin);
  txt("pin-modal-area-text", pin.address_label ? (disp.secondary ? `${disp.primary} · ${disp.secondary}` : disp.primary) : "Selected exact coordinates");
  txt("pin-modal-coords-text", `${pin.latitude.toFixed(6)}, ${pin.longitude.toFixed(6)}`);
  hide("pin-modal-gps-btn", false);
  openModal("modal-pin-place");
}

function openPinPlaceModalForEdit(place) {
  if (!place) return;
  state.owner.editingPlaceId = place.id;
  txt("modal-pin-title", "Edit Saved Place");
  txt("pin-place-submit-btn", "Update Place");
  $("pin-place-name").value = place.name || "";
  $("pin-place-description").value = place.description || "";
  const disp = formatGeocodeDisplay(place);
  txt("pin-modal-area-text", disp.secondary ? `${disp.primary} · ${disp.secondary}` : disp.primary);
  txt("pin-modal-coords-text", `${Number(place.latitude).toFixed(6)}, ${Number(place.longitude).toFixed(6)}`);
  hide("pin-modal-gps-btn", true);
  openModal("modal-pin-place");
}

async function ensureProfileRowInSupabase() {
  if (!state.supabase || !state.user) return;
  const uname = getDisplayUsername(state.profile) || deriveUsernameFromAuthUser(state.user);
  await state.supabase.from("profiles").upsert({
    id: state.user.id,
    username: uname,
    display_name: uname,
    role: state.profile?.role || "user",
    account_status: "active",
    default_expiration: state.profile?.default_expiration || "until_stopped",
    notifications_enabled: state.profile?.notifications_enabled !== false
  }, { onConflict: "id" });
}

async function insertSavedPlaceOnlineAndShare(payload) {
  let res = await state.supabase.from("saved_places").insert(payload).select("*").single();
  if (res.error && String(res.error.code || "") === "23503") {
    await ensureProfileRowInSupabase().catch(() => undefined);
    res = await state.supabase.from("saved_places").insert(payload).select("*").single();
  }
  if (res.error || !res.data?.id) {
    throw res.error || new Error("Could not store saved place in Supabase.");
  }
  const created = res.data;
  const shareRes = await state.supabase.rpc("ensure_place_share", {
    p_place_id: created.id,
    p_share_token: generateSecureToken(24),
    p_expires_at: null
  });
  const shareRow = Array.isArray(shareRes.data) ? shareRes.data[0] : shareRes.data;
  if (shareRes.error || !shareRow?.share_token) {
    const shareErr = new Error(`"${created.name}" was saved online, but online sharing could not be created: ${formatDbSyncError(shareRes.error, "create share link")}`);
    shareErr.savedOnlineShareFailed = true;
    shareErr.createdPlace = created;
    throw shareErr;
  }
  return { ...created, is_local_only: false, share: shareRow, latestShare: shareRow };
}

async function syncLocalPlaceToSupabase(localPlace) {
  if (!state.user || !state.supabase || !localPlace) throw new Error("Online database unavailable.");
  const payload = {
    user_id: state.user.id,
    name: String(localPlace.name || "").trim(),
    description: String(localPlace.description || "").trim(),
    latitude: Number(localPlace.latitude),
    longitude: Number(localPlace.longitude),
    address_label: localPlace.address_label || null,
    area_name: localPlace.area_name || null,
    city: localPlace.city || null,
    state: localPlace.state || null,
    country: localPlace.country || null
  };
  const synced = await insertSavedPlaceOnlineAndShare(payload);
  try { LocalStore.deleteSavedPlace(state.user.id, localPlace.id); } catch {}
  await loadSavedPlacesForOwner();
  return state.owner.savedPlaces.find((p) => p.id === synced.id) || synced;
}

async function savePinnedOrEditedPlace(name, description) {
  if (!state.user) throw new Error("You must be signed in.");
  const cleanName = String(name || "").trim();
  const cleanDesc = String(description || "").trim();
  if (!cleanName) throw new Error("Please enter a name for this place.");

  if (state.owner.editingPlaceId) {
    const placeId = state.owner.editingPlaceId;
    if (state.supabase) {
      if (String(placeId).startsWith("plc_")) {
        const localRow = LocalStore.listSavedPlaces(state.user.id).find((x) => x.id === placeId);
        if (!localRow) throw new Error("Saved place not found.");
        const updatedLocal = LocalStore.updateSavedPlace(state.user.id, placeId, { name: cleanName, description: cleanDesc });
        try {
          return await syncLocalPlaceToSupabase(updatedLocal);
        } catch (err) {
          await loadSavedPlacesForOwner();
          const wrapped = new Error(`Updated on this device only — online sync failed: ${formatDbSyncError(err, "sync saved place")} Online sharing requires online sync.`);
          wrapped.preservedLocally = true;
          wrapped.savedPlace = updatedLocal;
          throw wrapped;
        }
      }
      const res = await state.supabase
        .from("saved_places")
        .update({ name: cleanName, description: cleanDesc })
        .eq("id", placeId)
        .eq("user_id", state.user.id)
        .select("*")
        .single();
      if (res.error || !res.data) {
        throw new Error(`Could not update place online: ${formatDbSyncError(res.error, "update saved place")}`);
      }
      await loadSavedPlacesForOwner();
      return state.owner.savedPlaces.find((p) => p.id === res.data.id) || res.data;
    }
    const updated = LocalStore.updateSavedPlace(state.user.id, placeId, { name: cleanName, description: cleanDesc });
    await loadSavedPlacesForOwner();
    return updated;
  }

  const pin = state.owner.pendingPin;
  if (!pin || !Number.isFinite(pin.latitude) || !Number.isFinite(pin.longitude)) {
    throw new Error("No coordinates selected.");
  }

  if (state.supabase) {
    try {
      const created = await insertSavedPlaceOnlineAndShare({
        user_id: state.user.id,
        name: cleanName,
        description: cleanDesc,
        latitude: pin.latitude,
        longitude: pin.longitude,
        address_label: pin.address_label,
        area_name: pin.area_name,
        city: pin.city,
        state: pin.state,
        country: pin.country
      });
      activatePinMode(false);
      await loadSavedPlacesForOwner();
      const hydrated = state.owner.savedPlaces.find((p) => p.id === created.id) || created;
      selectSavedPlaceOnMap(hydrated);
      return hydrated;
    } catch (err) {
      activatePinMode(false);
      if (err?.savedOnlineShareFailed && err.createdPlace) {
        await loadSavedPlacesForOwner();
        const hydrated = state.owner.savedPlaces.find((p) => p.id === err.createdPlace.id) || err.createdPlace;
        selectSavedPlaceOnMap(hydrated);
        throw err;
      }
      const preserved = LocalStore.createSavedPlace(
        state.user.id,
        { ...pin, name: cleanName, description: cleanDesc },
        { createShare: false, isLocalOnly: true }
      );
      await loadSavedPlacesForOwner();
      selectSavedPlaceOnMap(preserved);
      const syncErr = new Error(`"${cleanName}" was preserved on this device only — online sharing could not be created: ${formatDbSyncError(err, "save place online")}`);
      syncErr.preservedLocally = true;
      syncErr.savedPlace = preserved;
      throw syncErr;
    }
  }

  const created = LocalStore.createSavedPlace(state.user.id, { ...pin, name: cleanName, description: cleanDesc }, { createShare: true, isLocalOnly: false });
  activatePinMode(false);
  await loadSavedPlacesForOwner();
  const hydrated = state.owner.savedPlaces.find((p) => p.id === created.id) || created;
  selectSavedPlaceOnMap(hydrated);
  return hydrated;
}

async function ensureActiveShareTokenForPlace(place) {
  if (!state.user || !place) throw new Error("Place unavailable.");
  if (state.supabase) {
    let targetPlace = place;
    if (place.is_local_only || String(place.id).startsWith("plc_")) {
      try {
        targetPlace = await syncLocalPlaceToSupabase(place);
      } catch (err) {
        throw new Error(`Online sharing could not be created. "${place.name}" is preserved on this device, but online sync failed: ${formatDbSyncError(err, "sync saved place")}`);
      }
    }
    const desiredToken = (targetPlace.share && !targetPlace.share.is_revoked && (!targetPlace.share.expires_at || Date.parse(targetPlace.share.expires_at) > Date.now()))
      ? targetPlace.share.share_token
      : generateSecureToken(24);
    const res = await state.supabase.rpc("ensure_place_share", {
      p_place_id: targetPlace.id,
      p_share_token: desiredToken,
      p_expires_at: null
    });
    const shareRow = Array.isArray(res.data) ? res.data[0] : res.data;
    if (res.error || !shareRow?.share_token) {
      throw new Error(`Online sharing could not be created: ${formatDbSyncError(res.error, "create place share link")}`);
    }
    await loadSavedPlacesForOwner();
    return shareRow.share_token;
  }

  if (place.share && !place.share.is_revoked && (!place.share.expires_at || Date.parse(place.share.expires_at) > Date.now())) {
    return place.share.share_token;
  }
  const share = LocalStore.ensurePlaceShare(state.user.id, place.id);
  await loadSavedPlacesForOwner();
  return share.share_token;
}

async function revokePlaceShareForOwner(place) {
  if (!state.user || !place) return;
  try {
    if (state.supabase) {
      if (place.is_local_only || String(place.id).startsWith("plc_")) {
        showNotification(`"${place.name}" is saved on this device only and has no active online link.`, "info", "Local Only", true);
        return;
      }
      const res = await state.supabase.rpc("revoke_place_share", { p_place_id: place.id });
      if (res.error) throw res.error;
    } else {
      LocalStore.revokePlaceShare(state.user.id, place.id);
    }
    await loadSavedPlacesForOwner();
    showNotification(`Share link for "${place.name}" has been revoked.`, "success", "Link Revoked", true);
  } catch (err) {
    showNotification(`Could not revoke link: ${formatDbSyncError(err, "revoke place link")}`, "error", "Revoke Failed", true);
  }
}

async function copySavedPlaceShareLink(place) {
  try {
    const token = await ensureActiveShareTokenForPlace(place);
    const url = buildPlaceShareUrl(token);
    await copyTextConfirmed(url);
    let hostNote = "";
    try {
      const host = new URL(url).hostname;
      if ((host.startsWith("ais-dev-") || host === "localhost" || host === "127.0.0.1") && !String(APP_CFG.publicSiteUrl || "").trim()) {
        hostNote = " (Preview/local URL copied — deploy to your live HTTPS site for external phones.)";
      }
    } catch {}
    showNotification(`Copied online share link for "${place.name}".${hostNote}`, "success", "Place Link Copied", true);
  } catch (err) {
    showNotification(err.message || "Online sharing could not be created.", "error", "Share Failed", true);
  }
}

async function deleteSavedPlaceForOwner(place) {
  if (!state.user || !place) return;
  try {
    if (state.supabase && !place.is_local_only && !String(place.id).startsWith("plc_")) {
      const res = await state.supabase.from("saved_places").delete().eq("id", place.id).eq("user_id", state.user.id);
      if (res.error) throw res.error;
    } else {
      LocalStore.deleteSavedPlace(state.user.id, place.id);
    }
    if (state.owner.selectedPlaceId === place.id) closeSelectedPlaceCard();
    await loadSavedPlacesForOwner();
    showNotification(`Deleted "${place.name}".`, "success", "Place Deleted", true);
  } catch (err) {
    showNotification(`Could not delete place: ${formatDbSyncError(err, "delete saved place")}`, "error", "Delete Failed", true);
  }
}

function selectSavedPlaceOnMap(place) {
  if (!place) return;
  state.owner.selectedPlaceId = place.id;
  if (state.activeView !== "dashboard") setActiveView("dashboard", "map");
  initOwnerMapIfNeeded();
  state.owner.map.focusPoint(place.latitude, place.longitude, APP_CFG.defaultCloseZoom);
  const disp = formatGeocodeDisplay(place);
  const addrLine = disp.secondary ? `${disp.primary} · ${disp.secondary}` : disp.primary;
  txt("selected-place-title", place.name);
  txt("selected-place-desc", place.description || "Saved GHOST place");
  txt("selected-place-address", addrLine);
  txt("selected-place-coords", `${Number(place.latitude).toFixed(6)}, ${Number(place.longitude).toFixed(6)}`);
  txt("owner-map-coords", `${place.name} · ${Number(place.latitude).toFixed(5)}, ${Number(place.longitude).toFixed(5)}`);
  hide("owner-selected-place-card", false);
}

function closeSelectedPlaceCard() {
  state.owner.selectedPlaceId = null;
  hide("owner-selected-place-card", true);
}

function renderSavedPlacesView() {
  const listEl = $("saved-places-list");
  if (!listEl) return;
  const query = $("saved-places-filter-input")?.value || "";
  const all = state.owner.savedPlaces;
  const filtered = filterSavedPlaces(all, query);
  txt("saved-places-count", `${filtered.length} ${filtered.length === 1 ? "place" : "places"}`);
  listEl.innerHTML = "";

  if (!filtered.length) {
    hide("saved-places-empty", false);
    if (query.trim()) {
      txt("saved-empty-title", "No saved place found");
      txt("saved-empty-desc", `No saved place matched "${query.trim()}". Try another search or pin a new location on the map.`);
    } else {
      txt("saved-empty-title", "No saved places yet");
      txt("saved-empty-desc", "Open the map, tap Pin Location, and save spots like Library, Main Gate, or Faculty of Health to share instant road & walkway directions.");
    }
    return;
  }
  hide("saved-places-empty", true);

  for (const p of filtered) {
    const disp = formatGeocodeDisplay(p);
    const addrText = disp.secondary ? `${disp.primary} · ${disp.secondary}` : disp.primary;
    const isLocalOnly = Boolean(p.is_local_only || (state.supabase && String(p.id).startsWith("plc_")));
    const isSharedActive = !isLocalOnly && Boolean(p.share && !p.share.is_revoked && (!p.share.expires_at || Date.parse(p.share.expires_at) > Date.now()));
    const isRevoked = !isLocalOnly && Boolean(!isSharedActive && p.latestShare?.is_revoked);

    const card = document.createElement("article");
    card.className = "surface-card saved-place-card";
    card.setAttribute("data-place-id", p.id);
    card.innerHTML = `
      <div class="saved-place-head">
        <div class="saved-place-title-row">
          <span class="saved-place-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
          </span>
          <div>
            <h2 class="saved-place-name">${escapeHtml(p.name)}</h2>
            <div class="saved-place-coords tabular-nums">${Number(p.latitude).toFixed(6)}, ${Number(p.longitude).toFixed(6)}</div>
          </div>
        </div>
        <span class="status-tag ${isSharedActive ? "is-live" : isLocalOnly ? "is-acquiring" : isRevoked ? "is-ended" : "is-off"}">
          <span class="status-tag-dot" aria-hidden="true"></span>${isSharedActive ? "Link Active" : isLocalOnly ? "Local Only" : isRevoked ? "Link Revoked" : "Private"}
        </span>
      </div>
      ${p.description ? `<p class="saved-place-desc">${escapeHtml(p.description)}</p>` : ""}
      <div class="saved-place-meta">
        <div><strong>Area:</strong> ${escapeHtml(addrText)}</div>
        <div><strong>Saved:</strong> ${escapeHtml(formatMemberDate(p.created_at))}</div>
      </div>
      <div class="saved-place-actions"></div>
    `;

    const actionsEl = card.querySelector(".saved-place-actions");
    const mkBtn = (label, cls, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `btn btn-sm ${cls}`;
      b.textContent = label;
      b.setAttribute("aria-label", `${label} ${p.name}`);
      b.addEventListener("click", fn);
      return b;
    };

    actionsEl.appendChild(mkBtn("Open on Map", "btn-secondary", () => { setActiveView("dashboard", "map"); selectSavedPlaceOnMap(p); }));
    actionsEl.appendChild(mkBtn("Get Directions", "btn-primary", () => openSavedPlaceDirections(p)));
    if (isLocalOnly) {
      actionsEl.appendChild(mkBtn("Retry Sync", "btn-secondary", async () => {
        try {
          await syncLocalPlaceToSupabase(p);
          showNotification(`"${p.name}" synced online and ready to share.`, "success", "Synced Online", true);
        } catch (err) {
          showNotification(`Online sync failed: ${formatDbSyncError(err, "sync saved place")}`, "error", "Sync Failed", true);
        }
      }));
    } else {
      actionsEl.appendChild(mkBtn("Copy Place Link", "btn-secondary", () => copySavedPlaceShareLink(p)));
      actionsEl.appendChild(
        isSharedActive
          ? mkBtn("Revoke Link", "btn-danger", () => openConfirmModal({
              title: "Revoke Place Link?",
              message: `Anyone opening the current link for "${p.name}" will see that it is no longer available.`,
              confirmLabel: "Revoke Link",
              onConfirm: () => revokePlaceShareForOwner(p)
            }))
          : mkBtn("Enable Link", "btn-secondary", async () => {
              try {
                await ensureActiveShareTokenForPlace(p);
                showNotification(`New share link ready for "${p.name}".`, "success", "Link Enabled", true);
              } catch (err) { showNotification(err.message || "Could not enable link.", "error", "Error", true); }
            })
      );
    }
    actionsEl.appendChild(mkBtn("Edit", "btn-ghost", () => openPinPlaceModalForEdit(p)));
    actionsEl.appendChild(mkBtn("Delete", "btn-ghost", () => openConfirmModal({
      title: "Delete Saved Place?",
      message: `Permanently delete "${p.name}" and disable its shared link?`,
      confirmLabel: "Delete",
      onConfirm: () => deleteSavedPlaceForOwner(p)
    })));
    listEl.appendChild(card);
  }
}

function closeOwnerMapSearchDropdown() {
  state.owner.searchToken += 1;
  if (state.owner.searchDebounceId) {
    window.clearTimeout(state.owner.searchDebounceId);
    state.owner.searchDebounceId = null;
  }
  hide("owner-map-search-results", true);
}

async function handleOwnerMapSearchInput(rawQuery) {
  const q = String(rawQuery || "").trim();
  const resultsEl = $("owner-map-search-results");
  hide("owner-map-search-clear", !q);
  if (!q) {
    closeOwnerMapSearchDropdown();
    if (resultsEl) resultsEl.innerHTML = "";
    return;
  }

  const savedMatches = filterSavedPlaces(state.owner.savedPlaces, q);
  renderMapSearchDropdown(q, savedMatches, [], true);

  const token = ++state.owner.searchToken;
  if (state.owner.searchDebounceId) window.clearTimeout(state.owner.searchDebounceId);
  state.owner.searchDebounceId = window.setTimeout(async () => {
    const publicMatches = await searchPublicPlaces(q);
    if (token !== state.owner.searchToken) return;
    renderMapSearchDropdown(q, filterSavedPlaces(state.owner.savedPlaces, q), publicMatches, false);
  }, 320);
}

function renderMapSearchDropdown(query, savedMatches, publicMatches, loadingPublic) {
  const box = $("owner-map-search-results");
  if (!box) return;
  box.innerHTML = "";
  hide("owner-map-search-results", false);

  const savedLbl = document.createElement("div");
  savedLbl.className = "search-section-label";
  savedLbl.textContent = "Your Saved Places";
  box.appendChild(savedLbl);

  if (!savedMatches.length) {
    const empty = document.createElement("div");
    empty.className = "search-empty-row";
    empty.textContent = "No saved place found";
    box.appendChild(empty);
  } else {
    for (const p of savedMatches) {
      const card = document.createElement("div");
      card.className = "search-result-card";
      const mainBtn = document.createElement("button");
      mainBtn.type = "button";
      mainBtn.className = "search-result-main";
      mainBtn.innerHTML = `<span class="search-result-title">${escapeHtml(p.name)}</span><span class="search-result-sub">${escapeHtml(p.description || formatGeocodeDisplay(p).primary)} · ${Number(p.latitude).toFixed(5)}, ${Number(p.longitude).toFixed(5)}</span>`;
      mainBtn.addEventListener("click", () => {
        closeOwnerMapSearchDropdown();
        selectSavedPlaceOnMap(p);
      });

      const actRow = document.createElement("div");
      actRow.className = "search-result-actions";
      const openBtn = document.createElement("button");
      openBtn.type = "button"; openBtn.className = "search-result-chip-btn"; openBtn.textContent = "Open on Map";
      openBtn.addEventListener("click", () => { closeOwnerMapSearchDropdown(); selectSavedPlaceOnMap(p); });

      const dirBtn = document.createElement("button");
      dirBtn.type = "button"; dirBtn.className = "search-result-chip-btn is-primary"; dirBtn.textContent = "Get Directions";
      dirBtn.addEventListener("click", () => { closeOwnerMapSearchDropdown(); openSavedPlaceDirections(p); });

      const copyBtn = document.createElement("button");
      copyBtn.type = "button"; copyBtn.className = "search-result-chip-btn"; copyBtn.textContent = "Copy Place Link";
      copyBtn.addEventListener("click", () => copySavedPlaceShareLink(p));

      actRow.append(openBtn, dirBtn, copyBtn);
      card.append(mainBtn, actRow);
      box.appendChild(card);
    }
  }

  if (loadingPublic || publicMatches.length) {
    const pubLbl = document.createElement("div");
    pubLbl.className = "search-section-label";
    pubLbl.textContent = loadingPublic ? "Public Places (Searching...)" : "Public Places";
    box.appendChild(pubLbl);

    for (const pub of publicMatches) {
      const card = document.createElement("div");
      card.className = "search-result-card";
      const mainBtn = document.createElement("button");
      mainBtn.type = "button";
      mainBtn.className = "search-result-main";
      mainBtn.innerHTML = `<span class="search-result-title">${escapeHtml(pub.name)}</span><span class="search-result-sub">${escapeHtml(pub.subtitle)}</span>`;
      mainBtn.addEventListener("click", () => {
        closeOwnerMapSearchDropdown();
        initOwnerMapIfNeeded();
        state.owner.map.focusPoint(pub.latitude, pub.longitude, 17);
        state.owner.map.setTempPin(pub.latitude, pub.longitude, pub.name);
      });

      const actRow = document.createElement("div");
      actRow.className = "search-result-actions";
      const pinPubBtn = document.createElement("button");
      pinPubBtn.type = "button"; pinPubBtn.className = "search-result-chip-btn"; pinPubBtn.textContent = "Pin & Save";
      pinPubBtn.addEventListener("click", async () => {
        closeOwnerMapSearchDropdown();
        await selectPendingPinCoordinates(pub.latitude, pub.longitude, pub.name);
        state.owner.map?.focusPoint(pub.latitude, pub.longitude, 17);
      });
      actRow.appendChild(pinPubBtn);
      card.append(mainBtn, actRow);
      box.appendChild(card);
    }
  }
}

// ============================================================================
// 8C. SHARED PLACE VISITOR & LIVE ROUTE NAVIGATION (#view-place)
// ============================================================================
function teardownPlaceNavigation({ keepView = false } = {}) {
  const geo = getGeoProvider();
  if (state.place.watchId !== null && geo) {
    geo.clearWatch(state.place.watchId);
    state.place.watchId = null;
  }
  state.place.map?.clearAllLayers();
  Object.assign(state.place, {
    token: null,
    status: "idle",
    errorDetail: null,
    destination: null,
    selfPos: null,
    startSource: null,
    manualPickMode: false,
    navPhase: "ready",
    followSelf: true,
    routeCoords: null,
    routeMeta: null,
    lastRouteAt: 0,
    lastRouteSelf: null,
    recalcInFlight: false
  });
  if (!keepView) hide("place-arrival-banner", true);
}

function renderPlaceNavigationView() {
  const s = state.place.status;
  const terminalStates = ["revoked", "expired", "deleted", "invalid", "service_error"];
  hide("place-skeleton", s !== "loading");
  hide("place-terminal-card", !terminalStates.includes(s));
  hide("place-active-card", s !== "active");

  if (terminalStates.includes(s)) {
    const titles = {
      revoked: "Place Link Revoked",
      expired: "Place Link Expired",
      deleted: "Place No Longer Available",
      invalid: "Invalid Place Link",
      service_error: "Connection or Service Error"
    };
    const msgs = {
      revoked: "The owner revoked this shared place link, so it is no longer available.",
      expired: "This shared place link has expired.",
      deleted: "This saved place was deleted by its owner and is no longer available.",
      invalid: "This shared place link is invalid or could not be found.",
      service_error: state.place.errorDetail || "Could not load this destination due to a connection or database service error. Please tap Retry."
    };
    txt("place-terminal-badge", s === "service_error" ? "Service Unavailable" : titles[s]);
    txt("place-terminal-title", titles[s]);
    txt("place-terminal-message", msgs[s]);
    txt("place-map-status", titles[s]);
    hide("place-terminal-retry-btn", s !== "service_error");
    return;
  }

  if (s === "active" && state.place.destination) {
    const d = state.place.destination;
    txt("place-dest-name", d.name || "Saved Destination");
    txt("place-dest-desc", d.description || "");
    hide("place-dest-desc", !d.description);
    const geoDisp = formatGeocodeDisplay(d);
    const addr = geoDisp.secondary ? `${geoDisp.primary} · ${geoDisp.secondary}` : geoDisp.primary;
    txt("place-dest-address", addr);
    txt("place-dest-coords", `Exact coordinates: ${Number(d.latitude).toFixed(6)}, ${Number(d.longitude).toFixed(6)}`);
    hide("place-back-btn", !(state.user && state.profile));

    const ext = $("place-external-maps-link");
    if (ext) {
      ext.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${d.latitude},${d.longitude}`)}&travelmode=${state.place.routeMode === "walking" ? "walking" : "driving"}`;
      ext.classList.remove("hidden");
    }

    $("place-mode-walking").className = `btn btn-sm ${state.place.routeMode === "walking" ? "btn-primary" : "btn-secondary"}`;
    $("place-mode-driving").className = `btn btn-sm ${state.place.routeMode === "driving" ? "btn-primary" : "btn-secondary"}`;

    const hasSelf = Boolean(state.place.selfPos);
    const phase = state.place.navPhase;
    hide("place-route-hud", !hasSelf);
    hide("place-fit-route-btn", !(hasSelf && state.place.routeCoords));
    hide("place-recenter-me-btn", !hasSelf);
    hide("place-manual-start-banner", !state.place.manualPickMode);

    const startBtn = $("place-start-nav-btn");
    const useLocBtn = $("place-use-location-btn");
    if (useLocBtn) useLocBtn.textContent = hasSelf ? (state.place.startSource === "gps" ? "Refresh My GPS Location" : "Use My GPS Location") : "Use My Location";
    if (startBtn) {
      startBtn.disabled = !hasSelf || phase === "calculating";
      startBtn.textContent = phase === "calculating"
        ? "Calculating Route..."
        : phase === "navigating"
          ? "Navigating Live"
          : phase === "paused"
            ? "Resume Directions"
            : phase === "arrived"
              ? "Restart Directions"
              : "Start Directions";
    }
    hide("place-active-nav-actions", !(hasSelf && (phase === "navigating" || phase === "paused")));
    hide("place-stop-nav-btn", phase !== "navigating");
    txt("place-follow-btn", `Follow Me: ${state.place.followSelf ? "On" : "Off"}`);

    const tag = $("place-status-tag");
    if (tag) {
      tag.classList.remove("is-live", "is-acquiring", "is-off");
      tag.classList.add(phase === "navigating" || phase === "arrived" ? "is-live" : phase === "calculating" ? "is-acquiring" : "is-live");
      txt("place-status-badge-text", phase === "arrived" ? "Arrived" : phase === "navigating" ? "Navigating" : "Shared Destination");
    }

    if (hasSelf) {
      const sp = state.place.selfPos;
      txt("place-start-source-text", state.place.startSource === "manual" ? "Manual spot on map" : "Device GPS");
      txt("place-gps-accuracy", state.place.startSource === "manual" ? "Manual pick" : formatAccuracy(sp.accuracy));

      let remMeters = haversineMeters(sp.latitude, sp.longitude, d.latitude, d.longitude);
      let remSecs = null;
      if (state.place.routeCoords && state.place.routeMeta) {
        const prog = computeRouteProgress({
          lat: sp.latitude,
          lng: sp.longitude,
          routeCoords: state.place.routeCoords,
          totalDistanceMeters: state.place.routeMeta.distanceMeters,
          totalDurationSeconds: state.place.routeMeta.durationSeconds
        });
        remMeters = prog.remainingMeters;
        remSecs = prog.remainingSeconds;
      }

      txt("place-remaining-dist", `${formatShortDistance(remMeters)} remaining`);
      const modeWord = state.place.routeMode === "walking" ? "walk" : "drive";
      if (phase === "arrived") {
        txt("place-remaining-eta", "You have arrived at your destination.");
        txt("place-nav-phase-pill", "Arrived");
      } else if (state.place.routeMeta && remSecs !== null) {
        txt("place-remaining-eta", `${formatDuration(remSecs)} ${modeWord} · Real ${state.place.routeMode === "walking" ? "pedestrian path" : "road route"}`);
        txt("place-nav-phase-pill", phase === "navigating" ? (remMeters <= 65 ? "Close" : "Live") : phase === "calculating" ? "Routing..." : "Ready");
      } else if (phase === "calculating") {
        txt("place-remaining-eta", `Calculating ${state.place.routeMode} path...`);
        txt("place-nav-phase-pill", "Calculating");
      } else {
        txt("place-remaining-eta", `Tap Start Directions for ${modeWord} route`);
        txt("place-nav-phase-pill", "Ready");
      }

      txt("place-map-status", `${d.name} · ${formatShortDistance(remMeters)} away`);
    } else {
      txt("place-map-status", `${d.name} · Tap Use My Location for directions`);
    }
    hide("place-arrival-banner", phase !== "arrived");
  }
}

function initPlaceMapForDestination(dest) {
  if (!state.place.map) {
    state.place.map = new GhostMapController("place-map-canvas", state.place.mapType, {
      statePillId: "place-map-state-pill",
      onMapPick: (lat, lng) => {
        if (!state.place.manualPickMode) return;
        state.place.manualPickMode = false;
        state.place.startSource = "manual";
        state.place.selfPos = { latitude: lat, longitude: lng, accuracy: 15 };
        state.place.map.setSelfLocation(lat, lng, 15);
        hide("place-location-error", true);
        calculatePlaceRoute({ fit: true, notifyError: true });
        renderPlaceNavigationView();
      },
      onUserDrag: () => {
        if (state.place.navPhase === "navigating" && state.place.followSelf) {
          state.place.followSelf = false;
          renderPlaceNavigationView();
        }
      }
    });
  }
  state.place.map.clearAllLayers();
  state.place.map.setDestinationMarker(dest.latitude, dest.longitude, dest.name);
}

async function openPlaceForToken(token) {
  teardownPlaceNavigation();
  setActiveView("place");
  const clean = String(token || "").trim();
  state.place.token = clean;
  state.place.modeSource = "link";
  if (!clean || clean.length < 16) {
    state.place.status = "invalid";
    return renderPlaceNavigationView();
  }
  state.place.status = "loading";
  state.place.errorDetail = null;
  renderPlaceNavigationView();

  try {
    let payload = null;
    if (state.supabase) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        state.place.status = "service_error";
        state.place.errorDetail = "You appear to be offline. Connect to the internet and tap Retry.";
        return renderPlaceNavigationView();
      }
      const { data, error } = await state.supabase.rpc("get_shared_place", { p_token: clean });
      if (error) {
        state.place.status = "service_error";
        state.place.errorDetail = formatDbSyncError(error, "load shared destination");
        return renderPlaceNavigationView();
      }
      if (!data || !data.status) {
        state.place.status = "service_error";
        state.place.errorDetail = "Unexpected response from destination service. Please tap Retry.";
        return renderPlaceNavigationView();
      }
      payload = data;
    } else {
      payload = LocalStore.getSharedPlace(clean);
    }

    if (!payload || payload.status !== "active") {
      state.place.status = ["revoked", "expired", "deleted"].includes(payload?.status) ? payload.status : "invalid";
      return renderPlaceNavigationView();
    }
    state.place.status = "active";
    state.place.destination = payload;
    initPlaceMapForDestination(payload);
    renderPlaceNavigationView();
  } catch (err) {
    state.place.status = "service_error";
    state.place.errorDetail = formatDbSyncError(err, "load shared destination");
    renderPlaceNavigationView();
    showNotification(state.place.errorDetail, "error", "Connection Error", true);
  }
}

function openSavedPlaceDirections(place) {
  if (!place) return;
  teardownPlaceNavigation();
  setActiveView("place");
  state.place.modeSource = "saved";
  state.place.status = "active";
  state.place.destination = { ...place };
  initPlaceMapForDestination(place);
  renderPlaceNavigationView();
}

async function calculatePlaceRoute({ fit = true, notifyError = true } = {}) {
  const dest = state.place.destination;
  const selfPos = state.place.selfPos;
  if (!dest || !selfPos || state.place.recalcInFlight) return false;
  if (!state.isOnline) {
    const offMsg = "No internet connection. Cannot calculate a new route while offline.";
    txt("place-route-error", offMsg);
    hide("place-route-error", false);
    if (notifyError) showNotification(offMsg, "error", "Offline", true);
    renderPlaceNavigationView();
    return false;
  }

  state.place.recalcInFlight = true;
  if (state.place.navPhase === "ready") state.place.navPhase = "calculating";
  hide("place-route-error", true);
  renderPlaceNavigationView();

  try {
    const r = await fetchRoadRoute(selfPos.latitude, selfPos.longitude, dest.latitude, dest.longitude, state.place.routeMode);
    state.place.routeCoords = r.coordinates;
    state.place.routeMeta = { distanceMeters: r.distanceMeters, durationSeconds: r.durationSeconds, provider: r.provider };
    state.place.lastRouteAt = Date.now();
    state.place.lastRouteSelf = { ...selfPos };
    if (state.place.navPhase === "calculating") state.place.navPhase = "ready";
    state.place.map?.setRouteCoordinates(r.coordinates, state.place.routeMeta, { fit });
    renderPlaceNavigationView();
    return true;
  } catch (err) {
    const errMsg = "Routing service unavailable right now. Check your internet connection and tap Recalculate.";
    state.place.routeCoords = null;
    state.place.routeMeta = null;
    state.place.map?.clearRoute();
    if (state.place.navPhase === "calculating") state.place.navPhase = "error";
    txt("place-route-error", err?.message ? `${errMsg} (${err.message})` : errMsg);
    hide("place-route-error", false);
    if (notifyError) showNotification(errMsg, "error", "Route Error", true);
    renderPlaceNavigationView();
    return false;
  } finally {
    state.place.recalcInFlight = false;
  }
}

async function handleVisitorUseMyLocation() {
  hide("place-location-error", true);
  hide("place-manual-start-btn", true);
  state.place.manualPickMode = false;
  const btn = $("place-use-location-btn");
  if (btn) { btn.disabled = true; btn.textContent = "Getting GPS Location..."; }

  try {
    const geoPos = await requestCurrentPositionOnce();
    const { latitude, longitude, accuracy } = geoPos.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error("Invalid GPS fix.");
    state.place.startSource = "gps";
    state.place.selfPos = { latitude, longitude, accuracy: Number.isFinite(accuracy) ? accuracy : 20 };
    state.place.map?.setSelfLocation(latitude, longitude, state.place.selfPos.accuracy);
    if (hasArrivedAtDestination({ lat: latitude, lng: longitude, accuracyMeters: state.place.selfPos.accuracy, destLat: state.place.destination.latitude, destLng: state.place.destination.longitude })) {
      state.place.navPhase = "arrived";
    }
    await calculatePlaceRoute({ fit: true, notifyError: true });
    renderPlaceNavigationView();
  } catch (err) {
    let msg = "Unable to obtain your GPS location.";
    if (err?.code === 1) msg = "Location permission was denied. Allow location access in your browser to use GPS directions, or pick your starting spot manually on the map.";
    else if (err?.code === 2) msg = "Device GPS is unavailable. Turn on Location services and try again, or pick your starting spot on the map.";
    else if (err?.code === 3) msg = "GPS request timed out. Move outdoors or near a window and try again, or pick your starting spot on the map.";
    txt("place-location-error", msg);
    hide("place-location-error", false);
    hide("place-manual-start-btn", false);
    showNotification(msg, "error", "Location Access Needed", true);
  } finally {
    if (btn) btn.disabled = false;
    renderPlaceNavigationView();
  }
}

function handleNavigationPositionUpdate(geoPos) {
  const dest = state.place.destination;
  if (!dest || state.activeView !== "place") return;
  const { latitude, longitude, accuracy } = geoPos.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

  const acc = Number.isFinite(accuracy) ? accuracy : 20;
  state.place.startSource = "gps";
  state.place.selfPos = { latitude, longitude, accuracy: acc };
  if (state.place.followSelf && state.place.map) state.place.map.followTarget = true;
  state.place.map?.setSelfLocation(latitude, longitude, acc, { panIfFollowing: state.place.navPhase === "navigating" });

  if (hasArrivedAtDestination({ lat: latitude, lng: longitude, accuracyMeters: acc, destLat: dest.latitude, destLng: dest.longitude })) {
    if (state.place.navPhase !== "arrived") {
      state.place.navPhase = "arrived";
      const geo = getGeoProvider();
      if (state.place.watchId !== null && geo) { geo.clearWatch(state.place.watchId); state.place.watchId = null; }
      showNotification("You have arrived at your destination.", "success", "Arrived", true);
    }
    renderPlaceNavigationView();
    return;
  }

  if (state.place.navPhase === "navigating" && state.place.routeCoords) {
    const off = isOffRoute({ lat: latitude, lng: longitude, routeCoords: state.place.routeCoords, thresholdMeters: APP_CFG.offRouteThresholdMeters });
    const cooldownOk = Date.now() - state.place.lastRouteAt >= APP_CFG.routeThrottleMs;
    if (off && cooldownOk && !state.place.recalcInFlight) {
      showNotification("Off route detected. Recalculating route...", "info", "Recalculating", true);
      calculatePlaceRoute({ fit: false, notifyError: false });
    }
  }
  renderPlaceNavigationView();
}

async function startActivePlaceNavigation() {
  if (!state.place.destination) return;
  if (!state.place.selfPos) {
    showNotification("Tap Use My Location first so GHOST knows where you are starting from.", "warning", "Starting Point Needed", true);
    return;
  }
  if (!state.place.routeCoords) {
    const ok = await calculatePlaceRoute({ fit: true, notifyError: true });
    if (!ok) return;
  }
  state.place.followSelf = true;
  if (state.place.map) state.place.map.followTarget = true;
  state.place.navPhase = "navigating";

  if (state.place.startSource === "gps") {
    const geo = getGeoProvider();
    if (geo) {
      if (state.place.watchId !== null) geo.clearWatch(state.place.watchId);
      try {
        state.place.watchId = geo.watchPosition(
          handleNavigationPositionUpdate,
          (err) => {
            if (err?.code === 1) {
              txt("place-location-error", "Location permission was revoked during navigation. Re-enable location access to continue live updates.");
              hide("place-location-error", false);
              pauseActivePlaceNavigation();
            }
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 1500 }
        );
      } catch {}
    }
    if (hasArrivedAtDestination({ lat: state.place.selfPos.latitude, lng: state.place.selfPos.longitude, accuracyMeters: state.place.selfPos.accuracy, destLat: state.place.destination.latitude, destLng: state.place.destination.longitude })) {
      state.place.navPhase = "arrived";
    } else {
      state.place.map?.recenterOnSelf();
    }
  } else {
    state.place.map?.fitRouteBounds();
  }
  renderPlaceNavigationView();
}

function pauseActivePlaceNavigation() {
  const geo = getGeoProvider();
  if (state.place.watchId !== null && geo) {
    geo.clearWatch(state.place.watchId);
    state.place.watchId = null;
  }
  if (state.place.navPhase === "navigating") state.place.navPhase = "paused";
  renderPlaceNavigationView();
}

// ============================================================================
// 9. LIVE VIEWER ENGINE (?live=<token> — Preserved & Separate)
// ============================================================================
function teardownViewerSession() {
  if (state.viewer.pollTimer) { window.clearInterval(state.viewer.pollTimer); state.viewer.pollTimer = null; }
  if (state.viewer.waitTimer) { window.clearTimeout(state.viewer.waitTimer); state.viewer.waitTimer = null; }
  if (state.viewer.channel && state.supabase) { state.supabase.removeChannel(state.viewer.channel); state.viewer.channel = null; }
  const geo = getGeoProvider();
  if (state.viewer.watchId !== null && geo) { geo.clearWatch(state.viewer.watchId); state.viewer.watchId = null; }
  state.viewer.map?.clearAllLayers();
  state.viewer.mapType = APP_CFG.defaultMapType;
  state.viewer.map?.setMapType(APP_CFG.defaultMapType);
  syncMapTypeSwitcherUI("viewer", APP_CFG.defaultMapType);
  Object.assign(state.viewer, { token: null, status: "idle", realtimeActive: false, targetPos: null, selfPos: null, routeActive: false, routeMeta: null, lastRouteAt: 0, lastRouteTarget: null, lastRouteSelf: null });
}

function renderViewerState() {
  const s = state.viewer.status;
  hide("viewer-skeleton", s !== "loading");
  hide("viewer-terminal-card", !["stopped", "expired", "invalid"].includes(s));
  hide("viewer-active-card", !["waiting", "active"].includes(s));
  hide("viewer-recenter-btn", s !== "active");

  if (["stopped", "expired", "invalid"].includes(s)) {
    const titles = { stopped: "Sharing Ended", expired: "Link Expired", invalid: "Invalid Link" };
    const msgs = { stopped: "Location sharing has ended.", expired: "This live location link has expired.", invalid: "This live location link is invalid or no longer active." };
    txt("viewer-terminal-badge", titles[s]); txt("viewer-terminal-title", titles[s]); txt("viewer-terminal-message", msgs[s]);
    hide("viewer-map-empty", false); txt("viewer-map-empty-text", msgs[s]); txt("viewer-map-status", titles[s]); hide("viewer-fit-both-btn", true);
    return;
  }

  if (s === "waiting") {
    txt("viewer-person-name", state.viewer.personName || "Shared User");
    txt("viewer-place-primary", "Waiting for initial GPS fix..."); txt("viewer-place-secondary", "");
    txt("viewer-accuracy-text", "Pending"); txt("viewer-updated-text", "Pending");
    txt("viewer-expires-text", formatExpirationText(state.viewer.expiresAt));
    txt("viewer-live-badge-text", "CONNECTING"); $("viewer-live-indicator").className = "status-tag is-acquiring";
    hide("viewer-map-empty", false); txt("viewer-map-empty-text", "Waiting for sender's first valid GPS location.");
    return;
  }

  if (s === "active" && state.viewer.targetPos) {
    const t = state.viewer.targetPos, stale = !state.isOnline || Date.now() - Date.parse(t.recordedAt) > APP_CFG.staleThresholdMs;
    $("viewer-live-indicator").className = `status-tag ${stale ? "is-stale" : "is-live"}`;
    txt("viewer-live-badge-text", stale ? `Updated ${formatRelativeTime(t.recordedAt)}` : "LIVE");
    txt("viewer-person-name", state.viewer.personName || "Shared User");
    const geo = formatGeocodeDisplay(t.geo);
    txt("viewer-place-primary", geo.primary); txt("viewer-place-secondary", geo.secondary);
    txt("viewer-accuracy-text", formatAccuracy(t.accuracy)); txt("viewer-updated-text", formatRelativeTime(t.recordedAt));
    txt("viewer-expires-text", formatExpirationText(state.viewer.expiresAt));
    hide("viewer-accuracy-warn", !(t.accuracy > APP_CFG.poorAccuracyMeters));
    hide("viewer-map-empty", true);
    txt("viewer-map-status", stale ? `Last update ${formatRelativeTime(t.recordedAt)}` : `Accuracy ±${Math.round(t.accuracy)} m · ${formatRelativeTime(t.recordedAt)}`);

    const ext = $("btn-open-external-maps");
    ext.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${t.latitude},${t.longitude}`)}`;
    ext.classList.remove("hidden");

    if (state.viewer.selfPos) {
      const dist = haversineMeters(state.viewer.selfPos.latitude, state.viewer.selfPos.longitude, t.latitude, t.longitude);
      hide("viewer-distance-card", false); txt("viewer-distance-text", formatDistance(dist));
      hide("viewer-fit-both-btn", false); txt("btn-use-my-location", "My Location Active");
      let etaNote = "Direct line shown · Tap Fit Both or zoom out to view";
      if (state.viewer.routeMeta) {
        etaNote = `${formatDuration(state.viewer.routeMeta.durationSeconds)} ${state.viewer.routeMode === "walking" ? "walk" : "drive"} · ${formatRouteDistance(state.viewer.routeMeta.distanceMeters)} road route`;
      } else if (state.viewer.routeActive) {
        etaNote = "Direct line shown · Road route unavailable between these locations";
      }
      txt("viewer-route-eta", etaNote);
    } else {
      hide("viewer-distance-card", true); hide("viewer-fit-both-btn", true); txt("btn-use-my-location", "Use My Location");
    }

    hide("viewer-route-controls", !(state.viewer.routeActive && state.viewer.routeMeta));
    $("route-mode-driving").className = `btn btn-sm ${state.viewer.routeMode === "driving" ? "btn-primary" : "btn-secondary"}`;
    $("route-mode-walking").className = `btn btn-sm ${state.viewer.routeMode === "walking" ? "btn-primary" : "btn-secondary"}`;
  }
}

function applyViewerLocationPayload(payload) {
  if (!payload?.status) return;
  if (["stopped", "expired", "invalid"].includes(payload.status)) {
    if (state.viewer.waitTimer) { window.clearTimeout(state.viewer.waitTimer); state.viewer.waitTimer = null; }
    if (state.viewer.pollTimer) { window.clearInterval(state.viewer.pollTimer); state.viewer.pollTimer = null; }
    state.viewer.status = payload.status; state.viewer.realtimeActive = false; state.viewer.targetPos = null; state.viewer.map?.clearAllLayers();
    return renderViewerState();
  }
  if (state.viewer.waitTimer) { window.clearTimeout(state.viewer.waitTimer); state.viewer.waitTimer = null; }
  state.viewer.personName = payload.display_name || "Shared User";
  state.viewer.expiresAt = payload.expires_at || null;
  if (payload.expires_at && Date.parse(payload.expires_at) <= Date.now()) return applyViewerLocationPayload({ status: "expired" });
  if (payload.status === "waiting") { state.viewer.status = "waiting"; return renderViewerState(); }
  if (payload.status === "active" && Number.isFinite(payload.latitude) && Number.isFinite(payload.longitude)) {
    state.viewer.status = "active";
    state.viewer.targetPos = {
      latitude: payload.latitude, longitude: payload.longitude, accuracy: Number.isFinite(payload.accuracy) ? payload.accuracy : 20,
      speed: payload.speed, heading: payload.heading, recordedAt: payload.recorded_at || new Date().toISOString(),
      geo: { location_label: payload.location_label, area_name: payload.area_name, city: payload.city, state: payload.state, country: payload.country }
    };
    if (!state.viewer.map) state.viewer.map = new GhostMapController("viewer-map-canvas", state.viewer.mapType);
    const markerLabel = payload.location_label || payload.area_name || state.viewer.personName;
    state.viewer.map.setTargetLocation(state.viewer.targetPos.latitude, state.viewer.targetPos.longitude, state.viewer.targetPos.accuracy, markerLabel);
    if (state.viewer.selfPos && !state.viewer.map.hasFitBothOnce && !state.viewer.routeActive) {
      state.viewer.map.fitBoth();
    }
    if (state.viewer.routeActive && state.viewer.selfPos) maybeRecalculateViewerRoute(false);
    renderViewerState();
  }
}

async function fetchViewerSnapshot({ initial = false } = {}) {
  const token = state.viewer.token;
  if (!token) return;
  try {
    if (state.owner.session?.is_active && state.owner.session.share_token === token) {
      const ownSnap = buildOwnerSnapshotPayload();
      if (ownSnap) return applyViewerLocationPayload(ownSnap);
    }
    if (state.supabase && !state.supabaseDbBlocked) {
      const { data, error } = await state.supabase.rpc("get_shared_location", { p_token: token });
      if (!error && data) {
        if (data.status === "invalid") {
          const localMatch = LocalStore.getSharedLocation(token);
          if (localMatch && localMatch.status !== "invalid") return applyViewerLocationPayload(localMatch);
          if (state.viewer.realtimeActive) {
            state.viewer.channel?.send({ type: "broadcast", event: "request_snapshot", payload: { token } });
            return;
          }
          if (initial && state.viewer.status === "loading") return;
        }
        return applyViewerLocationPayload(data);
      }
      if (error && isDbPermissionOrSchemaError(error)) {
        const sRes = await state.supabase.from("live_sessions").select("*").eq("share_token", token).maybeSingle();
        if (!sRes.error && sRes.data) {
          const sess = sRes.data;
          if (sess.expires_at && Date.parse(sess.expires_at) <= Date.now()) return applyViewerLocationPayload({ status: "expired" });
          if (!sess.is_active || sess.status !== "active") return applyViewerLocationPayload({ status: sess.status === "expired" ? "expired" : "stopped" });
          const lRes = await state.supabase.from("live_locations").select("*").eq("session_id", sess.id).maybeSingle();
          if (!lRes.error && lRes.data) return applyViewerLocationPayload({ status: "active", display_name: "Shared User", expires_at: sess.expires_at, ...lRes.data });
          return applyViewerLocationPayload({ status: "waiting", display_name: "Shared User", expires_at: sess.expires_at });
        }
        state.supabaseDbBlocked = true;
      } else if (error) throw error;
    }

    const localSnap = LocalStore.getSharedLocation(token);
    if (localSnap && localSnap.status !== "invalid") return applyViewerLocationPayload(localSnap);
    if (state.viewer.realtimeActive) {
      state.viewer.channel?.send({ type: "broadcast", event: "request_snapshot", payload: { token } });
      emitLocalBroadcast("request_snapshot", { token });
      return;
    }
    if (initial && state.viewer.status === "loading" && (state.supabase || state.localBc)) {
      emitLocalBroadcast("request_snapshot", { token });
      return;
    }
    applyViewerLocationPayload(localSnap);
  } catch (err) {
    if (state.viewer.status === "loading" && !state.viewer.realtimeActive) { state.viewer.status = "invalid"; renderViewerState(); }
    showNotification(err.message || "Unable to reach GHOST live session.", "error", "Connection Error", true);
  }
}

function subscribeViewerRealtime(token) {
  if (!state.supabase || !token) return;
  if (state.viewer.channel) state.supabase.removeChannel(state.viewer.channel);
  const ch = state.supabase.channel(`ghost-live:${token}`);
  state.viewer.channel = ch;
  ch.on("broadcast", { event: "location_update" }, ({ payload }) => {
    if (state.viewer.token !== token) return;
    state.viewer.realtimeActive = true;
    applyViewerLocationPayload(payload);
  }).on("broadcast", { event: "session_ended" }, ({ payload }) => {
    if (state.viewer.token !== token) return;
    applyViewerLocationPayload({ status: payload?.status || "stopped" });
  }).subscribe((s) => {
    if (s === "SUBSCRIBED" && state.viewer.token === token) {
      ch.send({ type: "broadcast", event: "request_snapshot", payload: { token } });
    } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") {
      updateNetworkBanner();
    }
  });
}

async function openViewerForToken(token) {
  teardownViewerSession(); setActiveView("viewer");
  const clean = String(token || "").trim();
  state.viewer.token = clean;
  if (!clean || clean.length < 16 || clean === "invalid") { state.viewer.status = "invalid"; return renderViewerState(); }
  state.viewer.status = "loading"; renderViewerState();
  if (state.supabase) subscribeViewerRealtime(clean);
  emitLocalBroadcast("request_snapshot", { token: clean });
  await fetchViewerSnapshot({ initial: true });
  if (state.viewer.status === "loading") {
    const graceMs = state.supabase ? 3000 : 450;
    state.viewer.waitTimer = window.setTimeout(() => {
      if (state.viewer.token === clean && state.viewer.status === "loading") {
        applyViewerLocationPayload({ status: "invalid" });
      }
    }, graceMs);
  }
  if (["loading", "waiting", "active"].includes(state.viewer.status)) {
    state.viewer.pollTimer = window.setInterval(() => {
      if (["loading", "waiting", "active"].includes(state.viewer.status) && (state.isOnline || !state.supabase)) fetchViewerSnapshot();
    }, APP_CFG.viewerPollIntervalMs);
  }
}

function startViewerOwnLocation(triggerRoute = false) {
  const geo = getGeoProvider();
  if (!geo) return showNotification("Your browser does not support device geolocation.", "error", "Unavailable", true);
  if (state.viewer.watchId !== null) {
    if (triggerRoute && state.viewer.selfPos) { state.viewer.routeActive = true; maybeRecalculateViewerRoute(true); }
    else if (state.viewer.selfPos && state.viewer.targetPos) { state.viewer.map?.fitBoth(); }
    return;
  }
  state.viewer.watchId = geo.watchPosition(
    (geoPos) => {
      const hadSelf = Boolean(state.viewer.selfPos);
      const { latitude, longitude, accuracy } = geoPos.coords;
      state.viewer.selfPos = { latitude, longitude, accuracy: Number.isFinite(accuracy) ? accuracy : 20 };
      if (!state.viewer.map) state.viewer.map = new GhostMapController("viewer-map-canvas", state.viewer.mapType);
      state.viewer.map.setSelfLocation(latitude, longitude, state.viewer.selfPos.accuracy);
      if (triggerRoute && !state.viewer.routeActive) {
        state.viewer.routeActive = true;
        maybeRecalculateViewerRoute(true);
      } else if (state.viewer.routeActive) {
        maybeRecalculateViewerRoute(false);
      } else if (!hadSelf && state.viewer.targetPos) {
        state.viewer.map.fitBoth();
      }
      renderViewerState();
    },
    (err) => {
      const m = err.code === 1 ? "Location permission is required to measure distance and routes." : err.code === 2 ? "Your device GPS is currently unavailable." : err.code === 3 ? "Timed out locating your device." : "Unable to read your location.";
      showNotification(m, "error", "Location Error", true);
      if (state.viewer.watchId !== null) { geo.clearWatch(state.viewer.watchId); state.viewer.watchId = null; }
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 4000 }
  );
}

async function maybeRecalculateViewerRoute(force = false) {
  if (!state.viewer.selfPos || !state.viewer.targetPos) return;
  const straightMeters = haversineMeters(state.viewer.selfPos.latitude, state.viewer.selfPos.longitude, state.viewer.targetPos.latitude, state.viewer.targetPos.longitude);
  if (straightMeters > APP_CFG.maxRoadRouteMeters) {
    state.viewer.routeMeta = null;
    state.viewer.map?.clearRoute();
    hide("viewer-route-error", true);
    if (force) state.viewer.map?.fitBoth();
    renderViewerState();
    return;
  }

  const tMoved = state.viewer.lastRouteTarget ? haversineMeters(state.viewer.lastRouteTarget.latitude, state.viewer.lastRouteTarget.longitude, state.viewer.targetPos.latitude, state.viewer.targetPos.longitude) : Infinity;
  const sMoved = state.viewer.lastRouteSelf ? haversineMeters(state.viewer.lastRouteSelf.latitude, state.viewer.lastRouteSelf.longitude, state.viewer.selfPos.latitude, state.viewer.selfPos.longitude) : Infinity;
  if (!force && tMoved < APP_CFG.routeRecalcMeters && sMoved < APP_CFG.routeRecalcMeters) return;
  if (!force && Date.now() - state.viewer.lastRouteAt < APP_CFG.routeThrottleMs) return;

  state.viewer.lastRouteAt = Date.now();
  hide("viewer-route-error", true);
  try {
    const r = await fetchRoadRoute(state.viewer.selfPos.latitude, state.viewer.selfPos.longitude, state.viewer.targetPos.latitude, state.viewer.targetPos.longitude, state.viewer.routeMode);
    state.viewer.routeMeta = { distanceMeters: r.distanceMeters, durationSeconds: r.durationSeconds };
    state.viewer.lastRouteTarget = { ...state.viewer.targetPos };
    state.viewer.lastRouteSelf = { ...state.viewer.selfPos };
    state.viewer.map?.setRouteCoordinates(r.coordinates, state.viewer.routeMeta);
    renderViewerState();
  } catch {
    state.viewer.routeMeta = null;
    state.viewer.map?.clearRoute();
    if (force) state.viewer.map?.fitBoth();
    renderViewerState();
  }
}

// ============================================================================
// 10. SETTINGS & ADMIN CONSOLE
// ============================================================================
function populateSettingsView() {
  if (!state.profile) return;
  $("settings-username").value = getDisplayUsername(state.profile);
  $("settings-default-exp").value = state.profile.default_expiration || "until_stopped";
  $("settings-notifications-toggle").checked = state.profile.notifications_enabled !== false;
  txt("settings-member-since", formatMemberDate(state.profile.created_at));
  txt("settings-perm-text", formatPermissionLabel(state.owner.permissionStatus));
  txt("settings-sharing-status", state.owner.sharingPhase === "live" ? "Sharing live" : state.owner.sharingPhase === "acquiring" ? "Starting..." : "Off");
}

async function loadAdminDashboard() {
  if (state.profile?.role !== "admin") return;
  hide("admin-error-box", true);
  try {
    let stats = {}, users = [];
    if (state.supabase && !state.supabaseDbBlocked) {
      const [sRes, uRes] = await Promise.all([state.supabase.rpc("admin_get_stats"), state.supabase.rpc("admin_list_users")]);
      if (!sRes.error && !uRes.error) {
        stats = sRes.data || {}; users = uRes.data || [];
      } else if (isDbPermissionOrSchemaError(sRes.error) || isDbPermissionOrSchemaError(uRes.error)) {
        state.supabaseDbBlocked = true;
        ({ stats, users } = LocalStore.adminOverview());
      } else throw (sRes.error || uRes.error);
    } else ({ stats, users } = LocalStore.adminOverview());
    state.admin = { stats, users };
    const total = stats.total_accounts ?? 0, sharers = stats.active_sharers ?? 0;
    txt("stat-total-accounts", total); txt("stat-active-sessions", stats.active_links ?? 0);
    txt("stat-active-sharers", sharers); txt("stat-not-sharing", stats.not_sharing_count ?? Math.max(0, total - sharers));
    renderAdminUsers();
  } catch (err) {
    txt("admin-error-box", err.message || "Failed to load admin overview."); hide("admin-error-box", false);
  }
}

function createAdminActionButtons(u, uname, isSelf, isDisabled) {
  const wrap = document.createElement("div");
  wrap.className = "admin-user-card-actions";
  if (u.is_sharing) {
    const rb = document.createElement("button");
    rb.type = "button"; rb.className = "btn btn-danger btn-sm"; rb.textContent = "Revoke";
    rb.addEventListener("click", () => openConfirmModal({ title: "Revoke Live Session?", message: `Stop active location sharing for ${uname} immediately?`, confirmLabel: "Revoke", onConfirm: () => adminRevokeUser(u.id, uname) }));
    wrap.appendChild(rb);
  }
  if (!isSelf) {
    const tb = document.createElement("button");
    tb.type = "button"; tb.className = "btn btn-secondary btn-sm"; tb.textContent = isDisabled ? "Enable" : "Disable";
    tb.addEventListener("click", () => {
      const next = isDisabled ? "active" : "disabled";
      openConfirmModal({ title: isDisabled ? "Enable Account?" : "Disable Account?", message: isDisabled ? `Restore GHOST access for ${uname}?` : `Disable ${uname} and end any active live sessions?`, confirmLabel: isDisabled ? "Enable" : "Disable", onConfirm: () => adminToggleAccount(u.id, next, uname) });
    });
    wrap.appendChild(tb);
  }
  return wrap;
}

function renderAdminUsers() {
  const tbody = $("admin-users-tbody"), cards = $("admin-users-cards");
  if (!tbody || !cards) return;
  tbody.innerHTML = ""; cards.innerHTML = "";
  if (!state.admin.users.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted-copy">No registered accounts found.</td></tr>`;
    cards.innerHTML = `<div class="muted-copy">No registered accounts found.</div>`;
    return;
  }
  for (const u of state.admin.users) {
    const uname = getDisplayUsername(u), isSelf = state.user && u.id === state.user.id, isDis = u.account_status === "disabled";
    const reg = formatMemberDate(u.created_at), seen = formatRelativeTime(u.last_seen_at);
    const tr = document.createElement("tr");
    tr.innerHTML = `<td><strong>${escapeHtml(uname)}</strong>${u.role === "admin" ? '<div class="muted-copy" style="font-size:0.74rem">Admin</div>' : ""}</td><td><span class="status-tag ${isDis ? "is-ended" : "is-live"}"><span class="status-tag-dot" aria-hidden="true"></span>${isDis ? "Disabled" : "Active"}</span></td><td><span class="status-tag ${u.is_sharing ? "is-live" : "is-off"}"><span class="status-tag-dot" aria-hidden="true"></span>${u.is_sharing ? "Sharing" : "Not sharing"}</span></td><td class="tabular-nums muted-copy">${escapeHtml(reg)}</td><td class="tabular-nums muted-copy">${escapeHtml(seen)}</td><td></td>`;
    tr.lastElementChild.appendChild(createAdminActionButtons(u, uname, isSelf, isDis));
    tbody.appendChild(tr);

    const card = document.createElement("div");
    card.className = "admin-user-card";
    card.innerHTML = `<div class="admin-user-card-head"><div><strong>${escapeHtml(uname)}</strong>${u.role === "admin" ? '<div class="muted-copy" style="font-size:0.75rem">Admin</div>' : ""}</div><span class="status-tag ${u.is_sharing ? "is-live" : "is-off"}"><span class="status-tag-dot" aria-hidden="true"></span>${u.is_sharing ? "Sharing" : "Not sharing"}</span></div><div class="telemetry-rows"><div class="telemetry-row"><span class="telemetry-label">Account</span><span class="telemetry-value">${isDis ? "Disabled" : "Active"}</span></div><div class="telemetry-row"><span class="telemetry-label">Registered</span><span class="telemetry-value tabular-nums">${escapeHtml(reg)}</span></div><div class="telemetry-row"><span class="telemetry-label">Last seen</span><span class="telemetry-value tabular-nums">${escapeHtml(seen)}</span></div></div>`;
    card.appendChild(createAdminActionButtons(u, uname, isSelf, isDis));
    cards.appendChild(card);
  }
}

async function adminToggleAccount(targetId, newStatus, name) {
  try {
    if (state.supabase && !state.supabaseDbBlocked) { const { error } = await state.supabase.rpc("admin_set_account_status", { p_target_user_id: targetId, p_new_status: newStatus }); if (error) throw error; }
    else LocalStore.adminSetStatus(targetId, newStatus);
    showNotification(`${name} is now ${newStatus}.`, "success", "Updated", true);
    await loadAdminDashboard();
  } catch (err) { showNotification(err.message || "Failed to update account status.", "error", "Error", true); }
}

async function adminRevokeUser(targetId, name) {
  try {
    if (state.supabase && !state.supabaseDbBlocked) { const { error } = await state.supabase.rpc("admin_revoke_user_sessions", { p_target_user_id: targetId }); if (error) throw error; }
    else LocalStore.stopOwnerSession(targetId, null);
    showNotification(`Ended active sharing for ${name}.`, "success", "Session Revoked", true);
    await loadAdminDashboard();
  } catch (err) { showNotification(err.message || "Failed to revoke sharing session.", "error", "Error", true); }
}

// ============================================================================
// 11. PWA SUPPORT & EVENT WIRING
// ============================================================================
function initPwaSupport() {
  const canSw = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (canSw && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => undefined);
  const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  let dismissed = false;
  try { dismissed = window.localStorage.getItem(LS_KEYS.pwaDismissed) === "1"; } catch {}
  if (isIos && !standalone) hide("settings-pwa-ios-note", false);

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); state.deferredInstallPrompt = e;
    if (!standalone) { hide("settings-pwa-install-row", false); if (!dismissed) hide("pwa-install-card", false); }
  });
  window.addEventListener("appinstalled", () => {
    state.deferredInstallPrompt = null; hide("pwa-install-card", true); hide("settings-pwa-install-row", true);
    showNotification("GHOST has been installed.", "success", "Installed", true);
  });
}

function wireEvents() {
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inp = $(btn.getAttribute("data-toggle-password")); if (!inp) return;
      const showPwd = inp.type !== "text";
      inp.type = showPwd ? "text" : "password";
      btn.setAttribute("aria-pressed", showPwd ? "true" : "false");
      btn.setAttribute("aria-label", showPwd ? "Hide password" : "Show password");
      btn.querySelector(".icon-eye")?.classList.toggle("hidden", showPwd);
      btn.querySelector(".icon-eye-off")?.classList.toggle("hidden", !showPwd);
    });
  });

  document.querySelectorAll(".map-type-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-map-target");
      const type = btn.getAttribute("data-map-type");
      if (!type || !MAP_TILE_LAYERS[type]) return;
      if (target === "viewer") {
        state.viewer.mapType = type;
        syncMapTypeSwitcherUI("viewer", type);
        state.viewer.map?.setMapType(type);
      } else if (target === "place") {
        state.place.mapType = type;
        syncMapTypeSwitcherUI("place", type);
        state.place.map?.setMapType(type);
      } else {
        state.owner.mapType = type;
        syncMapTypeSwitcherUI("owner", type);
        state.owner.map?.setMapType(type);
      }
    });
  });

  on("go-register-btn", "click", () => switchAuthPanel("register"));
  on("go-login-btn", "click", () => switchAuthPanel("login"));

  on("form-login", "submit", async (e) => {
    e.preventDefault();
    const u = String($("login-username").value || "").trim(), p = $("login-password").value;
    if (!u) return showNotification("Please enter your username.", "error", "Missing Username", true);
    if (!p) return showNotification("Please enter your password.", "error", "Missing Password", true);
    const btn = $("login-submit-btn"); btn.disabled = true; btn.textContent = "Signing in...";
    state._manualAuthInFlight = true;
    try {
      const sess = state.supabase
        ? ((r) => { if (r.error) throw r.error; return r.data.session; })(await state.supabase.auth.signInWithPassword({ email: syntheticEmail(u), password: p }))
        : await LocalStore.login(u, p);
      const ok = await handleAuthenticatedSession(sess, { navigate: true, rethrow: true });
      if (ok) {
        $("login-password").value = "";
        showNotification("Signed in to GHOST.", "success", "Welcome Back", true);
      }
    } catch (err) {
      showNotification(err.message || "Incorrect username or password.", "error", "Sign In Failed", true);
    } finally { state._manualAuthInFlight = false; btn.disabled = false; btn.textContent = "Log In"; }
  });

  on("form-register", "submit", async (e) => {
    e.preventDefault();
    const c = validateRegistrationFields($("reg-username").value, $("reg-password").value, $("reg-confirm-password").value);
    if (!c.ok) return showNotification(c.error, "error", "Check Your Details", true);
    const btn = $("register-submit-btn"); btn.disabled = true; btn.textContent = "Creating account...";
    state._manualAuthInFlight = true;
    try {
      let sess = null;
      if (state.supabase) {
        const { data, error } = await state.supabase.auth.signUp({ email: syntheticEmail(c.username), password: c.password, options: { data: { username: c.username } } });
        if (error) {
          const em = String(error.message || "").toLowerCase();
          if (em.includes("already registered")) throw new Error("This username is already registered. Please sign in instead.");
          throw error;
        }
        sess = data.session;
        if (data.user && !sess) {
          const signInRes = await state.supabase.auth.signInWithPassword({ email: syntheticEmail(c.username), password: c.password }).catch(() => null);
          if (signInRes?.data?.session) sess = signInRes.data.session;
          else throw new Error("Account created, but email confirmation is enabled on your Supabase project. Disable Confirm Email in Supabase Auth or check email to sign in.");
        }
        if (data.user && sess && !state.supabaseProfileBlocked) {
          const up = await state.supabase.from("profiles").upsert({ id: data.user.id, username: c.username, display_name: c.username, role: "user", account_status: "active", default_expiration: "until_stopped", notifications_enabled: true }, { onConflict: "id" });
          if (up.error && isDbPermissionOrSchemaError(up.error)) state.supabaseProfileBlocked = true;
        }
      } else {
        sess = await LocalStore.register(c.username, c.password);
      }
      const ok = await handleAuthenticatedSession(sess, { navigate: true, rethrow: true });
      if (ok) {
        $("reg-password").value = ""; $("reg-confirm-password").value = "";
        showNotification("Your account has been created successfully.", "success", "Account Created", true);
      }
    } catch (err) {
      showNotification(err.message || "Could not create account.", "error", "Registration Failed", true);
    } finally { state._manualAuthInFlight = false; btn.disabled = false; btn.textContent = "Create Account"; }
  });

  // Primary persistent shell navigation across ALL authenticated views
  document.querySelectorAll("[data-nav]").forEach((b) => {
    b.addEventListener("click", () => {
      const t = b.getAttribute("data-nav");
      if (!state.user || !state.profile) return setActiveView("auth");
      if (state.activeView === "place") teardownPlaceNavigation();
      if (state.activeView === "viewer") teardownViewerSession();
      if (t === "home") setActiveView("dashboard", "home");
      else if (t === "map") setActiveView("dashboard", "map");
      else if (t === "saved") setActiveView("saved");
      else if (t === "settings") { populateSettingsView(); setActiveView("settings"); }
      else if (t === "admin" && state.profile?.role === "admin") { setActiveView("admin"); loadAdminDashboard(); }
    });
  });

  on("top-profile-btn", "click", () => {
    if (!state.user || !state.profile) return;
    populateSettingsView();
    setActiveView("settings");
  });
  on("top-visitor-signin-btn", "click", () => {
    teardownPlaceNavigation();
    teardownViewerSession();
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("live");
      u.searchParams.delete("place");
      safePushUrl(u.toString());
    } catch {}
    setActiveView("auth");
  });

  // Live location sharing controls (preserved)
  const confirmStop = () => openConfirmModal({ title: "Stop Live Sharing?", message: "Your private live link will stop immediately and your location will no longer be visible.", confirmLabel: "Stop Sharing", onConfirm: () => stopOwnerSharing(true) });
  on("btn-start-sharing", "click", () => openModal("modal-start-sharing"));
  on("owner-map-toggle-share-btn", "click", () => (state.owner.sharingPhase === "offline" ? openModal("modal-start-sharing") : confirmStop()));
  on("confirm-start-sharing-btn", "click", () => { const p = $("share-expiration-select").value; closeModal("modal-start-sharing"); beginLocationWatch(p); });
  on("btn-stop-sharing", "click", confirmStop);
  on("btn-open-shared-link", "click", () => openModal("modal-open-link"));
  on("viewer-try-another-btn", "click", () => openModal("modal-open-link"));
  on("place-terminal-open-other-btn", "click", () => openModal("modal-open-link"));
  on("owner-recenter-btn", "click", () => state.owner.map?.recenterOnTarget());

  on("btn-copy-link", "click", async () => {
    if (!state.owner.session) return;
    try { await copyTextConfirmed(buildShareUrl(state.owner.session.share_token)); showNotification("Your live location link has been copied.", "success", "Link Copied", true); }
    catch { showNotification("Select and copy the link manually from the box above.", "info", "Copy Link", true); }
  });

  on("btn-share-link", "click", async () => {
    if (!state.owner.session) return;
    const url = buildShareUrl(state.owner.session.share_token);
    if (navigator.share) {
      try { await navigator.share({ title: "GHOST — Live Location", text: "View my live location privately on GHOST.", url }); return; }
      catch (err) { if (err?.name === "AbortError") return; }
    }
    $("btn-copy-link").click();
  });

  on("form-open-link", "submit", (e) => {
    e.preventDefault();
    const target = extractLinkTargetFromInput($("input-live-link").value);
    $("input-live-link").value = "";
    closeModal("modal-open-link");
    if (!target) return openViewerForToken("invalid");
    if (target.type === "place") {
      safePushUrl(buildPlaceShareUrl(target.token));
      openPlaceForToken(target.token);
    } else {
      safePushUrl(buildShareUrl(target.token));
      openViewerForToken(target.token);
    }
  });

  // Pin Location & Saved Places handlers
  const enterPinFlow = (switchToMap = false) => {
    if (switchToMap || state.activeView !== "dashboard") setActiveView("dashboard", "map");
    activatePinMode(true);
  };
  on("btn-pin-location", "click", () => enterPinFlow(false));
  on("btn-dashboard-pin-place", "click", () => enterPinFlow(true));
  on("btn-dashboard-open-saved", "click", () => setActiveView("saved"));
  on("saved-add-new-btn", "click", () => enterPinFlow(true));
  on("saved-empty-pin-btn", "click", () => enterPinFlow(true));

  on("owner-use-gps-btn", "click", async () => {
    try {
      const geoPos = await requestCurrentPositionOnce();
      const { latitude, longitude } = geoPos.coords;
      initOwnerMapIfNeeded();
      state.owner.map?.focusPoint(latitude, longitude, APP_CFG.defaultCloseZoom);
      if (state.owner.pinMode) await selectPendingPinCoordinates(latitude, longitude, "Current GPS");
      else {
        state.owner.map?.setTempPin(latitude, longitude, "Your GPS");
        txt("owner-map-coords", `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
      }
    } catch (err) {
      showNotification(err?.code === 1 ? "Location permission denied." : "Could not get GPS position.", "error", "GPS Error", true);
    }
  });

  on("pin-use-gps-btn", "click", useGpsForPin);
  on("pin-modal-gps-btn", "click", useGpsForPin);
  on("pin-confirm-btn", "click", openPinPlaceModalForCreate);
  on("pin-cancel-btn", "click", () => activatePinMode(false));

  on("form-pin-place", "submit", async (e) => {
    e.preventDefault();
    const name = String($("pin-place-name").value || "").trim();
    const description = String($("pin-place-description").value || "").trim();
    if (!name) return showNotification("Please enter a place name.", "error", "Missing Name", true);
    const btn = $("pin-place-submit-btn");
    const prevText = btn.textContent;
    btn.disabled = true; btn.textContent = "Saving...";
    try {
      const saved = await savePinnedOrEditedPlace(name, description);
      closeModal("modal-pin-place");
      showNotification(`"${saved.name}" saved online with exact coordinates and ready to share.`, "success", "Place Saved", true);
    } catch (err) {
      if (err?.preservedLocally || err?.savedOnlineShareFailed) {
        closeModal("modal-pin-place");
        showNotification(err.message, "warning", err.savedOnlineShareFailed ? "Saved Without Share Link" : "Saved Locally Only", true);
      } else {
        showNotification(err.message || "Could not save location.", "error", "Save Failed", true);
      }
    } finally {
      btn.disabled = false; btn.textContent = prevText;
    }
  });

  on("selected-place-close-btn", "click", closeSelectedPlaceCard);
  on("selected-place-directions-btn", "click", () => {
    const p = state.owner.savedPlaces.find((x) => x.id === state.owner.selectedPlaceId);
    if (p) openSavedPlaceDirections(p);
  });
  on("selected-place-copy-btn", "click", () => {
    const p = state.owner.savedPlaces.find((x) => x.id === state.owner.selectedPlaceId);
    if (p) copySavedPlaceShareLink(p);
  });
  on("selected-place-edit-btn", "click", () => {
    const p = state.owner.savedPlaces.find((x) => x.id === state.owner.selectedPlaceId);
    if (p) openPinPlaceModalForEdit(p);
  });

  on("owner-map-search-input", "input", (e) => handleOwnerMapSearchInput(e.target.value));
  on("owner-map-search-input", "keydown", (e) => { if (e.key === "Escape") closeOwnerMapSearchDropdown(); });
  on("owner-map-search-input", "focus", (e) => { if (String(e.target.value || "").trim()) handleOwnerMapSearchInput(e.target.value); });
  on("owner-map-search-clear", "click", () => {
    if ($("owner-map-search-input")) $("owner-map-search-input").value = "";
    handleOwnerMapSearchInput("");
  });
  on("saved-places-filter-input", "input", renderSavedPlacesView);
  on("saved-sync-retry-btn", "click", async () => {
    await loadSavedPlacesForOwner();
    if (!state.owner.savedPlacesSyncError) {
      showNotification("Saved Places synced with online database.", "success", "Synced", true);
    } else {
      showNotification(state.owner.savedPlacesSyncError, "error", "Sync Failed", true);
    }
  });

  document.addEventListener("click", (e) => {
    const wrap = $("owner-map-search-wrap");
    if (wrap && !wrap.contains(e.target)) closeOwnerMapSearchDropdown();
  });

  // Place Visitor & Live Route Navigation handlers
  const exitPlaceView = () => {
    teardownPlaceNavigation();
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("place");
      safePushUrl(u.toString());
    } catch {}
    if (state.user && state.profile) setActiveView("saved");
    else setActiveView("auth");
  };
  on("place-back-btn", "click", exitPlaceView);
  on("place-terminal-home-btn", "click", exitPlaceView);
  on("place-terminal-retry-btn", "click", () => {
    if (state.place.token) openPlaceForToken(state.place.token);
  });
  on("place-use-location-btn", "click", handleVisitorUseMyLocation);
  on("place-manual-start-btn", "click", () => {
    state.place.manualPickMode = true;
    renderPlaceNavigationView();
  });
  on("place-cancel-manual-start-btn", "click", () => {
    state.place.manualPickMode = false;
    renderPlaceNavigationView();
  });
  on("place-mode-walking", "click", async () => {
    state.place.routeMode = "walking";
    renderPlaceNavigationView();
    if (state.place.selfPos) await calculatePlaceRoute({ fit: true, notifyError: true });
  });
  on("place-mode-driving", "click", async () => {
    state.place.routeMode = "driving";
    renderPlaceNavigationView();
    if (state.place.selfPos) await calculatePlaceRoute({ fit: true, notifyError: true });
  });
  on("place-start-nav-btn", "click", startActivePlaceNavigation);
  on("place-stop-nav-btn", "click", pauseActivePlaceNavigation);
  on("place-recalc-btn", "click", () => calculatePlaceRoute({ fit: false, notifyError: true }));
  on("place-follow-btn", "click", () => {
    state.place.followSelf = !state.place.followSelf;
    if (state.place.followSelf && state.place.map) state.place.map.recenterOnSelf();
    renderPlaceNavigationView();
  });
  on("place-focus-dest-btn", "click", () => {
    if (state.place.destination) state.place.map?.focusPoint(state.place.destination.latitude, state.place.destination.longitude, APP_CFG.defaultCloseZoom);
  });
  on("place-fit-route-btn", "click", () => state.place.map?.fitRouteBounds());
  on("place-recenter-me-btn", "click", () => {
    state.place.followSelf = true;
    state.place.map?.recenterOnSelf();
    renderPlaceNavigationView();
  });

  // Live viewer handlers
  const exitViewer = async () => {
    teardownViewerSession();
    try { const u = new URL(window.location.href); u.searchParams.delete("live"); safePushUrl(u.toString()); } catch {}
    if (state.user && state.profile) {
      setActiveView("dashboard", "home");
      await restoreOwnerActiveSession();
      await syncBrowserPermissionState();
    } else {
      setActiveView("auth", "home");
    }
  };
  on("viewer-exit-btn", "click", exitViewer);
  on("viewer-back-home-btn", "click", exitViewer);
  on("brand-home-link", "click", (e) => {
    e.preventDefault();
    if (state.activeView === "viewer") return exitViewer();
    if (state.activeView === "place") {
      teardownPlaceNavigation();
      try { const u = new URL(window.location.href); u.searchParams.delete("place"); safePushUrl(u.toString()); } catch {}
    }
    setActiveView(state.user && state.profile ? "dashboard" : "auth", "home");
  });

  on("btn-use-my-location", "click", () => {
    if (state.viewer.selfPos) return state.viewer.map?.fitBoth();
    state.viewer._pendingRouteRequest = false; openModal("modal-viewer-permission");
  });
  on("btn-meet-me", "click", () => {
    if (!state.viewer.selfPos) { state.viewer._pendingRouteRequest = true; return openModal("modal-viewer-permission"); }
    state.viewer.routeActive = true; maybeRecalculateViewerRoute(true); renderViewerState();
  });
  on("confirm-viewer-location-btn", "click", () => { closeModal("modal-viewer-permission"); startViewerOwnLocation(Boolean(state.viewer._pendingRouteRequest)); });
  on("route-mode-driving", "click", () => { state.viewer.routeMode = "driving"; state.viewer.routeActive = true; maybeRecalculateViewerRoute(true); renderViewerState(); });
  on("route-mode-walking", "click", () => { state.viewer.routeMode = "walking"; state.viewer.routeActive = true; maybeRecalculateViewerRoute(true); renderViewerState(); });
  on("viewer-recenter-btn", "click", () => state.viewer.map?.recenterOnTarget());
  on("viewer-fit-both-btn", "click", () => state.viewer.map?.fitBoth());

  // Settings & Logout
  on("form-settings-account", "submit", async (e) => {
    e.preventDefault(); if (!state.user) return;
    const c = validateUsername($("settings-username").value);
    if (!c.ok) return showNotification(c.error, "error", "Invalid Username", true);
    const btn = $("settings-save-account-btn"); btn.disabled = true; btn.textContent = "Updating...";
    try {
      let data = null;
      if (state.supabase) {
        if (!state.supabaseProfileBlocked) {
          const res = await state.supabase.from("profiles").update({ username: c.value, display_name: c.value }).eq("id", state.user.id).select("*").maybeSingle();
          if (res.error) {
            if (isDbPermissionOrSchemaError(res.error)) state.supabaseProfileBlocked = true;
            else throw new Error(res.error.code === "23505" || String(res.error.message).toLowerCase().includes("duplicate") ? "This username is already taken." : res.error.message);
          } else data = res.data;
        }
        if (!data) {
          await state.supabase.auth.updateUser({ data: { username: c.value, display_name: c.value } }).catch(() => undefined);
          writeSupabaseProfileCache(state.user.id, { username: c.value, display_name: c.value });
          data = { ...state.profile, username: c.value, display_name: c.value };
        } else writeSupabaseProfileCache(state.user.id, data);
      } else data = LocalStore.updateProfile(state.user.id, { username: c.value, display_name: c.value });
      state.profile = data; updateNavigationUI(); populateSettingsView();
      showNotification("Your username has been updated.", "success", "Account Updated", true);
    } catch (err) { showNotification(err.message || "Could not update username.", "error", "Update Failed", true); }
    finally { btn.disabled = false; btn.textContent = "Update Username"; }
  });

  on("form-settings-prefs", "submit", async (e) => {
    e.preventDefault(); if (!state.user) return;
    const btn = $("settings-save-prefs-btn"); btn.disabled = true; btn.textContent = "Saving...";
    try {
      const default_expiration = $("settings-default-exp").value, notifications_enabled = $("settings-notifications-toggle").checked;
      let data = null;
      if (state.supabase) {
        if (!state.supabaseProfileBlocked) {
          const res = await state.supabase.from("profiles").update({ default_expiration, notifications_enabled }).eq("id", state.user.id).select("*").maybeSingle();
          if (res.error) {
            if (isDbPermissionOrSchemaError(res.error)) state.supabaseProfileBlocked = true;
            else throw res.error;
          } else data = res.data;
        }
        if (!data) {
          writeSupabaseProfileCache(state.user.id, { default_expiration, notifications_enabled });
          data = { ...state.profile, default_expiration, notifications_enabled };
        } else writeSupabaseProfileCache(state.user.id, data);
      } else data = LocalStore.updateProfile(state.user.id, { default_expiration, notifications_enabled });
      state.profile = data; state.notificationsEnabled = notifications_enabled;
      $("share-expiration-select").value = data.default_expiration;
      showNotification("Your preferences have been saved.", "success", "Preferences Saved", true);
    } catch (err) { showNotification(err.message || "Could not save preferences.", "error", "Save Failed", true); }
    finally { btn.disabled = false; btn.textContent = "Save Preferences"; }
  });

  on("btn-settings-logout", "click", async () => {
    await stopOwnerSharing(false);
    teardownPlaceNavigation();
    if (state.supabase) await state.supabase.auth.signOut().catch(() => undefined); else LocalStore.signOut();
    state.user = state.profile = null; state.owner.savedPlaces = [];
    state.supabaseProfileBlocked = state.supabaseDbBlocked = false;
    ["login-password", "reg-password", "reg-confirm-password"].forEach((id) => { const inp = $(id); if (inp) inp.value = ""; });
    switchAuthPanel("login"); setActiveView("auth");
    showNotification("You have signed out of GHOST.", "info", "Signed Out", true);
  });

  on("admin-refresh-btn", "click", loadAdminDashboard);

  const installApp = async () => {
    if (!state.deferredInstallPrompt) return;
    await state.deferredInstallPrompt.prompt();
    const ch = await state.deferredInstallPrompt.userChoice;
    if (ch?.outcome === "accepted") { hide("pwa-install-card", true); hide("settings-pwa-install-row", true); }
    state.deferredInstallPrompt = null;
  };
  on("btn-pwa-install", "click", installApp);
  on("settings-pwa-install-btn", "click", installApp);
  on("btn-pwa-dismiss", "click", () => { try { window.localStorage.setItem(LS_KEYS.pwaDismissed, "1"); } catch {} hide("pwa-install-card", true); });

  on("confirm-modal-ok-btn", "click", async () => { const fn = state.confirmAction; closeModal("modal-confirm"); if (typeof fn === "function") await fn(); });
  on("confirm-modal-cancel-btn", "click", () => closeModal("modal-confirm"));
  on("confirm-modal-close-x", "click", () => closeModal("modal-confirm"));
  document.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", () => closeModal(b.getAttribute("data-close-modal"))));
  document.querySelectorAll(".modal-backdrop").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) closeModal(b.id); }));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => closeModal(m.id)); });

  window.addEventListener("online", () => {
    state.isOnline = true; updateNetworkBanner();
    if (state.owner.sharingPhase === "live" && state.owner.lastPosition) {
      if (state.owner.session && state.supabase) joinOwnerBroadcastChannel(state.owner.session.share_token);
      syncOwnerLocationToBackend(state.owner.lastPosition, false);
    }
    if (state.activeView === "viewer" && state.viewer.token) {
      if (state.supabase) subscribeViewerRealtime(state.viewer.token);
      fetchViewerSnapshot();
    }
    if (state.activeView === "place" && state.place.selfPos && state.place.destination) {
      calculatePlaceRoute({ fit: false, notifyError: false });
    }
    showNotification("Your internet connection is back.", "success", "Reconnected", true);
  });

  window.addEventListener("offline", () => {
    state.isOnline = false; updateNetworkBanner();
    if (state.owner.sharingPhase === "live") renderOwnerDashboardState();
    if (state.activeView === "viewer") renderViewerState();
    if (state.activeView === "place") renderPlaceNavigationView();
    showNotification("Connection lost. Waiting to reconnect.", "warning", "Offline", true);
  });

  window.addEventListener("popstate", () => {
    const qs = new URLSearchParams(window.location.search);
    const liveToken = qs.get("live");
    const placeToken = qs.get("place");
    if (placeToken) { teardownViewerSession(); openPlaceForToken(placeToken); }
    else if (liveToken) { teardownPlaceNavigation(); openViewerForToken(liveToken); }
    else { teardownViewerSession(); teardownPlaceNavigation(); setActiveView(state.user && state.profile ? "dashboard" : "auth", "home"); }
  });

  if ("BroadcastChannel" in globalThis) {
    try {
      state.localBc = new BroadcastChannel("ghost-live-sync");
      state.localBc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg) return;
        if (msg.event === "request_snapshot" && msg.payload?.token && state.owner.session?.is_active && state.owner.session.share_token === msg.payload.token) {
          const snap = buildOwnerSnapshotPayload();
          if (snap) emitLocalBroadcast("location_update", snap);
          return;
        }
        if ((msg.event === "location_update" || msg.event === "session_ended") && state.activeView === "viewer" && state.viewer.token && msg.payload?.token === state.viewer.token) {
          if (msg.event === "location_update") state.viewer.realtimeActive = true;
          applyViewerLocationPayload(msg.payload);
        }
      };
    } catch {}
  }

  window.addEventListener("storage", (e) => {
    if (state.activeView === "viewer" && state.viewer.token && (e.key === LS_KEYS.locations || e.key === LS_KEYS.sessions)) fetchViewerSnapshot();
  });
}

function startLiveTicker() {
  if (state.tickerId) window.clearInterval(state.tickerId);
  state.tickerId = window.setInterval(() => {
    if (state.activeView === "dashboard" && state.owner.sharingPhase === "live") renderOwnerDashboardState();
    if (state.activeView === "viewer" && state.viewer.status === "active") renderViewerState();
    if (!state.isOnline) updateNetworkBanner();
  }, 1000);
}

async function initializeAppState() {
  state.configured = isSupabaseConfigured();
  if (state.configured && globalThis.supabase?.createClient) {
    state.supabase = globalThis.supabase.createClient(SUPABASE_CFG.url, SUPABASE_CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    state.supabase.auth.onAuthStateChange(async (event, sess) => {
      if (event === "INITIAL_SESSION" || state._manualAuthInFlight) return;
      if (event === "SIGNED_OUT") return await handleAuthenticatedSession(null);
      if (sess?.user) await handleAuthenticatedSession(sess, { navigate: event === "SIGNED_IN" && state.activeView === "auth" });
    });
  }
  const qs = new URLSearchParams(window.location.search);
  const liveToken = qs.get("live");
  const placeToken = qs.get("place");
  try {
    const sess = state.supabase ? (await state.supabase.auth.getSession()).data?.session : await LocalStore.getSession();
    if (placeToken) {
      if (sess?.user) { state.user = sess.user; await loadUserProfile().catch(() => null); await loadSavedPlacesForOwner().catch(() => []); }
      await openPlaceForToken(placeToken);
    } else if (liveToken) {
      if (sess?.user) { state.user = sess.user; await loadUserProfile().catch(() => null); await loadSavedPlacesForOwner().catch(() => []); }
      await openViewerForToken(liveToken);
    } else if (sess || (!state._manualAuthInFlight && !state.user)) {
      await handleAuthenticatedSession(sess);
    }
  } catch { setActiveView(placeToken ? "place" : liveToken ? "viewer" : "auth"); }
}

function hideBootScreen() {
  const boot = $("boot-screen");
  if (!boot || boot.classList.contains("is-leaving")) return;
  boot.classList.add("is-leaving");
  window.setTimeout(() => boot.classList.add("hidden"), 320);
}

async function bootstrap() {
  const failsafe = window.setTimeout(hideBootScreen, 2500);
  try {
    wireEvents(); initPwaSupport(); startLiveTicker(); updateNetworkBanner();
    await Promise.all([initializeAppState(), new Promise((r) => window.setTimeout(r, APP_CFG.minBootDurationMs || 1200))]);
  } catch (err) {
    console.error("GHOST initialization error:", err); setActiveView("auth");
  } finally { window.clearTimeout(failsafe); hideBootScreen(); }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootstrap);
  else bootstrap();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    APP_CFG,
    MAP_TILE_LAYERS,
    haversineMeters,
    formatDistance,
    formatShortDistance,
    buildGeodesicPoints,
    buildReverseGeocodeResult,
    extractLiveTokenFromInput,
    extractPlaceTokenFromInput,
    extractLinkTargetFromInput,
    filterSavedPlaces,
    distancePointToSegmentMeters,
    distanceToRouteMeters,
    computeRouteProgress,
    isOffRoute,
    hasArrivedAtDestination,
    validateRegistrationFields,
    buildPlaceShareUrl,
    buildShareUrl,
    formatDbSyncError
  };
}

/* ============================================================================
 * GHOST Configuration (Website, PWA & Android WebView Wrapper Compatible)
 * ============================================================================
 * SECURITY NOTE:
 * - Never place Supabase service_role keys or private server secrets here.
 * - Only public client configuration (Supabase anon key, map tiles, routing
 *   endpoints, and optional client routing key) belongs in this file.
 * ========================================================================== */
(function (root) {
  var existing = root.GHOST_CONFIG || {};

  var GHOST_CONFIG = {
    supabase: existing.supabase || {
      url: "https://pgdwsngrcnvjupvuaxjr.supabase.co",
      anonKey:
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBnZHdzbmdyY252anVwdnVheGpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2MTgwODUsImV4cCI6MjEwNzE5NDA4NX0.99BFfWCW_R3pjp2MWDBp0j4ZjX7t_jO4IA_0G2rUA1o"
    },

    routing: existing.routing || {
      // "osrm" uses OpenStreetMap pedestrian (routed-foot) & driving (routed-car)
      // engines directly with no API key required.
      // Set openRouteServiceApiKey below (free key from https://openrouteservice.org/dev/#/signup)
      // if you also want OpenRouteService as primary pedestrian/driving router.
      openRouteServiceApiKey: "PASTE_YOUR_ORS_API_KEY_OPTIONAL",
      orsBaseUrl: "https://api.openrouteservice.org/v2/directions",
      footBaseUrl: "https://routing.openstreetmap.de/routed-foot/route/v1",
      carBaseUrl: "https://routing.openstreetmap.de/routed-car/route/v1",
      fallbackBaseUrl: "https://router.project-osrm.org/route/v1",
      timeoutMs: 10000
    },

    geocoding: existing.geocoding || {
      reverseUrl: "https://nominatim.openstreetmap.org/reverse",
      searchUrl: "https://nominatim.openstreetmap.org/search",
      photonReverseUrl: "https://photon.komoot.io/reverse",
      photonSearchUrl: "https://photon.komoot.io/api"
    },

    app: existing.app || {
      appName: "GHOST",
      // Leave empty ("") on your deployed HTTPS website so links automatically use
      // the live HTTPS domain. Only set this if running inside a local APK/file:// wrapper.
      publicSiteUrl: "",
      defaultMapType: "satellite",
      defaultCloseZoom: 18,
      defaultMapCenter: [9.0765, 7.3986],
      defaultOverviewZoom: 14,
      maxRoadRouteMeters: 4500000,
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
      minBootDurationMs: 650
    },

    // Optional native geolocation bridge hook for Android APK wrappers (Capacitor / custom WebView).
    // When packaged as an Android APK, native code may expose window.GhostNativeGeo with:
    //   watchPosition(onSuccess, onError, options) -> watchId
    //   clearWatch(watchId)
    //   getCurrentPosition(onSuccess, onError, options)
    // If absent, GHOST automatically uses standard navigator.geolocation.
    nativeBridgeGlobalName: "GhostNativeGeo"
  };

  root.GHOST_CONFIG = GHOST_CONFIG;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = GHOST_CONFIG;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);

// Local-file image fallback for the sign photos. A 2D canvas that draws an
// <img> loaded from file:// is tainted, and WebGL then refuses the canvas as
// a texture ("Tainted canvases may not be loaded"), which blanked the whole
// Freeride Pier scene. On file:// pages this blocking script writes
// assets/local-images.js (the same photos as data URLs) into the page before
// the deferred game scripts run; mobility/sign-art.js reads them through
// imgSrc(). Web builds never load the pack.
// Keep this script blocking (no defer): document.write needs the HTML parser.
(function () {
  if (typeof location === "undefined" || location.protocol !== "file:" || typeof document === "undefined") return;
  if (typeof window !== "undefined" && window.__COONGLOVE_LOCAL_IMAGES__) return;
  document.write('<script src="assets/local-images.js"><\/script>');
})();

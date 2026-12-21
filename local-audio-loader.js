// Local-file audio fallback. Browsers block fetch() on file:// pages, so the
// downloadable build carries assets/local-audio.js with base64 copies of the
// Coastal Symphony stems, skatepark tracks and UFO sample. Web builds keep
// using normal fetch() and never load the pack.
window.TuesdayLocalAudio = (() => {
  "use strict";
  let dataPromise = null;
  function isFile() {
    return typeof location !== "undefined" && location.protocol === "file:";
  }
  function loadData() {
    if (window.__COONGLOVE_LOCAL_AUDIO__) return Promise.resolve(window.__COONGLOVE_LOCAL_AUDIO__);
    if (!dataPromise) {
      dataPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "assets/local-audio.js";
        script.onload = () => {
          const map = window.__COONGLOVE_LOCAL_AUDIO__;
          if (map) resolve(map);
          else { dataPromise = null; reject(new Error("Local audio data is empty")); }
        };
        script.onerror = () => { dataPromise = null; reject(new Error("Local audio data unavailable")); };
        document.head.appendChild(script);
      });
    }
    return dataPromise;
  }
  function toArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }
  async function read(key) {
    const map = await loadData();
    if (!map[key]) throw new Error(key + " is missing from the local audio pack");
    return toArrayBuffer(map[key]);
  }
  return { isFile, loadData, read };
})();

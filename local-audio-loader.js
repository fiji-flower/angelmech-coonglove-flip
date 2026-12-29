// Local-file audio fallback. Browsers block fetch() on file:// pages, so the
// downloadable build carries assets/local-audio.js with base64 copies of the
// Coastal Symphony stems, skatepark tracks and UFO sample, plus
// Optional legacy assets/local-audio-echo.js can still be read by older code.
// The current offline radio streams the bundled EchoDDT MP3s directly via a
// native audio element, so that large duplicated pack is not required. Web
// builds keep using normal fetch() and never load either pack.
window.TuesdayLocalAudio = (() => {
  "use strict";
  let dataPromise = null, echoPromise = null;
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
  function loadEcho() {
    if (window.__COONGLOVE_ECHO_AUDIO__) return Promise.resolve(window.__COONGLOVE_ECHO_AUDIO__);
    if (!echoPromise) {
      echoPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "assets/local-audio-echo.js";
        script.onload = () => {
          const map = window.__COONGLOVE_ECHO_AUDIO__;
          if (map) resolve(map);
          else { echoPromise = null; reject(new Error("Local EchoDDT audio data is empty")); }
        };
        script.onerror = () => { echoPromise = null; reject(new Error("Local EchoDDT audio data unavailable")); };
        document.head.appendChild(script);
      });
    }
    return echoPromise;
  }
  function toArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }
  async function read(key) {
    let map = await loadData();
    if (!map[key] && /^assets\/echo-ddt\//.test(key)) map = await loadEcho();
    if (!map[key]) throw new Error(key + " is missing from the local audio pack");
    return toArrayBuffer(map[key]);
  }
  return { isFile, loadData, loadEcho, read };
})();

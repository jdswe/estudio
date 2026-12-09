/* Sound effects and notifications: the shared audio context, the pomodoro chime
   and the notification fallback. Exports SOUND. */
import { S } from "../../core/store.js";
import { UI } from "./ui.js";

var audioCtx = null;

function unlockAudio() { if (audioCtx) return; try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }

function chime(kind) {
  if (!S().sound || !audioCtx) return;
  (kind === "break" ? [523, 659, 784, 1047] : [784, 659, 523]).forEach(function (f, i) {
    var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * 0.18;
    o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.start(t); o.stop(t + 0.55);
  });
}

function notify(title, body) {
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  if (!("Notification" in window) || Notification.permission !== "granted") { UI.toast(title + " — " + body, 5000); return; }
  var opts = { body: body, icon: "assets/icons/icon-192.png", badge: "assets/icons/icon-192.png", tag: title };
  if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, opts); }).catch(function () { new Notification(title, opts); });
  else { try { new Notification(title, opts); } catch (e) { UI.toast(title + " — " + body, 5000); } }
}

const SOUND = { unlockAudio: unlockAudio, chime: chime, notify: notify };

export { SOUND };

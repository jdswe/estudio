/* Music as a feature: the data-actions of the player, panel, radio and Spotify, and the music
   player other views embed (Shell commands music.player and music.rainOn). */
import { T } from "../../core/i18n.js";
import { Shell } from "../../shared/ui/shell.js";
import { UI } from "../../shared/ui/ui.js";
import { Lofi } from "./lofi.js";
import { MUSIC } from "./music.js";
import { SPOTIFY } from "./spotify.js";

const toast = UI.toast;
const musicToggle = MUSIC.musicToggle, musicStep = MUSIC.musicStep, togglePanel = MUSIC.togglePanel, stopRadio = MUSIC.stopRadio, musicUI = MUSIC.musicUI;

const actions = {
  "lofi": function (el, id, e) {
    musicToggle();
  },
  "music-panel": function (el, id, e) {
    togglePanel();
  },
  "m-play": function (el, id, e) {
    musicToggle();
  },
  "m-prev": function (el, id, e) {
    musicStep(-1);
  },
  "m-next": function (el, id, e) {
    musicStep(1);
  },
  "m-track": function (el, id, e) {
    MUSIC.pick(+el.getAttribute("data-i"));
  },
  "m-radio": function (el, id, e) {
    MUSIC.station(+el.getAttribute("data-i"));
  },
  "radio-stop": function (el, id, e) {
    stopRadio();
  },
  "sp-connect": function (el, id, e) {
    SPOTIFY.connect().catch(function (e) { toast(e.message === "not_configured" ? T("sp_not_configured") : T("sp_error"), 4000); });
  },
  "sp-disconnect": function (el, id, e) {
    MUSIC.spotifyOff();
  },
  "sp-toggle": function (el, id, e) {
    MUSIC.spotifyToggle();
  },
  "sp-prev": function (el, id, e) {
    MUSIC.spotifyStep("prev");
  },
  "sp-next": function (el, id, e) {
    MUSIC.spotifyStep("next");
  },
  "rain": function (el, id, e) {
    Lofi.setRain(!Lofi.rain); musicUI();
  },
};

document.addEventListener("input", function (e) { if (e.target.getAttribute("data-action") === "vol") MUSIC.setVol(+e.target.value); });

Shell.provide("music.player", function (big) { return MUSIC.playerHTML(big); });
Shell.provide("music.rainOn", function () { return !!Lofi.rain; });

const MusicFeature = { actions };

export { MusicFeature };

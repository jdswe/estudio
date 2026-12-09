/* The user's avatar (photo or initial), its offline copy, the @handle, and photo resizing for upload. */
import { S } from "../../core/store.js";
import { Sync } from "../../core/sync.js";
import { U } from "../../core/util.js";
import { BIT } from "./bit.js";
import { LS } from "./dom.js";
import { ICONS } from "./icons.js";
import { Shell } from "./shell.js";

const esc = U.esc;
const icon = ICONS.icon;
const userName = BIT.userName;

// Profile photo (#17): the setting item says which file and version; this device keeps a
// small copy so it shows offline. Only the account's own user can read the file.
function avatarCache() { try { return JSON.parse(LS.getItem("es.avatar") || "null"); } catch (e) { return null; } }

function avatarInner() {
  var c = avatarCache(), ref = Sync.session ? S().avatar : "";
  if (ref && c && c.ref === ref && /^data:image\/(webp|jpeg|png);base64,/.test(c.src)) return '<img src="' + c.src + '" alt="">';
  return Sync.session ? esc(initial()) : icon("user");
}

var avatarLoading = "";

function ensureAvatar() {
  var ref = Sync.session ? S().avatar : "", c = avatarCache();
  if (!ref) { if (c) { LS.removeItem("es.avatar"); Shell.chrome(); } return; }
  if ((c && c.ref === ref) || avatarLoading === ref) return;
  avatarLoading = ref;
  Sync.avatarData(ref.split("#")[0]).then(function (src) {
    LS.setItem("es.avatar", JSON.stringify({ ref: ref, src: src })); Shell.chrome(); Shell.render();
  }).catch(function (e) { console.warn("avatar", e); }).then(function () { avatarLoading = ""; });
}

function handle() { var u = Sync.session && S().username; return u ? "@" + u : ""; }

// Square crop, 256 px, WebP when the browser can make it.
function shrinkPhoto(file) {
  return new Promise(function (ok, no) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var n = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas"); c.width = c.height = 256;
      c.getContext("2d").drawImage(img, (img.naturalWidth - n) / 2, (img.naturalHeight - n) / 2, n, n, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      c.toBlob(function (b) {
        if (b && b.type === "image/webp") return ok({ blob: b, src: c.toDataURL("image/webp", 0.85) });
        c.toBlob(function (j) { j ? ok({ blob: j, src: c.toDataURL("image/jpeg", 0.85) }) : no(new Error("encode")); }, "image/jpeg", 0.85);
      }, "image/webp", 0.85);
    };
    img.onerror = function () { URL.revokeObjectURL(url); no(new Error("decode")); };
    img.src = url;
  });
}

function initial() { var n = userName() || (Sync.session ? Sync.session.user.email : ""); return n ? n.trim().charAt(0).toUpperCase() : "?"; }

export { avatarCache, avatarInner, ensureAvatar, handle, initial, shrinkPhoto };

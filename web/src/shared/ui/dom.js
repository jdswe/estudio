/* DOM helpers used by every view. */
const $ = function (s, r) { return (r || document).querySelector(s); };
const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
const LS = window.localStorage;

export { $, $$, LS };

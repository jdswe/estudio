(function(){var l=(new URLSearchParams(location.search).get("lang")||localStorage.getItem("es.lang")||navigator.language||"en").slice(0,2);
if(["en","es","pt"].indexOf(l)<0)l="en";document.documentElement.lang=l;
document.querySelectorAll("section[lang]").forEach(function(s){s.hidden=s.lang!==l});
document.querySelectorAll("[data-l]").forEach(function(s){s.hidden=s.getAttribute("data-l")!==l});
// Keep the chosen language on the links back to the app and to the other legal page.
document.querySelectorAll('a[href="./"],a[href$=".html"]').forEach(function(a){a.href=a.getAttribute("href")+(a.getAttribute("href")==="./"?"":"?lang="+l)});
document.querySelectorAll("nav.lang a").forEach(function(a){if(a.hreflang===l)a.setAttribute("aria-current","true")});})();

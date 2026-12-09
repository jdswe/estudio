(function(){var l=(new URLSearchParams(location.search).get("lang")||localStorage.getItem("es.lang")||navigator.language||"en").slice(0,2);
if(["en","es","pt"].indexOf(l)<0)l="en";document.documentElement.lang=l;
document.querySelectorAll("section[lang]").forEach(function(s){s.hidden=s.lang!==l});
document.querySelectorAll("nav.lang a").forEach(function(a){if(a.hreflang===l)a.setAttribute("aria-current","true")});})();

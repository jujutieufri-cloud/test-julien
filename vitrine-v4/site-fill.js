/* © 2026 Julien Tieufri, coach. Code et contenus originaux : tous droits réservés. Toute copie ou reprise sans accord écrit est interdite. */
/* Remplit les champs de la fiche (config-site.js) et affiche les blocs conditionnels. */
(function(){
  function lire(chemin){ return chemin.split(".").reduce(function(o,k){ return o && o[k]; }, window.SITE_CONFIG); }
  document.querySelectorAll("[data-field]").forEach(function(el){
    var v = lire(el.getAttribute("data-field"));
    if (v) { el.textContent = v; el.classList.remove("a-completer"); }
  });
  document.querySelectorAll("[data-if]").forEach(function(el){
    var v = lire(el.getAttribute("data-if"));
    if (v) { el.hidden = false; }
  });
})();

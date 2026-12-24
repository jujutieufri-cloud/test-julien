/* © 2026 Julien Tieufri, coach. Code et contenus originaux : tous droits réservés. Toute copie ou reprise sans accord écrit est interdite. */
/* Bandeau d’information commun : même comportement que sur la page de réservation.
   Le message et son activation viennent des réglages du coach (settings/coach, champ messageInfo). */
(function () {
  var CONFIG = {
  apiKey: "AIzaSyDMV0s1MPRzjswK_WFKO7VrV3rxl0p4xdM",
  authDomain: "la-clairiere-3e804.firebaseapp.com",
  projectId: "la-clairiere-3e804",
  storageBucket: "la-clairiere-3e804.firebasestorage.app",
  messagingSenderId: "674974632077",
  appId: "1:674974632077:web:ffdc647c053c944fb6bac4"
};
  var SDK = ["app", "auth", "firestore"].map(function (n) {
    return "https://www.gstatic.com/firebasejs/9.23.0/firebase-" + n + "-compat.js";
  });
  function styles() {
    var st = document.createElement("style");
    st.textContent = "#infoBanner{display:none;background:#A84E33;color:#fff;padding:10px 0;font-size:15px;font-weight:700;overflow:hidden;white-space:nowrap;text-align:center}"
      + "#infoBanner .mq-track{display:inline-block;white-space:nowrap;animation:marqueeScroll 16s linear infinite}"
      + "#infoBanner .mq-track span{padding:0 40px}"
      + "@keyframes marqueeScroll{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}"
      + "@media (prefers-reduced-motion: reduce){#infoBanner .mq-track{animation:none}}";
    document.head.appendChild(st);
  }
  function afficher(texte) {
    var b = document.getElementById("infoBanner"); if (!b) return;
    b.textContent = "";
    var piste = document.createElement("span"); piste.className = "mq-track";
    for (var i = 0; i < 2; i++) { var t = document.createElement("span"); t.textContent = texte; piste.appendChild(t); }
    b.appendChild(piste); b.style.display = "block";
  }
  function masquer() { var b = document.getElementById("infoBanner"); if (b) b.style.display = "none"; }
  function demarrer() {
    if (!window.firebase) return;
    if (!firebase.apps.length) firebase.initializeApp(CONFIG);
    firebase.auth().signInAnonymously().then(function () {
      firebase.firestore().collection("settings").doc("coach").onSnapshot(function (snap) {
        if (!snap.exists) return;
        var d = snap.data() || {}, sv = d.siteVitrine || {};
        document.querySelectorAll("[data-site]").forEach(function (el) {
          if (el.dataset.defaut === undefined) el.dataset.defaut = el.textContent;
          el.textContent = sv[el.dataset.site] || el.dataset.defaut;
        });
        var m = d.messageInfo;
        if (m && m.actif && m.texte) afficher(String(m.texte)); else masquer();
      });
    }).catch(function () { masquer(); });
  }
  function charger(urls) {
    if (!urls.length) return demarrer();
    var s = document.createElement("script"); s.src = urls[0];
    s.onload = function () { charger(urls.slice(1)); };
    s.onerror = function () { masquer(); };
    document.head.appendChild(s);
  }
  styles();
  if (window.firebase) demarrer(); else charger(SDK);
})();

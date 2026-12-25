/* Espace client : informations personnelles, prochain rendez-vous et historique.
   Tout passe par le lien personnel du client. */
(function () {
  "use strict";
  var MAX = 200;
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var TEL = /^(\+33|0)[1-9]( ?\d{2}){4}$/;
  var CRENEAUX_VISIBLES = 4;
  var DELAI_JOURS_APRES_SEANCE = 10;
  var STYLE_CHAMP = "width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--field);color:var(--text);font:inherit;font-size:16px";

  // Créneaux réservés aux nouveaux clients, si le coach n'en a pas configuré
  var NOUVEAUX_DEFAUT = [{ jour: "mardi", debut: "17:30", fin: "18:30" }, { jour: "jeudi", debut: "17:30", fin: "18:30" }, { jour: "mercredi", debut: "09:30", fin: "10:30" }, { jour: "samedi", debut: "09:30", fin: "10:30" }];

  function nettoyer(v) { return String(v || "").trim().slice(0, MAX); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isoDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function minutes(h) { var p = String(h || "").split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function ajouterJours(iso, n) { var p = iso.split("-"); return isoDate(new Date(+p[0], +p[1] - 1, +p[2] + n)); }

  // Un créneau est réservé aux nouveaux clients s'il figure dans les réglages du coach
  function estReserveNouveau(c, reserves) {
    var liste = reserves || NOUVEAUX_DEFAUT;
    return liste.some(function (r) { return r.debut === c.heure && r.jour === JOURS[c.dt.getDay()]; });
  }

  // Créneaux libres selon les horaires du coach, à partir de maintenant
  function genererCreneaux(horaires, dureeMin, maintenant, nbJours) {
    var out = [];
    var duree = +dureeMin || 60;
    for (var i = 0; i < nbJours; i++) {
      var d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + i);
      var jour = horaires && horaires[JOURS[d.getDay()]];
      if (!jour || !jour.plages) continue;
      jour.plages.forEach(function (p) {
        if (!p.ouvert) return;
        var fin = minutes(p.fin);
        for (var m = minutes(p.debut); m + duree <= fin; m += duree) {
          var dt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60);
          if (dt <= maintenant) continue;
          out.push({ date: isoDate(d), heure: pad(Math.floor(m / 60)) + ":" + pad(m % 60), dt: dt });
        }
      });
    }
    return out.sort(function (a, b) { return a.dt - b.dt; });
  }

  function reclamer(token) {
    var db = firebase.firestore();
    var ref = db.collection("portalLinks").doc(token);
    return ref.get().then(function (snap) {
      if (!snap.exists) return snap;
      var user = firebase.auth().currentUser;
      if (user && !snap.data().authUid) {
        return ref.update({ authUid: user.uid }).then(function () { return ref.get(); });
      }
      return snap;
    });
  }

  function champ(id, label, type, auto) {
    return '<div style="margin-bottom:12px"><label for="' + id + '" style="display:block;font-weight:600;margin-bottom:4px">' + label + '</label>' +
      '<input id="' + id + '" type="' + type + '" autocomplete="' + auto + '" maxlength="' + MAX + '" style="' + STYLE_CHAMP + '"></div>';
  }

  // « Mes informations » : repliée, placée au-dessus du contrat
  function squeletteInfos() {
    return '<section class="card" aria-labelledby="infos-titre" style="margin:0 0 16px">' +
      '<h2 id="infos-titre" style="margin:0 0 12px;font-size:20px">Mes informations</h2>' +
      '<button type="button" id="infosBouton" class="btn" aria-expanded="false" aria-controls="infosZone">Afficher mes informations</button>' +
      '<div id="infosZone" hidden style="margin-top:16px">' +
      '<form id="formInfos" novalidate>' +
        '<fieldset style="border:0;padding:0;margin:0 0 20px"><legend style="font-weight:700;margin-bottom:8px">Mon rendez-vous</legend>' +
          '<label for="demType" style="display:block;font-weight:600;margin-bottom:4px">Que souhaitez-vous changer ?</label>' +
          '<select id="demType" style="' + STYLE_CHAMP + ';margin-bottom:12px">' +
            '<option value="">Choisir</option>' +
            '<option value="motif">Le motif du rendez-vous</option>' +
            '<option value="format">Le format : visio, présentiel ou domicile</option>' +
          '</select>' +
          '<label for="demRdv" style="display:block;font-weight:600;margin-bottom:4px">Précisez</label>' +
          '<textarea id="demRdv" maxlength="' + MAX + '" rows="3" style="' + STYLE_CHAMP + '"></textarea>' +
        '</fieldset>' +
        '<fieldset style="border:0;padding:0;margin:0 0 20px"><legend style="font-weight:700;margin-bottom:8px">Mon identité</legend>' +
          champ('demPrenom', 'Prénom', 'text', 'given-name') + champ('demNom', 'Nom', 'text', 'family-name') +
        '</fieldset>' +
        '<fieldset style="border:0;padding:0;margin:0 0 20px"><legend style="font-weight:700;margin-bottom:8px">Mes coordonnées</legend>' +
          champ('demTel', 'Téléphone', 'tel', 'tel') + champ('demEmail', 'E-mail', 'email', 'email') +
        '</fieldset>' +
        '<fieldset style="border:0;padding:0;margin:0 0 20px"><legend style="font-weight:700;margin-bottom:8px">Mon adresse</legend>' +
          champ('demRue', 'Rue et numéro', 'text', 'street-address') + champ('demCp', 'Code postal', 'text', 'postal-code') + champ('demVille', 'Ville', 'text', 'address-level2') +
        '</fieldset>' +
        '<p id="demErreur" role="alert" style="color:var(--alertLine);font-weight:600;min-height:1.4em"></p>' +
        '<button type="submit" class="btn">Enregistrer mes informations</button>' +
        '<p id="demStatut" role="status" aria-live="polite" style="margin-top:12px"></p>' +
      '</form></div></section>';
  }

  // « Réserver ma prochaine séance » : tout en bas de l'espace
  function squeletteReserver() {
    return '<section class="card" aria-labelledby="reserver-titre" style="margin:32px 0">' +
      '<h2 id="reserver-titre" style="margin:0 0 12px;font-size:20px">Réserver ma prochaine séance</h2>' +
      '<form id="formCreneau" novalidate>' +
        '<fieldset style="border:0;padding:0;margin:0">' +
          '<legend style="font-weight:700;margin-bottom:8px">Choisir un créneau</legend>' +
          '<div id="creneauxListe" style="margin-bottom:12px"></div>' +
          '<p id="creneauStatut" role="status" aria-live="polite" style="min-height:1.4em"></p>' +
          '<button type="submit" id="creneauBouton" class="btn" disabled>Confirmer ce créneau</button>' +
        '</fieldset>' +
      '</form></section>';
  }

  function lireInfos() {
    var v = function (id) { return nettoyer(document.getElementById(id).value); };
    var rue = v("demRue"), cp = v("demCp"), ville = v("demVille");
    return {
      rdvType: document.getElementById("demType").value,
      rdvPrecision: nettoyer(document.getElementById("demRdv").value),
      coords: {
        prenom: v("demPrenom"), nom: v("demNom"), tel: v("demTel"), email: v("demEmail"),
        adresse: [rue, [cp, ville].filter(Boolean).join(" ")].filter(Boolean).join(", ")
      }
    };
  }

  function valider(d) {
    var e = [];
    var c = d.coords;
    var rien = !d.rdvType && !d.rdvPrecision && !c.prenom && !c.nom && !c.tel && !c.email && !c.adresse;
    if (rien) e.push("Remplissez au moins un champ à modifier.");
    if (d.rdvPrecision && !d.rdvType) e.push("Choisissez ce que vous souhaitez changer dans le rendez-vous.");
    if (d.rdvType && !d.rdvPrecision) e.push("Précisez votre demande.");
    if (c.tel && !TEL.test(c.tel)) e.push("Le téléphone ne semble pas valide.");
    if (c.email && !EMAIL.test(c.email)) e.push("L’adresse e-mail ne semble pas valide.");
    return e;
  }

  // Écrit dans la fiche client seulement les coordonnées, et le motif ou le format du rendez-vous
  function enregistrerInfos(db, clientId, d) {
    var taches = [];
    var c = d.coords, maj = {};
    if (c.prenom) maj.prenom = c.prenom;
    if (c.nom) maj.nom = c.nom;
    if (c.tel) maj.tel = c.tel;
    if (c.email) maj.email = c.email;
    if (c.adresse) maj.adresse = c.adresse;
    if (Object.keys(maj).length) taches.push(db.collection("clients").doc(clientId).update(maj));
    if (d.rdvType) {
      var rdv = {};
      rdv[d.rdvType] = d.rdvPrecision;
      taches.push(db.collection("sessions").doc(clientId + "_current").update(rdv));
    }
    return Promise.all(taches);
  }

  function afficherCreneaux(hote, libres, onChoix) {
    var zone = hote.querySelector("#creneauxListe");
    var bouton = hote.querySelector("#creneauBouton");
    zone.innerHTML = "";
    var principal = document.createElement("div");
    var plus = document.createElement("div");
    plus.id = "creneauxPlus";
    plus.hidden = true;
    libres.forEach(function (c, i) {
      var id = "creneau_" + i;
      var label = c.dt.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " à " + c.heure.replace(":", "h");
      var wrap = document.createElement("div");
      wrap.style.marginBottom = "8px";
      wrap.innerHTML = '<input type="radio" name="creneau" id="' + id + '" value="' + i + '"> <label for="' + id + '">' + label + "</label>";
      var radio = wrap.querySelector("input");
      radio.setAttribute("data-date", c.date);
      radio.setAttribute("data-heure", c.heure);
      (i < CRENEAUX_VISIBLES ? principal : plus).appendChild(wrap);
    });
    zone.appendChild(principal);
    zone.appendChild(plus);
    if (libres.length > CRENEAUX_VISIBLES) {
      var reste = libres.length - CRENEAUX_VISIBLES;
      var voir = document.createElement("button");
      voir.type = "button";
      voir.id = "creneauVoirTous";
      voir.className = "btn";
      voir.style.marginTop = "4px";
      voir.setAttribute("aria-expanded", "false");
      voir.setAttribute("aria-controls", "creneauxPlus");
      voir.textContent = "Voir tous les créneaux (" + reste + " de plus)";
      voir.addEventListener("click", function () {
        var ouvrir = plus.hidden;
        plus.hidden = !ouvrir;
        voir.setAttribute("aria-expanded", String(ouvrir));
        voir.textContent = ouvrir ? "Réduire la liste" : "Voir tous les créneaux (" + reste + " de plus)";
      });
      zone.appendChild(voir);
    }
    zone.addEventListener("change", function () { bouton.disabled = false; });
    onChoix(libres);
  }

  // Créneaux proposés : à partir de 10 jours après la dernière séance, hors créneaux nouveaux clients et créneaux déjà pris
  function chargerCreneaux(db, hote, clientId) {
    var statut = hote.querySelector("#creneauStatut");
    var liste = [];
    return Promise.all([
      db.collection("settings").doc("coach").get(),
      db.collection("sessions").doc(clientId + "_current").get()
    ]).then(function (res) {
      var cfg = res[0].exists ? res[0].data() : {};
      var seance = res[1].exists ? res[1].data() : {};
      var debut = null;
      var depart = new Date();
      if (seance.date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(seance.date)) {
          statut.textContent = "La date de votre dernière séance n’est pas lisible. Écrivez à votre coach.";
          return [];
        }
        debut = ajouterJours(seance.date, DELAI_JOURS_APRES_SEANCE);
        if (debut > isoDate(new Date())) {
          var p = debut.split("-");
          depart = new Date(+p[0], +p[1] - 1, +p[2]);
        }
      }
      var candidats = genererCreneaux(cfg.horaires, cfg.dureeSeanceMin, depart, 14)
        .filter(function (c) { return !estReserveNouveau(c, cfg.creneauxNouveaux); })
        .filter(function (c) { return !debut || c.date >= debut; });
      var dates = candidats.map(function (c) { return c.date; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
      return Promise.all(dates.map(function (d) {
        return db.collection("bookedSlots").where("date", "==", d).get();
      })).then(function (snaps) {
        var pris = {};
        snaps.forEach(function (sn) { sn.forEach(function (doc) { var x = doc.data(); pris[x.date + "_" + x.heure] = true; }); });
        liste = candidats.filter(function (c) { return !pris[c.date + "_" + c.heure]; });
        afficherCreneaux(hote, liste, function () {});
        statut.textContent = liste.length ? "" : "Aucun créneau libre sur les 14 prochains jours possibles. Écrivez à votre coach.";
        return liste;
      });
    }).catch(function () {
      statut.textContent = "Les créneaux ne sont pas disponibles pour le moment.";
      return [];
    });
  }

  // Réserve le créneau choisi : crée le créneau (refusé s'il existe déjà), met à jour le rendez-vous,
  // puis la prochaine séance et l'historique de la fiche, puis libère l'ancien créneau.
  // En cas d'échec, les étapes déjà faites sont annulées.
  function reserver(db, clientId, choisi) {
    var ref = db.collection("sessions").doc(clientId + "_current");
    var fiche = db.collection("clients").doc(clientId);
    var idNouveau = choisi.date + "_" + choisi.heure;
    var nouveau = db.collection("bookedSlots").doc(idNouveau);
    return ref.get().then(function (snap) {
      var ancien = snap.exists ? snap.data() : {};
      return nouveau.set({ date: choisi.date, heure: choisi.heure, reservedAt: new Date().toISOString(), clientId: clientId })
        .then(function () {
          return ref.update({ date: choisi.date, heure: choisi.heure }).catch(function (err) {
            return nouveau.delete().then(function () { throw err; });
          });
        })
        .then(function () {
          return fiche.get().then(function (csnap) {
            var c = csnap.exists ? csnap.data() : {};
            var maj = { nextSession: choisi.date, nextSessionHeure: choisi.heure };
            if (Array.isArray(c.rendezVous)) {
              maj.rendezVous = c.rendezVous.map(function (r) {
                return (r && r.date === ancien.date && r.heure === ancien.heure)
                  ? Object.assign({}, r, { date: choisi.date, heure: choisi.heure })
                  : r;
              });
            }
            return fiche.update(maj).catch(function (err) {
              return ref.update({ date: ancien.date || null, heure: ancien.heure || null }).catch(function () {})
                .then(function () { return nouveau.delete(); })
                .then(function () { throw err; });
            });
          });
        })
        .then(function () {
          if (ancien.date && ancien.heure && ancien.date + "_" + ancien.heure !== idNouveau) {
            return db.collection("bookedSlots").doc(ancien.date + "_" + ancien.heure).delete().catch(function () {});
          }
        });
    });
  }

  function monter(app, token, clientId) {
    if (!app || !token || !clientId || !window.firebase || !firebase.firestore) return;
    if (document.getElementById("portailReserver")) return;
    var db = firebase.firestore();

    // « Mes informations » : juste au-dessus du contrat
    var hoteInfos = document.createElement("div");
    hoteInfos.id = "portailInfos";
    hoteInfos.innerHTML = squeletteInfos();
    // « Réserver ma prochaine séance » : tout en bas de l'espace
    var hoteReserver = document.createElement("div");
    hoteReserver.id = "portailReserver";
    hoteReserver.innerHTML = squeletteReserver();
    app.parentNode.insertBefore(hoteReserver, app.nextSibling);

    function placerInfos() {
      var zone = app.querySelector("#contractZone");
      var carte = zone ? (zone.closest(".card") || zone) : null;
      if (carte && carte.parentNode) {
        if (hoteInfos.parentNode === carte.parentNode && hoteInfos.nextElementSibling === carte) return;
        carte.parentNode.insertBefore(hoteInfos, carte);
      } else if (hoteInfos.parentNode !== app.parentNode || hoteInfos.previousElementSibling !== app) {
        app.parentNode.insertBefore(hoteInfos, app.nextSibling);
      }
    }
    placerInfos();
    // Le portail redessine son contenu : on remet « Mes informations » au-dessus du contrat
    new MutationObserver(placerInfos).observe(app, { childList: true });

    // « Réserver ma prochaine séance » : juste au-dessus de « Échanger avec mon coach »
    function placerReserver() {
      var cible = app.querySelector("#echangeZone");
      if (cible && cible.parentNode) {
        if (hoteReserver.parentNode === cible.parentNode && hoteReserver.nextElementSibling === cible) return;
        cible.parentNode.insertBefore(hoteReserver, cible);
      } else if (hoteReserver.parentNode !== app.parentNode) {
        app.parentNode.insertBefore(hoteReserver, app.nextSibling);
      }
    }
    placerReserver();
    new MutationObserver(placerReserver).observe(app, { childList: true });

    var infosBouton = document.getElementById("infosBouton");
    infosBouton.addEventListener("click", function () {
      var zone = document.getElementById("infosZone");
      var ouvrir = zone.hidden;
      zone.hidden = !ouvrir;
      infosBouton.setAttribute("aria-expanded", String(ouvrir));
      infosBouton.textContent = ouvrir ? "Masquer mes informations" : "Afficher mes informations";
    });

    var libresCourants = [];
    chargerCreneaux(db, document, clientId).then(function (liste) { libresCourants = liste; });

    document.getElementById("formCreneau").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var statut = document.getElementById("creneauStatut");
      var bouton = document.getElementById("creneauBouton");
      var choix = document.querySelector('input[name="creneau"]:checked');
      if (!choix) { statut.textContent = "Choisissez un créneau."; return; }
      var creneau = libresCourants[+choix.value];
      bouton.disabled = true; statut.textContent = "Réservation en cours…";
      reserver(db, clientId, creneau).then(function () {
        statut.textContent = "Votre rendez-vous est fixé : " + creneau.dt.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " à " + creneau.heure.replace(":", "h") + ". Il apparaît dans « Mes rendez-vous ».";
        document.getElementById("creneauxListe").innerHTML = "";
        libresCourants = [];
      }).catch(function () {
        bouton.disabled = false;
        chargerCreneaux(db, document, clientId).then(function (liste) {
          libresCourants = liste;
          statut.textContent = "Ce créneau vient d’être pris, ou le rendez-vous n’a pas pu être mis à jour. Choisissez un autre créneau ou écrivez à votre coach.";
        });
      });
    });

    document.getElementById("formInfos").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var formInfos = document.getElementById("formInfos");
      var erreur = document.getElementById("demErreur");
      var statut = document.getElementById("demStatut");
      var bouton = formInfos.querySelector("button[type=submit]");
      var d = lireInfos();
      var erreurs = valider(d);
      erreur.textContent = erreurs.join(" ");
      if (erreurs.length) return;
      bouton.disabled = true; statut.textContent = "Enregistrement…";
      enregistrerInfos(db, clientId, d).then(function () {
        formInfos.reset();
        statut.textContent = "Vos informations sont enregistrées.";
      }).catch(function () {
        statut.textContent = "L’enregistrement n’a pas abouti. Réessayez dans un instant.";
      }).then(function () { bouton.disabled = false; });
    });
  }

  window.PortailDemandes = { reclamer: reclamer, monter: monter, valider: valider, genererCreneaux: genererCreneaux, estReserveNouveau: estReserveNouveau };
})();

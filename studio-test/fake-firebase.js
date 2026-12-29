/* Base de données simulée (API compatible Firebase 9) pour tester le portail.
   Tout reste en mémoire dans le navigateur. Aucune donnée réelle n'est utilisée. */
(function () {
  "use strict";
  var store = {}, log = [], failRule = null, seq = 0, authObj;

  function clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function has(p) { return Object.prototype.hasOwnProperty.call(store, p); }
  function fail(code, msg) { var e = new Error(msg || code); e.code = code; return Promise.reject(e); }
  function resoudre(obj) {
    var out = {};
    Object.keys(obj || {}).forEach(function (k) {
      var v = obj[k];
      out[k] = (v && v.__ts) ? new Date().toISOString() : v;
    });
    return out;
  }
  function instantane(p) {
    var ex = has(p);
    return { id: p.split("/").pop(), exists: ex, ref: new DocRef(p), data: function () { return ex ? clone(store[p]) : undefined; } };
  }

  function DocRef(p) { this.path = p; this.id = p.split("/").pop(); }
  DocRef.prototype.collection = function (n) { return new ColRef(this.path + "/" + n); };
  DocRef.prototype.get = function () { log.push(["get", this.path]); return Promise.resolve(instantane(this.path)); };
  DocRef.prototype.onSnapshot = function (cb, errCb) { var self = this; setTimeout(function () { try { cb(instantane(self.path)); } catch (e) {} }, 0); return function () {}; };
  DocRef.prototype.set = function (data) {
    log.push(["set", this.path]);
    if (failRule && failRule("set", this.path)) return fail("unavailable", "simulé");
    // Règle réelle : une réservation de créneau ne peut être créée qu'une seule fois
    if (this.path.indexOf("bookedSlots/") === 0 && has(this.path)) return fail("permission-denied", "créneau déjà existant");
    store[this.path] = resoudre(data);
    return Promise.resolve();
  };
  DocRef.prototype.update = function (data) {
    log.push(["update", this.path]);
    if (failRule && failRule("update", this.path)) return fail("unavailable", "simulé");
    if (!has(this.path)) return fail("not-found", "document inexistant");
    store[this.path] = Object.assign({}, store[this.path], resoudre(data));
    return Promise.resolve();
  };
  DocRef.prototype.delete = function () {
    log.push(["delete", this.path]);
    if (failRule && failRule("delete", this.path)) return fail("unavailable", "simulé");
    delete store[this.path];
    return Promise.resolve();
  };

  function ColRef(p, filtres, ordre, limite) { this.path = p; this.filtres = filtres || []; this.ordre = ordre || null; this.limite = limite || null; }
  ColRef.prototype.doc = function (id) { return new DocRef(this.path + "/" + (id || ("auto" + (++seq)))); };
  ColRef.prototype.add = function (data) { var r = this.doc(); return r.set(data).then(function () { return r; }); };
  ColRef.prototype.where = function (f, op, v) { return new ColRef(this.path, this.filtres.concat([[f, op, v]]), this.ordre, this.limite); };
  ColRef.prototype.orderBy = function (f, d) { return new ColRef(this.path, this.filtres, [f, d || "asc"], this.limite); };
  ColRef.prototype.limit = function (n) { return new ColRef(this.path, this.filtres, this.ordre, n); };
  ColRef.prototype.get = function () {
    var self = this, prefixe = this.path + "/";
    log.push(["list", this.path]);
    var docs = Object.keys(store)
      .filter(function (k) { return k.indexOf(prefixe) === 0 && k.slice(prefixe.length).indexOf("/") === -1; })
      .map(instantane);
    docs = docs.filter(function (d) {
      return self.filtres.every(function (f) { return f[1] === "==" ? d.data()[f[0]] === f[2] : true; });
    });
    if (self.ordre) docs.sort(function (a, b) {
      var x = a.data()[self.ordre[0]], y = b.data()[self.ordre[0]];
      var r = x < y ? -1 : (x > y ? 1 : 0);
      return self.ordre[1] === "desc" ? -r : r;
    });
    if (self.limite) docs = docs.slice(0, self.limite);
    return Promise.resolve({ docs: docs, empty: docs.length === 0, size: docs.length, forEach: function (fn) { docs.forEach(fn); } });
  };
  ColRef.prototype.onSnapshot = function (cb) { this.get().then(cb); return function () {}; };

  function Firestore() {}
  Firestore.prototype.collection = function (n) { return new ColRef(n); };
  Firestore.prototype.doc = function (p) { return new DocRef(p); };
  Firestore.prototype.runTransaction = function (fn) {
    var tx = {
      get: function (ref) { return ref.get(); },
      set: function (ref, d) { return ref.set(d); },
      update: function (ref, d) { return ref.update(d); },
      delete: function (ref) { return ref.delete(); }
    };
    return Promise.resolve().then(function () { return fn(tx); });
  };

  authObj = {
    currentUser: null,
    signInAnonymously: function () {
      authObj.currentUser = { uid: "anon-test-" + (++seq) };
      return Promise.resolve({ user: authObj.currentUser });
    }
  };

  var firebase = {
    apps: [],
    initializeApp: function () { return {}; },
    auth: function () { return authObj; },
    firestore: function () { return new Firestore(); }
  };
  firebase.firestore.FieldValue = { serverTimestamp: function () { return { __ts: true }; } };
  firebase.firestore.FieldValue.arrayUnion = function () { return { __arrayUnion: Array.prototype.slice.call(arguments) }; };
  firebase.firestore.FieldValue.increment = function (n) { return { __inc: n }; };
  var _fs = firebase.firestore;
  firebase.firestore = function () { var db = _fs(); db.batch = function () { var ops = []; return { set: function (r, d, o) { ops.push(function(){ return r.set(d, o); }); return this; }, update: function (r, d) { ops.push(function(){ return r.update(d); }); return this; }, delete: function (r) { ops.push(function(){ return r.delete(); }); return this; }, commit: function () { return Promise.all(ops.map(function (f) { return f(); })); } }; }; return db; };
  firebase.firestore.FieldValue = firebase.firestore.FieldValue || {};
  authObj.__cbs = authObj.__cbs || [];
  function __notifie() { authObj.__cbs.forEach(function (cb) { setTimeout(function () { cb(authObj.currentUser || null); }, 0); }); }
  authObj.signInWithEmailAndPassword = function () { authObj.currentUser = { uid: "coach-test", email: "coach@example.com" }; __notifie(); return Promise.resolve({ user: authObj.currentUser }); };
  authObj.signOut = function () { authObj.currentUser = null; __notifie(); return Promise.resolve(); };
  authObj.onAuthStateChanged = function (cb) { authObj.__cbs.push(cb); setTimeout(function () { cb(authObj.currentUser || null); }, 0); return function () {}; };
  window.firebase = firebase;
  window.html2pdf = function () { return { from: function () { return { set: function () { return { save: function () { return Promise.resolve(); } }; }, save: function () { return Promise.resolve(); } }; } }; };

  // Données de test fictives
  store["clients/TEST_C1"] = { nom: "Client", prenom: "Test", email: "test@example.com", tel: "0600000000", adresse: "1 rue du Test 60300 Senlis", statut: "actif", notes: "note coach test", portalToken: "TOKEN_TEST_1234567890", nextSession: "2026-12-29", nextSessionHeure: "17:30", rendezVous: [{ id: "r0", date: "2026-12-15", heure: "17:30", motif: "Séance précédente" }, { id: "r1", date: "2026-12-29", heure: "17:30", motif: "Test" }] };
  store["portalLinks/TOKEN_TEST_1234567890"] = { clientId: "TEST_C1", createdAt: "2026-12-24" };
  store["sessions/TEST_C1_current"] = { clientId: "TEST_C1", date: "2026-12-29", heure: "17:30", motif: "Test", format: "visio" };
  store["bookedSlots/2026-12-29_17:30"] = { date: "2026-12-29", heure: "17:30", clientId: "TEST_C1", reservedAt: "2026-12-01" };
  store["clients/TEST_C1/contracts/K1"] = { titre: "Contrat test", nom: "Contrat test", createdAt: "2026-12-02" };
  store["settings/coach"] = { dureeSeanceMin: 60, creneauxNouveaux: [{ jour: "mardi", debut: "17:30", fin: "18:30" }, { jour: "jeudi", debut: "17:30", fin: "18:30" }, { jour: "mercredi", debut: "09:30", fin: "10:30" }, { jour: "samedi", debut: "09:30", fin: "10:30" }], horaires: {
    lundi: { plages: [{ ouvert: true, debut: "09:00", fin: "12:00" }] },
    mardi: { plages: [{ ouvert: true, debut: "09:00", fin: "12:00" }, { ouvert: true, debut: "17:30", fin: "18:30" }] },
    mercredi: { plages: [{ ouvert: true, debut: "09:30", fin: "10:30" }, { ouvert: true, debut: "14:00", fin: "17:00" }] },
    jeudi: { plages: [{ ouvert: true, debut: "09:00", fin: "12:00" }, { ouvert: true, debut: "17:30", fin: "18:30" }] },
    vendredi: { plages: [{ ouvert: true, debut: "14:00", fin: "17:00" }] },
    samedi: { plages: [{ ouvert: true, debut: "09:30", fin: "10:30" }, { ouvert: true, debut: "14:00", fin: "16:00" }] }
  } };

  if (window.__SEED_OVERRIDE) { Object.keys(window.__SEED_OVERRIDE).forEach(function (k) { store[k] = window.__SEED_OVERRIDE[k]; }); }
  window.__FAKE = {
    store: store,
    log: log,
    get: function (p) { return has(p) ? clone(store[p]) : undefined; },
    put: function (p, d) { store[p] = clone(d); },
    setFail: function (fn) { failRule = fn; }
  };
})();

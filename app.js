const html = htm.bind(React.createElement),
  { useState, useEffect } = React;
const PLANS = {
  free: { nom: "Découverte", prix: 0, liv: 20, cou: 1 },
  pro: { nom: "Pro", prix: 15000, liv: 300, cou: 10 },
  biz: { nom: "Business", prix: 45000, liv: Infinity, cou: Infinity },
};
const ETATS = ["À affecter", "En route", "Livrée"];
const F = (n) => n.toLocaleString("fr-FR") + " FCFA";
const mois = () => new Date().toISOString().slice(0, 7);
const INIT = {
  cur: 1,
  orgs: [
    {
      id: 1,
      nom: "Boutique Démo",
      plan: "free",
      actif: true,
      coursiers: [{ id: 1, nom: "Coursier Démo", tel: "à renseigner" }],
      livraisons: [],
    },
  ],
};
const KEY = "coursier-saas";
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || INIT;
  } catch (e) {
    return INIT;
  }
};
const duMois = (o) => o.livraisons.filter((l) => l.mois === mois());
const table = (tetes, lignes, vide) =>
  lignes.length
    ? html`<div class="t"><table><thead><tr>${tetes.map((t) => html`<th key=${t}>${t}</th>`)}</tr></thead><tbody>${lignes}</tbody></table></div>`
    : html`<p class="m">${vide}</p>`;
const stats = (s) =>
  html`<div class="g">${s.map(([l, v]) => html`<div class="c" key=${l}>${l}<b>${v}</b></div>`)}</div>`;

function Form({ champs, bouton, onOk }) {
  const [f, sf] = useState({}),
    [err, se] = useState("");
  return html`<div><div class="g">${champs.map(([k, l, type]) => html`<input key=${k} type=${type || "text"} aria-label=${l} placeholder=${l} value=${f[k] || ""} onChange=${(e) => sf({ ...f, [k]: e.target.value })}/>`)}
 <button class="p" onClick=${() => {
   if (champs.some(([k]) => !(f[k] || "").trim())) return se("Remplissez tous les champs.");
   const m = onOk(f);
   se(m || "");
   if (!m) sf({});
 }}>${bouton}</button></div>${err && html`<p class="err" role="alert">${err}</p>`}</div>`;
}

function Bord({ o }) {
  const lire = () => {
    try {
      return JSON.parse(localStorage.getItem("coursier-mvp"));
    } catch (e) {
      return null;
    }
  };
  const [mvp, sm] = useState(lire);
  useSync("coursier-mvp", sm);
  const part = (mvp && mvp.courses) || [],
    faites = part.filter((c) => c.etat === 3);
  const l = duMois(o),
    ok = l.filter((x) => x.etat === 2);
  return html`<div><h2>Courses des particuliers, en direct</h2>${stats([
    ["En attente", part.filter((c) => c.etat === 0).length],
    ["En cours", part.filter((c) => c.etat === 1 || c.etat === 2).length],
    ["Livrées", faites.length],
    ["Montant livré", F(faites.reduce((t, c) => t + c.prix, 0))],
  ])}<h2>Mon entreprise</h2>${stats([
    ["Livraisons ce mois", l.length],
    ["En cours", o.livraisons.filter((x) => x.etat < 2).length],
    ["Livrées ce mois", ok.length],
    ["Frais de livraison", F(ok.reduce((t, x) => t + x.prix, 0))],
  ])}
 <h2>Par coursier, ce mois</h2>${table(
   ["Coursier", "Livrées", "Montant"],
   o.coursiers.map((c) => {
     const a = ok.filter((x) => x.cid === c.id);
     return html`<tr key=${c.id}><td>${c.nom}</td><td>${a.length}</td><td>${F(a.reduce((t, x) => t + x.prix, 0))}</td></tr>`;
   }),
   "Ajoutez un coursier pour commencer.",
 )}</div>`;
}

function Livraisons({ o, maj }) {
  const [filtre, sf] = useState(-1);
  const P = PLANS[o.plan];
  const add = (f) => {
    if (duMois(o).length >= P.liv)
      return "Limite de votre offre atteinte. Changez d’offre dans Abonnement.";
    if (!(+f.prix > 0)) return "Le prix doit être supérieur à zéro.";
    maj({
      livraisons: [
        { ...f, prix: +f.prix, du: +f.du || 0, id: Date.now(), etat: 0, cid: 0, mois: mois() },
        ...o.livraisons,
      ],
    });
  };
  const set = (id, v) =>
    maj({ livraisons: o.livraisons.map((l) => (l.id === id ? { ...l, ...v } : l)) });
  return html`<div><${Form} champs=${[
    ["client", "Nom du client"],
    ["tel", "Téléphone", "tel"],
    ["adresse", "Commune et repère"],
    ["prix", "Prix (FCFA)", "number"],
    ["du", "À encaisser (0 si payé)", "number"],
  ]} bouton="Ajouter la livraison" onOk=${add}/>
 <p><select aria-label="Filtrer par statut" value=${filtre} onChange=${(e) => sf(+e.target.value)}><option value="-1">Tous les statuts</option>${ETATS.map((e, i) => html`<option key=${e} value=${i}>${e}</option>`)}</select></p>
 ${table(
   ["Client", "Destination", "Prix", "Coursier", "Statut"],
   o.livraisons
     .filter((l) => filtre < 0 || l.etat === filtre)
     .map(
       (
         l,
       ) => html`<tr key=${l.id}><td>${l.client}<br/><span class="m">${l.tel}</span></td><td>${l.adresse}</td><td>${F(l.prix)}</td>
 <td>${l.etat === 0 ? html`<select aria-label="Affecter un coursier" value="0" onChange=${(e) => set(l.id, { cid: +e.target.value, etat: 1 })}><option value="0">Affecter</option>${o.coursiers.map((c) => html`<option key=${c.id} value=${c.id}>${c.nom}</option>`)}</select>` : (o.coursiers.find((c) => c.id === l.cid) || {}).nom}</td>
 <td>${l.etat === 1 ? html`<button onClick=${() => set(l.id, { etat: 2 })}>Marquer livrée</button>` : ETATS[l.etat]}</td></tr>`,
     ),
   "Aucune livraison à afficher.",
 )}</div>`;
}

function Coursiers({ o, maj }) {
  const add = (f) => {
    if (o.coursiers.length >= PLANS[o.plan].cou)
      return "Votre offre ne permet pas d’ajouter un autre coursier.";
    maj({ coursiers: [...o.coursiers, { ...f, id: Date.now() }] });
  };
  return html`<div><${Form} champs=${[
    ["nom", "Nom du coursier"],
    ["tel", "Téléphone", "tel"],
  ]} bouton="Ajouter le coursier" onOk=${add}/>
 ${table(
   ["Nom", "Téléphone", "Livraisons en cours"],
   o.coursiers.map(
     (c) =>
       html`<tr key=${c.id}><td>${c.nom}</td><td>${c.tel}</td><td>${o.livraisons.filter((l) => l.cid === c.id && l.etat === 1).length}</td></tr>`,
   ),
   "Aucun coursier.",
 )}</div>`;
}

function Abo({ o, maj }) {
  return html`<div><div class="g">${Object.entries(PLANS).map(([k, p]) => {
    const trop = o.coursiers.length > p.cou || duMois(o).length > p.liv;
    return html`<div class="c" key=${k}>${p.nom}<b>${p.prix ? F(p.prix) : "Gratuit"}</b><p class="m">par mois<br/>${p.liv === Infinity ? "Livraisons illimitées" : p.liv + " livraisons"}<br/>${p.cou === Infinity ? "Coursiers illimités" : p.cou + " coursier(s)"}</p>
  <button class="p" disabled=${o.plan === k || trop} onClick=${() => maj({ plan: k })}>${o.plan === k ? "Offre actuelle" : trop ? "Usage trop élevé" : "Choisir " + p.nom}</button></div>`;
  })}</div><p class="m">Paiement simulé. Tarifs à valider.</p></div>`;
}

function Editeur({ d, set }) {
  const mrr = d.orgs.filter((o) => o.actif).reduce((t, o) => t + PLANS[o.plan].prix, 0);
  return html`<div>${stats([
    ["Entreprises", d.orgs.length],
    ["Revenu mensuel récurrent", F(mrr)],
  ])}
 ${table(
   ["Entreprise", "Offre", "Livraisons du mois", "Accès"],
   d.orgs.map(
     (o) =>
       html`<tr key=${o.id}><td>${o.nom}</td><td>${PLANS[o.plan].nom}</td><td>${duMois(o).length}</td><td><button onClick=${() => set({ ...d, orgs: d.orgs.map((x) => (x.id === o.id ? { ...x, actif: !x.actif } : x)) })}>${o.actif ? "Suspendre" : "Réactiver"}</button></td></tr>`,
   ),
   "",
 )}
 <h2>Inscrire une entreprise</h2><${Form} champs=${[["nom", "Nom de l’entreprise"]]} bouton="Créer le compte" onOk=${(
   f,
 ) => {
   const id = Date.now();
   set({
     ...d,
     cur: id,
     orgs: [
       ...d.orgs,
       { id, nom: f.nom, plan: "free", actif: true, coursiers: [], livraisons: [] },
     ],
   });
 }}/></div>`;
}

const notify = (m) => dispatchEvent(new CustomEvent("notif", { detail: m }));
function useSuivi(d, diff) {
  const prev = React.useRef(d);
  useEffect(() => {
    if (prev.current !== d) {
      diff(prev.current, d).forEach(notify);
      prev.current = d;
    }
  }, [d]);
}
function diffCourses(a, b) {
  const m = [];
  if (a.courses.length && !b.courses.length) return ["Démonstration réinitialisée"];
  b.courses.forEach((c) => {
    const o = a.courses.find((x) => x.id === c.id),
      n = c.de + " → " + c.a;
    if (!o) m.push("Coursier : nouvelle demande, " + n);
    else if (o.etat !== c.etat)
      m.push(
        {
          "-1": "Coursier : course annulée, ",
          1: "Client : votre course est acceptée, ",
          2: "Client : votre coursier est en route, ",
          3: "Client : course livrée et payée, ",
        }[c.etat] + n,
      );
    else if (o.note !== c.note) m.push("Coursier : vous avez reçu la note " + c.note + " sur 5");
    if (o && o.cid !== c.cid && c.cnom) m.push("Coursier " + c.cnom + " : course attribuée, " + n);
  });
  const r = (x) => x.rapports || [];
  if (r(b).length > r(a).length) m.push("Administrateur : nouveau rapport reçu");
  else if (r(b).filter((x) => x.lu).length > r(a).filter((x) => x.lu).length)
    m.push("Administrateur : rapport marqué comme lu");
  Object.entries(b.soldes || {}).forEach(([t, v]) => {
    if (v !== ((a.soldes || {})[t] || 0))
      m.push("Coursier : portefeuille mis à jour, " + v.toLocaleString("fr-FR") + " FCFA");
  });
  if (a.taux !== b.taux) m.push("Administrateur : commission réglée à " + b.taux + " %");
  if (a.valide !== b.valide) m.push("Coursier : compte " + (b.valide ? "réactivé" : "suspendu"));
  return m;
}
function diffPro(a, b) {
  const m = [];
  b.orgs.forEach((o) => {
    const p = a.orgs.find((x) => x.id === o.id);
    if (!p) {
      m.push("Éditeur : compte créé, " + o.nom);
      return;
    }
    if (p.actif !== o.actif) m.push(o.nom + " : compte " + (o.actif ? "réactivé" : "suspendu"));
    if (p.plan !== o.plan) m.push(o.nom + " : offre modifiée");
    if (o.coursiers.length > p.coursiers.length) m.push(o.nom + " : coursier ajouté");
    o.livraisons.forEach((l) => {
      const q = p.livraisons.find((x) => x.id === l.id);
      if (!q) m.push(o.nom + " : livraison ajoutée pour " + l.client);
      else if (q.etat !== l.etat)
        m.push(o.nom + " : livraison de " + l.client + (l.etat === 1 ? " affectée" : " livrée"));
    });
  });
  return m;
}
function Notifs() {
  const [l, sl] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("coursier-notifs")) || [];
      } catch (e) {
        return [];
      }
    }),
    [ouvert, so] = useState(false),
    [toast, st] = useState(""),
    [neuf, sn] = useState(0);
  useEffect(() => {
    const h = (e) => {
      sl((x) => [{ m: e.detail, h: new Date().toLocaleTimeString("fr-FR") }, ...x].slice(0, 30));
      sn((n) => n + 1);
      st(e.detail);
    };
    addEventListener("notif", h);
    return () => removeEventListener("notif", h);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("coursier-notifs", JSON.stringify(l));
    } catch (e) {}
  }, [l]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => st(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  return html`<div class="notifs"><div role="status">${toast && html`<div class="toast">${toast}</div>`}</div>
 ${ouvert && html`<div class="liste">${l.length ? l.map((x, i) => html`<p key=${i}>${x.m}<br/><small>${x.h}</small></p>`) : html`<p>Aucune notification.</p>`}${l.length > 0 && html`<button onClick=${() => sl([])}>Tout effacer</button>`}</div>`}
 <button class="p" aria-expanded=${ouvert} onClick=${() => {
   so(!ouvert);
   sn(0);
 }}>🔔 Notifications${neuf ? " (" + neuf + ")" : ""}</button></div>`;
}
function useSync(cle, set) {
  useEffect(() => {
    const h = (e) => {
      if (e.key === cle && e.newValue)
        try {
          set(JSON.parse(e.newValue));
        } catch (x) {}
    };
    addEventListener("storage", h);
    return () => removeEventListener("storage", h);
  }, []);
}
const WHATSAPP = ""; // votre numéro, ex. 225XXXXXXXXXX
const wa = (t) => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(t);
const reduire = (file, ok) => {
  const i = new Image();
  i.onload = () => {
    const k = Math.min(1, 480 / i.width),
      c = document.createElement("canvas");
    c.width = i.width * k;
    c.height = i.height * k;
    c.getContext("2d").drawImage(i, 0, 0, c.width, c.height);
    ok(c.toDataURL("image/jpeg", 0.6));
    URL.revokeObjectURL(i.src);
  };
  i.src = URL.createObjectURL(file);
};
const Image_ = ({ l, ok }) =>
  html`<label>${l}<input type="file" accept="image/*" onChange=${(e) => e.target.files[0] && reduire(e.target.files[0], ok)}/></label>`;
const Vignette = ({ src, l }) =>
  src
    ? html`<figure style=${{ margin: "8px 8px 0 0", display: "inline-block" }}><img src=${src} alt=${l} style=${{ width: 120, borderRadius: 8 }}/><figcaption><small>${l}</small></figcaption></figure>`
    : null;
function Carnet({ d, set, u }) {
  const vide = { nom: "", commune: "Cocody", rep: "", gps: "", photo: "" },
    [a, sa] = useState(vide),
    [msg, sm] = useState("");
  const gps = () =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          (p) =>
            sa((x) => ({
              ...x,
              gps: p.coords.latitude.toFixed(5) + "," + p.coords.longitude.toFixed(5),
            })),
          () => sm("Position non disponible ici."),
        )
      : sm("Position non disponible ici.");
  const champ = (k, l) =>
    html`<label>${l}<input value=${a[k]} onChange=${(e) => sa({ ...a, [k]: e.target.value })}/></label>`;
  return html`<details><summary>Mon carnet d’adresses</summary><div class="c">${champ("nom", "Nom (ex. Maison de maman)")}
 <label>Commune<select value=${a.commune} onChange=${(e) => sa({ ...a, commune: e.target.value })}>${["Cocody", "Plateau", "Marcory"].map((x) => html`<option key=${x}>${x}</option>`)}</select></label>${champ("rep", "Repère")}${champ("gps", "Position GPS")}
 <p><button onClick=${gps}>Utiliser ma position</button></p><${Image_} l="Photo du portail" ok=${(v) => sa((x) => ({ ...x, photo: v }))}/><${Vignette} src=${a.photo} l="Portail"/>
 ${msg && html`<p class="err">${msg}</p>`}<p><button class="p" onClick=${() => {
   if (!a.nom.trim() || !a.rep.trim()) return sm("Indiquez un nom et un repère.");
   set({ ...d, adresses: [...(d.adresses || []), { ...a, id: Date.now(), par: u.tel }] });
   sa(vide);
   sm("");
   notify("Adresse enregistrée");
 }}>Enregistrer l’adresse</button></p></div></details>`;
}
function Encaissements({ o, maj }) {
  const l = o.livraisons.filter((x) => x.du > 0),
    dus = l.filter((x) => x.etat === 2 && !x.reverse);
  return html`<div>${stats([
    ["À vous reverser", F(dus.reduce((t, x) => t + x.du, 0))],
    ["Déjà reversé", F(l.filter((x) => x.reverse).reduce((t, x) => t + x.du, 0))],
    ["Pas encore encaissé", F(l.filter((x) => x.etat < 2).reduce((t, x) => t + x.du, 0))],
  ])}
 ${table(
   ["Client", "Montant", "Situation"],
   l.map(
     (x) =>
       html`<tr key=${x.id}><td>${x.client}</td><td>${F(x.du)}</td><td>${
         x.reverse
           ? "Reversé le " + x.reverse
           : x.etat < 2
             ? "À encaisser"
             : html`<button onClick=${() => {
                 maj({
                   livraisons: o.livraisons.map((y) =>
                     y.id === x.id ? { ...y, reverse: new Date().toLocaleDateString("fr-FR") } : y,
                   ),
                 });
                 notify("Encaissement reversé : " + F(x.du));
               }}>Marquer reversé</button>`
       }</td></tr>`,
   ),
   "Aucun montant à encaisser.",
 )}</div>`;
}
const APP = (() => {
  const TYPES = {
    colis: ["Livraison de colis", 1500],
    achats: ["Courses et achats", 3000],
    demarche: ["Démarche ou file d’attente", 5000],
  };
  const ZONES = ["Cocody", "Plateau", "Marcory"];
  const SOUS = {
    colis: ["Paquets", "Documents", "Cadeaux"],
    achats: ["Marché", "Supermarché", "Pharmacie", "Boulangerie"],
    demarche: ["Dépôt de documents", "Retrait de documents", "File d’attente"],
  };
  const Filtre = ({ v, set, courses }) =>
    html`<div class="g">${[["", "Toutes"], ...Object.entries(TYPES).map(([k, t]) => [k, t[0]])].map(([k, t]) => html`<button key=${k} class=${v === k ? "p" : ""} aria-pressed=${v === k} onClick=${() => set(k)}>${t} (${courses.filter((c) => !k || c.type === k).length})</button>`)}</div>`;
  const ETATS = ["En attente", "Acceptée", "En route", "Livrée"];
  const PAY = ["Orange Money", "MTN MoMo", "Moov Money", "Wave", "Carte bancaire", "Espèces"];
  const F = (n) => Math.round(n).toLocaleString("fr-FR") + " FCFA";
  const prix = (t, a, b) => TYPES[t][1] + (t === "colis" && a !== b ? 500 : 0);
  const INIT = { courses: [], solde: 5000, valide: true, taux: 20 };
  const KEY = "coursier-mvp";
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || INIT;
    } catch (e) {
      return INIT;
    }
  };

  function Barre({ e }) {
    return html`<div class="bar" aria-label=${ETATS[e] || "Annulée"}>${ETATS.map((x, i) => html`<i key=${x} class=${i <= e ? "on" : ""}></i>`)}</div>`;
  }
  function Fiche({ c, children }) {
    return html`<div class="c">
 <div class="r"><strong>${TYPES[c.type][0]}${c.sous ? " : " + c.sous : ""}</strong><span>${c.etat < 0 ? "Annulée" : ETATS[c.etat]}</span></div>
 <div>De ${c.de} (${c.repDe}) à ${c.a} (${c.repA})</div>
 <small>${c.desc} / Tél. ${c.tel}</small>${(c.date || c.mensuel) && html`<div>${c.date ? "Prévue le " + c.date.split("-").reverse().join("/") : ""}${c.mensuel ? " (chaque mois)" : ""}</div>`}${c.gps && html`<div><small>GPS : ${c.gps}</small></div>`}
 <div><${Vignette} src=${c.portail} l="Portail"/><${Vignette} src=${c.preuve} l="Colis"/><${Vignette} src=${c.ticket} l="Ticket de caisse"/></div>
 <a href=${wa("Le Coursier, course " + c.de + " → " + c.a + " : " + (c.etat < 0 ? "annulée" : ETATS[c.etat]))} target="_blank" rel="noopener">Partager le suivi sur WhatsApp</a>
 <${Barre} e=${c.etat}/>${c.cnom && html`<small>Coursier : ${c.cnom}</small>`}
 <div class="r"><b class="px">${F(c.prix)}</b><small>${c.pay}${c.budget ? ", achats : " + F(c.budget) : ""}</small></div>${children}</div>`;
  }

  function Client({ d, set, u: moi }) {
    const [f, sf] = useState({
      type: "colis",
      de: "Cocody",
      a: "Plateau",
      repDe: "",
      repA: "",
      desc: "",
      tel: "",
      budget: "",
      pay: "Wave",
      date: "",
      mensuel: false,
      gps: "",
      portail: "",
    });
    const [err, se] = useState(""),
      [cat, scat] = useState("");
    const u = (k) => (e) => sf({ ...f, [k]: e.target.value });
    const achats = f.type === "achats",
      p = prix(f.type, f.de, f.a);
    const champ = (k, l, x = {}) =>
      html`<label>${l}<input value=${f[k]} onChange=${u(k)} ...${x}/></label>`;
    const liste = (k, l, o) =>
      html`<label>${l}<select value=${f[k]} onChange=${u(k)}>${o.map(([v, t]) => html`<option key=${v} value=${v}>${t}</option>`)}</select></label>`;
    const go = () => {
      if (!f.repDe.trim() || !f.repA.trim() || !f.desc.trim() || !f.tel.trim())
        return se("Remplissez les repères, la description et le téléphone.");
      if (achats && !(+f.budget > 0)) return se("Indiquez le budget des achats.");
      if (achats && f.pay === "Espèces")
        return se("Les achats se paient à la commande : choisissez un autre moyen.");
      se("");
      set({
        ...d,
        courses: [
          {
            ...f,
            sous: SOUS[f.type].includes(f.sous) ? f.sous : SOUS[f.type][0],
            id: Date.now(),
            prix: p,
            budget: achats ? +f.budget : 0,
            etat: 0,
            code: String(1000 + Math.floor(Math.random() * 9000)),
          },
          ...d.courses,
        ],
      });
      sf({
        ...f,
        repDe: "",
        repA: "",
        desc: "",
        budget: "",
        date: "",
        mensuel: false,
        gps: "",
        portail: "",
      });
    };
    const z = ZONES.map((x) => [x, x]);
    return html`<div><h2>Commander une course</h2><div class="c">
 ${liste(
   "type",
   "Catégorie",
   Object.entries(TYPES).map(([k, v]) => [k, v[0]]),
 )}
 ${liste(
   "sous",
   "Sous-catégorie",
   SOUS[f.type].map((x) => [x, x]),
 )}
 ${liste("de", "Commune de retrait", z)}${champ("repDe", "Repère de retrait", { placeholder: "Ex. pharmacie, carrefour, immeuble" })}
 ${liste("a", "Commune de livraison", z)}${champ("repA", "Repère de livraison")}
 ${champ("desc", "Que faut-il faire ?")}${champ("tel", "Téléphone à appeler", { type: "tel" })}
 ${achats && champ("budget", "Budget des achats (FCFA)", { type: "number", min: 0 })}
 ${liste(
   "pay",
   "Paiement",
   PAY.map((x) => [x, x]),
 )}
 <p>Prix de la course : <b class="px">${F(p)}</b>${achats && +f.budget > 0 ? html`<br/><small>Total avec achats : ${F(p + +f.budget)}</small>` : ""}</p>
 ${err && html`<p class="err" role="alert">${err}</p>`}
 <label>Date prévue (facultatif)<input type="date" value=${f.date} onChange=${u("date")}/></label>
 <label><input type="checkbox" style=${{ width: "auto" }} checked=${f.mensuel} onChange=${(e) => sf({ ...f, mensuel: e.target.checked })}/> Répéter chaque mois</label>
 ${
   (d.adresses || []).some((a) => a.par === moi.tel) &&
   html`<label>Livrer à une adresse enregistrée<select value="" onChange=${(e) => {
     const a = d.adresses.find((x) => x.id === +e.target.value);
     a && sf({ ...f, a: a.commune, repA: a.rep, gps: a.gps, portail: a.photo });
   }}><option value="">Choisir</option>${d.adresses.filter((a) => a.par === moi.tel).map((a) => html`<option key=${a.id} value=${a.id}>${a.nom}</option>`)}</select></label>`
 }
 <p><button class="p" onClick=${go}>Commander la course</button> <a href=${wa("Bonjour Le Coursier, je voudrais commander une course. De : … Vers : … Détails : …")} target="_blank" rel="noopener">Commander par WhatsApp</a></p></div>
 <${Carnet} d=${d} set=${set} u=${moi}/>
 <h2>Mes courses</h2>${d.courses.length === 0 && html`<p class="m">Aucune course. Passez votre première commande ci-dessus.</p>`}
 <${Filtre} v=${cat} set=${scat} courses=${d.courses}/>
 ${d.courses
   .filter((c) => !cat || c.type === cat)
   .map(
     (c) => html`<${Fiche} key=${c.id} c=${c}>
  ${c.etat >= 0 && c.etat < 3 && html`<p>Code à donner à la réception : <b>${c.code}</b></p>`}
  ${c.etat === 0 && html`<button onClick=${() => set({ ...d, courses: d.courses.map((x) => (x.id === c.id ? { ...x, etat: -1 } : x)) })}>Annuler la course</button>`}
  ${c.etat === 3 && html`<div style=${{ maxWidth: 220 }}><${Photo} i=${1}/></div>`}
  ${c.etat === 3 && html`<div>Votre note : ${[1, 2, 3, 4, 5].map((n) => html`<button key=${n} aria-label=${n + " sur 5"} onClick=${() => set({ ...d, courses: d.courses.map((x) => (x.id === c.id ? { ...x, note: n } : x)) })}>${n <= (c.note || 0) ? "★" : "☆"}</button>`)}</div>`}
 <//>`,
   )}</div>`;
  }

  function Coursier({ d, set, u }) {
    const moi = (c) => u.role !== "coursier" || c.cid === u.tel;
    const [dispo, sd] = useState(true),
      [code, sc] = useState(""),
      [err, se] = useState(""),
      [cat, scat] = useState("");
    const solde = (d.soldes || {})[u.tel] || 0,
      avec = (v) => ({ soldes: { ...d.soldes, [u.tel]: v } });
    const maj = (id, o, extra = {}) =>
      set({
        ...d,
        ...extra,
        courses: [
          ...(extra.plus || []),
          ...d.courses.map((c) => (c.id === id ? { ...c, ...o } : c)),
        ],
      });
    const active = d.courses.find((c) => (c.etat === 1 || c.etat === 2) && moi(c));
    const livrer = (c) => {
      if (code.replace(/\D/g, "") !== String(c.code))
        return se("Code incorrect. Demandez le code au client.");
      const com = (c.prix * d.taux) / 100;
      const d0 = new Date((c.date || new Date().toISOString().slice(0, 10)) + "T12:00");
      d0.setMonth(d0.getMonth() + 1);
      maj(
        c.id,
        { etat: 3, com, fin: Date.now() },
        {
          plus: c.mensuel
            ? [
                {
                  ...c,
                  id: Date.now() + 1,
                  etat: 0,
                  date: d0.toISOString().slice(0, 10),
                  cid: "",
                  cnom: "",
                  note: 0,
                  preuve: "",
                  ticket: "",
                  pris: 0,
                  abandons: [],
                  code: String(1000 + Math.floor(Math.random() * 9000)),
                },
              ]
            : [],
          soldes: {
            ...d.soldes,
            [c.cid || u.tel]:
              ((d.soldes || {})[c.cid || u.tel] || 0) + (c.pay === "Espèces" ? -com : c.prix - com),
          },
          rapports: [
            {
              id: c.id,
              date: new Date().toLocaleString("fr-FR"),
              titre: TYPES[c.type][0],
              trajet: c.de + " → " + c.a,
              pay: c.pay,
              total: c.prix + (c.budget || 0),
              com,
              part: c.prix - com,
              lu: false,
            },
            ...(d.rapports || []),
          ],
        },
      );
      sc("");
      se("");
    };
    return html`<div><h2>Mon portefeuille</h2><div class="c r"><b class="px">${F(solde)}</b>
 <button disabled=${solde <= 0} onClick=${() => set({ ...d, ...avec(0) })}>Retirer (simulation)</button></div>
 ${
   !d.valide
     ? html`<p class="err">Compte suspendu. L’administrateur doit le réactiver.</p>`
     : html`<div>
 <label><input type="checkbox" style=${{ width: "auto" }} checked=${dispo} onChange=${() => sd(!dispo)}/> Je suis disponible</label>
 ${
   active
     ? html`<div><h2>Course en cours</h2><${Fiche} c=${active}>
  <${Image_} l="Photo du colis (preuve)" ok=${(v) => maj(active.id, { preuve: v })}/>${active.type === "achats" && html`<${Image_} l="Photo du ticket de caisse" ok=${(v) => maj(active.id, { ticket: v })}/>`}
  <p><button onClick=${() => maj(active.id, { etat: 0, cid: "", cnom: "", abandons: [...(active.abandons || []), u.tel] })}>Abandonner la course (−10 points)</button></p>
  ${
    active.etat === 1
      ? html`<button class="p" onClick=${() => maj(active.id, { etat: 2 })}>Démarrer le trajet</button>`
      : html`<label>Code du client<input inputMode="numeric" autoComplete="off" value=${code} onChange=${(e) => sc(e.target.value)} onKeyDown=${(e) => e.key === "Enter" && livrer(active)}/></label>
  <p class="m">Démonstration : le code de cette course est <strong>${active.code}</strong>. En service réel, seul le client le verra.</p>
  ${err && html`<p class="err" role="alert">${err}</p>`}<button class="p" onClick=${() => livrer(active)}>Confirmer la livraison</button>`
  }<//></div>`
     : html`<div><h2>Demandes</h2>${
         !dispo
           ? html`<p class="m">Activez votre disponibilité pour voir les demandes.</p>`
           : html`<div><${Filtre} v=${cat} set=${scat} courses=${d.courses.filter((c) => c.etat === 0)}/>${d.courses
               .filter((c) => c.etat === 0 && (!cat || c.type === cat))
               .map(
                 (c) => html`<${Fiche} key=${c.id} c=${c}>
   ${solde < 0 ? html`<p class="err">Solde négatif : rechargez avant d’accepter.</p>` : html`<button class="p" onClick=${() => maj(c.id, { etat: 1, cid: u.tel, cnom: u.nom, pris: Date.now() })}>Accepter la course</button>`}<//>`,
               )}</div>`
       }
  ${dispo && !d.courses.some((c) => c.etat === 0) && html`<p class="m">Aucune demande. Créez-en une dans l’espace client.</p>`}</div>`
 }
 ${solde < 0 && html`<button onClick=${() => set({ ...d, ...avec(solde + 5000) })}>Recharger 5 000 FCFA (simulation)</button>`}</div>`
 }</div>`;
  }

  function Admin({ d, set }) {
    const ok = d.courses.filter((c) => c.etat === 3);
    const s = [
      ["Courses créées", d.courses.length],
      ["Livrées", ok.length],
      ["Montant des courses livrées", F(ok.reduce((t, c) => t + c.prix, 0))],
      ["Commissions", F(ok.reduce((t, c) => t + c.com, 0))],
    ];
    return html`<div><h2>Rapports reçus (${(d.rapports || []).filter((r) => !r.lu).length} non lus)</h2>
 ${!(d.rapports || []).length && html`<p class="m">Aucun rapport. Il arrive dès qu’une course est validée et payée.</p>`}
 ${(d.rapports || []).map(
   (
     r,
   ) => html`<div class="c" key=${r.id}><div class="r"><strong>${r.titre}, ${r.trajet}</strong><span>${r.lu ? "Lu" : "Nouveau"}</span></div>
 <div>Validée et payée le ${r.date} (${r.pay})</div><div>Total payé : ${F(r.total)}. Commission : ${F(r.com)}. Part du coursier : ${F(r.part)}.</div>
 ${!r.lu && html`<button onClick=${() => set({ ...d, rapports: d.rapports.map((x) => (x.id === r.id ? { ...x, lu: true } : x)) })}>Marquer comme lu</button>`}</div>`,
 )}
 <h2>Activité</h2>${s.map(([l, v]) => html`<div class="c r" key=${l}><span>${l}</span><b class="px">${v}</b></div>`)}
 <h2>Par catégorie</h2>${Object.entries(TYPES).map(([k, t]) => {
   const l = d.courses.filter((c) => c.type === k),
     v = l.filter((c) => c.etat === 3);
   return html`<div class="c r" key=${k}><span>${t[0]}<br/><small>${l.length} créée(s), ${v.length} livrée(s)</small></span><b class="px">${F(v.reduce((a, c) => a + c.prix, 0))}</b></div>`;
 })}
 <h2>Réglages</h2><div class="c"><label>Commission (%)<input type="number" min="0" max="50" value=${d.taux} onChange=${(e) => set({ ...d, taux: Math.min(50, Math.max(0, +e.target.value)) })}/></label>
 <div class="r" style=${{ marginTop: 12 }}><span>Coursier de démonstration : ${d.valide ? "actif" : "suspendu"}</span><button onClick=${() => set({ ...d, valide: !d.valide })}>${d.valide ? "Suspendre" : "Réactiver"}</button></div></div>
 <button onClick=${() => set(INIT)}>Réinitialiser la démonstration</button></div>`;
  }

  const vue = (V) =>
    function (props) {
      const [d, set] = useState(load);
      useSuivi(d, diffCourses);
      useSync(KEY, set);
      useEffect(() => {
        try {
          localStorage.setItem(KEY, JSON.stringify(d));
        } catch (e) {}
      }, [d]);
      return html`<div class="mvp"><${V} ...${props} d=${d} set=${set}/></div>`;
    };
  const PERIODES = {
    jour: ["Par jour", { day: "2-digit", month: "long", year: "numeric" }],
    mois: ["Par mois", { month: "long", year: "numeric" }],
    an: ["Par année", { year: "numeric" }],
  };
  function Analyse({ d }) {
    const [p, sp] = useState("jour"),
      g = {};
    const ligne = (t) => {
      const k = new Date(t).toLocaleDateString("fr-FR", PERIODES[p][1]);
      return g[k] || (g[k] = { t, cree: 0, liv: 0, ca: 0, com: 0 });
    };
    d.courses.forEach((c) => {
      ligne(c.id).cree++;
      if (c.etat === 3) {
        const x = ligne(c.fin || c.id);
        x.liv++;
        x.ca += c.prix;
        x.com += c.com;
      }
    });
    const l = Object.entries(g).sort((a, b) => b[1].t - a[1].t),
      max = Math.max(1, ...l.map((x) => x[1].ca));
    return html`<div><div class="g">${Object.entries(PERIODES).map(([k, v]) => html`<button key=${k} class=${p === k ? "p" : ""} aria-pressed=${p === k} onClick=${() => sp(k)}>${v[0]}</button>`)}</div>
 ${!l.length && html`<p class="m">Aucune course à analyser. Les chiffres apparaissent dès la première commande.</p>`}
 ${l.map(
   ([
     k,
     x,
   ]) => html`<div class="c" key=${k}><div class="r"><strong>${k}</strong><b class="px">${F(x.ca)}</b></div>
 <div style=${{ height: 10, borderRadius: 5, background: "#f77f00", width: (100 * x.ca) / max + "%", margin: "8px 0" }}></div>
 <div>${x.cree} créée(s), ${x.liv} livrée(s). Commission : ${F(x.com)}. Panier moyen : ${F(x.liv ? x.ca / x.liv : 0)}.</div></div>`,
 )}</div>`;
  }
  function EnCours({ d, set, cp }) {
    const [choix, sc] = useState({});
    const points = (t) =>
      d.courses.reduce(
        (a, c) =>
          a +
          (c.cid === t && c.etat === 3
            ? 10 + 2 * (c.note || 0) + (c.pris && c.fin - c.pris <= 3600000 ? 5 : 0)
            : 0) -
          10 * (c.abandons || []).filter((x) => x === t).length,
        0,
      );
    const occupe = (t) =>
      d.courses.filter((c) => c.cid === t && (c.etat === 1 || c.etat === 2)).length;
    const equipe = cp.liste
      .filter((x) => x.role === "coursier" && x.actif)
      .map((x) => ({ ...x, pts: points(x.tel), n: occupe(x.tel) }))
      .sort((a, b) => b.pts - a.pts || a.n - b.n);
    const mieux = equipe.find((x) => !x.n) || equipe[0];
    const maj = (id, v) =>
      set({ ...d, courses: d.courses.map((c) => (c.id === id ? { ...c, ...v } : c)) });
    const donner = (c, tel) => {
      const x = equipe.find((y) => y.tel === tel);
      if (x) maj(c.id, { etat: 1, cid: x.tel, cnom: x.nom, pris: Date.now() });
    };
    const l = d.courses.filter((c) => c.etat >= 0 && c.etat < 3);
    return html`<div><p class="m">Points : 10 par livraison, 2 par étoile, 5 si livrée en moins d’une heure, −10 par abandon.</p>
 <h2>Classement des coursiers</h2>${!equipe.length && html`<p class="err">Aucun coursier inscrit. Créez un compte avec le profil Coursier.</p>`}
 ${equipe.map((x, i) => html`<div class="c r" key=${x.tel}><span>${i + 1}. ${x.nom}</span><span>${x.pts} points, ${x.n} en cours<br/><small>Portefeuille : ${F((d.soldes || {})[x.tel] || 0)}</small></span></div>`)}
 <h2>Commandes (${l.length})</h2>${!l.length && html`<p class="m">Aucune commande en cours.</p>`}
 ${l.map(
   (c) =>
     html`<${Fiche} key=${c.id} c=${c}>${
       equipe.length > 0 &&
       html`<div>
  <label>Coursier à qui attribuer<select value=${choix[c.id] || c.cid || mieux.tel} onChange=${(e) => sc({ ...choix, [c.id]: e.target.value })}>${equipe.map((x) => html`<option key=${x.tel} value=${x.tel}>${x.nom} (${x.pts} pts, ${x.n} en cours)</option>`)}</select></label>
  <p><button class="p" onClick=${() => donner(c, choix[c.id] || c.cid || mieux.tel)}>${c.cid ? "Réattribuer" : "Attribuer"}</button> <button onClick=${() => maj(c.id, { etat: -1 })}>Annuler la commande</button></p></div>`
     }<//>`,
 )}</div>`;
  }
  return {
    ec: vue(EnCours),
    ana: vue(Analyse),
    cmd: vue(Client),
    crs: vue(Coursier),
    adm: vue(Admin),
  };
})();
const ECRANS = [
  [
    "Tableau de bord",
    "Suivez l’activité du mois et le travail de chaque coursier.",
    [
      ["Livraisons ce mois", "24"],
      ["En cours", "3"],
      ["Livrées", "21"],
      ["Frais de livraison", "42 000 FCFA"],
    ],
  ],
  [
    "Livraisons",
    "Saisissez une commande et filtrez par statut.",
    [
      ["Client A, Cocody", "1 500 FCFA"],
      ["Client B, Plateau", "2 000 FCFA"],
      ["Client C, Marcory", "2 000 FCFA"],
    ],
  ],
  [
    "Affectation et suivi",
    "Confiez chaque livraison à un coursier, puis marquez-la livrée.",
    [
      ["Client A", "À affecter"],
      ["Client B", "En route"],
      ["Client C", "Livrée"],
    ],
  ],
  [
    "Coursiers",
    "Ajoutez votre équipe et voyez qui est occupé.",
    [
      ["Coursier 1", "1 en cours"],
      ["Coursier 2", "2 en cours"],
      ["Coursier 3", "Libre"],
    ],
  ],
  [
    "Abonnement",
    "Choisissez l’offre adaptée à votre volume.",
    [
      ["Découverte", "Gratuit"],
      ["Pro", "15 000 FCFA"],
      ["Business", "45 000 FCFA"],
    ],
  ],
  [
    "Administration éditeur",
    "Gérez les entreprises clientes et votre revenu mensuel.",
    [
      ["Entreprises", "3"],
      ["Revenu mensuel", "60 000 FCFA"],
      ["Entreprise X", "Active"],
    ],
  ],
];
function Moto() {
  return html`<svg viewBox="0 0 420 300" role="img" aria-label="Coursier à moto devant la lagune et les immeubles" style=${{ width: "100%", maxWidth: 460 }}>
<circle cx="330" cy="70" r="42" fill="#f77f00"/>
<path fill="#ffd8a8" d="M20 210V130h45v80M75 210V80h40v130M125 210V150h50v60M285 210V120h38v90M333 210V160h55v50"/>
<path fill="#dbe6ff" d="M0 210h420v30H0z"/><path fill="#14213d" d="M0 240h420v60H0z"/>
<path stroke="#f77f00" stroke-width="4" stroke-dasharray="18 14" d="M0 280h420"/>
<g stroke="#14213d" stroke-width="10" fill="#fff"><circle cx="150" cy="238" r="30"/><circle cx="290" cy="238" r="30"/></g>
<path fill="#f77f00" d="M135 215h70l25 18h40l-10-48h22l22 50-18 8-8-20-20 30H185z"/>
<rect x="112" y="150" width="62" height="56" rx="8" fill="#f77f00"/><path stroke="#fff" stroke-width="6" d="M112 172h62"/>
<path fill="none" stroke="#1d4ed8" stroke-width="22" stroke-linecap="round" d="M195 205l20-55 45 30M195 205l48 2 10 30"/><circle cx="224" cy="122" r="22" fill="#f77f00"/></svg>`;
}
const ICO = {
  panier: "M4 8h16l-2 11H6zM9 8l3-5 3 5",
  colis: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  doc: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
  shop: "M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5",
};
const Ico = ({ n }) =>
  html`<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="var(--txt)" stroke-width="1.6" aria-hidden="true"><path d=${ICO[n]}/></svg>`;
const DESSINS = {
  ok: [
    "#eaf0ff",
    '<path d="M128 20h50v92h-50z" fill="#f77f00"/><circle cx="138" cy="66" r="3" fill="#fff"/><circle cx="48" cy="36" r="13" fill="#8d5524"/><path d="M34 112V66q14-20 28 0v46z" fill="#1d4ed8"/><path d="M58 72h24" stroke="#8d5524" stroke-width="8" stroke-linecap="round"/><path d="M76 56h34v32H76z" fill="#ffb155"/><path d="M93 56v32" stroke="#fff" stroke-width="5"/><circle cx="110" cy="32" r="22" fill="#1d4ed8" stroke="#fff" stroke-width="4"/><path d="M99 32l8 8 14-15" fill="none" stroke="#fff" stroke-width="6"/><path d="M10 112h180" stroke="#1c1c22" stroke-width="3"/>',
  ],
  panier: [
    "#fff1e0",
    '<circle cx="75" cy="52" r="17" fill="#e5484d"/><circle cx="108" cy="46" r="20" fill="#f77f00"/><path d="M126 62l14-40 10 6-8 36z" fill="#e8b04b"/><path d="M50 60h100l-14 48H64z" fill="#1d4ed8"/><path d="M68 72v24M88 72v24M112 72v24M132 72v24" stroke="#fff" stroke-width="5"/>',
  ],
  colis: [
    "#eaf0ff",
    '<path d="M55 45l45-20 45 20-45 20z" fill="#ffb155"/><path d="M55 45l45 20v45l-45-20z" fill="#f77f00"/><path d="M145 45l-45 20v45l45-20z" fill="#d96d00"/><path d="M76 36l45 20v18" fill="none" stroke="#fff" stroke-width="8"/><path d="M12 60h30M22 76h20" stroke="#1d4ed8" stroke-width="6"/>',
  ],
  doc: [
    "#fff1e0",
    '<rect x="62" y="14" width="68" height="92" rx="6" fill="#fff" stroke="#1d4ed8" stroke-width="4"/><path d="M76 36h40M76 52h40M76 68h24" stroke="#1c1c22" stroke-width="5"/><circle cx="128" cy="88" r="22" fill="#f77f00"/><path d="M117 88l8 8 14-16" fill="none" stroke="#fff" stroke-width="6"/>',
  ],
  shop: [
    "#eaf0ff",
    '<path d="M45 48h110v62H45z" fill="#fff" stroke="#1c1c22" stroke-width="3"/><path d="M38 48l12-28h100l12 28z" fill="#f77f00"/><path d="M70 20l-6 28M100 20v28M130 20l6 28" stroke="#fff" stroke-width="7"/><path d="M62 70h30v40H62z" fill="#1d4ed8"/><path d="M106 66h34v24h-34z" fill="#ffd8a8"/>',
  ],
};
const Dessin = ({ n, l }) =>
  html`<svg viewBox="0 0 200 120" role="img" aria-label=${l} style=${{ width: "100%", borderRadius: 10, background: DESSINS[n][0] }} dangerouslySetInnerHTML=${{ __html: DESSINS[n][1] }}/>`;
const SERVICES = [
  ["panier", "Courses"],
  ["colis", "Colis"],
  ["doc", "Démarches"],
  ["shop", "Commerçants"],
];
function Mini() {
  return html`<div class="mini"><div class="mn"><b>Le Coursier</b><span>Commander</span></div><h4>Vos courses, on s’en occupe.</h4><${Photo} i=${0} seule=${true}/><div class="mg">${SERVICES.map(([n, l]) => html`<div key=${n}><${Dessin} n=${n} l=${l}/>${l}</div>`)}</div></div>`;
}
function Maquettes() {
  return html`<div class="dev">
 <div class="pc"><div class="ec"><div class="vue"><${Mini}/></div></div><i></i></div>
 <div class="tel ec"><${Mini}/></div>
 <div class="tel ec accueil" role="img" aria-label="Icône Le Coursier sur l’écran d’un téléphone"><div class="ap"><em>LC</em>Le Coursier</div></div></div>`;
}
const Photo = ({ i, seule }) =>
  html`<figure class="ph"><img src=${PHOTOS[i][0]} alt=${PHOTOS[i][1]}/>${!seule && html`<figcaption><b>Le Coursier</b><span>${PHOTOS[i][1]}</span></figcaption>`}</figure>`;
function Mouvement() {
  const lire = () => {
    try {
      return JSON.parse(localStorage.getItem("coursier-mvp"));
    } catch (e) {
      return null;
    }
  };
  const [d, set] = useState(lire);
  useSync("coursier-mvp", set);
  const c = (d && d.courses) || [],
    trajet = "M60 110C180 10 260 170 360 90S520 40 580 90";
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const barres = [
      ["Colis", "colis"],
      ["Achats", "achats"],
      ["Démarches", "demarche"],
    ].map(([n, k]) => [n, c.filter((x) => x.type === k).length]),
    max = Math.max(1, ...barres.map((b) => b[1]));
  return html`<section class="f"><h2>Le mouvement d’une course</h2>
 <svg viewBox="0 0 640 190" role="img" aria-label="Trajet d’une course, du client à la livraison" style=${{ width: "100%" }}>
 <path class="route" d=${trajet} fill="none" stroke="#f77f00" stroke-width="5" stroke-dasharray="12 10"/>
 ${[
   [60, 110, "Commande"],
   [360, 90, "Coursier en route"],
   [580, 90, "Livraison"],
 ].map(
   ([x, y, t]) =>
     html`<g key=${t}><circle cx=${x} cy=${y} r="13" fill="#fff" stroke="#1d4ed8" stroke-width="6"/><text x=${x} y=${y + 40} text-anchor="middle" font-size="15" fill="currentColor">${t}</text></g>`,
 )}
 ${!calme && [0, 3].map((t) => html`<g key=${t}><circle r="11" fill="#1d4ed8"/><circle r="4" fill="#fff"/><animateMotion dur="6s" begin=${t + "s"} repeatCount="indefinite" path=${trajet}/></g>`)}</svg>
 <h3>Courses enregistrées dans cette démonstration</h3>
 ${barres.map(([n, v]) => html`<div class="jauge" key=${n}><span>${n}</span><div><i style=${{ width: (100 * v) / max + "%" }}></i></div><b>${v}</b></div>`)}</section>
 <section class="f"><h2>Une entreprise technologique à Abidjan</h2><div class="g">${[
   ["Notre mission", "Faire gagner du temps aux familles et aux commerces."],
   ["Notre vision", "Devenir le réflexe des courses en ville."],
   ["Nos valeurs", "Confiance, transparence, respect des coursiers."],
   ["Notre technologie", "Commande en ligne, suivi des étapes, tableau de bord et analyse."],
 ].map(([t, x]) => html`<div class="c" key=${t}><h3>${t}</h3><p>${x}</p></div>`)}</div>
 <h3>Feuille de route</h3><ol class="etapes">${[
   ["Pilote", "Cocody, Plateau et Marcory."],
   ["Extension", "Les autres communes d’Abidjan."],
   ["Croissance", "D’autres villes de Côte d’Ivoire."],
 ].map(([t, x]) => html`<li key=${t}><strong>${t}</strong><br/>${x}</li>`)}</ol></section>`;
}
function Site({ v, aller }) {
  const voir = (id) => document.getElementById(id).scrollIntoView({ behavior: "smooth" });
  const cartes = (l) =>
    html`<div class="g">${l.map(([t, d, i]) => html`<div class="c" key=${t}>${i && html`<${Dessin} n=${i} l=${t}/>`}<h3>${t}</h3><p>${d}</p></div>`)}</div>`;
  const sec = (id, titre, corps) =>
    html`<section class="f" id=${id}><h2>${titre}</h2>${corps}</section>`;
  const lignes = (r) =>
    r.map(([a, b]) => html`<div class="li" key=${a}><span>${a}</span><b>${b}</b></div>`);
  const S = {
    comment: sec(
      "comment",
      "Comment ça marche",
      html`<ol class="etapes">${[
        [
          "Décrivez votre course.",
          "Indiquez ce que vous voulez acheter, livrer ou récupérer, et les adresses.",
        ],
        [
          "Un coursier accepte.",
          "Le coursier le plus proche prend votre demande, et vous voyez son profil et sa note.",
        ],
        ["Suivez en direct.", "Suivez-le sur la carte et échangez avec lui par chat."],
        [
          "Recevez et payez.",
          "Confirmez la réception, payez par Mobile Money, carte ou espèces, puis notez le service.",
        ],
      ].map(([t, d]) => html`<li key=${t}><strong>${t}</strong><br/>${d}</li>`)}</ol>`,
    ),
    action: sec(
      "action",
      "Le Coursier en action",
      html`<div class="photos">${[1, 2, 3].map((i) => html`<${Photo} key=${i} i=${i}/>`)}</div>`,
    ),
    services: sec(
      "services",
      "Nos services",
      cartes([
        ["Courses et achats", "Marché, supermarché, pharmacie, boulangerie.", "panier"],
        ["Livraison de colis", "Documents, cadeaux, paquets, partout dans Abidjan.", "colis"],
        ["Démarches", "Dépôt et retrait de documents, files d’attente à votre place.", "doc"],
        [
          "Pour les commerçants",
          "Une solution simple pour les boutiques et restaurants sans livreurs.",
          "shop",
        ],
      ]),
    ),
    pourquoi: sec(
      "pourquoi",
      "Pourquoi Le Coursier ?",
      cartes([
        [
          "Confiance",
          "Chaque coursier est vérifié : pièce d’identité, photo, validation manuelle.",
        ],
        ["Prix clair", "Vous voyez le tarif avant de valider, sans surprise."],
        ["Rapidité", "Les demandes sont envoyées aux coursiers proches de vous."],
        ["Paiement flexible", "Orange Money, MTN MoMo, Moov Money, Wave, carte ou espèces."],
        ["Sécurité", "Preuve de livraison par photo ou code de confirmation."],
      ]),
    ),
    tarifs: sec(
      "tarifs",
      "Tarifs",
      html`<p>Un tarif de base, plus un prix selon la distance. Le prix exact s’affiche avant la validation. Un petit supplément peut s’appliquer pour l’attente ou la nuit.</p>`,
    ),
    coursier: sec(
      "coursier",
      "Devenez coursier",
      html`<div class="bloc"><h3>Gagnez de l’argent, à votre rythme.</h3><p>Vous avez une moto, un vélo ou un scooter ? Choisissez vos horaires et retirez vos gains directement sur votre Mobile Money.</p><p>✓ Inscription gratuite ✓ Gains transparents ✓ Retrait rapide ✓ Bonus de lancement</p><button class="p" onClick=${() => aller("crs")}>Je m’inscris comme coursier</button></div>`,
    ),
    entreprises: sec(
      "entreprises",
      "Pour les entreprises",
      html`<p>Vous êtes une boutique, un restaurant ou une PME ? Confiez vos livraisons à nos coursiers, avec un suivi simple et une facture mensuelle.</p><button class="p" onClick=${() => voir("pied")}>Demander un devis</button> <button onClick=${() => aller("bord")}>Voir l’espace entreprise</button>`,
    ),
    maquettes: sec(
      "maquettes",
      "Une fois sur vos appareils",
      html`<p>Aperçu du site sur ordinateur et téléphone, et de l’icône après installation.</p><${Maquettes}/>`,
    ),
    ecrans: sec(
      "ecrans",
      "La plateforme en images",
      ECRANS.slice(0, 3).map(
        ([t, d, r]) =>
          html`<div key=${t}><h3>${t}</h3><p>${d}</p><div class="dev"><div class="pc" role="img" aria-label=${t + " sur ordinateur"}><div class="ec"><div class="menu"><i></i><i></i><i></i></div><div class="vue">${lignes(r)}</div></div><i></i></div><div class="tel ec" role="img" aria-label=${t + " sur smartphone"}><div class="top">Le Coursier</div><div class="vue">${lignes(r)}</div></div></div></div>`,
      ),
    ),
    faq: sec(
      "faq",
      "Questions fréquentes",
      [
        [
          "Dans quelles zones êtes-vous disponible ?",
          "Nous démarrons à Abidjan (Cocody, Plateau, Marcory), puis nous nous étendrons.",
        ],
        [
          "Comment les coursiers sont-ils choisis ?",
          "Ils fournissent une pièce d’identité et une photo, puis notre équipe valide leur profil.",
        ],
        [
          "Que se passe-t-il en cas de problème ?",
          "Notre support traite chaque litige, et des remboursements sont possibles selon les cas.",
        ],
        [
          "Puis-je payer à la livraison ?",
          "Oui, le paiement en espèces est disponible, en plus du Mobile Money et de la carte.",
        ],
      ].map(([q, r]) => html`<details key=${q}><summary>${q}</summary><p>${r}</p></details>`),
    ),
  };
  const grille = sec(
    "grille",
    "Nos prix de départ",
    html`<div class="g">${[
      ["Colis dans la même commune", "1 500"],
      ["Colis entre deux communes", "2 000"],
      ["Courses et achats", "3 000"],
      ["Démarches", "5 000"],
    ].map(
      ([t, x]) =>
        html`<div class="c" key=${t}>${t}<b>${x} FCFA</b><small>à partir de, tarif indicatif</small></div>`,
    )}</div>`,
  );
  const tete = (t, d) => html`<div class="titre"><h1>${t}</h1><p>${d}</p></div>`;
  const corps = {
    accueil: html`<div><header class="hero"><div><h1>Vos courses, on s’en occupe.</h1><p>Faites livrer, acheter ou récupérer tout ce dont vous avez besoin à Abidjan, par un coursier vérifié, en quelques minutes.</p>
 <button class="p" onClick=${() => aller("cmd")}>Commander une course</button> <button class="o" onClick=${() => aller("crs")}>Devenir coursier</button></div><${Photo} i=${0} seule=${true}/></header><div class="confiance">${["Coursiers vérifiés", "Paiement Mobile Money", "Suivi en temps réel", "Support 7j/7"].map((x) => html`<span key=${x}>✓ ${x}</span>`)}</div>${S.services}${S.comment}${S.action}${S.pourquoi}<${Mouvement}/></div>`,
    services: html`<div>${tete("Nos services", "Achats, colis et démarches à Abidjan.")}${S.services}${S.action}</div>`,
    tarifs: html`<div>${tete("Tarifs", "Le prix s’affiche avant la validation.")}${S.tarifs}${grille}</div>`,
    devenir: html`<div>${tete("Devenir coursier", "Choisissez vos horaires.")}${S.coursier}</div>`,
    entreprises: html`<div>${tete("Entreprises", "Boutiques, restaurants et PME.")}${S.entreprises}</div>`,
    aide: html`<div>${tete("Aide", "Les réponses aux questions courantes.")}${S.faq}</div>`,
    apercu: html`<div>${tete("Aperçu de la plateforme", "Écrans d’illustration.")}${S.maquettes}${S.ecrans}</div>`,
  };
  return html`<div class="site"><nav class="barre"><strong>Le Coursier</strong>${["accueil", "services", "tarifs", "devenir", "entreprises", "aide"].map((k) => html`<button key=${k} class=${k === v ? "actif" : ""} onClick=${() => aller(k)}>${PAGES[k][0]}</button>`)}<button onClick=${() => aller("compte")}>Mon compte</button><button class="p" onClick=${() => aller("cmd")}>Commander</button></nav>
 ${corps[v]}
 <div class="final"><h2>Prêt à gagner du temps ?</h2><p>Commandez en ligne dès maintenant. L’application mobile arrive bientôt.</p><button class="p" onClick=${() => aller("cmd")}>Commander</button></div>
 <footer id="pied"><div class="cols">
 <div><strong class="marque">Le Coursier</strong><p>Vos courses, on s’en occupe.<br/>Abidjan : Cocody, Plateau, Marcory.</p><button class="p" onClick=${() => aller("cmd")}>Commander une course</button></div>
 ${[
   [
     "Services",
     [
       ["Nos services", "services"],
       ["Tarifs", "tarifs"],
       ["Entreprises", "entreprises"],
     ],
   ],
   [
     "Le Coursier",
     [
       ["Devenir coursier", "devenir"],
       ["Questions fréquentes", "aide"],
       ["Aperçu de la plateforme", "apercu"],
     ],
   ],
 ].map(
   ([t, l]) =>
     html`<div key=${t}><h3>${t}</h3>${l.map(([n, k]) => html`<button key=${k} class="lien" onClick=${() => aller(k)}>${n}</button>`)}</div>`,
 )}
 <div><h3>Contact</h3><p>WhatsApp : [numéro]<br/>E-mail : [adresse]<br/>Facebook, TikTok, Instagram</p></div></div>
 <div class="bas"><span>© 2026 Le Coursier. Abidjan, Côte d’Ivoire.</span><span>CGU et Confidentialité : à rédiger</span></div></footer></div>`;
}
const ROLES = {
  client: "Client",
  coursier: "Coursier",
  entreprise: "Entreprise",
  admin: "Administrateur",
};
const ACCES = {
  client: ["cmd", "compte"],
  coursier: ["crs", "compte"],
  entreprise: ["enc", "bord", "liv", "cou", "abo", "compte"],
  admin: [
    "enc",
    "ec",
    "cmd",
    "crs",
    "bord",
    "liv",
    "cou",
    "abo",
    "adm",
    "ana",
    "editeur",
    "compte",
  ],
};
const lireComptes = () => {
  try {
    return JSON.parse(localStorage.getItem("coursier-comptes")) || { liste: [], session: "" };
  } catch (e) {
    return { liste: [], session: "" };
  }
};
const chiffrer = async (t) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))))
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
function Auth({ cp, scp }) {
  const [mode, sm] = useState(cp.liste.length ? "in" : "up"),
    [f, sf] = useState({ nom: "", tel: "", mdp: "", role: "client" }),
    [err, se] = useState("");
  const champ = (k, l, x = {}) =>
    html`<label>${l}<input value=${f[k]} onChange=${(e) => sf({ ...f, [k]: e.target.value })} ...${x}/></label>`;
  const go = async () => {
    try {
      const tel = f.tel.replace(/\s/g, "");
      if (!/^\+?\d{8,15}$/.test(tel)) return se("Numéro de téléphone invalide.");
      if (f.mdp.length < 6) return se("Le mot de passe doit avoir au moins 6 caractères.");
      const mdp = await chiffrer(tel + ":" + f.mdp),
        u = cp.liste.find((x) => x.tel === tel);
      if (mode === "in") {
        if (!u || u.mdp !== mdp) return se("Téléphone ou mot de passe incorrect.");
        if (!u.actif) return se("Ce compte est désactivé.");
        scp({ ...cp, session: tel });
        notify("Connexion réussie : " + u.nom);
        return;
      }
      if (!f.nom.trim()) return se("Indiquez votre nom.");
      if (u) return se("Ce numéro a déjà un compte. Connectez-vous.");
      scp({
        liste: [
          ...cp.liste,
          { nom: f.nom.trim(), tel, mdp, role: cp.liste.length ? f.role : "admin", actif: true },
        ],
        session: tel,
      });
      notify("Compte créé : " + f.nom.trim());
    } catch (e) {
      se("La connexion sécurisée n’est pas disponible dans ce navigateur.");
    }
  };
  return html`<div class="mvp"><div class="c"><h2>${mode === "in" ? "Se connecter" : "Créer un compte"}</h2>
 <p class="m">Démonstration : n’utilisez pas un vrai mot de passe.${mode === "up" && !cp.liste.length ? " Le premier compte sera l’administrateur." : ""}</p>
 ${mode === "up" && champ("nom", "Nom complet")}${champ("tel", "Téléphone", { type: "tel" })}${champ("mdp", "Mot de passe", { type: "password", onKeyDown: (e) => e.key === "Enter" && go() })}
 ${mode === "up" && cp.liste.length > 0 && html`<label>Profil<select value=${f.role} onChange=${(e) => sf({ ...f, role: e.target.value })}>${["client", "coursier", "entreprise"].map((k) => html`<option key=${k} value=${k}>${ROLES[k]}</option>`)}</select></label>`}
 ${err && html`<p class="err" role="alert">${err}</p>`}
 <p><button class="p" onClick=${go}>${mode === "in" ? "Se connecter" : "S’inscrire"}</button> <button onClick=${() => {
   sm(mode === "in" ? "up" : "in");
   se("");
 }}>${mode === "in" ? "Créer un compte" : "J’ai déjà un compte"}</button></p></div></div>`;
}
function Compte({ cp, scp, u }) {
  const [nom, sn] = useState(u.nom),
    [mdp, sm] = useState(""),
    [msg, sg] = useState("");
  const maj = (tel, v) =>
    scp({ ...cp, liste: cp.liste.map((x) => (x.tel === tel ? { ...x, ...v } : x)) });
  const [nv, snv] = useState({ nom: "", tel: "" }),
    [temp, st] = useState("");
  const provisoire = () =>
    String((crypto.getRandomValues(new Uint32Array(1))[0] % 90000000) + 10000000);
  const ajouter = async () => {
    const tel = nv.tel.replace(/\s/g, ""),
      n = nv.nom.trim();
    if (!n || !/^\+?\d{8,15}$/.test(tel)) return st("Indiquez un nom et un numéro valide.");
    if (cp.liste.some((x) => x.tel === tel)) return st("Ce numéro a déjà un compte.");
    const m = provisoire();
    scp({
      ...cp,
      liste: [
        ...cp.liste,
        { nom: n, tel, role: "coursier", actif: true, mdp: await chiffrer(tel + ":" + m) },
      ],
    });
    snv({ nom: "", tel: "" });
    st(n + " ajouté. Mot de passe provisoire à lui transmettre : " + m);
    notify("Coursier ajouté : " + n);
  };
  const reinit = async (x) => {
    const m = provisoire();
    maj(x.tel, { mdp: await chiffrer(x.tel + ":" + m) });
    st("Nouveau mot de passe provisoire de " + x.nom + " : " + m);
    notify("Mot de passe réinitialisé : " + x.nom);
  };
  const save = async () => {
    if (!nom.trim()) return sg("Indiquez votre nom.");
    if (mdp && mdp.length < 6) return sg("Mot de passe : 6 caractères au moins.");
    maj(
      u.tel,
      mdp ? { nom: nom.trim(), mdp: await chiffrer(u.tel + ":" + mdp) } : { nom: nom.trim() },
    );
    sm("");
    sg("Profil enregistré.");
    notify("Profil mis à jour");
  };
  return html`<div class="mvp"><div class="c"><p>${ROLES[u.role]}, ${u.tel}</p><label>Nom<input value=${nom} onChange=${(e) => sn(e.target.value)}/></label>
 <label>Nouveau mot de passe (facultatif)<input type="password" value=${mdp} onChange=${(e) => sm(e.target.value)}/></label>${msg && html`<p class="err" role="status">${msg}</p>`}
 <p><button class="p" onClick=${save}>Enregistrer</button> <button onClick=${() => {
   scp({ ...cp, session: "" });
   notify("Déconnexion");
 }}>Se déconnecter</button></p>
 ${
   u.role !== "admin" &&
   html`<button onClick=${() => {
     scp({ session: "", liste: cp.liste.filter((x) => x.tel !== u.tel) });
     notify("Compte supprimé");
   }}>Supprimer mon compte</button>`
 }</div>
 ${
   u.role === "admin" &&
   html`<div><h2>Ajouter un coursier</h2><div class="c"><label>Nom<input value=${nv.nom} onChange=${(e) => snv({ ...nv, nom: e.target.value })}/></label><label>Téléphone<input type="tel" value=${nv.tel} onChange=${(e) => snv({ ...nv, tel: e.target.value })}/></label><p><button class="p" onClick=${ajouter}>Ajouter le coursier</button></p></div>
 ${temp && html`<p class="err" role="status">${temp}</p>`}<h2>Comptes inscrits (${cp.liste.length})</h2>${cp.liste.map(
   (
     x,
   ) => html`<div class="c r" key=${x.tel}><span>${x.nom}<br/><small>${ROLES[x.role]}, ${x.tel}</small></span>
 ${
   x.tel !== u.tel &&
   html`<button onClick=${() => {
     maj(x.tel, { actif: !x.actif });
     notify(x.nom + " : compte " + (x.actif ? "désactivé" : "réactivé"));
   }}>${x.actif ? "Désactiver" : "Réactiver"}</button>`
 }${x.tel !== u.tel && html`<button onClick=${() => reinit(x)}>Réinitialiser le mot de passe</button>`}</div>`,
 )}</div>`
 }</div>`;
}
const PAGES = {
  enc: ["Encaissements", Encaissements],
  compte: ["Mon compte", Compte],
  accueil: ["Accueil"],
  services: ["Services"],
  tarifs: ["Tarifs"],
  devenir: ["Devenir coursier"],
  entreprises: ["Entreprises"],
  aide: ["Aide"],
  apercu: ["Aperçu"],
  cmd: ["Commander", APP.cmd],
  crs: ["Espace coursier", APP.crs],
  ec: ["Commandes en cours", APP.ec],
  adm: ["Suivi des courses", APP.adm],
  ana: ["Analyse", APP.ana],
  bord: ["Tableau de bord", Bord],
  liv: ["Livraisons", Livraisons],
  cou: ["Coursiers", Coursiers],
  abo: ["Abonnement", Abo],
  editeur: ["Administration éditeur", Editeur],
};
const hash = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "accueil");
function App() {
  const [d, set] = useState(load),
    [v, sv] = useState(hash),
    [cp, scp] = useState(lireComptes);
  useSync("coursier-comptes", scp);
  useEffect(() => {
    try {
      localStorage.setItem("coursier-comptes", JSON.stringify(cp));
    } catch (e) {}
  }, [cp]);
  useSuivi(d, diffPro);
  useSync(KEY, set);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch (e) {}
  }, [d]);
  useEffect(() => {
    const h = () => sv(hash());
    addEventListener("hashchange", h);
    return () => removeEventListener("hashchange", h);
  }, []);
  const o = d.orgs.find((x) => x.id === d.cur) || d.orgs[0],
    [titre, V] = PAGES[v];
  const maj = (val) =>
    set({ ...d, orgs: d.orgs.map((x) => (x.id === o.id ? { ...x, ...val } : x)) });
  const aller = (k) => {
    location.hash = k;
    sv(k);
    scrollTo(0, 0);
  };
  if (!PAGES[v][1]) return html`<${Site} v=${v} aller=${aller}/>`;
  const ent = ["bord", "liv", "enc", "cou", "abo"];
  const u = cp.liste.find((x) => x.tel === cp.session && x.actif),
    droit = (k) => u && ACCES[u.role].includes(k);
  const menu = [
    ["Compte", ["compte"]],
    ["Particuliers", ["cmd", "crs"]],
    ["Entreprise", ent],
    ["Administration", ["ec", "adm", "ana", "editeur"]],
  ];
  return html`<div class="app"><aside><strong>Le Coursier</strong><button onClick=${() => aller("accueil")}>← Retour au site</button>
 ${menu
   .filter(([g, ks]) => g === "Compte" || ks.some(droit))
   .map(
     ([g, ks]) => html`<${React.Fragment} key=${g}>${g && html`<small>${g}</small>`}
 ${g === "Entreprise" && html`<select aria-label="Entreprise" value=${o.id} onChange=${(e) => set({ ...d, cur: +e.target.value })}>${d.orgs.map((x) => html`<option key=${x.id} value=${x.id}>${x.nom}</option>`)}</select>`}
 ${ks.filter((k) => k === "compte" || droit(k)).map((k) => html`<button key=${k} class=${k === v ? "on" : ""} onClick=${() => aller(k)}>${PAGES[k][0]}</button>`)}<//>`,
   )}
 <a href="https://claude.ai/artifact/QtqA9r83bZgUuY6GGBPSLG" target="_blank" rel="noopener">Flyers</a></aside>
 <main><h1>${titre}</h1>${!u ? html`<${Auth} cp=${cp} scp=${scp}/>` : !droit(v) ? html`<p class="err">Votre profil n’a pas accès à cette page.</p>` : ent.includes(v) && !o.actif ? html`<p class="err">Ce compte est suspendu. Contactez l’éditeur.</p>` : html`<${V} key=${o.id + v} o=${o} maj=${maj} d=${d} set=${set} aller=${aller} cp=${cp} scp=${scp} u=${u}/>`}</main></div>`;
}
ReactDOM.createRoot(document.getElementById("app")).render(html`<div><${App}/><${Notifs}/></div>`);

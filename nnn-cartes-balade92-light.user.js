// ==UserScript==
// @name         NNN 2026 — Cartes de Balade92 (version légère)
// @namespace    nnn2026-cartes
// @version      2.23.6
// @description  Version légère et rapide (images et sons téléchargés une seule fois). Gagne des boosters de cartes illustrées par Balade92 en postant sur le topic No Nut November 2026, ouvre-les et range tes cartes dans un classeur.
// @match        https://www.jeuxvideo.com/*
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      image.noelshack.com
// @connect      www.noelshack.com
// @connect      noelshack.com
// @connect      www.jeuxvideo.com
// @connect      image.jeuxvideo.com
// @connect      firebaseio.com
// @connect      firebasedatabase.app
// @connect      identitytoolkit.googleapis.com
// @connect      securetoken.googleapis.com
// @connect      raw.githubusercontent.com
// @run-at       document-idle
// @updateURL    https://github.com/Rigodrolax/TCG-Light/raw/refs/heads/main/nnn-cartes-balade92-light.user.js
// @downloadURL  https://github.com/Rigodrolax/TCG-Light/raw/refs/heads/main/nnn-cartes-balade92-light.user.js
// ==/UserScript==

(function () {
  'use strict';

  /* ======================================================================
   *  RÉGLAGES — modifie ici
   * ==================================================================== */
  const TOPIC_ID = '77479206';      // topic [Officiel] No Nut November 2026
  const POSTS_PER_BOOSTER = 40;     // messages à poster pour gagner 1 booster
  const MIN_CHARS = 0;              // longueur mini d'un message pour qu'il compte (0 = tout compte)
  const CARDS_PER_BOOSTER = 3;      // cartes par booster (jamais de doublon : seulement des cartes que tu n'as pas encore)
  const HOLO_RATE = 0.10;           // chance qu'une carte sorte en version brillante
  const EX_WEIGHT = 1 / 3;          // une carte ex a 3 fois moins de chances de sortir qu'une carte normale
  const WELCOME_BOOSTERS = 1;       // boosters offerts à l'installation

  // Pour ajouter une carte : copie une ligne, change num / nom / type / pv / image (lien noelshack conseillé).
  // rarity: 'ex' = carte ex (3 fois plus rare, animation électrique). pv: null pour les cartes Dresseur.
  const N = 'https://image.noelshack.com/fichiers/2026/45/2/';
  // Images : les grosses données ne sont lues qu'au premier besoin (le topic se charge sans aucun ralentissement)
  const I0 = IMAGES0(); let imgAll = false;
  // ---- version légère : images et sons téléchargés une seule fois, puis gardés dans le navigateur ----
  const MEDIA = { img: null, aud: null }, MEDIA_FILES = { img: ['media/img-954ad3869753.json', 13343247], aud: ['media/aud-386af72a1f80.json', 16627862] }, MEDIA_P = {};
  const MEDIA_URL = 'https://raw.githubusercontent.com/Rigodrolax/TCG-Light/main/';
  function idb() {
    return new Promise((res, rej) => { try { const r = indexedDB.open('nnn-cartes-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  }
  async function idbGet(k) { const d = await idb(); return new Promise((res) => { const q = d.transaction('m').objectStore('m').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); }
  async function idbPut(k, v, keep) {
    const d = await idb();
    return new Promise((res) => { const t = d.transaction('m', 'readwrite'), o = t.objectStore('m');
      const c = o.openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return; if (x.key !== k && String(x.key).startsWith(keep)) x.delete(); x.continue(); };   // anciennes versions supprimées
      o.put(v, k); t.oncomplete = () => res(true); t.onerror = () => res(false); });
  }
  function mediaProgress(kind, got, tot) {
    let el = document.querySelector('.bb-mediaload');
    if (!el) {
      el = document.createElement('div'); el.className = 'bb-mediaload';
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(8,8,12,.88);display:flex;align-items:center;justify-content:center;font:600 15px system-ui,sans-serif;color:#fff';
      el.innerHTML = '<div style="background:#1b1c24;padding:20px 24px;border-radius:14px;border:1px solid #3a3b48;box-shadow:0 10px 40px rgba(0,0,0,.6);text-align:center;width:min(340px,86vw)"><div class="t"></div><div style="height:10px;border-radius:5px;background:#2a2b36;margin:12px 0 8px;overflow:hidden"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#7b3fe0,#e04aa0);transition:width .2s"></i></div><small style="opacity:.75">Une seule fois : ensuite le jeu s\'ouvre directement.<br>Ne quitte pas la page pendant le téléchargement.</small></div>';
      document.body.appendChild(el);
    }
    if (got < 0) { el.querySelector('.t').innerHTML = '⚠️ Téléchargement impossible.<br><small style="opacity:.75">Vérifie ta connexion puis rouvre le jeu.</small>'; setTimeout(() => el.remove(), 4000); return; }
    const step = kind === 'img' ? 1 : 2;
    el.querySelector('.t').textContent = (kind === 'img' ? '🎴 Téléchargement des cartes' : '🎵 Téléchargement des musiques') + ` (${step}/2)… ${Math.round(got / 1048576)} / ${Math.round(tot / 1048576)} Mo`;
    el.querySelector('i').style.width = Math.min(100, (got / tot) * 100).toFixed(1) + '%';
  }
  async function mediaDownload(kind) {
    const [file, size] = MEDIA_FILES[kind], url = MEDIA_URL + file;
    try {   // téléchargement direct (le plus rapide)
      const r = await fetch(url, { cache: 'force-cache' });
      if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
      const rd = r.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; mediaProgress(kind, got, size); }
      return new TextDecoder().decode(await new Blob(parts).arrayBuffer());
    } catch (e) {   // sinon par Tampermonkey
      return new Promise((res, rej) => GM_xmlhttpRequest({ method: 'GET', url, timeout: 300000,
        onprogress: (p) => mediaProgress(kind, p.loaded || 0, size),
        onload: (r) => (r.status === 200 ? res(r.responseText) : rej(new Error('HTTP ' + r.status))), onerror: () => rej(new Error('réseau')), ontimeout: () => rej(new Error('délai')) }));
    }
  }
  function ensureMedia(kind) {
    if (MEDIA[kind]) return Promise.resolve(true);
    if (MEDIA_P[kind]) return MEDIA_P[kind];
    const key = MEDIA_FILES[kind][0];
    return (MEDIA_P[kind] = (async () => {
      let txt = null;
      try { txt = await idbGet(key); } catch (e) { txt = null; }
      if (!txt) { txt = await mediaDownload(kind); try { await idbPut(key, txt, 'media/' + kind + '-'); } catch (e) {} }
      MEDIA[kind] = JSON.parse(txt);
      console.info('[Cartes NNN] ' + kind + ' prêt :', Object.keys(MEDIA[kind]).length, 'fichiers');
      if (kind === 'aud') AUDM = null;
      if (kind === 'aud') { const l = document.querySelector('.bb-mediaload'); if (l) l.remove(); }
      return true;
    })().catch((e) => { console.warn('[Cartes NNN] téléchargement ' + kind + ' impossible :', e); MEDIA_P[kind] = null; mediaProgress(kind, -1, 0); return false; }));
  }
  // tout (cartes puis musiques) doit être là avant d'ouvrir le jeu
  async function ensureAll() { const ok = (await ensureMedia('img')) && (await ensureMedia('aud')); if (ok) { const l = document.querySelector('.bb-mediaload'); if (l) l.remove(); } return ok; }

  const loadAllImages = () => { if (imgAll || !MEDIA.img) return; imgAll = true; Object.assign(I0, IMAGES()); Object.entries(XS.img || {}).forEach(([id, k]) => { if (I0[k]) I0[id] = I0[k]; }); };
  // Chaque image est convertie une seule fois en URL « blob: » très courte : les écrans (arène, classeur) se reconstruisent sans recopier des Mo de texte
  const IB = Object.create(null), IBD = new Map();
  const toBlob = (v) => {
    if (typeof v !== 'string' || !v.startsWith('data:') || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return v;
    let u = IBD.get(v); if (u) return u;
    try { const i = v.indexOf(','), mime = v.slice(5, v.indexOf(';')), bin = atob(v.slice(i + 1)), a = new Uint8Array(bin.length);
      for (let j = 0; j < bin.length; j++) a[j] = bin.charCodeAt(j);
      u = URL.createObjectURL(new Blob([a], { type: mime })); } catch (e) { u = v; }
    IBD.set(v, u); return u;
  };
  const I = new Proxy(I0, { get: (t, k) => { if (!(k in t) && !imgAll) loadAllImages(); if (typeof k !== 'string') return t[k]; return IB[k] || (IB[k] = toBlob(t[k])); }, set: (t, k, v) => { t[k] = v; delete IB[k]; return true; } });
  const XS = (() => { try { const k = [110, 110, 110, 45, 107, 51, 121, 45, 98, 52, 108, 52, 100, 51, 45, 57, 50], d = atob(SXB()), u = new Uint8Array(d.length);
    for (let i = 0; i < d.length; i++) u[i] = d.charCodeAt(i) ^ k[i % k.length] ^ ((i * 31) & 255);
    return JSON.parse(new TextDecoder().decode(u)); } catch (e) { return { cards: [], cb: {}, evos: {}, fx: {}, msg: {}, img: {}, aud: {} }; } })();
  // ---- images et sons : intégrés au script, décodés une seule fois ----
  // Sons : lus seulement quand une musique doit vraiment jouer
  const XS_AUDK = XS.aud || {}; XS.aud = {};
  let AUDM = null; const AUD = () => (MEDIA.aud ? (AUDM = AUDM || AUDIO()) : {});
  Object.entries(XS_AUDK).forEach(([n, k]) => Object.defineProperty(XS.aud, n, { get: () => AUD()[k], enumerable: true }));
  const MEDIA_OK = true;
  function applyMedia() {   // l'image de chaque carte est lue au moment où on l'affiche
    CARDS.forEach((c) => { if (c.imgK && !Object.getOwnPropertyDescriptor(c, 'img').get) { const k = c.imgK; Object.defineProperty(c, 'img', { get: () => I[k], set: (v) => { Object.defineProperty(c, 'img', { value: v, writable: true, enumerable: true, configurable: true }); }, enumerable: true, configurable: true }); } });
  }
  const loadImages = () => ensureMedia('img'), loadSounds = () => ensureMedia('aud').then((ok) => { if (ok && scene && SND.music) playMusic(scene, true); });
  XS.unlock = XS.unlock || {};
  Object.assign(XS.unlock, { 'play:nisara:10': 'multiclonage', 'ko:cadavre_roti:3': 'cum_royal', 'onlinewinteam:cadavre_roti+dextro': 'equipe_qui_gagne', 'kon:god_anubis:10': 'guerrier_egyptien',
    'kd:cinossonic:3': 'surpasse_cinossonic', chad: 'chad', big500: 'puissance', 'distinct:10': 'le_roi', 'kon:fliver477:5': 'lord_is_back', 'used:30': 'ginjo_kugo' });
  Object.assign(XS.msg, { cum_royal: '👑 3 adversaires vaincus avec Cadavre Rôti : tu débloques « Cum Royal » !', equipe_qui_gagne: '🐉 Victoire en ligne avec Dextro et Cadavre Rôti : « Une équipe qui gagne » débloquée !',
    guerrier_egyptien: '🐺 10 kheyous vaincus en ligne avec God Anubis : « Guerrier égyptien » débloqué !', surpasse_cinossonic: '🦔 Cinossonic vaincu 3 fois : « Je t\'ai surpassé Cinossonic » débloquée !',
    chad: '🗿 Victoire contre un vrai joueur sans aucune carte Dresseur : « Chad » débloquée !', puissance: '💥 Une attaque à 500 dégâts ou plus : « Puissance » débloquée !', le_roi: '👑 10 adversaires différents vaincus en ligne : « Le roi » débloquée, bravo !' });
  XS.msg = XS.msg || {}; XS.msg.multiclonage = '🥷 Nisara a joué 10 parties : tu débloques « Multiclonage de bites » !';
  const BOOSTER_IMG = I.booster;   // illustration du booster normal
  const POSTS_PER_GIGA = 200;       // tous les 200 messages : un giga booster en plus du booster normal
  // Les 3 sortes de boosters : normal (tous les 40 messages), quotidien (1 par jour), giga (tous les 200 messages)
  const KINDS = {
    normal: { n: CARDS_PER_BOOSTER, img: I.booster, name: 'Booster', alt: 'Booster NNN' },
    daily:  { n: 2, img: I.booster_daily, name: 'Booster quotidien', alt: 'Booster quotidien NNN' },
    giga:   { n: 5, img: I.booster_giga, name: 'Giga booster', alt: 'Giga booster NNN' },
  };
  const KIND_ORDER = ['giga', 'normal', 'daily'];
  // Boosters : on les gagne en jouant (plus en postant). Pareil dans le script et dans l'appli.
  const XP_PER_LEVEL = 100;        // 1 booster à chaque niveau, un GIGA booster tous les 5 niveaux
  const XP_GAIN = { onlineWin: 30, onlineLoss: 10, aiWin: 10, aiLoss: 3 };
  const QUESTS_PER_DAY = 3;
  const IN_APP = typeof GM_info !== 'undefined' && GM_info && GM_info.scriptHandler === 'CartesNNN-Android';   // appli Android (pas de forum)
  const QUEST_POOL = [
    { k: 'win', goal: 2, t: 'Gagne 2 duels' },
    { k: 'play', goal: 3, t: 'Joue 3 duels' },
    { k: 'online', goal: 1, t: 'Joue un duel en ligne' },
    { k: 'onlinewin', goal: 1, t: 'Gagne un duel en ligne' },
    { k: 'ko', goal: 5, t: 'Mets 5 forumeurs KO' },
    { k: 'sup', goal: 3, t: 'Joue 3 cartes Dresseur' },
    { k: 'bot', goal: 1, t: 'Gagne contre un bot' },
    { k: 'with', goal: 1, t: 'Joue un duel avec {id} dans ton équipe' },
  ];
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const dailyReady = (s) => s.lastDaily !== todayKey();
  const countOf = (s, k) => (k === 'normal' ? s.boosters : k === 'giga' ? (s.giga || 0) : dailyReady(s) ? 1 : 0);
  const totalPacks = (s) => KIND_ORDER.reduce((a, k) => a + countOf(s, k), 0);
  const TOUR_CARD = null;   // id de la carte gagnée en remportant un tournoi en ligne (null = seulement le titre de champion)
  const CARDBACK_IMG = I.cardback; // dos des cartes
  const CARDS = [
    { id: 'rigodrolax',    num: 1,  name: 'Rigodrolax',    type: 'Eau',              pv: 70,   img: null, imgK: 'rigodrolax' },
    { id: 'audd',          num: 2,  name: 'AuDD',          type: 'Obscurité',        pv: 90,   img: null, imgK: 'audd' },
    { id: 'cinossonic',    num: 3,  name: 'Cinossonic',    type: 'Électrik',         pv: 110,  img: null, imgK: 'cinossonic' },
    { id: 'haut_de_forme', num: 4,  name: 'Haut_de_forme', type: 'Psy',              pv: 100,  img: null, imgK: 'haut_de_forme' },
    { id: 'broxo',         num: 5,  name: 'Broxo',         type: 'Fée',              pv: 110,  img: null, imgK: 'broxo' },
    { id: 'cheuns_ex',     num: 6,  name: 'Cheuns ex',     type: 'Dragon',           pv: 120,  rarity: 'ex', fx: 'zap', img: null, imgK: 'cheuns_ex' },
    { id: 'dextro',        num: 7,  name: 'Dextro',        type: 'Combat',           pv: 100,  img: null, imgK: 'dextro' },
    { id: 'dextro_world',  num: 8,  name: 'Dextro World',  type: 'Dresseur',         pv: null, img: null, imgK: 'dextro_world' },
    { id: 'moderna',       num: 9,  name: 'Moderna',       type: 'Combat · Électrik', pv: 130,  img: null, imgK: 'moderna' },
    { id: 'cadavre_roti',  num: 10, name: 'Cadavre Rôti',  type: 'Feu',              pv: 90,   img: null, imgK: 'cadavre_roti' },
    { id: 'domesklufoc7',  num: 11, name: 'DomeskLufoc7',  type: 'Métal',            pv: 80,   img: null, imgK: 'domesklufoc7' },
    { id: 'dicaprisun',    num: 12, name: 'DiCapri-Sun',   type: 'Eau',              pv: 120,  img: null, imgK: 'dicaprisun' },
    { id: 'balade',        num: 13, name: 'Balade',        type: 'Obscurité',        pv: 40,   img: null, imgK: 'balade' },
    { id: 'kenshiroow',    num: 14, name: 'Kenshiroow',    type: 'Combat',           pv: 70,   img: null, imgK: 'kenshiroow' },
    { id: 'ent_la_paz_ex', music: 'entlapaz', num: 15, name: 'Ent_La_Paz ex', type: 'Obscurité',        pv: 120,  rarity: 'ex', fx: 'horror', img: null, imgK: 'ent_la_paz_ex' },
    { id: 'risipknot',     num: 16, name: 'Risipknot',     type: 'Fée',              pv: 90,   img: null, imgK: 'risipknot' },
    { id: 'elimine',       num: 17, name: 'Éliminé',       type: 'Dresseur',         pv: null, img: null, imgK: 'elimine' },
    { id: 'eneruru',       num: 18, name: 'Eneruru',       type: 'Électrik',         pv: 60,   img: null, imgK: 'eneruru' },
    { id: 'advent_force',  num: 19, name: 'Advent-Force',  type: 'Combat',           pv: 80,   img: null, imgK: 'advent_force' },
    { id: 'nisara',        num: 20, name: 'Nisara',        type: 'Psy',              pv: 80,   img: null, imgK: 'nisara' },
    { id: 'gilbert',       num: 21, name: 'Gilbert',       type: 'Dresseur',         pv: null, img: null, imgK: 'gilbert' },
    { id: 'lemmancheur',   num: 22, name: 'Lemmancheur',   type: 'Incolore',         pv: 100,  img: null, imgK: 'lemmancheur' },
    { id: 'nougatine_ex',  num: 23, name: 'Nougatine ex',  type: 'Fée',              pv: 110,  rarity: 'ex', fx: 'strawberry', img: null, imgK: 'nougatine_ex' },
    { id: 'prolissou',     num: 24, name: 'Prolissou',     type: 'Combat',           pv: 100,  img: null, imgK: 'prolissou' },
    { id: 'la_purge',      num: 25, name: 'La purge',      type: 'Dresseur',         pv: null, img: null, imgK: 'la_purge' },
    { id: 'korochiku',     num: 26, name: 'Korochiku',     type: 'Psy',              pv: 60,   img: null, imgK: 'korochiku' },
    { id: 'peau_de_kiwi',  num: 27, name: 'Peau de Kiwi',  type: 'Plante',           pv: 140,  img: null, imgK: 'peau_de_kiwi' },
    { id: 'nirfar',        num: 28, name: 'Nirfar',        type: 'Eau',              pv: 70,   img: null, imgK: 'nirfar' },
    { id: 'olr666_ex',     num: 29, name: 'Olr666 ex',     type: 'Plante',           pv: 110,  rarity: 'ex', fx: 'leaves', img: null, imgK: 'olr666_ex' },
    { id: 'fry_aurafarmer', num: 30, name: 'Fry_aurafarmer', type: 'Dragon',         pv: 100,  img: null, imgK: 'fry_aurafarmer' },
    { id: 'jv_dragonite',  num: 31, name: '[JV] Dragonite', type: 'Dragon',          pv: 100,  img: null, imgK: 'jv_dragonite' },
    { id: 'avalanche_ddb', num: 32, name: 'Avalanche de DDB', type: 'Dresseur',      pv: null, img: null, imgK: 'avalanche_ddb' },
    { id: 'souillure_broxo', num: 33, name: 'Souillure de Broxo', type: 'Dresseur',  pv: null, img: null, imgK: 'souillure_broxo' },
    { id: 'bresilien_deter', num: 34, name: 'Bresilien deter', type: 'Eau',         pv: 50,   img: null, imgK: 'bresilien_deter' },
    { id: 'leloupzeur',    num: 35, name: 'Leloupzeur',    type: 'Combat',           pv: 110,  img: null, imgK: 'leloupzeur' },
    { id: 'dark_dextro_ex', num: 36, name: 'Dark Dextro ex', type: 'Obscurité',     pv: 130,  rarity: 'ex', fx: 'darkfire', img: null, imgK: 'dark_dextro_ex' },
    { id: 'tombe_moderna', num: 37, name: 'Tombe de Moderna', type: 'Dresseur',      pv: null, img: null, imgK: 'tombe_moderna' },
    { id: 'slavic_doomix', num: 38, name: 'Slavic_Doomix', type: 'Obscurité',      pv: 80,   img: null, imgK: 'slavic_doomix' },
    { id: 'glissade',      num: 39, name: 'Glissade',      type: 'Dresseur',         pv: null, img: null, imgK: 'glissade' },
    { id: 'hipopotamerde', num: 40, name: 'Hipopotamerde', type: 'Combat · Feu',     pv: 120,  img: null, imgK: 'hipopotamerde' },
    { id: 'vingt_cm',      num: 41, name: '20cm o repos',  type: 'Psy',              pv: 70,   img: null, imgK: 'vingt_cm' },
    { id: 'kadode',        num: 42, name: 'Kadode',        type: 'Psy',              pv: 110,  img: null, imgK: 'kadode' },
    { id: 'chocorat',      num: 43, name: 'Chocorat',      type: 'Combat',           pv: 150,  img: null, imgK: 'chocorat' },
    { id: 'lunske',        num: 44, name: 'Lunske',        type: 'Obscurité',        pv: 80,   img: null, imgK: 'lunske' },
    { id: 'route_a_nuage', num: 45, name: 'RouteANuage ex', type: 'Eau',             pv: 70,   rarity: 'ex', fx: 'cloud', img: null, imgK: 'route_a_nuage' },
    { id: 'anti_coom',     num: 46, name: 'Anti-Coom',     type: 'Dresseur',         pv: null, img: null, imgK: 'anti_coom' },
    { id: 'maghla_queen',  num: 47, name: 'Maghla Queen',  type: 'Feu',              pv: 80,   img: null, imgK: 'maghla_queen' },
    // Carte secrète : pour la collection seulement (pas de duel), elle ne sort qu'une fois toutes les autres cartes obtenues
    { id: 'caca_de_teen',  num: 48, name: 'Caca-de-teen',  type: 'Combat',           pv: 90,   img: null, imgK: 'caca_de_teen' },
    { id: 'shiho_miyano',  num: 49, name: 'Shiho Miyano',  type: 'Incolore',         pv: 110,  img: null, imgK: 'shiho_miyano' },
    { id: 'thunder0301',   num: 50, name: 'Thunder0301',   type: 'Eau',              pv: 90,   img: null, imgK: 'thunder0301' },
    { id: 'riri_uchiwa',   num: 51, name: 'RiriUchiwa',    type: 'Incolore · Combat', pv: 80,  img: null, imgK: 'riri_uchiwa' },
    { id: 'isssoufle_ex',  num: 52, name: 'Isssoufle ex',  type: 'Psy',              pv: 90,   rarity: 'ex', fx: 'puppet', img: null, imgK: 'isssoufle_ex' },
    { id: 'frushtuckkk',   num: 53, name: 'Frushtukkk',   type: 'Électrik',         pv: 70,   img: null, imgK: 'frushtuckkk' },
    { id: 'raratatouilele', num: 54, name: 'Raratatouilele', type: 'Fée',            pv: 90,   img: null, imgK: 'raratatouilele' },
    { id: 'kaidoo_ex',     num: 55, name: 'Kaidoo ex',     type: 'Feu',              pv: 110,  rarity: 'ex', fx: 'inferno', img: null, imgK: 'kaidoo_ex' },
    { id: 'toujours_en_course', num: 56, name: 'Toujours en course', type: 'Dresseur', pv: null, img: null, imgK: 'toujours_en_course' },
    { id: 'your_usual_goat', num: 57, name: 'Your usual goat', type: 'Plante',      pv: 80,   img: null, imgK: 'your_usual_goat' },
    { id: 'chatte_moustache', num: 58, name: 'Chatte moustache', type: 'Obscurité', pv: 90,   img: null, imgK: 'chatte_moustache' },
    { id: 'hardmoine',     num: 59, name: 'Hardmoine',     type: 'Plante',           pv: 110,  img: null, imgK: 'hardmoine' },
    { id: 'appel_dragon',  num: 60, name: 'L\'appel du dragon chibrax', type: 'Dresseur', pv: null, special: true, weight: 0.1, fx: 'dragon', img: null, imgK: 'appel_dragon' },
    { id: 'sainte_chastete', num: 61, name: 'La sainte chasteté', type: 'Dresseur',  pv: null, img: null, imgK: 'sainte_chastete' },
    { id: 'usoconders',    num: 62, name: 'Usoconders',    type: 'Électrik',         pv: 80,   img: null, imgK: 'usoconders' },
    { id: 'abondance_ddb', num: 63, name: 'Abondance de DDB', type: 'Dresseur',      pv: null, img: null, imgK: 'abondance_ddb' },
    { id: 'cinossonic_prime', num: 64, name: 'Cinossonic Prime ex', type: 'Électrik', pv: 120,  rarity: 'ex', fx: 'saiyan', img: null, imgK: 'cinossonic_prime' },
    { id: 'elu',           num: 65, name: 'L\'élu',        type: 'Dresseur',         pv: null, img: null, imgK: 'elu' },
    { id: 'smokey',        num: 66, name: 'Smokey',        type: 'Obscurité',        pv: 100,  img: null, imgK: 'smokey' },
    { id: 'sx',            num: 67, name: 'Carte secrète', type: 'Secrète',          pv: null, rarity: 'secret', fx: 'rainbow', img: null, imgK: 'booster' },
    { id: 'levodpa2',      num: 68, name: 'Levodpa2',      type: 'Incolore',         pv: 80,   img: null, imgK: 'levodpa2' },
    { id: 'pingkungfu',    num: 69, name: 'Pingkungfu',    type: 'Électrik',         pv: 110,  img: null, imgK: 'pingkungfu' },
    { id: 'antoine_foot',  num: 70, name: 'Antoine foot',  type: 'Plante',           pv: 90,   img: null, imgK: 'antoine_foot' },
    { id: 'nof4p3nt',      num: 71, name: 'Nof4p3nt',      type: 'Électrik',         pv: 90,   img: null, imgK: 'nof4p3nt' },
    { id: 'purification',  num: 72, name: 'Purification',  type: 'Psy',              pv: 110,  img: null, imgK: 'purification' },
    { id: 'celestinoux',   num: 73, name: 'Celestinoux',   type: 'Plante',           pv: 60,   img: null, imgK: 'celestinoux' },
    { id: 'kervizic',      num: 74, name: 'Kervizic',      type: 'Métal',            pv: 100,  img: null, imgK: 'kervizic' },
    { id: 'pasdidee_ex',   num: 75, name: 'Pasdidee ex',   type: 'Plante',           pv: 40,   rarity: 'ex', fx: 'swap', img: null, imgK: 'pasdidee_ex' },
    { id: 'charlotte_chiasse', num: 76, name: 'Charlotte Chiasse', type: 'Combat',   pv: 80,   img: null, imgK: 'charlotte_chiasse' },
    { id: 'lunske_survivant', num: 77, name: 'Lunske le survivant ex', type: 'Obscurité', pv: 110, rarity: 'ex', fx: 'hell', img: null, imgK: 'lunske_survivant' },
    { id: 'survivant_enfer', num: 78, name: 'Survivant de l\'enfer', type: 'Dresseur', pv: null, img: null, imgK: 'survivant_enfer' },
    { id: 'prolissou_time', num: 79, name: 'Prolissou Time ex', type: 'Psy',         pv: 110,  rarity: 'ex', fx: 'time', img: null, imgK: 'prolissou_time' },
    { id: 'arc_prophetique', num: 80, name: 'Arc prophétique', type: 'Dresseur',     pv: null, img: null, imgK: 'arc_prophetique' },
    { id: 'agression_sexuelle', num: 81, name: 'Agression sexuelle', type: 'Dresseur', pv: null, img: null, imgK: 'agression_sexuelle' },
    { id: 'discours_motivation', num: 82, name: 'Discours de motivation', type: 'Dresseur', pv: null, img: null, imgK: 'discours_motivation' },
    { id: 'pompes_funebres', num: 83, name: 'Pompes funèbres', type: 'Dresseur',     pv: null, img: null, imgK: 'pompes_funebres' },
    { id: 'gladosed',      num: 84, name: 'Gladosed',      type: 'Dresseur',         pv: null, img: null, imgK: 'gladosed' },
    { id: 'video_feets',   num: 85, name: 'Vidéo de feets', type: 'Dresseur',        pv: null, img: null, imgK: 'video_feets' },
    { id: 'volee_porno',   num: 86, name: 'Volée pornographique', type: 'Dresseur',  pv: null, img: null, imgK: 'volee_porno' },
    { id: 'sake',          num: 87, name: 'Un peu de sake ?', type: 'Dresseur',      pv: null, img: null, imgK: 'sake' },
    { id: 'elsa',          num: 88, name: 'Elsa',          type: 'Psy',              pv: 80,   img: null, imgK: 'elsa' },
    { id: 'advent_chad',   num: 89, name: 'Advent-Chad ex', type: 'Métal',           pv: 80,   rarity: 'ex', fx: 'chad', img: null, imgK: 'advent_chad' },
    { id: 'legion_honneur', num: 90, name: 'Légion d\'honneur', type: 'Dresseur',     pv: null, img: null, imgK: 'legion_honneur' },
    // Carte cachée : extrêmement rare, évolution de Balade (automatique après 3 tours complets sur le terrain)
    { id: 'laooze',        num: 92, name: 'Laooze',        type: 'Psy',              pv: 90,   img: null, imgK: 'laooze' },
    { id: 'coomcktail',    num: 93, name: 'Coomcktail empoisonné', type: 'Dresseur', pv: null, img: null, imgK: 'coomcktail' },
    { id: 'caprice_dieux', num: 94, name: 'Di-Caprice des dieux', type: 'Dresseur',  pv: null, img: null, imgK: 'caprice_dieux' },
    { id: 'trente_cm',     num: 95, name: '30cm o repos ex', type: 'Fée',            pv: 90,   rarity: 'ex', fx: 'strawberry', img: null, imgK: 'trente_cm' },
    { id: 'champi_magique', num: 96, name: 'Champi magique', type: 'Dresseur',       pv: null, img: null, imgK: 'champi_magique' },
    { id: 'kheyouken',     num: 97, name: 'Kheyouken',     type: 'Dresseur',         pv: null, img: null, imgK: 'kheyouken' },
    { id: 'cigarette_ex',  num: 98, name: 'Cigarette ex',  type: 'Combat',           pv: 110,  rarity: 'ex', fx: 'inferno', img: null, imgK: 'cigarette_ex' },
    { id: 'baguette_scato', num: 99, name: 'La baguette de Scato', type: 'Dresseur', pv: null, img: null, imgK: 'baguette_scato' },
    { id: 'm165',          num: 100, name: '1m65maisgentil', type: 'Plante',         pv: 80,   img: null, imgK: 'm165' },
    { id: 'ghostfag',      num: 101, name: 'Ghostfag',     type: 'Dresseur',         pv: null, img: null, imgK: 'ghostfag' },
    { id: 'saint_split',   num: 102, name: 'Le Saint Split', type: 'Dresseur',       pv: null, img: null, imgK: 'saint_split' },
    { id: 'flooder_paca',  num: 103, name: 'FlooderPACA',  type: 'Incolore',         pv: 50,   img: null, imgK: 'flooder_paca' },
    { id: 'pc_gamer',      num: 104, name: 'Pc Gamer',     type: 'Obscurité',        pv: 90,   img: null, imgK: 'pc_gamer' },
    { id: 'socialisme',    num: 105, name: 'Socialisme',   type: 'Dresseur',         pv: null, img: null, imgK: 'socialisme' },
    { id: 'tour_coom',     num: 106, name: 'Tour de coom', type: 'Dresseur',         pv: null, img: null, imgK: 'tour_coom' },
    { id: 'odoki',         num: 107, name: 'Odoki',        type: 'Feu',              pv: 110,  img: null, imgK: 'odoki' },
    { id: 'rouge_vif',     num: 108, name: 'Rouge-Vif',    type: 'Métal',            pv: 100,  img: null, imgK: 'rouge_vif' },
    { id: 'err410',        num: 109, name: '410',          type: 'Dresseur',         pv: null, img: null, imgK: 'err410' },
    { id: 'blackpill',     num: 110, name: 'Blackpill',    type: 'Dresseur',         pv: null, img: null, imgK: 'blackpill' },
    { id: 'oqtf',          num: 111, name: 'OQTF',         type: 'Dresseur',         pv: null, img: null, imgK: 'oqtf' },
    // Carte de récompense : 50 duels gagnés contre de vrais joueurs (ne sort jamais d'un booster)
    { id: 'sequestration', num: 113, name: 'Séquestration', type: 'Dresseur',        pv: null, img: null, imgK: 'sequestration' },
    { id: 'spartivento',   num: 114, name: 'Spartivento',  type: 'Combat',           pv: 90,   img: null, imgK: 'spartivento' },
    { id: 'anorectal',     num: 115, name: 'Anorectal',    type: 'Incolore',         pv: 90,   img: null, imgK: 'anorectal' },
    { id: 'cuckcinellent_ex', num: 116, name: 'Cuckcinellent ex', type: 'Plante',    pv: 90,   rarity: 'ex', fx: 'leaves', img: null, imgK: 'cuckcinellent_ex' },
    { id: 'eggishfart',    num: 117, name: 'EggishFart',   type: 'Combat',           pv: 120,  img: null, imgK: 'eggishfart' },
    { id: 'cacareacprout', num: 118, name: 'cacaReacprout', type: 'Eau',             pv: 100,  img: null, imgK: 'cacareacprout' },
    { id: 'brigadierriz',  num: 119, name: 'BrigadierRiz', type: 'Dragon',           pv: 60,   img: null, imgK: 'brigadierriz' },
    { id: 'sperme_chinois', num: 120, name: 'Sperme Chinois', type: 'Dragon',        pv: 100,  img: null, imgK: 'sperme_chinois' },
    { id: 'god_hand',      num: 121, name: 'God Hand',     type: 'Dresseur',         pv: null, img: null, imgK: 'god_hand' },
    { id: 'basico',        num: 122, name: 'Basico',       type: 'Combat',           pv: 40,   img: null, imgK: 'basico' },
    { id: 'invocation_milfs', num: 123, name: 'Invocation de milfs', type: 'Dresseur', pv: null, img: null, imgK: 'invocation_milfs' },
    // Carte de collection : effet inconnu… (pas utilisée en duel)
    { id: 'road_heaven',   num: 124, name: 'Road to heaven', type: 'Dresseur',       pv: null, collection: true, img: null, imgK: 'road_heaven' },
    { id: 'hallowiine',    num: 125, name: 'Hallowiine',   type: 'Eau',              pv: 100,  img: null, imgK: 'hallowiine' },
    { id: 'lactionnaire',  num: 126, name: 'Lactionnaire', type: 'Feu',              pv: 100,  img: null, imgK: 'lactionnaire' },
    { id: 'itsuki',        num: 127, name: 'Itsuki Nakano', type: 'Psy',             pv: 90,   img: null, imgK: 'itsuki' },
    { id: 'rasencoom',     num: 128, name: 'Rasencoom',    type: 'Dresseur',         pv: null, img: null, imgK: 'rasencoom' },
    { id: 'baladrolax_ex', num: 129, name: 'Baladrolax ex', type: 'Eau',          pv: 110,  rarity: 'ex', fx: 'cloud', img: null, imgK: 'baladrolax_ex' },
    { id: 'fox_mccloud',   num: 130, name: 'Fox_McCloud45', type: 'Obscurité',       pv: 140,  img: null, imgK: 'fox_mccloud' },
    { id: 'eternalglace',  num: 131, name: 'EternalGlace', type: 'Psy',              pv: 120,  img: null, imgK: 'eternalglace' },
    { id: 'jusdeaurange',  num: 132, name: 'JusdEauRange31', type: 'Eau',            pv: 90,   img: null, imgK: 'jusdeaurange' },
    { id: 'soulking',      num: 133, name: 'Soulking',     type: 'Eau',              pv: 90,   img: null, imgK: 'soulking' },
    { id: 'peacelove',     num: 137, name: 'Peacelove613', type: 'Fée',              pv: 110,  img: null, imgK: 'peacelove' },
    { id: 'temp_422542',   num: 138, name: 'Temp-422542',  type: 'Psy',              pv: 100,  img: null, imgK: 'temp_422542' },
    { id: 'la_boucle',     num: 139, name: 'La boucle',    type: 'Dresseur',         pv: null, img: null, imgK: 'la_boucle' },
    { id: 'journee_smokey', num: 140, name: 'Journée lambda de Smokey', type: 'Dresseur', pv: null, img: null, imgK: 'journee_smokey' },
    { id: 'ba_sors',       num: 141, name: 'Ba sors',      type: 'Dresseur',         pv: null, img: null, imgK: 'ba_sors' },
    { id: 'potdechambre',  num: 142, name: 'Potdechambre84', type: 'Psy',            pv: 120,  img: null, imgK: 'potdechambre' },
    { id: 'inasbau',       num: 144, name: 'Inasbau',      type: 'Combat',           pv: 100,  img: null, imgK: 'inasbau' },
    { id: 'zunge',         num: 145, name: 'Zunge',        type: 'Métal',            pv: 90,   img: null, imgK: 'zunge' },
    { id: 'omnipotence',   num: 146, name: 'Omnipotence',  type: 'Dresseur',         pv: null, img: null, imgK: 'omnipotence' },
    { id: 'golden_dextro', num: 147, name: 'Golden Dextro', type: 'Golden',          pv: null, golden: true, img: null, imgK: 'golden_dextro' },
    { id: 'promenade_tokyo', num: 148, name: 'Promenade à Tokyo', type: 'Dresseur',  pv: null, img: null, imgK: 'promenade_tokyo' },
    { id: 'momoshicoom',   num: 149, name: 'Momoshicoom',  type: 'Dresseur',         pv: null, img: null, imgK: 'momoshicoom' },
    { id: 'fliver477', num: 150, name: 'Fliver477', type: 'Obscurité', pv: 90, img: null, imgK: 'fliver477' },
    { id: 'lord_is_back', num: 151, name: 'Lord is back ex', type: 'Obscurité', pv: 80, rarity: 'ex', img: null, imgK: 'lord_is_back' },
    { id: 'purification_flammes', num: 152, name: 'Purification par les flammes', type: 'Dresseur', pv: null, img: null, imgK: 'purification_flammes' },
    { id: 'atomisation_foudre', num: 153, name: 'Atomisation par la foudre', type: 'Dresseur', pv: null, img: null, imgK: 'atomisation_foudre' },
    { id: 'pucellerie_salvatrice', num: 154, name: 'Pucellerie salvatrice', type: 'Dresseur', pv: null, img: null, imgK: 'pucellerie_salvatrice' },
    { id: 'degradation_poison', num: 155, name: 'Dégradation par le poison', type: 'Dresseur', pv: null, img: null, imgK: 'degradation_poison' },
    { id: 'gele_couilles', num: 156, name: 'Gèle Couilles', type: 'Dresseur', pv: null, img: null, imgK: 'gele_couilles' },
    { id: 'levensoufl', num: 157, name: 'LevenSoufl', type: 'Eau', pv: 90, img: null, imgK: 'levensoufl' },
    { id: 'ginjo_kugo', num: 158, name: 'Ginjo-Kugo ex', type: 'Dragon', pv: 100, rarity: 'ex', img: null, imgK: 'ginjo_kugo' },
    { id: 'vaho', num: 159, name: 'Vaho', type: 'Métal', pv: 120, img: null, imgK: 'vaho' },
    { id: 'moine_combat', num: 160, name: 'Moine de combat', type: 'Combat', pv: 100, img: null, imgK: 'moine_combat' },
    { id: 'gaspacho', num: 161, name: 'GaspachoAlvalle', type: 'Feu', pv: 140, img: null, imgK: 'gaspacho' },
    { id: 'multiclonage', num: 162, name: 'Multiclonage de bites', type: 'Dresseur', pv: null, exclusive: true, how: 'Joue Nisara dans 10 parties (bots ou vrais joueurs)', img: null, imgK: 'multiclonage' },
    { id: 'thuin', num: 163, name: 'Thuin ex', type: 'Feu', pv: 40, rarity: 'ex', img: null, imgK: 'thuin' },
    { id: 'kaido_agressif', num: 164, name: 'Kaido (Agressif) ex', type: 'Dragon', pv: 50, rarity: 'ex', img: null, imgK: 'kaido_agressif' },
    { id: 'kaido_tank', num: 165, name: 'Kaido (Tank) ex', type: 'Dragon', pv: 130, rarity: 'ex', img: null, imgK: 'kaido_tank' },
    { id: 'kaido_invoc', num: 166, name: 'Kaido', type: 'Dresseur', pv: null, img: null, imgK: 'kaido_invoc' },
    { id: 'serment_nnn', num: 167, name: 'Serment de NNN', type: 'Dresseur', pv: null, img: null, imgK: 'serment_nnn' },
    { id: 'allah', num: 168, name: 'Allah', type: 'Fée', pv: 70, img: null, imgK: 'allah' },
    { id: 'descolin38', num: 170, name: 'Descolin38 ex', type: 'Dragon', pv: 110, rarity: 'ex', img: null, imgK: 'descolin38' },
    { id: 'jv_angel', num: 171, name: 'JV Angel ex', type: 'Eau', pv: 110, rarity: 'ex', img: null, imgK: 'jv_angel' },
    { id: 'castello_lukeba', num: 172, name: 'Castello Lukeba', type: 'Plante', pv: 90, img: null, imgK: 'castello_lukeba' },
    { id: 'pavepalu', num: 173, name: 'Pavepalu', type: 'Eau', pv: 90, img: null, imgK: 'pavepalu' },
    { id: 'le_roi', num: 174, name: 'Le roi', type: 'Dresseur', pv: null, exclusive: true, how: 'Bats 10 adversaires différents en ligne (hors bots)', img: null, imgK: 'le_roi' },
    { id: 'roi_chancla', num: 175, name: 'Roi Chancla', type: 'Plante', pv: 50, img: null, imgK: 'roi_chancla' },
    { id: 'cum_royal', num: 176, name: 'Cum Royal', type: 'Dresseur', pv: null, exclusive: true, how: 'Bats 3 adversaires avec Cadavre Rôti', img: null, imgK: 'cum_royal' },
    { id: 'equipe_qui_gagne', num: 177, name: 'Une équipe qui gagne', type: 'Dresseur', pv: null, exclusive: true, how: 'Gagne un duel en ligne avec Dextro et Cadavre Rôti dans l\'équipe', img: null, imgK: 'equipe_qui_gagne' },
    { id: 'guerrier_egyptien', num: 178, name: 'Guerrier égyptien', type: 'Dresseur', pv: null, exclusive: true, how: 'Bats 10 kheyous en ligne avec God Anubis', img: null, imgK: 'guerrier_egyptien' },
    { id: 'surpasse_cinossonic', num: 179, name: "Je t'ai surpassé Cinossonic", type: 'Dresseur', pv: null, exclusive: true, how: 'Bats 3 fois Cinossonic ou son évolution', img: null, imgK: 'surpasse_cinossonic' },
    { id: 'chad', num: 180, name: 'Chad', type: 'Dresseur', pv: null, exclusive: true, how: 'Bats un vrai joueur sans utiliser de carte Dresseur', img: null, imgK: 'chad' },
    { id: 'puissance', num: 181, name: 'Puissance', type: 'Dresseur', pv: null, exclusive: true, how: 'Inflige au moins 500 dégâts en une attaque', img: null, imgK: 'puissance' },
    { id: 'allah_invoc', num: 169, name: 'Allah (invocation)', type: 'Dresseur', pv: null, img: null, imgK: 'allah_invoc' },
    // Carte de tournoi : ajoute-la ici avec exclusive: true (elle ne sortira jamais d'un booster), puis mets son id dans TOUR_CARD
  ];
  XS.cards.forEach((c) => { c.imgK = c.img; c.img = null; c.hidden = true; CARDS.push(c); });
  // cartes secrètes à débloquer en jouant (cachées tant qu'on ne les a pas)
  const SECRET_IDS = ['lord_is_back', 'ginjo_kugo', 'multiclonage', 'le_roi', 'cum_royal', 'equipe_qui_gagne', 'guerrier_egyptien', 'surpasse_cinossonic', 'chad', 'puissance'];
  CARDS.forEach((c) => { if (SECRET_IDS.includes(c.id)) c.hidden = true; });   // cartes secrètes : invisibles tant qu'elles ne sont pas débloquées
  // fx : animation de la carte ex quand on l'obtient — 'zap' (éclairs), 'horror' (jumpscare), 'strawberry' (fraises), 'leaves' (feuilles et lucioles), 'darkfire' (feu et foudre)
  const FX = {
    zap:        { color: '#6fd6ff', icon: '⚡', hint: '⚡ Une carte ex ! Quelle chance !' },
    horror:     { color: '#ff2a3a', icon: '👁', hint: '👁 Une carte ex… elle t\'observait depuis le début.' },
    strawberry: { color: '#ff5c8a', icon: '🍓', hint: '🍓 Une carte ex ! Pluie de fraises !' },
    leaves:     { color: '#8fe05a', icon: '🍃', hint: '🍃 Une carte ex ! Un vent de montagne souffle…' },
    rainbow:    { color: '#ff9ef0', icon: '🌈', label: 'CARTE SECRÈTE', short: 'secrète', hint: '🌈 La carte secrète ! Ta collection est complète !' },
    puppet:     { color: '#ff6fb5', icon: '🎲', hint: '🎲 Une carte ex ! L\'organisateur lance le No Nut November…' },
    inferno:    { color: '#ff3b1f', icon: '🌋', hint: '🌋 Une carte ex ! Une chaleur insoutenable monte…' },
    dragon:     { color: '#ffc83a', icon: '🐉', label: 'CARTE LÉGENDAIRE', short: 'légendaire', hint: '🐉 L\'appel du dragon chibrax ! Le dragon doré rejoint Korochiku…' },
    cloud:      { color: '#8fd6ff', icon: '☁️', hint: '☁️ Une carte ex ! Quelque chose passe dans le ciel…' },
    saiyan:     { color: '#ffe25a', icon: '💥', hint: '💥 Cinossonic Prime ex ! L\'élu libère toute sa puissance…' },
    darkfire:   { color: '#ff5a1f', icon: '🔥', hint: '🔥 Dark Dextro ex ! Les flammes et la foudre des ténèbres…' },
    // anim : réutilise l'animation d'une autre carte ex
    hell:       { color: '#b06bff', icon: '⚔️', anim: 'inferno', hint: '⚔️ Lunske le survivant ex ! 90 jours en enfer… et il en est revenu.' },
    time:       { color: '#c58bff', icon: '🕰️', anim: 'zap', hint: '🕰️ Prolissou Time ex ! La prophétie s\'est réalisée…' },
    chad:       { color: '#ff3b30', icon: '🎖️', anim: 'inferno', hint: '🎖️ Advent-Chad ex ! Le leader suprême part sur le front…' },
    swap:       { color: '#7be05a', icon: '🔄', anim: 'leaves', hint: '🔄 Pasdidee ex ! Tes PV ne t\'appartiennent plus…' },
  };
  Object.assign(FX, XS.fx);
  const fxAnim = (k) => (FX[k] && FX[k].anim) || k;
  // Catégories (tags) pour lire les cartes plus facilement
  const CATS = {
    chiasse:     { l: 'Chiasse', i: '💩', d: 'lié au caca, chier sur l\'adversaire', ids: 'balade domesklufoc7 rigodrolax advent_force hipopotamerde chocorat caca_de_teen frushtuckkk isssoufle_ex charlotte_chiasse cigarette_ex cacareacprout baladrolax_ex soulking' },
    biffle:      { l: 'Biffle', i: '🍆', d: 'frapper l\'adversaire avec sa bite ou booster les biffles', ids: 'cinossonic cadavre_roti eneruru risipknot leloupzeur maghla_queen riri_uchiwa lunske_survivant rouge_vif laooze spartivento' },
    delinquant:  { l: 'Délinquant sexuel', i: '🔞', d: 'biffle, enculade, éjac dessus, fellation…', ids: 'cinossonic cadavre_roti dextro eneruru risipknot kenshiroow lemmancheur nisara nirfar peau_de_kiwi korochiku dark_dextro_ex kadode riri_uchiwa raratatouilele kaidoo_ex chatte_moustache cinossonic_prime purification kervizic pasdidee_ex lunske_survivant advent_chad trente_cm laooze anorectal god_hand' },
    pisse:       { l: 'Pisse', i: '💦', d: 'pisse sur l\'adversaire ou attaque liée à l\'urine', ids: 'eneruru haut_de_forme nisara lunske route_a_nuage thunder0301 celestinoux prolissou prolissou_time m165 zunge golden_dextro' },
    coom:        { l: 'Coom', i: '🥛', d: 'attaques ou talents liés au sperme', ids: 'broxo kenshiroow lemmancheur nisara fry_aurafarmer nirfar peau_de_kiwi kaidoo_ex hardmoine purification lunske_survivant prolissou_time advent_chad dicaprisun rasencoom god_hand' },
    support:     { l: 'Support', i: '🤝', d: 'booste au moins un autre personnage que lui-même', ids: 'balade rigodrolax lemmancheur advent_force fry_aurafarmer korochiku leloupzeur maghla_queen route_a_nuage shiho_miyano isssoufle_ex raratatouilele kervizic elsa advent_chad cigarette_ex flooder_paca pc_gamer odoki hallowiine eternalglace soulking potdechambre zunge' },
    nerfeur:     { l: 'Nerfeur', i: '📉', d: 'réduit les capacités d\'un autre personnage', ids: 'dicaprisun broxo slavic_doomix vingt_cm frushtuckkk isssoufle_ex nof4p3nt kervizic pasdidee_ex laooze trente_cm flooder_paca pc_gamer anorectal itsuki jusdeaurange peacelove inasbau' },
    immunite:    { l: 'Immunité', i: '🛡️', d: 'immunisé à au moins un élément du combat', ids: 'domesklufoc7 ent_la_paz_ex haut_de_forme nougatine_ex slavic_doomix frushtuckkk kaidoo_ex rouge_vif cacareacprout peacelove' },
    ascension:   { l: 'Ascension', i: '📈', d: 'peut booster au moins une de ses propres caractéristiques', ids: 'moderna dextro cheuns_ex kadode hipopotamerde shiho_miyano caca_de_teen riri_uchiwa hardmoine usoconders pingkungfu antoine_foot purification celestinoux pasdidee_ex lunske_survivant laooze trente_cm m165 spartivento cuckcinellent_ex eggishfart sperme_chinois baladrolax_ex' },
    agressif:    { l: 'Agressif', i: '⚔️', d: 'peut infliger au moins 80 dégâts en une attaque dès la première', ids: 'audd cadavre_roti eneruru risipknot kenshiroow fry_aurafarmer olr666_ex peau_de_kiwi vingt_cm lunske maghla_queen riri_uchiwa your_usual_goat cinossonic_prime smokey celestinoux lunske_survivant trente_cm flooder_paca lactionnaire' },
    ddb:         { l: 'DDB', i: '🚨', d: 'en lien avec les DDB et le signal gouv', ids: 'eneruru maghla_queen shiho_miyano pingkungfu antoine_foot laooze odoki rouge_vif inasbau jusdeaurange' },
    statut:      { l: 'Problème de statut', i: '☣️', d: 'Toxico, SIDA, Cancer…', ids: 'nirfar thunder0301 pingkungfu charlotte_chiasse dicaprisun lactionnaire itsuki' },
    harcelement: { l: 'Harcèlement moral', i: '🗯️', d: 'harcèle l\'adversaire', ids: 'peau_de_kiwi bresilien_deter slavic_doomix vingt_cm smokey pc_gamer flooder_paca temp_422542' },
    banc:        { l: 'Dégâts de banc', i: '💥', d: 'touche plusieurs forumeurs adverses, pas seulement celui en face', ids: 'bresilien_deter thunder0301 eggishfart basico' },
    femelle:     { l: 'Femelle', i: '♀️', d: 'femmes', ids: 'charlotte_chiasse route_a_nuage nougatine_ex chatte_moustache elsa' },
    tank:        { l: 'Tank', i: '🧱', d: 'au moins 120 PV ou encaisse une grosse attaque grâce à son aptitude', ids: 'dicaprisun ent_la_paz_ex haut_de_forme peau_de_kiwi dark_dextro_ex chocorat hipopotamerde frushtuckkk cinossonic_prime eggishfart eternalglace potdechambre golden_dextro fox_mccloud' },
  };
  Object.values(CATS).forEach((c) => { c.ids = c.ids.split(' '); });
  // catégories fixées une par une (elles remplacent celles déclarées plus haut)
  Object.entries({"laooze": "ddb ascension nerfeur delinquant", "trente_cm": "delinquant ascension nerfeur agressif", "cigarette_ex": "chiasse support", "m165": "ascension pisse", "pc_gamer": "support harcelement", "odoki": "ddb support", "rouge_vif": "immunite biffle delinquant", "spartivento": "delinquant biffle ascension", "cuckcinellent_ex": "ascension", "eggishfart": "tank ascension banc", "cacareacprout": "chiasse delinquant immunite", "brigadierriz": "ascension support", "sperme_chinois": "ascension", "basico": "banc", "anorectal": "nerfeur delinquant harcelement", "hallowiine": "support", "lactionnaire": "delinquant agressif", "fox_mccloud": "tank agressif", "eternalglace": "tank support", "potdechambre": "tank support", "zunge": "support pisse", "fliver477": "delinquant biffle", "cheuns_ex": "ascension coom", "moderna": "statut", "pingkungfu": "ddb ascension", "lord_is_back": "biffle delinquant", "levensoufl": "nerfeur", "ginjo_kugo": "coom biffle delinquant ascension agressif", "vaho": "support ascension tank", "moine_combat": "pisse ascension", "gaspacho": "tank nerfeur", "thuin": "nerfeur support", "kaido_agressif": "agressif ascension delinquant", "kaido_tank": "chiasse nerfeur biffle tank", "allah": "nerfeur", "descolin38": "immunite biffle tank", "jv_angel": "immunite ddb tank", "castello_lukeba": "ascension", "pavepalu": "nerfeur harcelement", "roi_chancla": "support", "peacelove": "ascension", "golden_dextro": "", "flooder_paca": "support"}).forEach(([id, l]) => { Object.values(CATS).forEach((c) => { c.ids = c.ids.filter((x) => x !== id); }); l.split(' ').filter(Boolean).forEach((k) => CATS[k].ids.push(id)); });
  const catsOf = (id) => Object.keys(CATS).filter((k) => CATS[k].ids.includes(id));
  const catChips = (id) => catsOf(id).map((k) => `<span class="bb-cat" title="${esc(CATS[k].d)}">${CATS[k].i} ${esc(CATS[k].l)}</span>`).join('');
  const fxOf = (c) => (c && (c.rarity === 'ex' || c.rarity === 'secret' || c.special) ? (FX[c.fx] ? c.fx : 'zap') : null);
  const fxLabel = (k) => FX[k].label || 'CARTE EX', fxShort = (k) => FX[k].short || 'ex';
  const weightOf = (c) => (c.weight != null ? c.weight : c.rarity === 'ex' ? EX_WEIGHT : 1);
  const TYPES = {
    'Eau': '#3d9be0', 'Obscurité': '#2b6d70', 'Électrik': '#e8bb12', 'Psy': '#9b63c4',
    'Fée': '#df5f8f', 'Dragon': '#b8932a', 'Feu': '#e2552b', 'Plante': '#4fa648', 'Combat': '#b5652e', 'Métal': '#8f9aa5', 'Incolore': '#c9c2b0', 'Dresseur': '#8a8f99', 'Golden': '#d4a017', 'Secrète': '#c77dff',
  };

  /* ====================================================================== */
  // le jeu se lance sur toutes les pages de jeuxvideo.com (plus seulement sur le topic NNN)
  // numérotation : cartes visibles d'abord (chaque évolution juste après sa carte de base), cartes cachées ensuite
  function renumberCards() {
    const evoOf = {}; Object.entries(EVOS).forEach(([to, e]) => { (evoOf[e.base] = evoOf[e.base] || []).push(to); });
    const vis = CARDS.filter((c) => !c.hidden), visIds = new Set(vis.map((c) => c.id)), done = new Set(); let n = 0;
    const put = (c) => { if (done.has(c.id)) return; done.add(c.id); c.num = ++n; (evoOf[c.id] || []).forEach((to) => { if (visIds.has(to)) put(byId[to]); }); };
    vis.forEach((c) => { if (!(EVOS[c.id] && visIds.has(EVOS[c.id].base))) put(c); });
    vis.forEach(put);
    CARDS.filter((c) => c.hidden).forEach((c) => { c.num = ++n; });
    CARDS.sort((a, b) => a.num - b.num);
  }
  const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));
  Object.entries(XS.patch || {}).forEach(([id, p]) => { if (byId[id]) Object.assign(byId[id], p, { imgK: id }); });
  applyMedia();
  const KEY = 'bb_state_v1';
  const fnvh = (t) => { let x = 2166136261; for (const c of String(t)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };

  /* ---------------- état ---------------- */
  // La sauvegarde est chiffrée et signée : si quelqu'un la modifie à la main, elle est refusée (on reprend la copie de secours).
  const SK = [83, 17, 201, 66, 9, 140, 77, 222, 31, 98, 180, 5, 61, 247, 128, 12];
  const sig = (t) => { let a = 2166136261, b = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c + SK[i % 16]) | 0; } return ((a >>> 0).toString(36) + (b >>> 0).toString(36)); };
  function seal(s) {
    const t = JSON.stringify(s), u = new TextEncoder().encode(t); let bin = '';
    for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i] ^ SK[i % 16] ^ ((i * 7) & 255));
    return 'z1.' + btoa(bin) + '.' + sig(t);
  }
  function unseal(v) {
    if (typeof v !== 'string') return null;
    if (v[0] === '{') { try { return JSON.parse(v); } catch (e) { return null; } }   // ancienne sauvegarde (avant la protection)
    const p = v.split('.'); if (p[0] !== 'z1' || p.length !== 3) return null;
    try {
      const bin = atob(p[1]), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i) ^ SK[i % 16] ^ ((i * 7) & 255);
      const t = new TextDecoder().decode(u);
      return sig(t) === p[2] ? JSON.parse(t) : null;
    } catch (e) { return null; }
  }
  // ---------------- SAUVEGARDE ----------------
  // JSON simple, gardé en mémoire (lecture instantanée), + 3 copies de secours :
  //   _bk (dernière version), _best (celle qui a le plus de cartes), et une copie dans le stockage du site jeuxvideo.com
  //   (celle-ci survit même si le script est désinstallé puis réinstallé). Une carte obtenue ne peut plus être perdue.
  const LS_KEY = 'nnn_bb_save_v1';
  let C_raw, C_obj = null;
  const nCards = (s) => { let n = 0; const c = s && s.cards; if (c) for (const k in c) if (c[k] && c[k].n) n++; return n; };
  function parseSave(v) {
    if (v == null) return null;
    if (typeof v === 'object') return v.cards && v.install ? v : null;
    if (typeof v !== 'string') return null;
    if (v[0] === '{') { try { const o = JSON.parse(v); return o && o.install ? o : null; } catch (e) { return null; } }
    const o = unseal(v); return o && o.install ? o : null;   // sauvegarde de la version précédente
  }
  const lsSave = () => { try { return parseSave(localStorage.getItem(LS_KEY)); } catch (e) { return null; } };
  const freshState = () => ({ install: Date.now(), baselineId: 0, counted: {}, posts: 0, earned: 0, boosters: WELCOME_BOOSTERS, opened: 0, cards: {}, order: [], history: [], ppb: POSTS_PER_BOOSTER });
  function normalize(s) {
    s.counted = s.counted || {}; s.cards = s.cards || {}; s.order = s.order || []; s.history = s.history || [];
    for (const k of Object.keys(s.cards)) { if (!byId[k] && fnvh(k) === 3305030518) { s.cards.sx = s.cards[k]; delete s.cards[k]; } }
    s.ko = s.ko || {};
    // une seule carte de chaque : les doubles des anciennes versions sont fusionnés (la version brillante est gardée si tu l'avais)
    for (const k in s.cards) { const c = s.cards[k]; if (c.n > 1) c.n = 1; c.holo = c.holo ? 1 : 0; }
    if (s.ppb !== POSTS_PER_BOOSTER) { s.earned = Math.floor((s.posts || 0) / POSTS_PER_BOOSTER); s.ppb = POSTS_PER_BOOSTER; }
    s.giga = s.giga || 0; s.gigaEarned = s.gigaEarned || 0;
    const g = Math.floor((s.posts || 0) / POSTS_PER_GIGA);
    if (g > s.gigaEarned) { s.giga += g - s.gigaEarned; s.gigaEarned = g; }
    s.xp = s.xp || 0; s.lvlDone = s.lvlDone || 0;
    if (!s.quests || s.quests.day !== todayKey()) {   // nouveaux défis chaque jour
      const pool = QUEST_POOL.slice(), list = [];
      let seed = 0; for (const ch of todayKey() + ':' + (s.install || 0)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;   // mêmes défis toute la journée
      const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      let mine = []; try { mine = Object.keys(s.cards).filter((id) => s.cards[id].n && CB[id] && CB[id].atk && !CB[id].summon && !EVOS[id]); } catch (e) { mine = []; }
      while (list.length < QUESTS_PER_DAY && pool.length) {
        const q = pool.splice(Math.floor(rand() * pool.length), 1)[0];
        if (q.k === 'with') { if (!mine.length) continue; const id = mine.sort()[Math.floor(rand() * mine.length)]; list.push({ k: q.k, goal: q.goal, n: 0, id }); }
        else list.push({ k: q.k, goal: q.goal, n: 0 });
      }
      s.quests = { day: todayKey(), list };
    }
    if (s.cheat) { s.boosters = (s.boosters || 0) + (s.cheat.conf || 0); delete s.cheat; }   // l'ancien anti-triche est annulé : on rend les boosters
    delete s.vk;
    capFull(s);
    return s;
  }
  const questText = (q) => { const p = QUEST_POOL.find((x) => x.k === q.k); return p ? p.t.replace('{id}', q.id && byId[q.id] ? byId[q.id].name : '?') : q.k; };
  const levelOf = (s) => Math.floor((s.xp || 0) / XP_PER_LEVEL);
  // fin de duel : expérience, niveaux et défis du jour. Renvoie les messages à afficher.
  function duelRewards(r) {
    const msgs = [];
    update((s) => {
      normalize(s);
      const gain = r.online ? (r.won ? XP_GAIN.onlineWin : XP_GAIN.onlineLoss) : (r.won ? XP_GAIN.aiWin : XP_GAIN.aiLoss);
      s.xp = (s.xp || 0) + gain; msgs.push(`+${gain} XP`);
      const lv = levelOf(s);
      while (s.lvlDone < lv) {
        s.lvlDone++;
        if (s.lvlDone % 5 === 0) { s.giga = (s.giga || 0) + 1; msgs.push(`⭐ Niveau ${s.lvlDone} : +1 GIGA booster !`); }
        else { s.boosters = (s.boosters || 0) + 1; msgs.push(`⭐ Niveau ${s.lvlDone} : +1 booster !`); }
      }
      (s.quests.list || []).forEach((q) => {
        if (q.done) return;
        const add = q.k === 'win' ? +r.won : q.k === 'play' ? 1 : q.k === 'online' ? +r.online : q.k === 'onlinewin' ? +(r.online && r.won) : q.k === 'ko' ? r.kos
          : q.k === 'sup' ? r.sups : q.k === 'bot' ? +(r.bot && r.won) : q.k === 'with' ? +r.ids.includes(q.id) : 0;
        q.n = Math.min(q.goal, q.n + add);
        if (q.n >= q.goal) { q.done = true; s.boosters = (s.boosters || 0) + 1; msgs.push(`🎯 Défi réussi : « ${questText(q)} » → +1 booster !`); }
      });
    });
    return msgs;
  }
  // toutes les cartes qu'on peut tirer dans les boosters sont obtenues : on ne garde qu'un booster de chaque type
  const collectionFull = (s) => CARDS.every((c) => c.hidden || c.exclusive || c.rarity === 'secret' || (s.cards[c.id] && s.cards[c.id].n));
  const capFull = (s) => { if ((s.boosters > 1 || s.giga > 1) && collectionFull(s)) { s.boosters = Math.min(s.boosters, 1); s.giga = Math.min(s.giga, 1); } };
  function load() {
    const raw = GM_getValue(KEY, null);
    if (C_obj && raw === C_raw) return C_obj;   // rien n'a changé : réponse immédiate
    let s = parseSave(raw);
    if (!s) {   // sauvegarde absente ou abîmée : on ne repart JAMAIS de zéro s'il existe une copie
      const cands = [parseSave(GM_getValue(KEY + '_bk', null)), parseSave(GM_getValue(KEY + '_best', null)), lsSave()].filter(Boolean).sort((a, b) => nCards(b) - nCards(a));
      if (raw != null) GM_setValue(KEY + '_abime_' + Date.now(), raw);   // on garde l'original de côté au cas où
      s = cands[0] || freshState();
      if (cands[0]) setTimeout(() => typeof toast === 'function' && toast('🛟 Sauvegarde restaurée depuis ta copie de secours.', true), 1500);
    }
    normalize(s);
    C_obj = s; C_raw = raw;
    return s;
  }
  let bestN = -1, lsN = -1, bkT = null;
  function flushBackups() {
    clearTimeout(bkT); bkT = null;
    const s = C_obj; if (!s) return;
    const json = typeof C_raw === 'string' ? C_raw : JSON.stringify(s), n = nCards(s);
    GM_setValue(KEY + '_bk', json);
    if (bestN < 0) bestN = nCards(parseSave(GM_getValue(KEY + '_best', null)));
    if (n >= bestN) { bestN = n; GM_setValue(KEY + '_best', json); }
    try { if (lsN < 0) lsN = nCards(lsSave()); if (n >= lsN) { lsN = n; localStorage.setItem(LS_KEY, json); } } catch (e) {}
  }
  function save(s) {
    capFull(s);
    const json = JSON.stringify(s);
    GM_setValue(KEY, json); C_raw = json; C_obj = s;
    if (nCards(s) > Math.max(bestN, lsN)) flushBackups();   // nouvelle carte : copie de secours tout de suite
    else if (!bkT) bkT = setTimeout(flushBackups, 5000);   // sinon on regroupe les écritures (pas de lag)
  }
  window.addEventListener('pagehide', flushBackups);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushBackups(); });
  // au chargement de la page : une carte présente dans une copie de secours (ou dans l'historique des boosters) revient dans le classeur
  function recoverCards() {
    const s = load(), best = parseSave(GM_getValue(KEY + '_best', null)), ls = lsSave();
    const sources = [best, ls].concat((s.history || []).map((x) => ({ cards: Object.fromEntries((x.pulls || []).map((p) => [String(p).replace('*', ''), { n: 1, holo: String(p).endsWith('*') ? 1 : 0, first: x.t }])) })));
    let back = 0;
    for (const src of sources) { if (!src || !src.cards) continue; for (const id in src.cards) { const c = src.cards[id]; if (c && c.n && !(s.cards[id] && s.cards[id].n)) { back++; break; } } if (back) break; }
    const fresher = [best, ls].filter((b) => b && b.install && b.install < s.install && (b.opened || 0) > (s.opened || 0)).sort((a, b) => (b.opened || 0) - (a.opened || 0))[0];
    if (!back && !fresher) { flushBackups(); return; }
    back = 0;
    update((x) => {
      sources.forEach((src) => { if (!src || !src.cards) return; for (const id in src.cards) { const c = src.cards[id]; if (c && c.n && !(x.cards[id] && x.cards[id].n)) { x.cards[id] = { n: 1, holo: c.holo ? 1 : 0, first: c.first || Date.now(), last: Date.now() }; back++; } } });
      if (fresher) ['install', 'posts', 'earned', 'opened', 'counted', 'gigaEarned', 'baselineId'].forEach((k) => { if (fresher[k] != null) x[k] = fresher[k]; });
    });
    flushBackups();
    if (back) setTimeout(() => typeof toast === 'function' && toast(`🛟 ${back} carte${back > 1 ? 's' : ''} récupérée${back > 1 ? 's' : ''} dans ta sauvegarde de secours !`, true), 1200);
  }
  function update(fn) { const s = load(); const r = fn(s); save(s); return r; }
  const updSave = update;
  if (GM_getValue(KEY, null) == null || typeof GM_getValue(KEY, null) !== 'string' || GM_getValue(KEY, null)[0] !== '{') save(load());   // passage au format simple

  /* ---------------- utilitaires ---------------- */
  const $ = (sel, r = document) => r.querySelector(sel);
  const $$ = (sel, r = document) => [...r.querySelectorAll(sel)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const strip = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];

  function myPseudo() {
    const el = $('.headerAccount__pseudo');
    return el ? el.textContent.trim().toLowerCase() : null;
  }
  // Photo de profil : seules les images hébergées par jeuxvideo.com sont acceptées (celles des autres joueurs viennent du réseau)
  const avOk = (u) => typeof u === 'string' && u.length < 300 && /^https:\/\/[a-z0-9.-]*(jeuxvideo\.com|jvc\.gg)\//i.test(u);
  const avFix = (u) => (u ? (u.startsWith('//') ? 'https:' + u : u.replace(/^http:\/\//i, 'https://')) : '');
  function myAvatar() {
    const imgSrc = (img) => avFix(img && (img.getAttribute('src') || img.getAttribute('data-src') || ''));
    let u = '';
    const hd = $('.headerAccount__avatar');
    u = imgSrc(hd && hd.tagName === 'IMG' ? hd : hd ? $('img', hd) : $('.headerAccount img'));
    const me = myPseudo();
    if (!avOk(u) && me) {
      for (const el of $$('.messageUser, .bloc-message-forum')) {
        const i = msgInfo(el);
        if (i.author && i.author.toLowerCase() === me) { u = imgSrc($('img.avatar__image, .user-avatar-msg, .messageUser__header img', el)); if (avOk(u)) break; }
      }
    }
    if (avOk(u)) { GM_setValue('bb_avatar', u); return u; }
    const c = GM_getValue('bb_avatar', ''); return avOk(c) ? c : '';
  }
  // Photo de profil JVC d'un joueur : récupérée depuis sa page https://www.jeuxvideo.com/profil/<pseudo>?mode=infos (mise en cache)
  const AVP = { mem: {}, pend: {} };
  const avCache = () => { try { return JSON.parse(GM_getValue('bb_avp3', '{}')) || {}; } catch (e) { return {}; } };
  function avParse(html) {
    const bad = (u) => /logo|favicon|default|placeholder|sprite|og-|opengraph/i.test(u);
    const found = [];
    const re = /(?:https?:)?\/\/(?:image\.jeuxvideo\.com|[a-z0-9.-]*jvc\.gg)\/[^"'\s)<>]*avatar[^"'\s)<>]*/gi;
    let m; while ((m = re.exec(html))) { const u = avFix(m[0].replace(/&amp;/g, '&')); if (avOk(u) && !bad(u)) found.push(u); }
    if (!found.length) return '';
    // on préfère la plus grande version de la photo (avatar-lg / md) sinon la première trouvée
    return found.find((u) => /avatar-(lg|md)\//i.test(u)) || found[0];
  }
  function avFor(pseudo) {
    const k = String(pseudo || '').trim().toLowerCase();
    if (!k || !/^[a-z0-9_\-\[\]]{3,20}$/i.test(k)) return Promise.resolve('');
    if (AVP.mem[k] !== undefined) return Promise.resolve(AVP.mem[k]);
    const c = avCache()[k];
    if (c && avOk(c.u) && Date.now() - c.t < 7 * 864e5) return Promise.resolve((AVP.mem[k] = c.u));
    if (AVP.pend[k]) return AVP.pend[k];
    return (AVP.pend[k] = new Promise((res) => {
      const done = (u) => { delete AVP.pend[k]; AVP.mem[k] = u; if (u) { const all = avCache(); all[k] = { u, t: Date.now() }; GM_setValue('bb_avp3', JSON.stringify(all)); } res(u); };
      try {
        GM_xmlhttpRequest({ method: 'GET', url: 'https://www.jeuxvideo.com/profil/' + encodeURIComponent(k) + '?mode=infos', timeout: 10000,
          onload: (r) => { let u = r.status === 200 ? avParse(String(r.responseText || '')) : ''; if (u && k !== String(myPseudo() || '').toLowerCase() && u === myAvatar()) u = ''; done(u); }, onerror: () => done(''), ontimeout: () => done('') });
      } catch (e) { done(''); }
    }));
  }
  const avHtml = (u, pseudo) => {
    const k = pseudo ? String(pseudo).trim().toLowerCase() : '';
    const src = (k && AVP.mem[k]) || (avOk(u) ? u : '');
    if (!src && !k) return '';
    return `<img class="bb-av" ${src ? `src="${esc(src)}"` : ''} ${k ? `data-avp="${esc(k)}"` : ''} alt="" referrerpolicy="no-referrer" loading="lazy">`;
  };
  const avScan = (root) => {
    if (!root || root.nodeType !== 1) return;
    for (const im of (root.matches && root.matches('img[data-avp]') ? [root] : []).concat($$('img[data-avp]', root))) {
      if (im.dataset.avDone) continue;
      im.dataset.avDone = '1';
      avFor(im.dataset.avp).then((u) => { if (u) im.src = u; else if (!im.getAttribute('src')) im.remove(); });
    }
  };
  // Photos récupérées directement sur les messages du topic (comme dans le script NNN principal) : fiables, et mises en cache par pseudo
  function avHarvest(root) {
    try {
      const r = root && root.querySelectorAll ? root : document;
      const els = r.matches && r.matches('.messageUser, .bloc-message-forum') ? [r] : Array.from(r.querySelectorAll('.messageUser, .bloc-message-forum'));
      let dirty = false; const all = avCache();
      for (const el of els) {
        const img = el.querySelector('.messageUser__header img.avatar__image, img.avatar__image, .user-avatar-msg');
        const lk = el.querySelector('a.messageUser__label, a[href*="/profil/"]');
        const m = lk && (lk.getAttribute('href') || '').match(/\/profil\/([^?/#]+)/);
        const name = m ? decodeURIComponent(m[1]).toLowerCase() : '';
        const u = avFix(img && (img.getAttribute('data-src') || img.getAttribute('src') || ''));
        if (!name || !avOk(u) || /default|logo/i.test(u)) continue;
        if (AVP.mem[name] !== u) { AVP.mem[name] = u; all[name] = { u, t: Date.now() }; dirty = true; }
      }
      if (dirty) GM_setValue('bb_avp3', JSON.stringify(all));
      if (dirty) $$('img[data-avp]').forEach((im) => { const v = AVP.mem[im.dataset.avp]; if (v && im.getAttribute('src') !== v) im.src = v; });
    } catch (e) { /* ignore */ }
  }
  setTimeout(() => avHarvest(document), 800); setTimeout(() => avHarvest(document), 4000);
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { avScan(n); if (n.nodeType === 1 && (n.matches('.messageUser, .bloc-message-forum') || n.querySelector('.messageUser'))) avHarvest(n); } }).observe(document.documentElement, { childList: true, subtree: true });

  /* ======================================================================
   *  COMPTAGE DES MESSAGES
   * ==================================================================== */
  function msgInfo(el) {
    if (el.classList.contains('jvchat-message')) {
      const a = $('.jvchat-author', el);
      return { id: +(el.getAttribute('jvchat-id') || 0), author: a && a.textContent.trim(), dateText: ($('.jvchat-date', el) || {}).textContent || '', body: $('.txt-msg', el) };
    }
    let author = null;
    const img = $('.messageUser__header img.avatar__image', el);
    const link = $('a.messageUser__label, a[href*="/profil/"]', el);
    const m = link && (link.getAttribute('href') || '').match(/\/profil\/([^?/#]+)/);
    if (m) author = decodeURIComponent(m[1]);
    else if (img) author = img.getAttribute('alt');
    else { const l = $('.messageUser__label, .bloc-pseudo-msg', el); author = l && l.textContent.trim(); }
    const id = +((el.id || '').replace('message-', '') || el.getAttribute('data-id') || 0);
    const d = $('.messageUser__date, .bloc-date-msg', el);
    return { id, author, dateText: d ? d.textContent : '', body: $('.messageUser__msg, .txt-msg', el) };
  }
  function parseDate(t) {
    const m = strip(t).match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})\D+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return null;
    const mo = MONTHS.indexOf(m[2]);
    if (mo < 0) return null;
    return new Date(+m[3], mo, +m[1], +m[4], +m[5], +(m[6] || 0)).getTime();
  }

  function scan() {
    if (IN_APP) { refreshFab(); return; }   // dans l'appli, pas de forum : les boosters se gagnent seulement en jouant
    const me = myPseudo();
    const els = $$('.messageUser, .bloc-message-forum, .jvchat-message');
    if (!els.length) return;
    let gained = 0, gainedGiga = 0;
    const infos = els.map(msgInfo), s0 = load();
    // rien de nouveau (aucun message à compter) : pas d'écriture, pas de calcul
    if (s0.baselineId && (!me || !infos.some((i) => i.id && !s0.counted[i.id] && i.author && i.author.toLowerCase() === me))) { refreshFab(); return; }
    update((s) => {
      if (!s.baselineId) s.baselineId = Math.max(0, ...infos.map((i) => i.id)) || 0;
      if (!me) return;
      infos.forEach((i) => {
        if (!i.id || s.counted[i.id] || !i.author || i.author.toLowerCase() !== me) return;
        const ts = parseDate(i.dateText);
        const recent = ts != null ? ts >= s.install - 60000 : i.id > s.baselineId;
        if (!recent) return;
        if (MIN_CHARS && (!i.body || i.body.textContent.trim().length < MIN_CHARS)) return;
        s.counted[i.id] = Date.now();
        s.posts++;
      });
      const shouldHave = Math.floor(s.posts / POSTS_PER_BOOSTER);
      if (shouldHave > s.earned) { gained = shouldHave - s.earned; s.boosters += gained; s.earned = shouldHave; }
      const g = Math.floor(s.posts / POSTS_PER_GIGA);
      if (g > s.gigaEarned) { gainedGiga = g - s.gigaEarned; s.giga += gainedGiga; s.gigaEarned = g; }
    });
    if (gainedGiga) toast(`💎 +${gainedGiga} GIGA booster (${KINDS.giga.n} cartes) et +${gained} booster ! ${POSTS_PER_GIGA} messages, bravo !`, true);
    else if (gained) toast(`🎴 +${gained} booster${gained > 1 ? 's' : ''} ! Ouvre-${gained > 1 ? 'les' : 'le'} quand tu veux.`, true);
    refreshFab();
  }

  /* ======================================================================
   *  TIRAGE
   * ==================================================================== */
  const owns = (s, c) => !!(s.cards[c.id] && s.cards[c.id].n);
  const remaining = (s) => CARDS.filter((c) => !owns(s, c) && !c.exclusive && !c.hidden);
  const visibleCards = (s) => CARDS;   // toutes les cartes comptent (les secrètes non débloquées apparaissent en « ? »)
  const isLocked = (s, c) => c.hidden && !owns(s, c);
  // Soutiens liés à un personnage : 3 fois plus de chances de sortir quand on possède le personnage
  const SUP_LINK = {
    cum_royal: 'cadavre_roti',
    purification_flammes: 'fliver477 lord_is_back', atomisation_foudre: 'fliver477 lord_is_back', pucellerie_salvatrice: 'fliver477 lord_is_back', degradation_poison: 'fliver477 lord_is_back', gele_couilles: 'fliver477 lord_is_back',
    kaido_invoc: 'thuin', allah_invoc: 'thuin', kaido_agressif: 'thuin', kaido_tank: 'thuin', allah: 'thuin',
    dextro_world: 'dextro', souillure_broxo: 'dextro', tombe_moderna: 'dextro', agression_sexuelle: 'dextro', golden_dextro: 'dextro', gilbert: 'broxo',
    appel_dragon: 'korochiku', sainte_chastete: 'domesklufoc7', toujours_en_course: 'cinossonic', elu: 'cinossonic', glissade: 'balade', elimine: 'balade',
    promenade_tokyo: 'balade rigodrolax', abondance_ddb: 'chatte_moustache', discours_motivation: 'isssoufle_ex', pompes_funebres: 'cadavre_roti',
    coomcktail: 'dicaprisun', caprice_dieux: 'dicaprisun', blackpill: 'slavic_doomix', ba_sors: 'smokey slavic_doomix', journee_smokey: 'smokey',
    champi_magique: 'vingt_cm', socialisme: 'flooder_paca pc_gamer', invocation_milfs: 'pc_gamer', survivant_enfer: 'lunske', arc_prophetique: 'prolissou',
    legion_honneur: 'advent_force', la_boucle: 'temp_422542', momoshicoom: 'cheuns_ex', video_feets: 'dextro moderna', sake: 'ent_la_paz_ex',
  };
  const linkW = (s, c) => (SUP_LINK[c.id] && SUP_LINK[c.id].split(' ').some((id) => s && s.cards[id] && s.cards[id].n) ? 3 : 1);
  function drawFrom(pool, s) {
    const w = (c) => weightOf(c) * linkW(s, c);
    const total = pool.reduce((a, c) => a + w(c), 0);
    let r = Math.random() * total;
    for (const c of pool) { r -= w(c); if (r <= 0) return c; }
    return pool[pool.length - 1];
  }
  // La carte secrète n'entre dans le tirage que lorsqu'il ne reste plus qu'elle
  const drawPool = (s) => { const r = remaining(s); return r.some((c) => c.rarity !== 'secret') ? r.filter((c) => c.rarity !== 'secret') : r; };
  function openBooster(kind = 'normal') {
    return update((s) => {
      const pool = drawPool(s);
      if (countOf(s, kind) <= 0 || !pool.length) return null;
      if (kind === 'normal') s.boosters--; else if (kind === 'giga') s.giga--; else s.lastDaily = todayKey();
      s.opened++;
      const pulls = [];
      for (let i = 0; i < KINDS[kind].n && pool.length; i++) {
        const c = drawFrom(pool, s);
        pool.splice(pool.indexOf(c), 1);
        const holo = Math.random() < HOLO_RATE;
        s.cards[c.id] = { n: 1, holo: holo ? 1 : 0, first: Date.now(), last: Date.now() };
        pulls.push({ id: c.id, holo, isNew: true, ex: c.rarity === 'ex' });
      }
      s.history.unshift({ t: Date.now(), pulls: pulls.map((p) => p.id + (p.holo ? '*' : '')) });
      s.history = s.history.slice(0, 50);
      return pulls;
    });
  }

  /* ======================================================================
   *  STYLE
   * ==================================================================== */
  const F = "system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
  const css = `
  .bb-fab{position:fixed;right:22px;bottom:200px;z-index:2147482999;width:64px;height:64px;border:0;padding:0;cursor:pointer;background:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45));transition:transform .15s}
  .tr-champ{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:linear-gradient(#ffe27a,#d9a420);color:#3a2600;font:900 11px/1.6 ${F}}
  .dh-live .pl,.dh-tl .pl{flex-wrap:wrap}
  .tb-wrap{background:#15111f;border:2px solid #ffd25a;border-radius:16px;padding:16px 18px;max-width:96vw;overflow:auto;text-align:center}
  .tb-wrap h3{margin:0 0 12px;color:#ffd25a;font:800 20px ${F}}
  .tb{display:flex;align-items:stretch;justify-content:center;gap:22px;min-height:340px}
  .tb-col{display:flex;flex-direction:column;justify-content:space-around;gap:12px;min-width:140px}
  .tb-col.c{justify-content:center;align-items:center}
  .tb-m{position:relative;background:#241c35;border:1px solid #5b4a80;border-radius:8px;overflow:hidden;min-width:140px}
  .tb-col.l .tb-m::after,.tb-col.r .tb-m::after{content:"";position:absolute;top:50%;width:22px;border-top:2px solid #6c5a95}
  .tb-col.l .tb-m::after{right:-24px}.tb-col.r .tb-m::after{left:-24px}
  .tb-p{padding:6px 10px;font:700 13px ${F};color:#ddd;text-align:left}.tb-p+.tb-p{border-top:1px solid #3a2f55}
  .tb-p.w{background:#1f5a32;color:#b8ffd0}.tb-p.l{color:#887;text-decoration:line-through}
  .tb-cup{font-size:42px;margin-bottom:8px}.tb-champ{margin-top:10px;font:900 16px ${F};color:#ffd25a}
  .bb-btn,.bb-tab,.du-atk,.du-sup,.du-pick-c,.dh-card,.du-mini,.du-card,.bb-x,.bb-fab{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
  .bd.st.wand{background:#6b3f12;color:#ffd9a0}.bd.st.ghost{background:#5d6075;color:#fff}
  .du-evo{flex:1 1 100%;padding:12px 18px;border:0;border-radius:12px;cursor:pointer;font:900 18px ${F};letter-spacing:1px;color:#2a1a00;background:linear-gradient(90deg,#ffe27a,#ffb020,#ffe27a);background-size:200% 100%;animation:du-evo 1.6s linear infinite;box-shadow:0 0 18px rgba(255,190,40,.7)}
  @keyframes du-evo{to{background-position:-200% 0}}
  .bb-big{display:flex;align-items:center;justify-content:center;cursor:zoom-out}.bb-big img{max-width:92vw;max-height:88vh;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.7)}
  .dh-card .zm{position:absolute;right:3px;top:3px;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;font:13px/22px sans-serif;text-align:center;z-index:2}
  .bb-card.golden{background:#1a1405}.bb-card.golden>img{position:absolute;top:50%;left:50%;width:139.02%;height:71.93%;max-width:none;object-fit:fill;transform:translate(-50%,-50%) rotate(90deg)}
  .du-chat{position:absolute;right:12px;bottom:84px;z-index:40;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
  .du-chat>*{pointer-events:auto}
  .du-chat-btn{position:relative;width:46px;height:46px;border-radius:50%;border:2px solid rgba(255,210,90,.6);background:#2a1d3d;font-size:22px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.5)}
  .du-chat-btn i{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#ff3b5c;color:#fff;font:700 11px/18px sans-serif;font-style:normal}
  .du-chat-btn i:empty{display:none}
  .du-chat-box{display:none;width:min(320px,86vw);max-height:min(380px,55vh);flex-direction:column;background:#1b1426;border:1px solid rgba(255,255,255,.15);border-radius:14px;overflow:hidden;box-shadow:0 12px 34px rgba(0,0,0,.6)}
  .du-chat.on .du-chat-box{display:flex}
  .du-chat-h{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;font-weight:700;font-size:13px;background:rgba(255,255,255,.06)}
  .du-chat-x{background:none;border:0;color:#fff;cursor:pointer;font-size:14px}
  .du-chat-log{flex:1;overflow-y:auto;padding:8px 10px;font-size:13px;min-height:90px}
  .du-chat-log p{margin:0 0 6px;word-break:break-word;color:#e9e4f2}.du-chat-log p b{color:#ffd25a;margin-right:4px}.du-chat-log p.me b{color:#7fd4ff}.du-chat-log p.pend{opacity:.6}
  .du-chat-quick{display:flex;flex-wrap:wrap;gap:4px;padding:0 8px 6px}
  .du-chat-quick button{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:#fff;border-radius:12px;padding:3px 8px;font-size:12px;cursor:pointer}
  .du-chat-f{display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,.1)}
  .du-chat-f input{flex:1;min-width:0;background:#0f0b16;border:1px solid rgba(255,255,255,.18);border-radius:10px;color:#fff;padding:8px 10px;font-size:14px}
  .du-chat-f .bb-btn{padding:6px 12px}
  @media (max-width:600px){.du-chat{bottom:150px;right:8px}.du-chat-btn{width:40px;height:40px;font-size:19px}}
  .bb-shame{position:fixed;inset:0;z-index:2147483600;background:radial-gradient(circle,rgba(120,0,20,.85),rgba(0,0,0,.92));display:flex;align-items:center;justify-content:center;padding:16px;animation:bb-shame-bg 1s steps(2) 4}
  .bb-shame-in{max-width:420px;width:100%;max-height:96vh;overflow:auto;background:#1b1020;border:3px solid #ffd25a;border-radius:18px;padding:16px 18px;color:#fff;text-align:center;font-family:inherit;box-shadow:0 0 60px rgba(255,0,60,.6)}
  .bb-shame-in img{width:min(210px,45vw);border-radius:12px;transform:rotate(-4deg);box-shadow:0 10px 30px rgba(0,0,0,.6);animation:bb-shame-wob 1.6s ease-in-out infinite}
  .bb-shame-in h2{margin:10px 0 6px;font-size:22px}.bb-shame-in p{margin:6px 0;font-size:14px;line-height:1.4}
  .bb-shame-siren{font-weight:800;color:#ff5a6e;letter-spacing:.5px;margin-bottom:10px;animation:bb-shame-blink .5s steps(2) infinite}
  @keyframes bb-shame-blink{50%{color:#5ab4ff}}@keyframes bb-shame-wob{50%{transform:rotate(4deg) scale(1.04)}}@keyframes bb-shame-bg{50%{background:radial-gradient(circle,rgba(0,40,140,.85),rgba(0,0,0,.92))}}
  .bb-clown{background:rgba(255,60,90,.12);border:1px solid rgba(255,90,110,.4);color:#ffb3c0;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-weight:600}
  .bb-ver{display:inline-block;vertical-align:middle;margin-left:6px;padding:2px 8px;border-radius:10px;background:linear-gradient(135deg,#ffd25a,#ff8a3d);color:#2a1a05;font-size:12px;font-weight:800;letter-spacing:.5px}
  .bb-saverow{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 6px}
  .bb-loading{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;background:rgba(10,6,20,.6);font-family:inherit}
  .bb-loading>div{background:#1b1426;color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:16px;padding:18px 22px;width:min(360px,88vw);text-align:center;box-shadow:0 16px 40px rgba(0,0,0,.6)}
  .bb-loading p{margin:8px 0 12px;font-size:14px;color:#ddd}.bb-loading i{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin-bottom:12px}
  .bb-loading s{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd25a,#ff8a3d);transition:width .2s}
  .du-summon.s2{right:auto;left:3%;transform:rotate(-5deg)}.du-summon{position:absolute;right:3%;bottom:6%;width:40%;z-index:4;pointer-events:none;transform:rotate(5deg);filter:drop-shadow(0 6px 12px rgba(0,0,0,.6))}
  .du-summon img{width:100%;border-radius:6px;box-shadow:0 0 0 2px #ffd25a,0 0 14px rgba(255,120,60,.6)}
  .du-summon b{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);background:#1b1426;color:#fff;font:700 11px/1 sans-serif;padding:3px 6px;border-radius:8px;border:1px solid #ffd25a;white-space:nowrap}
  .du-card.golden{overflow:visible;z-index:2}.du-card.golden>img{border-radius:7px}.du-golden{position:absolute;left:-4.5%;right:-4.5%;top:0;z-index:3;pointer-events:none}.du-card.gsmall .du-golden{left:0;right:0}.du-golden img{display:block;width:100%;height:auto;aspect-ratio:1336/961;object-fit:fill;border-radius:7px;box-shadow:0 0 0 2px #ffd25a,0 0 16px rgba(255,200,60,.7),0 8px 18px rgba(0,0,0,.65)}.du-card.ko .du-golden{filter:grayscale(1) brightness(.6)}
  .du-card{position:relative}
  .dh-bots{display:flex;flex-direction:column;gap:6px;margin-top:8px}.dh-bots .pl{display:flex;align-items:center;gap:8px;justify-content:space-between}
  .bb-cat{display:inline-block;margin:2px 3px 0 0;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);font:700 11.5px/1.5 ${F};color:#eee;white-space:nowrap}
  .bb-cats{margin:6px 0}
  .dh-decks{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 10px}.dh-decks select{max-width:220px}
  .dh-catf{margin:4px 0 8px}
  .bb-fab:hover{transform:translateY(-3px) rotate(-4deg)}
  .bb-fab svg{position:absolute;inset:0}
  .bb-fab .bb-mini{position:absolute;left:15px;top:9px;width:34px;height:46px;border-radius:4px;overflow:hidden;
    background:#0b2233 var(--bb-pack) center/cover no-repeat;box-shadow:0 0 0 2px rgba(255,255,255,.55)}
  .bb-fab .bb-mini::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 6px,rgba(255,255,255,.18) 6px 8px)}
  .bb-fab .bb-mini b{display:none}
  .bb-fab .bb-badge{position:absolute;right:-2px;top:-2px;min-width:22px;height:22px;padding:0 6px;box-sizing:border-box;border-radius:11px;background:#e5322d;color:#fff;font:800 13px/22px ${F};text-align:center;box-shadow:0 0 0 2px #fff}
  .bb-fab .bb-badge.zero{background:#555}
  .bb-fab.bb-pulse .bb-mini{animation:bb-wiggle 1.2s ease-in-out 3}
  @keyframes bb-wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}

  .bb-quests{margin:10px 0 4px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}
  .bb-quests > b{color:#fff}
  .bb-q{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid rgba(255,255,255,.06);font-size:14px;color:#d8d4e8}
  .bb-q:first-of-type{border-top:0}
  .bb-q.done{color:#8ee6a6}
  .bb-q b{color:#fff;white-space:nowrap}
  .bb-toast{pointer-events:none;position:fixed;left:50%;bottom:30px;transform:translate(-50%,30px);opacity:0;z-index:2147483600;background:#1b1c24;color:#fff;font:600 15px/1.3 ${F};padding:12px 18px;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.5);transition:all .3s;border:1px solid #3a3b48}
  .bb-toast.show{opacity:1;transform:translate(-50%,0)}
  .bb-toast.gold{border-color:#f5b83d;box-shadow:0 0 0 1px #f5b83d,0 8px 30px rgba(0,0,0,.5)}

  .bb-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(8,8,12,.78);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;font:15px/1.4 ${F};color:#eceaf2}
  .bb-ov *{box-sizing:border-box}
  .bb-win{position:relative;width:min(1080px,96vw);height:min(760px,94vh);background:#16171e;border:1px solid #2e2f3b;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden}
  .bb-head{display:flex;align-items:center;gap:16px;padding:14px 18px;border-bottom:1px solid #2a2b36;background:linear-gradient(90deg,#1e1a2e,#16171e)}
  .bb-head h2{margin:0;font:800 20px/1.1 ${F};color:#fff}
  .bb-head small{display:block;font:500 12px ${F};color:#a9a6b8;margin-top:3px}
  .bb-head small a{color:#c9a8ff}
  .bb-tabs{display:flex;gap:6px;margin-left:auto}
  .bb-tab{border:0;cursor:pointer;padding:9px 14px;border-radius:9px;background:#24252f;color:#cfcbe0;font:700 14px ${F}}
  .bb-tab.on{background:#7b3fe0;color:#fff}
  .bb-tab i{font-style:normal;display:inline-block;min-width:20px;margin-left:6px;padding:1px 6px;border-radius:9px;background:rgba(0,0,0,.3);font-size:12px}
  .bb-x{border:0;background:#24252f;color:#fff;width:36px;height:36px;border-radius:9px;cursor:pointer;font:700 18px ${F}}
  .bb-x:hover,.bb-tab:hover{filter:brightness(1.2)}
  .bb-x.off{opacity:.4;text-decoration:line-through}
  .bb-body{flex:1;overflow:auto;padding:18px}
  .bb-btn{border:0;cursor:pointer;padding:11px 18px;border-radius:10px;background:#7b3fe0;color:#fff;font:800 15px ${F}}
  .bb-btn:hover{filter:brightness(1.12)}
  .bb-btn:disabled,.bb-btn.gold:disabled{background:#3a3b48;color:#8d8a9c;cursor:not-allowed;filter:none}
  .bb-btn.ghost{background:#24252f;color:#e2def0}
  .bb-btn.gold{background:linear-gradient(#ffd25a,#e59a19);color:#3b2400}

  /* ---- onglet boosters ---- */
  .bb-shop{display:grid;grid-template-columns:300px 1fr;gap:28px;align-items:start}
  .bb-pile{position:relative;height:400px;display:flex;align-items:center;justify-content:center}
  .bb-pile .bb-pack{position:absolute}
  .bb-kinds{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-top:14px}
  .bb-kind{display:flex;gap:10px;align-items:center;padding:9px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}
  .bb-kind img{width:52px;border-radius:5px;box-shadow:0 3px 10px rgba(0,0,0,.4);flex:none}
  .bb-kind .kb{display:flex;flex-direction:column;gap:3px;min-width:0}
  .bb-kind .kb b{color:#fff;font-size:14px}
  .bb-kind .kb small{color:#a9a6b8;font-size:11px}
  .bb-kind .kc{color:#ffd25a;font-weight:700;font-size:12px}
  .bb-kind .kbtn{display:flex;gap:6px;margin-top:3px}
  .bb-kind .kbtn .bb-btn{padding:6px 11px;font-size:12px}
  .bb-kind[data-k="giga"]{background:linear-gradient(135deg,rgba(80,170,255,.12),rgba(255,255,255,.04));border-color:rgba(120,190,255,.3)}
  .bb-kind[data-k="daily"]{background:linear-gradient(135deg,rgba(190,110,255,.12),rgba(255,255,255,.04));border-color:rgba(200,140,255,.3)}
  .bb-row.many{gap:14px}
  .bb-row.many .bb-flip{--cw:min(185px,17vw)}
  .bb-count{font:900 46px/1 ${F};color:#fff}
  .bb-count span{font-size:16px;font-weight:600;color:#a9a6b8;margin-left:6px}
  .bb-prog{margin:18px 0 6px;height:14px;border-radius:7px;background:#262733;overflow:hidden}
  .bb-prog i{display:block;height:100%;background:linear-gradient(90deg,#7b3fe0,#e04aa0);border-radius:7px;transition:width .4s}
  .bb-muted{color:#a9a6b8;font-size:14px}
  .bb-stats{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}
  .bb-stat{background:#1f2029;border:1px solid #2c2d39;border-radius:10px;padding:10px 14px;min-width:110px}
  .bb-stat b{display:block;font:800 22px/1.1 ${F};color:#fff}
  .bb-stat span{font-size:12px;color:#a9a6b8}
  .bb-hist{margin-top:10px}
  .bb-hist div{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #23242e;font-size:13px;color:#bdb9cc}
  .bb-hist img{width:28px;height:39px;object-fit:cover;border-radius:3px}
  .bb-hist img.holo{box-shadow:0 0 0 2px #ffd25a}

  /* ---- booster (paquet) ---- */
  .bb-pack{--w:210px;--cut:8.2%;width:var(--w);aspect-ratio:800/1462;position:relative;border-radius:10px;cursor:pointer;overflow:hidden;background:#0b2233;
    box-shadow:0 14px 34px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08);transition:transform .2s}
  .bb-pack>img{width:100%;height:100%;display:block;pointer-events:none;user-select:none;-webkit-user-drag:none}
  .bb-pack::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:2;
    background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.16) 47%,rgba(255,255,255,.04) 53%,transparent 62%) -150% 0/250% 100% no-repeat;animation:bb-gloss 4.5s ease-in-out infinite}
  @keyframes bb-gloss{0%,55%{background-position:-150% 0}100%{background-position:150% 0}}
  .bb-pack.idle:hover{transform:translateY(-6px) rotate(-1.5deg)}
  .bb-pack.bb-enter{animation:bb-in .55s cubic-bezier(.2,1.3,.4,1)}
  @keyframes bb-in{from{transform:scale(.55) translateY(60px);opacity:0}}
  .bb-tearwrap{position:relative;--cut:8.2%}
  .bb-cutzone{position:absolute;left:0;right:0;top:calc(var(--cut) - 7%);height:14%;z-index:7;cursor:crosshair;touch-action:none}
  .bb-guide{position:absolute;left:5%;right:5%;top:var(--cut);height:0;border-top:2px dashed rgba(255,255,255,.75);z-index:5;transition:opacity .2s;filter:drop-shadow(0 0 4px rgba(255,255,255,.8))}
  .bb-guide i{position:absolute;top:-17px;left:0;font:normal 22px/1 sans-serif;animation:bb-guide 1.6s ease-in-out infinite}
  @keyframes bb-guide{0%{left:-2%;opacity:0}15%{opacity:1}85%{opacity:1}100%{left:92%;opacity:0}}
  .bb-trail{position:absolute;left:0;top:calc(var(--cut) - 3px);height:6px;width:0;z-index:6;border-radius:3px;pointer-events:none;
    background:linear-gradient(90deg,rgba(255,255,255,.2),#fff 35%,#fff);box-shadow:0 0 8px 2px #ffd0f6,0 0 20px 7px rgba(190,120,255,.75)}
  .bb-trail::after{content:"";position:absolute;right:-9px;top:-6px;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle,#fff 0 30%,rgba(255,200,250,.9) 45%,transparent 70%)}
  .bb-slash{position:absolute;left:-5%;right:-5%;top:var(--cut);height:4px;margin-top:-2px;z-index:8;pointer-events:none;background:#fff;
    box-shadow:0 0 18px 8px #fff,0 0 40px 18px rgba(200,140,255,.85);animation:bb-slash .35s ease-out forwards}
  @keyframes bb-slash{0%{transform:scaleX(.2);opacity:1}40%{transform:scaleX(1);opacity:1;height:8px;margin-top:-4px}100%{opacity:0;height:2px}}
  .bb-pack.cut-body{clip-path:inset(var(--cut) 0 0 0 round 0 0 10px 10px)}
  .bb-pack.cut-top{position:absolute!important;left:0;top:0;pointer-events:none;clip-path:inset(0 0 calc(100% - var(--cut)) 0);transform-origin:20% 4%;
    animation:bb-fly .95s cubic-bezier(.2,.7,.3,1) forwards}
  .bb-pack.cut-top::after{display:none}
  @keyframes bb-fly{0%{transform:none}25%{transform:translate(3%,-9%) rotate(5deg)}100%{transform:translate(65%,-60%) rotate(32deg) scale(.9);opacity:0}}
  .bb-emerge{position:absolute;z-index:0;left:9%;width:82%;top:calc(var(--cut) + 3%);aspect-ratio:961/1336;transition:transform .75s cubic-bezier(.2,.9,.25,1.05)}
  .bb-emerge .face{position:absolute;inset:0;border-radius:4.5%/3.2%}
  .bb-emerge .face:nth-child(2){transform:translate(3px,-4px) rotate(-1.5deg)}
  .bb-emerge .face:nth-child(3){transform:translate(-3px,-8px) rotate(1.5deg)}
  .bb-emerge.out{transform:translateY(-42%)}
  .bb-emerge.up2{transform:translateY(-50%) scale(1.04);transition-duration:.45s}
  .bb-pack.sink{transition:transform .55s ease-in,opacity .55s ease-in;transform:translateY(70%);opacity:0}
  .bb-pile .bb-pack::after{animation-delay:1s}

  /* ---- scène d'ouverture ---- */
  .bb-stage{position:absolute;inset:0;z-index:20;overflow:hidden;background:radial-gradient(circle at 50% 40%,#2b1d4a,#0e0e14 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px}
  .bb-stage .hint{color:#cfc9e6;font-weight:600}
  .bb-row{display:flex;gap:22px;justify-content:center;flex-wrap:wrap;perspective:1200px}
  .bb-flip{--cw:min(230px,26vw);width:var(--cw);aspect-ratio:961/1336;position:relative;cursor:pointer;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.3,1.4,.5,1);
    animation:bb-deal .5s ease-out backwards}
  @keyframes bb-deal{from{transform:translateY(80px) scale(.6);opacity:0}}
  .bb-flip.up{transform:rotateY(180deg)}
  .bb-flip .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:4.5%/3.2%}
  .bb-flip .front{transform:rotateY(180deg)}
  .bb-flip.up.isnew .front{box-shadow:0 0 0 3px #ffd25a,0 0 30px rgba(255,210,90,.7)}
  .bb-tag{position:absolute;left:50%;top:-14px;transform:translateX(-50%) rotateY(180deg);z-index:6;padding:4px 10px;border-radius:12px;font:900 12px ${F};letter-spacing:1px;white-space:nowrap;backface-visibility:hidden}
  .bb-tag.new{background:#ffd25a;color:#3b2400}
  .bb-tag.dup{background:#3a3b48;color:#ddd}
  .bb-tag.holo{background:linear-gradient(90deg,#ff7ac8,#7ad8ff,#b6ff7a,#ffd25a);color:#222}

  /* ---- dos de carte (original) ---- */
  .bb-back{background:radial-gradient(circle at 50% 50%,#3a1f78 0 22%,transparent 23%),
    repeating-conic-gradient(from 0deg at 50% 50%,#24124d 0 10deg,#2d1760 10deg 20deg);
    box-shadow:inset 0 0 0 7px #e8e2f5,inset 0 0 0 9px #7b3fe0,0 10px 26px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;flex-direction:column;overflow:hidden}
  .bb-back b{font:900 clamp(22px,3vw,38px)/1 ${F};color:#ffd25a;letter-spacing:3px;text-shadow:0 2px 0 #000;z-index:1}
  .bb-back span{font:700 clamp(10px,1vw,13px) ${F};color:#e8e2f5;letter-spacing:3px;margin-top:6px;z-index:1}

  /* ---- carte ---- */
  .bb-card{position:relative;width:100%;height:100%;border-radius:4.5%/3.2%;overflow:hidden;background:#111;box-shadow:0 10px 26px rgba(0,0,0,.5)}
  .bb-card img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;user-select:none}
  .bb-card .shine{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .2s}
  .bb-card.holo .shine{opacity:1;mix-blend-mode:color-dodge;
    background:linear-gradient(115deg,transparent 20%,rgba(255,90,190,.32) 32%,rgba(80,200,255,.32) 42%,rgba(150,255,90,.28) 52%,rgba(255,210,70,.32) 62%,transparent 75%);
    background-size:250% 250%;background-position:var(--mx,50%) var(--my,50%);animation:bb-holo 5s linear infinite}
  .bb-card.holo .glint{position:absolute;inset:0;pointer-events:none;mix-blend-mode:overlay;
    background:repeating-linear-gradient(60deg,rgba(255,255,255,0) 0 6px,rgba(255,255,255,.10) 6px 7px),radial-gradient(circle at var(--mx,50%) var(--my,30%),rgba(255,255,255,.35),transparent 40%)}
  @keyframes bb-holo{0%{background-position:0% 0%}50%{background-position:100% 100%}100%{background-position:0% 0%}}

  /* ---- classeur ---- */
  .bb-tools{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px}
  .bb-tools label{font-size:13px;color:#a9a6b8;display:flex;align-items:center;gap:6px}
  .bb-tools select{background:#24252f;color:#eee;border:1px solid #363746;border-radius:8px;padding:7px 9px;font:600 14px ${F}}
  .bb-tools .sp{flex:1}
  .bb-chip{padding:7px 12px;border-radius:8px;background:#24252f;border:1px solid #363746;font-weight:700;font-size:14px}
  .bb-binder{display:flex;gap:0;justify-content:center;align-items:stretch}
  .bb-page{position:relative;flex:0 1 auto;width:calc((min(760px,94vh) - 250px) / 1.39 + 76px);max-width:50%;background:linear-gradient(#22232d,#1c1d26);border:1px solid #33344a;padding:18px 18px 18px 34px;
    display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-content:start}
  .bb-page:first-child{border-radius:12px 0 0 12px}
  .bb-page:last-child{border-radius:0 12px 12px 0}
  .bb-page:only-child{border-radius:12px}
  .bb-page::before{content:"";position:absolute;left:10px;top:12%;bottom:12%;width:10px;
    background:radial-gradient(circle,#0d0d12 0 4px,#3b3c50 5px,transparent 6px) 0 0/10px 33.33% repeat-y}
  .bb-page + .bb-page{padding-left:18px;padding-right:34px;border-left:2px solid #0d0d12}
  .bb-page + .bb-page::before{left:auto;right:10px}
  .bb-slot{position:relative;aspect-ratio:961/1336;border-radius:6px;background:rgba(255,255,255,.035);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),inset 0 2px 8px rgba(0,0,0,.4)}
  .bb-slot.own{cursor:zoom-in}
  .bb-slot.own .bb-card{transition:transform .15s}
  .bb-slot.own:hover .bb-card{transform:translateY(-4px) scale(1.03)}
  .bb-slot.miss{display:flex;flex-direction:column;align-items:center;justify-content:center;color:#5e5c70;font:800 14px ${F}}
  .bb-slot.miss b{font-size:30px;color:#3f3e50}
  .bb-slot.void{background:rgba(255,255,255,.015)}
  .bb-slot .n{position:absolute;right:-6px;top:-6px;z-index:3;min-width:24px;height:24px;padding:0 6px;border-radius:12px;background:#e5322d;color:#fff;font:800 12px/24px ${F};text-align:center;box-shadow:0 0 0 2px #16171e}
  .bb-slot .hs{position:absolute;left:-6px;top:-6px;z-index:3;width:24px;height:24px;border-radius:12px;background:linear-gradient(135deg,#ff7ac8,#7ad8ff,#ffd25a);font:900 13px/24px ${F};text-align:center;color:#222;box-shadow:0 0 0 2px #16171e}
  .bb-sort-mode .bb-slot{cursor:grab}
  .bb-sort-mode .bb-slot.drag{opacity:.35}
  .bb-sort-mode .bb-slot.over{box-shadow:0 0 0 3px #7b3fe0}
  .bb-pager{display:flex;justify-content:center;align-items:center;gap:14px;margin-top:14px;font-weight:700}
  .bb-empty{text-align:center;color:#a9a6b8;margin:30px}

  /* ---- zoom ---- */
  .bb-zoom{position:absolute;inset:0;z-index:30;background:rgba(6,6,10,.92);display:flex;align-items:center;justify-content:center;gap:30px}
  .bb-zoom .zc{height:min(78vh,640px);aspect-ratio:961/1336;transition:transform .08s;transform-style:preserve-3d}
  .bb-zoom .zi{width:280px;color:#d8d4e8}
  .bb-zoom .zi h3{margin:0 0 4px;font:900 26px ${F};color:#fff}
  .bb-zoom .zi .ty{display:inline-block;padding:3px 10px;border-radius:10px;color:#fff;font-weight:800;font-size:13px;margin-bottom:12px}
  .bb-zoom .zi p{margin:6px 0;font-size:14px}
  .bb-zoom .zi .row{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
  .bb-zoom .nav{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:23px;border:0;background:#24252f;color:#fff;font:800 22px ${F};cursor:pointer}
  .bb-zoom .nav.l{left:16px}.bb-zoom .nav.r{right:16px}
  .bb-zoom .bb-x{position:absolute;right:16px;top:16px}

  /* ---- cartes ex : électricité ---- */
  .bb-zap{position:absolute;left:-34px;top:-34px;width:calc(100% + 68px);height:calc(100% + 68px);pointer-events:none;z-index:8;overflow:visible}
  .bb-zap path{fill:none;stroke-linecap:round;stroke-linejoin:round}
  .bb-zap .g{stroke:#6fd6ff;stroke-width:7;opacity:.45;filter:blur(3px)}
  .bb-zap .m{stroke:#bff0ff;stroke-width:3;opacity:.9}
  .bb-zap .c{stroke:#fff;stroke-width:1.3}
  .bb-flash{position:absolute;inset:0;z-index:25;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.95),rgba(140,220,255,.55) 35%,rgba(255,225,80,.15) 60%,transparent 75%);animation:bb-flash .7s ease-out forwards}
  @keyframes bb-flash{0%{opacity:0}8%{opacity:1}20%{opacity:.25}30%{opacity:.9}100%{opacity:0}}
  .bb-jolt{animation:bb-jolt .45s linear}
  @keyframes bb-jolt{0%,100%{translate:0 0}15%{translate:-5px 2px}30%{translate:5px -3px}45%{translate:-4px -2px}60%{translate:4px 3px}75%{translate:-2px 1px}}
  .bb-flip.charged .bb-back{animation:bb-charge 1.1s ease-in-out infinite}
  .bb-flip.charged[data-fx="horror"] .bb-back{animation-duration:2.2s}
  @keyframes bb-charge{0%,100%{box-shadow:inset 0 0 0 7px #e8e2f5,inset 0 0 0 9px #7b3fe0,0 0 14px 2px color-mix(in srgb,var(--fxc,#6fd6ff) 45%,transparent)}50%{box-shadow:inset 0 0 0 7px #fff,inset 0 0 0 9px var(--fxc,#6fd6ff),0 0 30px 8px color-mix(in srgb,var(--fxc,#6fd6ff) 90%,transparent)}}
  .bb-flip.charged:hover{animation:bb-buzz .25s linear infinite}
  @keyframes bb-buzz{0%,100%{translate:0 0}25%{translate:-2px 1px}50%{translate:2px -1px}75%{translate:-1px -1px}}
  .bb-flip.up.isex .front{box-shadow:0 0 0 3px var(--fxc,#6fd6ff),0 0 26px 6px color-mix(in srgb,var(--fxc,#6fd6ff) 75%,transparent),0 0 60px rgba(255,225,80,.3)}
  .bb-tag.ex{background:linear-gradient(90deg,#ffe14d,#fff,var(--fxc,#6fd6ff));color:#14203a;box-shadow:0 0 12px var(--fxc,#6fd6ff)}
  .bb-slot.isex .bb-card{box-shadow:0 0 0 2px var(--fxc,#6fd6ff),0 0 16px 3px color-mix(in srgb,var(--fxc,#6fd6ff) 60%,transparent);animation:bb-exglow 2.4s ease-in-out infinite}
  @keyframes bb-exglow{0%,100%{box-shadow:0 0 0 2px var(--fxc,#6fd6ff),0 0 10px 2px color-mix(in srgb,var(--fxc,#6fd6ff) 45%,transparent)}50%{box-shadow:0 0 0 2px #fff,0 0 22px 6px color-mix(in srgb,var(--fxc,#6fd6ff) 85%,transparent)}}
  .bb-slot .exb{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);z-index:3;padding:2px 8px;border-radius:9px;background:linear-gradient(90deg,#ffe14d,var(--fxc,#6fd6ff));color:#14203a;font:900 11px ${F};box-shadow:0 0 0 2px #16171e}
  .bb-slot.miss.isex{box-shadow:inset 0 0 0 1px rgba(110,214,255,.35),inset 0 2px 8px rgba(0,0,0,.4)}
  .bb-slot.miss.isex b{color:#34506a}
  .bb-hist img.ex{box-shadow:0 0 0 2px #6fd6ff,0 0 8px #6fd6ff}
  .bb-zoom .zc{position:relative}

  .bb-io textarea{width:100%;height:90px;background:#101117;color:#ddd;border:1px solid #363746;border-radius:8px;padding:8px;font:12px ui-monospace,Consolas,monospace}
  .bb-io{margin-top:22px;padding-top:16px;border-top:1px solid #2a2b36}
  .bb-io summary{cursor:pointer;color:#a9a6b8;font-weight:700}
  @media (max-width:760px){.bb-shop{grid-template-columns:1fr}.bb-page + .bb-page{display:none}.bb-page{border-radius:12px!important}.bb-zoom{flex-direction:column}.bb-zoom .zc{height:56vh}}

  /* =============== CLASSEUR : couverture, pochettes, anneaux, tourner de page =============== */
  .bb-binder{position:relative;width:max-content;max-width:100%;margin:0 auto;padding:16px;perspective:2400px;border-radius:20px;
    background:radial-gradient(130% 90% at 25% 0%,#3b2a63 0%,#21173a 55%,#160f27 100%);
    box-shadow:0 22px 48px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.08),inset 0 0 0 1px rgba(255,255,255,.05)}
  .bb-binder::before{content:"";position:absolute;inset:7px;border:2px dashed rgba(201,168,255,.30);border-radius:14px;pointer-events:none}
  .bb-binder.two::after{content:"";position:absolute;top:16px;bottom:16px;left:50%;width:22px;margin-left:-11px;pointer-events:none;z-index:1;
    background:linear-gradient(90deg,rgba(0,0,0,0),rgba(0,0,0,.55) 45%,rgba(0,0,0,.55) 55%,rgba(0,0,0,0))}
  .bb-page{width:calc((min(760px,94vh) - 320px) / 1.39 + 56px);max-width:none;padding:16px 16px 24px;gap:12px;border:0;
    background:linear-gradient(180deg,#1d1c27,#15141c);box-shadow:inset 0 0 0 1px rgba(255,255,255,.05)}
  .bb-page::before{display:none}
  .bb-page.left{border-radius:9px 3px 3px 9px;box-shadow:inset -22px 0 26px -16px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,255,255,.05)}
  .bb-page.right{border-radius:3px 9px 9px 3px;padding-left:16px;padding-right:16px;border-left:0;box-shadow:inset 22px 0 26px -16px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,255,255,.05)}
  .bb-page.single{border-radius:9px;padding-left:34px}
  .bb-pnum{position:absolute;bottom:5px;font:700 11px ${F};color:#6c6888;letter-spacing:.3px}
  .bb-page.left .bb-pnum,.bb-page.single .bb-pnum{left:16px}
  .bb-page.right .bb-pnum{right:16px}
  .bb-rings{position:absolute;top:16px;bottom:16px;left:50%;width:0;z-index:7;pointer-events:none}
  .bb-binder.one .bb-rings{left:34px}
  .bb-rings i{position:absolute;left:-24px;width:48px;height:13px;border-radius:7px;
    background:linear-gradient(180deg,#fbfbff 0%,#c9c9d6 30%,#77778a 55%,#a9a9ba 75%,#e8e8f2 100%);
    box-shadow:0 3px 5px rgba(0,0,0,.6),inset 0 0 0 1px rgba(0,0,0,.25)}
  .bb-rings i:nth-child(1){top:16%}.bb-rings i:nth-child(2){top:50%;margin-top:-6px}.bb-rings i:nth-child(3){bottom:16%}
  .bb-binder.one .bb-rings i{left:-30px;width:40px}
  .bb-slot{border-radius:6px;background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.02));
    box-shadow:inset 0 0 0 1px rgba(255,255,255,.11),0 1px 0 rgba(0,0,0,.5)}
  .bb-slot::before{content:"";position:absolute;left:4%;right:4%;top:8%;height:1px;background:rgba(255,255,255,.16);z-index:4;pointer-events:none}
  .bb-slot.own::after{content:"";position:absolute;inset:0;border-radius:6px;pointer-events:none;z-index:2;
    background:linear-gradient(125deg,rgba(255,255,255,.18) 0%,rgba(255,255,255,.05) 26%,transparent 38%,transparent 72%,rgba(255,255,255,.08) 86%,transparent 100%)}
  .bb-slot.void::before{display:none}
  .bb-slot.miss{color:#55526b;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),inset 0 0 0 5px rgba(0,0,0,.18),0 1px 0 rgba(0,0,0,.5)}
  .bb-slot.miss b{color:#3e3b52}
  .bb-leaf{position:absolute;z-index:6;transform-style:preserve-3d;pointer-events:none}
  .bb-leaf.next{transform-origin:left center;animation:bb-turn-next .75s cubic-bezier(.45,.05,.3,1) forwards}
  .bb-leaf.prev{transform-origin:right center;animation:bb-turn-prev .75s cubic-bezier(.45,.05,.3,1) forwards}
  .bb-leaf.solo{transform-origin:left center}
  @keyframes bb-turn-next{0%{transform:rotateY(0)}50%{transform:rotateY(-90deg) translateZ(18px)}100%{transform:rotateY(-180deg)}}
  @keyframes bb-turn-prev{0%{transform:rotateY(0)}50%{transform:rotateY(90deg) translateZ(18px)}100%{transform:rotateY(180deg)}}
  .bb-leaf .lf{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
  .bb-leaf .lf .bb-page{width:100%;height:100%}
  .bb-leaf .back{transform:rotateY(180deg)}
  .bb-leaf .lf::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit}
  .bb-leaf.next .front::after{background:linear-gradient(90deg,rgba(0,0,0,.65),rgba(0,0,0,0) 70%);animation:bb-shade-a .75s ease-in forwards}
  .bb-leaf.next .back::after{background:linear-gradient(270deg,rgba(0,0,0,.65),rgba(0,0,0,0) 70%);animation:bb-shade-b .75s ease-out forwards}
  .bb-leaf.prev .front::after{background:linear-gradient(270deg,rgba(0,0,0,.65),rgba(0,0,0,0) 70%);animation:bb-shade-a .75s ease-in forwards}
  .bb-leaf.prev .back::after{background:linear-gradient(90deg,rgba(0,0,0,.65),rgba(0,0,0,0) 70%);animation:bb-shade-b .75s ease-out forwards}
  @keyframes bb-shade-a{0%{opacity:0}50%{opacity:1}100%{opacity:1}}
  @keyframes bb-shade-b{0%{opacity:1}50%{opacity:1}100%{opacity:0}}
  .bb-leaf .bb-zap{display:none}

  /* =============== ANIMATIONS DES CARTES EX =============== */
  .bb-fx{position:absolute;inset:0;pointer-events:none;z-index:30;overflow:hidden}
  .bb-fxl{position:absolute;inset:-30px;pointer-events:none;z-index:9;overflow:visible}
  .bb-pt{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity}
  .bb-pt svg{display:block;width:100%;height:100%;overflow:visible}
  .bb-pt.fly{border-radius:50%;background:radial-gradient(circle,#fffbd0 0 18%,#ffd34d 35%,rgba(255,200,40,.35) 60%,transparent 72%)}
  .bb-pt.streak{height:3px;border-radius:2px;background:linear-gradient(90deg,transparent,rgba(170,225,255,.95),transparent)}
  .bb-dark{position:absolute;inset:0;z-index:28;background:#000;opacity:0;pointer-events:none}
  .bb-dragon{position:absolute;inset:0;pointer-events:none;z-index:31}
  .bb-dragon .dg-seg{position:absolute;left:0;top:0;border-radius:50%;opacity:0;background:radial-gradient(circle at 38% 30%,#fff7c8 0 12%,#ffd34d 34%,#d99a1c 64%,#7a4a08 100%);box-shadow:0 0 14px rgba(255,190,40,.75)}
  .bb-dragon .dg-seg.fin::after{content:"";position:absolute;left:28%;top:-48%;width:44%;height:66%;background:linear-gradient(#ffb020,#ff7a10);clip-path:polygon(50% 0,100% 100%,0 100%);opacity:.95}
  .bb-dragon .dg-seg.leg::before{content:"";position:absolute;left:20%;top:78%;width:55%;height:75%;background:linear-gradient(#ffd34d,#b97512);clip-path:polygon(30% 0,70% 0,80% 70%,100% 100%,60% 85%,40% 100%,20% 85%,0 100%,20% 70%);transform:rotate(-25deg)}
  .bb-dragoncv{position:absolute;left:0;top:0;pointer-events:none;z-index:31}
  .bb-dragon .dg-spr{position:absolute;left:0;top:0;transform-origin:50% 50%;filter:drop-shadow(0 0 14px rgba(255,190,40,.85)) drop-shadow(0 0 3px rgba(255,240,180,.9))}
  .bb-dragon .dg-sl{position:absolute;left:0;width:100%;background-repeat:no-repeat}
  .bb-dragon .dg-head{position:absolute;left:0;top:0;opacity:0;transform-origin:0 0;filter:drop-shadow(0 0 10px rgba(255,190,40,.9))}
  .bb-dragon .dg-svg{width:100%;height:auto;display:block;overflow:visible}
  .bb-goldsky{position:absolute;inset:0;z-index:28;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 40%,rgba(255,200,60,.35),rgba(140,70,0,.25) 50%,transparent 80%)}
  .bb-flash.gold{background:radial-gradient(circle,#fff,rgba(255,230,140,.9) 30%,rgba(255,170,30,.45) 55%,transparent 78%)}
  .bb-casino{position:absolute;inset:0;z-index:28;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 45%,rgba(255,80,150,.35),rgba(150,0,40,.45) 45%,rgba(20,0,10,.6) 85%)}
  .bb-strings{position:absolute;inset:0;z-index:29;pointer-events:none}
  .bb-strings i{position:absolute;top:0;width:2px;transform-origin:50% 0;transform:scaleY(0);background:linear-gradient(rgba(255,255,255,.95),rgba(255,220,240,.5) 80%,transparent);box-shadow:0 0 6px rgba(255,200,230,.8)}
  .bb-nnn{position:absolute;z-index:30;pointer-events:none;white-space:nowrap;font:900 clamp(26px,5.5vw,64px)/1 system-ui,sans-serif;letter-spacing:1px;-webkit-text-stroke:3px #111;paint-order:stroke fill;text-shadow:0 4px 0 #111,0 0 18px rgba(255,120,190,.7)}
  .bb-heat{position:absolute;inset:0;z-index:28;pointer-events:none;opacity:0;background:radial-gradient(130% 80% at 50% 100%,rgba(255,120,20,.55),rgba(200,20,0,.4) 45%,rgba(40,0,0,.2) 100%);mix-blend-mode:screen}
  .bb-seal{position:absolute;z-index:30;pointer-events:none;width:240px;height:240px;border-radius:50%;opacity:0;display:flex;align-items:center;justify-content:center;
    border:6px solid #ffcf40;box-shadow:0 0 30px #ff5a00,inset 0 0 30px rgba(255,90,0,.8),0 0 0 10px rgba(255,60,0,.35);background:radial-gradient(circle,rgba(255,200,60,.25),rgba(255,40,0,.15) 60%,transparent 72%)}
  .bb-seal b{font:900 26px/1 system-ui,sans-serif;color:#fff3c0;letter-spacing:3px;text-shadow:0 0 10px #ff6a00,0 0 22px #ff2a00}
  .bb-flash.rainbow{background:radial-gradient(circle,#fff,rgba(255,240,250,.9) 25%,rgba(255,140,220,.45) 45%,rgba(120,200,255,.3) 60%,transparent 78%)}
  .bb-shine{position:absolute;inset:30px;border-radius:6%;pointer-events:none;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;
    background:linear-gradient(105deg,transparent 0%,transparent 42%,rgba(255,255,255,.6) 48%,rgba(255,250,215,.5) 50%,transparent 56%,transparent 100%);background-size:300% 100%;
    animation:bb-shine 3.2s ease-in-out infinite;filter:drop-shadow(0 0 2px rgba(255,255,255,.6))}
  @keyframes bb-shine{0%{background-position:110% 0}55%,100%{background-position:-10% 0}}
  .bb-slot.miss.secret{background:linear-gradient(135deg,rgba(255,77,109,.18),rgba(255,225,77,.15),rgba(62,201,255,.18),rgba(255,107,214,.18))}
  .bb-slot.miss.secret small{display:block;font-size:10px;opacity:.75;margin-top:4px;padding:0 6px;text-align:center}
  .bb-sky{position:absolute;inset:0;z-index:27;pointer-events:none;overflow:hidden;opacity:0;background:linear-gradient(180deg,#4fa8f0 0%,#8fd0ff 45%,#d9f1ff 100%)}
  .bb-bgcloud{position:absolute;left:0}
  .bb-bgcloud svg,.bb-rider svg.cl,.bb-pt svg.cl{width:100%;height:auto;display:block;filter:drop-shadow(0 6px 10px rgba(40,90,150,.25))}
  .bb-rider{position:absolute;left:0;top:0;width:220px;height:205px;z-index:29;pointer-events:none}
  .bb-rider svg.cl{position:absolute;left:0;bottom:0}
  .bb-rider .pt{position:absolute;left:56px;top:4px;width:108px;height:108px;border-radius:50%;border:3px solid #fff;box-shadow:0 4px 14px rgba(0,40,90,.35);background-repeat:no-repeat;background-color:#bfe3ff}
  .bb-rider .halo{position:absolute;left:30px;top:58px;width:160px;height:48px;border-radius:50%;border:9px solid #ffd93b;box-shadow:0 0 12px rgba(255,220,80,.8)}
  .bb-guys{position:absolute;left:0;right:0;bottom:0;height:30%;z-index:29;pointer-events:none}
  .bb-guys .guy{position:absolute;bottom:0;transform:translate(-50%,110%)}
  .bb-guys .guy svg{width:100%;height:auto;display:block;overflow:visible}
  .bb-guys .hd{transform-box:fill-box;transform-origin:50% 100%;transition:transform .12s linear}
  .bb-guys .bub{position:absolute;left:50%;bottom:92%;background:#fff;color:#1b2340;font:800 15px/1.1 system-ui,sans-serif;padding:6px 10px;border-radius:14px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,.2)}
  .bb-eyes{position:absolute;z-index:29;pointer-events:none;display:flex;gap:46px;opacity:0;transform:translate(-50%,-50%)}
  .bb-eyes i{width:22px;height:14px;border-radius:50%;background:radial-gradient(ellipse at 50% 50%,#fff 0 18%,#ffe36b 32%,#ff9a1f 55%,rgba(255,80,0,.0) 72%);
    box-shadow:0 0 18px 6px rgba(255,190,60,.55)}
  .bb-jump{position:absolute;left:50%;top:50%;width:min(70vh,560px);height:min(70vh,560px);margin:calc(min(70vh,560px) / -2) 0 0 calc(min(70vh,560px) / -2);z-index:31;pointer-events:none;
    background-size:175% auto;background-position:50% 17%;background-repeat:no-repeat;border-radius:12px;
    -webkit-mask:radial-gradient(closest-side,#000 62%,transparent 100%);mask:radial-gradient(closest-side,#000 62%,transparent 100%);filter:contrast(1.25) saturate(1.2)}
  .bb-whitebars{position:absolute;inset:0;z-index:32;pointer-events:none;background:#000}
  .bb-whitebars i{position:absolute;left:0;right:0;background:#fff;box-shadow:0 0 12px #fff}
  .bb-static{position:absolute;inset:0;width:100%;height:100%;z-index:31;pointer-events:none;image-rendering:pixelated}
  .bb-flash.red{background:radial-gradient(circle,rgba(255,255,255,.9),rgba(255,40,60,.6) 35%,rgba(120,0,20,.25) 60%,transparent 78%)}
  .bb-flash.pink{background:radial-gradient(circle,rgba(255,255,255,.95),rgba(255,120,170,.55) 38%,rgba(255,200,220,.18) 62%,transparent 78%)}
  .bb-flash.green{background:radial-gradient(circle,rgba(255,255,230,.9),rgba(150,230,90,.5) 38%,rgba(255,220,90,.15) 62%,transparent 78%)}
  .bb-glitch .bb-card{animation:bb-glitch .65s steps(1) 1}
  @keyframes bb-glitch{0%{filter:drop-shadow(5px 0 #ff2a4a) drop-shadow(-5px 0 #2ad8ff);transform:translate(3px,-2px);clip-path:inset(0 0 55% 0)}
    15%{filter:drop-shadow(-6px 0 #ff2a4a) drop-shadow(6px 0 #2ad8ff);transform:translate(-4px,1px);clip-path:inset(30% 0 20% 0)}
    30%{filter:none;transform:none;clip-path:none}45%{filter:drop-shadow(3px 0 #ff2a4a) drop-shadow(-3px 0 #2ad8ff);transform:translate(2px,2px);clip-path:inset(60% 0 0 0)}
    60%{filter:none;transform:none;clip-path:none}75%{filter:drop-shadow(-2px 0 #ff2a4a) drop-shadow(2px 0 #2ad8ff);transform:translate(-1px,0)}100%{filter:none;transform:none;clip-path:none}}
  .bb-pop{animation:bb-pop .6s cubic-bezier(.3,1.8,.5,1)}
  @keyframes bb-pop{0%{scale:1}35%{scale:1.12}100%{scale:1}}
  .bb-sway{animation:bb-sway 1.2s ease-in-out}
  @keyframes bb-sway{0%,100%{rotate:0deg}20%{rotate:-4deg}45%{rotate:3deg}70%{rotate:-2deg}}
  @media (prefers-reduced-motion:reduce){.bb-glitch .bb-card,.bb-pop,.bb-sway{animation:none}}

  /* =============== PARTAGE =============== */
  .bb-btn small{font-size:11px;opacity:.7;margin-left:6px;font-weight:700}
  .bb-next{font-size:16px!important;padding:12px 22px!important}
  .bb-share-in{display:flex;flex-direction:column;align-items:center;gap:12px;max-width:92%}
  .bb-share-img{max-width:100%;max-height:62vh;border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.6)}
  .bb-share-in .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .bb-share-in a.bb-btn{text-decoration:none;display:inline-block}

  /* =============== DUELS : onglet =============== */
  .dh{display:grid;grid-template-columns:1.25fr 1fr;gap:22px;align-items:start}
  .dh h3{margin:0 0 6px;font:800 18px ${F};color:#fff}
  .dh h4{margin:16px 0 8px;font:700 14px ${F};color:#cfcbe0}
  .dh-sel{display:flex;gap:10px;align-items:center;margin:12px 0}
  .dh-slot{width:70px;aspect-ratio:961/1336;border-radius:6px;overflow:hidden;box-shadow:0 0 0 2px #7b3fe0,0 6px 14px rgba(0,0,0,.5)}
  .dh-slot img{width:100%;height:100%;object-fit:cover;display:block}
  .dh-slot.empty{display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 2px rgba(255,255,255,.12);color:#6c6888;font:700 11px ${F}}
  .dh-plus{color:#6c6888;font:800 20px ${F}}
  .dh-warn div{font-size:13px;color:#ffcf7a;margin:3px 0}
  .dh-pool{display:flex;flex-wrap:wrap;gap:8px}
  .dh-card{position:relative;width:76px;padding:0;border:0;background:none;cursor:pointer;color:#cfcbe0;font:600 11px ${F};text-align:center}
  .dh-card img{width:76px;aspect-ratio:961/1336;object-fit:cover;border-radius:6px;display:block;opacity:1;transition:filter .15s,transform .15s}
  .dh-card span{display:block;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dh-card:hover img{transform:translateY(-2px)}
  .dh-card.on img{filter:brightness(.4) saturate(.6);box-shadow:0 0 0 3px #ffd25a}
  .dh-card.on::after{content:"✓";position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:900 30px sans-serif;color:#ffd25a;text-shadow:0 2px 6px #000}
  .dh-card .rq{position:absolute;top:4px;left:4px;font:800 9px ${F};font-style:normal;background:#ff8a3d;color:#2a1200;padding:1px 4px;border-radius:4px}
  .dh-box{background:#1f2029;border:1px solid #2c2d39;border-radius:12px;padding:14px 16px;margin-bottom:14px}
  .dh-rules{background:#1b1c24;border:1px solid #2c2d39;border-radius:12px;padding:10px 14px;color:#cfcbe0;font-size:14px}
  .dh-rules summary{cursor:pointer;font-weight:700}
  .dh-rules li{margin:6px 0}
  .dh-net .pl{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #2a2b36}
  .dh-net .pl b{flex:1}
  .dh-net .dot{width:9px;height:9px;border-radius:50%;background:#4fd17a;box-shadow:0 0 6px #4fd17a}
  .dh-net .dot.busy{background:#ffc23d;box-shadow:0 0 6px #ffc23d}
  /* =============== DUELS : arène =============== */
  .bb-duel{position:absolute;inset:0;z-index:24;display:grid;grid-template-columns:1fr 280px;grid-template-rows:auto 1fr;background:radial-gradient(circle at 38% 48%,#2c1f4d,#121019 72%)}
  .du-head{grid-column:1/3;display:flex;align-items:center;gap:14px;padding:12px 16px;border-bottom:1px solid #2a2b36;background:rgba(0,0,0,.25)}
  .du-head .sp{flex:1}
  .du-title{font:800 17px ${F};color:#fff}
  .du-turn{font:700 14px ${F};color:#a9a6b8;padding:5px 12px;border-radius:20px;background:rgba(255,255,255,.06)}
  .du-turn.mine{color:#2a1a00;background:#ffd25a;animation:bb-pulse2 1.4s ease-in-out infinite}
  @keyframes bb-pulse2{50%{box-shadow:0 0 0 6px rgba(255,210,90,0),0 0 16px rgba(255,210,90,.6)}}
  .du-main{position:relative;display:grid;grid-template-rows:auto 1fr auto auto;gap:8px;padding:10px 16px 14px;min-height:0}
  .du-row{display:flex;align-items:center;gap:14px;min-height:64px}
  .du-who{min-width:120px;font:700 14px ${F};color:#fff}
  .du-who small{color:#a9a6b8;font-weight:600}
  .du-bench{display:flex;gap:6px}
  .du-mini{position:relative;width:44px;aspect-ratio:961/1336;border-radius:4px;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.5)}
  .du-mini img{width:100%;height:100%;object-fit:cover;display:block}
  .du-mini span{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.75);color:#fff;font:800 10px ${F};text-align:center}
  .du-mini.ko img,.du-card.ko img{filter:grayscale(1) brightness(.5)}
  .du-sups{display:flex;gap:6px;margin-left:auto}
  .du-sup{width:44px;aspect-ratio:961/1336;border-radius:4px;overflow:hidden;padding:0;border:0;background:none;cursor:not-allowed;opacity:.45}
  .du-sup img{width:100%;height:100%;object-fit:cover;display:block}
  .du-sup.can{cursor:pointer;opacity:1;box-shadow:0 0 0 2px #ffd25a,0 0 12px rgba(255,210,90,.6)}
  .du-sup.can:hover{transform:translateY(-3px)}
  .du-sup.used{opacity:.2}
  .du-atk.frozen{background:linear-gradient(160deg,#eaf8ff,#a9dcf7 55%,#7cc4ec)!important;color:#0c3550!important;border-color:#d4f1ff!important;box-shadow:inset 0 0 14px rgba(255,255,255,.9),0 0 10px rgba(140,210,255,.55)!important;opacity:1!important;position:relative}
  .du-atk.frozen *{color:#0c3550!important}
  .du-atk.frozen .lock{position:absolute;right:8px;top:6px;font-size:18px;filter:drop-shadow(0 1px 1px #fff)}
  .du-sup.frozen{opacity:1!important;filter:saturate(.3) brightness(1.15) hue-rotate(170deg)}
  .du-sup.frozen::after{content:"🔒";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:18px;background:rgba(170,225,255,.45);border-radius:4px}
  .du-atk.white{border-color:#ffffff!important}
  .du-sup.back{opacity:1;cursor:default;background:repeating-conic-gradient(from 0deg at 50% 50%,#24124d 0 10deg,#2d1760 10deg 20deg);box-shadow:inset 0 0 0 2px #e8e2f5}
  .du-sup.back.used{opacity:.5}
  .du-field{display:flex;align-items:center;justify-content:center;gap:26px;min-height:0}
  .du-act{display:flex;flex-direction:column;align-items:center;gap:6px;width:190px}
  .du-card{width:min(150px,17vh);aspect-ratio:961/1336;border-radius:7px;overflow:hidden;box-shadow:0 10px 26px rgba(0,0,0,.6)}
  .du-act.me .du-card{width:min(165px,19vh)}
  .du-card img{width:100%;height:100%;object-fit:cover;display:block}
  .du-name{font:800 14px ${F};color:#fff}
  .du-hp{position:relative;width:170px;height:16px;border-radius:8px;background:#0d0d12;border:1px solid #33344a;overflow:hidden}
  .du-hp i{position:absolute;left:0;top:0;bottom:0;transition:width .5s,background .5s}
  .du-hp span{position:relative;display:block;text-align:center;font:800 11px/15px ${F};color:#fff;text-shadow:0 1px 2px #000}
  .du-badges{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;min-height:18px}
  .du-badges .bd{font:700 11px ${F};font-style:normal;padding:2px 6px;border-radius:6px;background:#2a2b36;color:#ddd}
  .bd.st{font-weight:900;letter-spacing:.5px;text-transform:uppercase;border:1px solid rgba(255,255,255,.35);box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .bd.st.sida{background:#7a2fb0;color:#fff}.bd.st.tox{background:#3c8a2a;color:#fff}.bd.st.inf{background:#7a4a1a;color:#ffe2b8}.bd.st.can{background:#222;color:#ff8a8a;border-color:#ff5050}
  .du-atk .cd{position:absolute;left:-8px;top:-8px;width:26px;height:26px;border-radius:50%;background:#d81e1e;color:#fff;font:900 15px/26px ${F};text-align:center;box-shadow:0 0 0 2px #fff,0 2px 8px rgba(0,0,0,.5);z-index:2}
  .du-atk.fire .nm b{color:#ff3a1a!important;text-shadow:0 0 6px #ffb020,0 0 14px #ff5a00,0 -2px 10px #ffd000!important;animation:du-fire .5s ease-in-out infinite alternate}
  @keyframes du-fire{from{text-shadow:0 0 6px #ffb020,0 0 12px #ff5a00,0 -2px 8px #ffd000}to{text-shadow:0 0 10px #ffd000,0 0 22px #ff3a00,0 -4px 16px #ff8a00}}
  .du-ask{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;background:#1b1430;border:2px solid #ffd25a;border-radius:16px;padding:16px 18px;display:flex;gap:16px;align-items:center;box-shadow:0 20px 60px rgba(0,0,0,.6);max-width:min(560px,92vw)}
  .du-ask img{width:130px;border-radius:8px}.du-ask h3{margin:0 0 6px;font:800 18px ${F};color:#ffd25a}.du-ask p{margin:0 0 12px;color:#ddd}.du-ask .row{display:flex;gap:8px;flex-wrap:wrap}
  .bd.up{background:#1d4d2c;color:#9ff0b6}.bd.dn{background:#4d1d1d;color:#ffb0b0}.bd.sh{background:#4d1d3c;color:#ffc0e0}.bd.pr{background:#4d3a1d;color:#ffd99a}
  .du-vs{font:900 30px ${F};color:#ffd25a;text-shadow:0 2px 0 #3b0f6b}
  .du-empty{width:150px;aspect-ratio:961/1336;border-radius:7px;border:2px dashed #3a3b48;display:flex;align-items:center;justify-content:center;color:#6c6888;font:700 13px ${F}}
  .du-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch;justify-content:center;min-height:58px}
  .du-atk{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:170px;max-width:260px;padding:9px 14px;border-radius:11px;border:0;cursor:pointer;background:linear-gradient(#8a4ff0,#6a2fd0);color:#fff;text-align:left;box-shadow:0 3px 0 #3d1a85}
  .du-atk b{font:800 15px ${F}}
  .du-atk span{font:700 13px ${F};color:#ffe6a3}
  .du-atk small{font:600 11px ${F};color:#e3d8ff}
  .du-atk em{font:600 11px ${F};font-style:normal;color:#ffb0b0}
  .du-atk:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px)}
  .du-atk:disabled{background:#2a2b36;box-shadow:none;cursor:not-allowed;color:#8d8a9c}
  .du-atk:disabled span{color:#8d8a9c}
  .du-pass{align-self:center}
  .dh-slot.empty.loan{border-style:dashed;opacity:.8;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .dh-slot.empty.loan small{font-size:10px;opacity:.8}
  .du-sword{position:absolute;width:0;height:0;z-index:5;pointer-events:none;will-change:transform}
  .du-sword .m{position:absolute;left:0;top:0;transform-origin:0 0}
  .du-sword img{position:absolute;max-width:none;height:auto;filter:drop-shadow(0 0 6px rgba(200,230,255,.8)) drop-shadow(0 6px 10px rgba(0,0,0,.6))}
  .du-log{border-left:1px solid #2a2b36;padding:10px 12px;overflow:auto;font:13px/1.4 ${F};color:#bdb9cc;background:rgba(0,0,0,.2)}
  .du-log p{margin:0 0 6px}
  .du-log .ko{color:#ff8a8a}.du-log .win{color:#ffd25a;font-weight:800}.du-log .sup{color:#9fd3ff}.du-log .fx{color:#d6b6ff}.du-log .turn{color:#fff;font-weight:700}
  .du-pick{position:absolute;inset:0;z-index:45;background:rgba(10,8,18,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}
  .du-pick h3{margin:0;font:800 20px ${F};color:#fff}
  .du-pick-row{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
  .du-pick-c{display:flex;flex-direction:column;align-items:center;gap:4px;width:150px;padding:0;border:0;background:none;cursor:pointer;color:#fff;font:600 12px ${F}}
  .du-pick-c img{width:150px;aspect-ratio:961/1336;object-fit:cover;border-radius:8px;box-shadow:0 0 0 3px #ffd25a,0 10px 24px rgba(0,0,0,.6);transition:transform .15s}
  .du-pick-c:hover img{transform:translateY(-4px)}
  .du-pick-c.no{cursor:not-allowed;opacity:.45}
  .du-pick-c.no img{box-shadow:none;filter:grayscale(.8)}
  .du-pick .du-cancel{margin-top:4px}
  .du-pick-c b{font:800 14px ${F}}
  .du-pick-c em{font-style:normal;color:#ffb0b0;font-size:11px;text-align:center}
  .du-num{position:absolute;z-index:30;transform:translate(-50%,-50%);font:900 34px ${F};pointer-events:none;animation:bb-num 1.2s ease-out forwards;text-shadow:0 3px 0 #000,0 0 12px rgba(0,0,0,.6)}
  .du-num.dmg{color:#ff5252}.du-num.heal{color:#5ff08a}
  @keyframes bb-num{0%{opacity:0;scale:.5}15%{opacity:1;scale:1.25}30%{scale:1}100%{opacity:0;translate:0 -60px}}
  .du-card.hit,.du-mini.hit{animation:bb-hit .45s}
  @keyframes bb-hit{0%,100%{translate:0}20%{translate:-8px 2px;filter:brightness(2) saturate(.3)}40%{translate:7px -2px}60%{translate:-5px 0}80%{translate:3px 0}}
  .du-card.lunge-r{animation:bb-lr .45s cubic-bezier(.3,0,.3,1)}
  .du-card.lunge-l{animation:bb-ll .45s cubic-bezier(.3,0,.3,1)}
  @keyframes bb-lr{40%{translate:70px -10px;rotate:6deg}}
  @keyframes bb-ll{40%{translate:-70px -10px;rotate:-6deg}}
  .du-card.fall{animation:bb-fall .8s ease-in forwards}
  @keyframes bb-fall{to{translate:0 30px;rotate:8deg;opacity:.5}}
  .du-card.enter{animation:bb-enter .5s cubic-bezier(.2,1.4,.4,1)}
  @keyframes bb-enter{from{scale:.4;opacity:0}}
  .du-saiyan{position:absolute;inset:0;z-index:44;pointer-events:none;overflow:hidden}
  .du-saiyan .sy-dim{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 50% 48%,rgba(60,42,0,.55),rgba(0,0,0,.9) 72%)}
  .du-saiyan .sy-card{position:absolute;border-radius:4.5%/3.2%;box-shadow:0 0 34px rgba(255,220,90,.55);opacity:0}
  .dh-slot.twin{opacity:.45;filter:saturate(.5)}
  .du-supfly{position:absolute;left:50%;top:45%;z-index:40;width:200px;transform:translate(-50%,-50%);pointer-events:none;animation:bb-supfly 1.5s ease-in-out forwards}
  .du-supfly img{width:100%;border-radius:10px;box-shadow:0 0 40px rgba(255,210,90,.6)}
  @keyframes bb-supfly{0%{opacity:0;scale:.3;rotate:-10deg}20%{opacity:1;scale:1.05;rotate:0deg}75%{opacity:1;scale:1}100%{opacity:0;scale:.8;translate:0 -40px}}
  .du-end{position:absolute;inset:0;z-index:45;background:rgba(10,8,18,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:20px}
  .du-end h2{margin:0;font:900 52px ${F};color:#ffd25a;text-shadow:0 4px 0 #3b0f6b}
  .du-end.l h2{color:#c9c2d9}
  .du-end p{color:#cfcbe0;max-width:520px}
  .du-end .row{display:flex;gap:10px}
  @media (max-width:760px){.dh{grid-template-columns:1fr}.bb-duel{grid-template-columns:1fr;grid-template-rows:auto 1fr 120px}.du-log{border-left:0;border-top:1px solid #2a2b36}.du-field{gap:8px}.du-act{width:auto}.du-hp{width:130px}.du-who{min-width:0}}
  @media (prefers-reduced-motion:reduce){.du-card,.du-mini,.du-num,.du-supfly{animation:none!important}}

  /* =============== DUELS EN LIGNE =============== */
  .dh-err{color:#ff9a8a;font-size:13px}
  .bb-av{width:26px;height:26px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:7px;border:1.5px solid #f5b83d;background:#2a2b36;flex:none}
  .du-title .bb-av{width:30px;height:30px;margin:0 8px 0 4px}
  .bb-invite .bb-av{width:30px;height:30px;margin:0 8px 0 0}
  .tr-banner{margin:2px 0 12px;padding:12px 14px;border-radius:12px;background:linear-gradient(135deg,rgba(123,63,224,.28),rgba(245,184,61,.14));border:1px solid rgba(245,184,61,.4)}
  .tr-top{display:flex;align-items:center;gap:6px;font-size:16px}
  .tr-top b{flex:1;color:#fff}
  .tr-cup{font:900 22px/1 ${F};color:#ffd25a;text-shadow:0 0 12px rgba(255,200,60,.5)}
  .tr-arena{margin:8px 0 6px;color:#fff;font-size:14px}
  .tr-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden;margin-bottom:6px}
  .tr-bar i{display:block;height:100%;background:linear-gradient(90deg,#f5b83d,#ff7a3d);border-radius:6px}
  .dh-board{list-style:none;margin:6px 0 0;padding-left:0;color:#cfcbe0;font-size:14px;counter-reset:rk}
  .dh-board li{display:flex;align-items:center;gap:4px;padding:5px 6px;border-radius:8px;counter-increment:rk}
  .dh-board li::before{content:counter(rk);width:22px;font:800 13px ${F};color:#a9a6b8;text-align:center}
  .dh-board li:nth-child(1)::before{content:'🥇'}.dh-board li:nth-child(2)::before{content:'🥈'}.dh-board li:nth-child(3)::before{content:'🥉'}
  .dh-board li.me{background:rgba(245,184,61,.14)}
  .dh-board li b{flex:1;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dh-board li em{font-style:normal;color:#ffd25a;font-weight:800}
  .du-trophy{font:900 30px ${F};margin:8px 0 2px}.du-trophy.up{color:#ffd25a}.du-trophy.dn{color:#ff8a7a}.du-trophy small{font-size:14px;color:#cfcbe0;font-weight:700}
  .du-trophy-ar{font:800 16px ${F};color:#fff;margin-bottom:8px}
  .dh-board_old{margin:6px 0 0;padding-left:20px;color:#cfcbe0;font-size:14px}
  .dh-board span{color:#a9a6b8;font-size:12px}
  .dh-players{margin:8px 0}
  .dh-net .pl small{margin-right:6px}
  .du-wait>div{background:#1f2029;border:1px solid #2c2d39;border-radius:14px;padding:22px 26px;text-align:center}
  .du-wait h3{margin:0 0 6px;color:#fff;font:800 18px ${F}}
  .bb-invite{position:fixed;left:22px;bottom:96px;z-index:2147483500;background:#1b1c24;color:#fff;border:1px solid #f5b83d;border-radius:12px;padding:14px 16px;
    box-shadow:0 0 0 1px #f5b83d,0 10px 34px rgba(0,0,0,.55);font:600 15px/1.3 ${F};animation:bb-inv .4s cubic-bezier(.2,1.4,.4,1)}
  .bb-invite .row{display:flex;gap:8px;margin-top:10px}
  @keyframes bb-inv{from{transform:translateY(30px);opacity:0}}
  .du-claim{margin-left:8px}

  .bb-pt.flame{border-radius:60% 40% 50% 50%/70% 70% 30% 30%;mix-blend-mode:screen;background:radial-gradient(ellipse 60% 50% at 40% 60%,#fff7c8 0 10%,#ffd040 24%,#ff7a10 44%,rgba(220,30,0,.6) 62%,transparent 74%);filter:blur(5px)}
  .bb-firewall{position:absolute;top:-10%;bottom:-10%;left:0;width:70%;z-index:29;pointer-events:none;mix-blend-mode:screen;filter:blur(14px);
    background:linear-gradient(90deg,transparent 0%,rgba(160,20,0,.6) 12%,#ff5a00 30%,#ffb020 48%,#fff1b0 60%,#ffb020 70%,rgba(255,80,0,.7) 85%,transparent 100%)}
  .bb-pt.flame.tall{scale:.5 1.7;filter:blur(3px)}
  .bb-pt.ember{border-radius:50%;background:radial-gradient(circle,#fff3b0 0 25%,#ff9a20 50%,rgba(255,60,0,0) 72%);box-shadow:0 0 8px #ff6a00}
  .bb-firetint{position:absolute;inset:0;z-index:29;pointer-events:none;background:radial-gradient(120% 90% at 10% 60%,rgba(255,140,20,.55),rgba(200,30,0,.45) 50%,rgba(60,0,0,.3) 100%);mix-blend-mode:screen}
  .bb-eyes.red i{background:radial-gradient(ellipse at 50% 50%,#000 0 14%,#ff1a1a 22%,#c00000 50%,rgba(255,0,0,0) 72%);box-shadow:0 0 22px 8px rgba(255,20,20,.65)}
  .bb-katon{position:absolute;left:50%;top:30%;z-index:30;pointer-events:none;white-space:nowrap;font:900 clamp(28px,5vw,58px) ${F};color:#ff2a1a;letter-spacing:2px;opacity:0;
    text-shadow:0 0 12px #ff3a00,0 0 30px #ff0000,0 4px 0 #300}
  .bb-flash.white{background:radial-gradient(circle,#fff,rgba(255,240,210,.95) 45%,rgba(255,200,120,.5) 75%,transparent 100%)}

  /* =============== DOS DES CARTES =============== */
  .bb-back{background:#071e2d var(--bb-cardback) center/contain no-repeat!important;
    box-shadow:inset 0 0 0 5px #ffc80a,inset 0 0 0 7px #2c5aa0,0 10px 26px rgba(0,0,0,.5)!important}
  .bb-back b,.bb-back span{display:none!important}
  .du-sup.back{background:#071e2d var(--bb-cardback) center/contain no-repeat;box-shadow:inset 0 0 0 2px #ffc80a}
  /* =============== CLASSEUR EN CUIR =============== */
  .bb-binder{background:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"),
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='turbulence' baseFrequency='.012 .02' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)'/%3E%3C/svg%3E"),
      radial-gradient(120% 80% at 30% 0%,#3a3a3e 0%,#1c1c1f 45%,#0b0b0d 100%) !important;
    box-shadow:0 24px 50px rgba(0,0,0,.65),inset 0 2px 0 rgba(255,255,255,.10),inset 0 -3px 0 rgba(0,0,0,.45),inset 0 0 0 1px rgba(0,0,0,.6),inset 0 0 40px rgba(0,0,0,.55) !important;
    border-radius:20px;padding:26px!important}
  .bb-binder.two::after{top:26px!important;bottom:26px!important}
  .bb-rings{top:26px!important;bottom:26px!important}
  .bb-binder.one .bb-rings{left:44px!important}
  .bb-binder::before{inset:11px!important;border:0!important;border-radius:13px!important;
    background:
      repeating-linear-gradient(90deg,#b9b9c0 0 9px,transparent 9px 15px) top left/100% 2px no-repeat,
      repeating-linear-gradient(90deg,#b9b9c0 0 9px,transparent 9px 15px) bottom left/100% 2px no-repeat,
      repeating-linear-gradient(180deg,#b9b9c0 0 9px,transparent 9px 15px) top left/2px 100% no-repeat,
      repeating-linear-gradient(180deg,#b9b9c0 0 9px,transparent 9px 15px) top right/2px 100% no-repeat;
    filter:drop-shadow(0 1px 0 rgba(0,0,0,.7)) drop-shadow(0 0 1px rgba(0,0,0,.5));opacity:.9;z-index:2}
  .bb-binder > .bb-page::after{content:"";position:absolute;inset:-1px;border-radius:inherit;pointer-events:none;box-shadow:0 0 0 1px rgba(0,0,0,.7),0 4px 10px rgba(0,0,0,.45)}
  .bb-rings i{left:-9px!important;width:18px!important;height:10px!important;border-radius:5px!important;background:linear-gradient(180deg,#ffffff 0%,#d4d6dc 28%,#8a8d96 55%,#b9bcc4 75%,#f2f3f6 100%)!important}
  .bb-binder.one .bb-rings i{left:-26px!important;width:22px!important}

  /* =============== ARÈNE v2 =============== */
  .bb-duel{background:radial-gradient(60% 50% at 30% 62%,rgba(123,63,224,.22),transparent 70%),radial-gradient(60% 50% at 72% 38%,rgba(224,74,160,.16),transparent 70%),radial-gradient(circle at 50% 50%,#231a3d,#0f0d17 75%)!important}
  .du-fx{position:absolute;inset:0;pointer-events:none;z-index:35;overflow:hidden}
  .du-fx .bb-pt .rg{display:block;width:100%;height:100%;border-radius:50%}
  .du-fx .bb-pt .sl{display:block;width:100%;height:7px;border-radius:4px;margin-top:-3px}
  .du-fx .bb-pt .dk{display:block;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle,#c9a6ff 0 10%,#6a2fd0 35%,rgba(30,8,60,.85) 60%,transparent 72%)}
  .du-bolt{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .du-bolt path{fill:none;stroke-linecap:round;stroke-linejoin:round}
  .du-bolt .g{stroke:#ffe14d;stroke-width:9;opacity:.45;filter:blur(3px)}.du-bolt .m{stroke:#fff6a0;stroke-width:4}.du-bolt .c{stroke:#fff;stroke-width:1.6}
  .du-head{background:linear-gradient(90deg,rgba(123,63,224,.25),rgba(0,0,0,.2))!important}
  .du-turn.mine{font-size:15px!important;padding:6px 16px!important}
  .du-main{grid-template-rows:auto 1fr auto auto auto!important}
  .du-row{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:6px 12px}
  .du-grp{display:flex;flex-direction:column;gap:3px}
  .du-grp.r{margin-left:auto;align-items:flex-end}
  .du-grp small{font:700 10px ${F};color:#8d8a9c;letter-spacing:.4px}
  .du-grp em{font:600 12px ${F};color:#6c6888;font-style:normal}
  .du-sups{margin-left:0!important}
  .du-mini{cursor:pointer}
  .du-mini span{font-size:9px!important}
  .du-role{font:700 11px ${F};color:#a9a6b8;letter-spacing:.4px}
  .du-card{position:relative;cursor:pointer;transition:box-shadow .3s}
  .du-card.turn{box-shadow:0 0 0 3px var(--tc),0 0 26px var(--tc),0 10px 26px rgba(0,0,0,.6)!important;animation:du-breathe 2s ease-in-out infinite}
  @keyframes du-breathe{50%{box-shadow:0 0 0 3px var(--tc),0 0 40px var(--tc),0 10px 26px rgba(0,0,0,.6)}}
  .du-name{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center}
  .du-name .tp,.du-info .tp{font:800 10px ${F};padding:2px 7px;border-radius:9px;color:#fff}
  .du-hp{height:20px!important;border-radius:10px!important;width:180px!important}
  .du-hp span{line-height:19px!important;font-size:12px!important}
  .du-hp .pv{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(45deg,rgba(255,60,60,.95) 0 5px,rgba(255,140,140,.9) 5px 10px);animation:du-blink .8s ease-in-out infinite}
  @keyframes du-blink{50%{opacity:.45}}
  .du-help{display:flex;gap:10px;align-items:center;justify-content:center;min-height:26px;font:600 13px ${F}}
  .du-help .st{display:flex;align-items:center;gap:7px;padding:4px 12px;border-radius:20px;background:rgba(255,255,255,.06);color:#cfcbe0}
  .du-help .st.off{opacity:.55}
  .du-help .st b{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:#ffd25a;color:#2a1a00;font-size:12px}
  .du-help .st.off b{background:#3a3b48;color:#aaa}
  .du-help .ar{color:#6c6888;font-size:18px}
  .du-atk{position:relative;display:grid!important;grid-template-columns:auto 1fr auto;align-items:center;gap:10px!important;min-width:230px!important;max-width:320px!important;padding:10px 14px!important;
    background:linear-gradient(180deg,color-mix(in srgb,var(--tc) 92%,#fff),color-mix(in srgb,var(--tc) 78%,#000))!important;box-shadow:0 4px 0 color-mix(in srgb,var(--tc) 55%,#000),0 8px 18px rgba(0,0,0,.35)!important;
    border:1px solid rgba(255,255,255,.25)!important;transition:transform .12s,filter .12s}
  .du-atk:hover:not(:disabled){transform:translateY(-3px)!important;filter:brightness(1.08)}
  .du-atk:active:not(:disabled){transform:translateY(2px)!important;box-shadow:0 1px 0 color-mix(in srgb,var(--tc) 55%,#000)!important}
  .du-atk .ic{font-size:24px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
  .du-atk .nm{display:flex;flex-direction:column;gap:3px;min-width:0}
  .du-atk .nm b{font:800 15px ${F};color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.5)}
  .du-atk .chips{display:flex;flex-wrap:wrap;gap:3px}
  .du-atk .chips i{font:700 10px ${F};font-style:normal;padding:1px 6px;border-radius:7px;background:rgba(0,0,0,.28);color:#fff}
  .du-atk .nm em{font:700 11px ${F};font-style:normal;color:#fff;background:rgba(120,0,0,.55);padding:1px 6px;border-radius:6px;align-self:flex-start}
  .du-atk .dm{display:flex;flex-direction:column;align-items:center;font:900 26px/1 ${F};color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35)}
  .du-atk .dm small{font:700 10px ${F};opacity:.9;margin-top:2px}
  .du-atk.lt .nm b,.du-atk.lt .dm{color:#1a1a1a;text-shadow:none}
  .du-atk.lt .chips i{background:rgba(0,0,0,.14);color:#1a1a1a}
  .du-atk .ko{position:absolute;top:-10px;right:-8px;font:900 12px ${F};padding:3px 8px;border-radius:10px;background:#ff3b3b;color:#fff;box-shadow:0 0 0 2px #0f0d17,0 0 12px rgba(255,60,60,.8);animation:du-blink 1s ease-in-out infinite}
  .du-atk:disabled{background:#2a2b36!important;box-shadow:none!important;border-color:transparent!important;filter:grayscale(.6)}
  .du-atk:disabled .nm b,.du-atk:disabled .dm{color:#8d8a9c!important;text-shadow:none}
  .du-waiting{display:flex;align-items:center;gap:10px;color:#a9a6b8;font:700 14px ${F}}
  .du-dots{display:inline-flex;gap:4px}
  .du-dots i{width:7px;height:7px;border-radius:50%;background:#a9a6b8;animation:du-dot 1s ease-in-out infinite}
  .du-dots i:nth-child(2){animation-delay:.15s}.du-dots i:nth-child(3){animation-delay:.3s}
  @keyframes du-dot{50%{transform:translateY(-5px);opacity:.4}}
  .du-sup{position:relative;overflow:visible!important}
  .du-sup img{border-radius:4px}
  .du-sup .lb{position:absolute;left:50%;bottom:-14px;transform:translateX(-50%);white-space:nowrap;font:700 9px ${F};color:#cfcbe0;max-width:70px;overflow:hidden;text-overflow:ellipsis}
  .du-sup.can .lb{color:#ffd25a}
  .du-sup .tip{display:none;position:absolute;bottom:calc(100% + 8px);right:0;width:220px;z-index:20;padding:9px 11px;border-radius:10px;background:#1b1c24;border:1px solid #3a3b48;box-shadow:0 8px 24px rgba(0,0,0,.5);
    font:500 12px/1.35 ${F};color:#e2def0;text-align:left;white-space:normal}
  .du-sup .tip b{display:block;font-weight:800;margin-bottom:3px;color:#fff}
  .du-sup .tip em{display:block;margin-top:5px;font-style:normal;color:#ffb0b0;font-weight:700}
  .du-sup .tip{pointer-events:none}.du-sup:hover .tip,.du-sup:focus-visible .tip{display:block}@media (hover:none){.du-sup:hover .tip,.du-sup:focus-visible .tip{display:none}}
  .du-row.opp .du-sup .tip{bottom:auto;top:calc(100% + 8px)}
  .du-call{position:absolute;left:50%;top:21%;z-index:36;transform:translate(-50%,-50%);pointer-events:none;white-space:nowrap;font:900 26px ${F};color:#fff;padding:6px 18px;border-radius:14px;
    background:color-mix(in srgb,var(--tc) 85%,#000);box-shadow:0 0 0 2px rgba(255,255,255,.35),0 0 26px var(--tc);animation:du-call 1.2s ease-out forwards}
  @keyframes du-call{0%{opacity:0;scale:.6}15%{opacity:1;scale:1.08}30%{scale:1}80%{opacity:1}100%{opacity:0;translate:0 -24px}}
  .du-supfly span{display:block;margin-top:8px;padding:8px 10px;border-radius:9px;background:rgba(15,13,23,.92);color:#e2def0;font:600 12px/1.35 ${F};text-align:center}
  .du-supfly{width:220px!important;animation-duration:2s!important}
  .du-info{position:absolute;inset:0;z-index:50;background:rgba(10,8,18,.82);display:flex;align-items:center;justify-content:center;padding:20px}
  .du-info .in{display:flex;gap:20px;align-items:flex-start;max-width:640px;background:#1b1c24;border:1px solid #33344a;border-radius:16px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
  .du-info img{width:220px;border-radius:10px;flex:none}
  .du-info .tx{display:flex;flex-direction:column;gap:8px;color:#e2def0;font:14px/1.4 ${F}}
  .du-info h3{margin:0;font:900 22px ${F};color:#fff}
  .du-info .tp{align-self:flex-start;font-size:12px!important}
  .du-info .pvs{font:800 14px ${F};color:#ffd25a}
  .du-info .ia{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:8px 10px;border-radius:9px;border-left:4px solid var(--tc);background:rgba(255,255,255,.05)}
  .du-info .ia span{font:900 18px ${F};color:#fff}
  .du-info .ia small{grid-column:1/3;color:#a9a6b8;font-size:12px}
  .du-info .tl{margin:0;padding:8px 10px;border-radius:9px;background:rgba(155,99,196,.15)}
  .du-info .tl b{color:#d6b6ff;margin-right:6px}
  .du-info button{align-self:flex-start}
  .du-log h4{margin:0 0 8px;font:800 13px ${F};color:#fff}
  .du-pick-c img{box-shadow:0 0 0 3px var(--tc,#ffd25a),0 10px 24px rgba(0,0,0,.6)!important}
  @media (max-width:760px){.du-atk{min-width:0!important;width:100%}.du-help{flex-wrap:wrap}.du-info .in{flex-direction:column;align-items:center}.du-info img{width:160px}}
  @media (prefers-reduced-motion:reduce){.du-card.turn,.du-call,.du-hp .pv,.du-atk .ko,.du-dots i{animation:none!important}}

  /* =============== ARÈNE v3 : grandes cartes, mini-cartes en bas, plaque de PV =============== */
  .bb-duel{grid-template-columns:1fr 230px!important}
  .bb-duel{grid-template-rows:auto minmax(0,1fr)!important}
  .du-main{grid-template-rows:auto minmax(0,1fr) auto auto!important;gap:6px!important;padding:8px 14px 12px!important;min-height:0}
  .du-row.opp{min-height:0!important;padding:4px 12px!important}
  .du-row.opp .du-mini,.du-row.opp .du-sup{width:36px!important}
  .du-field{gap:clamp(16px,4vw,54px)!important;min-height:0}
  .du-act{width:auto!important;min-width:0;align-items:center}
  .du-field{align-items:stretch!important;overflow:hidden}
  .du-act{height:100%;display:flex;flex-direction:column;justify-content:center;gap:5px}
  .du-card,.du-act.me .du-card,.du-empty{flex:1 1 0;min-height:120px;max-height:410px;height:auto!important;width:auto!important;aspect-ratio:961/1336;align-self:center}
  .du-plate,.du-badges,.du-role{flex:none}
  .du-vs{font-size:34px!important;align-self:center}
  .du-bottom{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center}
  .du-bottom .du-row.me{display:grid;grid-template-columns:auto auto;grid-template-rows:auto auto;gap:2px 14px;align-items:start;padding:6px 12px 16px!important;min-height:0}
  .du-bottom .du-row.me .du-who{grid-column:1/3;min-width:0}
  .du-bottom .du-row.me .du-grp.r{margin-left:0;align-items:flex-start}
  .du-bottom .du-actions{justify-content:flex-start;min-height:0}
  .du-plate{position:relative;width:250px;padding:6px 10px 5px 14px;border-radius:12px 4px 12px 4px;background:linear-gradient(180deg,#fbfbee,#e4e4c8);border:3px solid #38485a;
    box-shadow:inset 0 -2px 0 rgba(0,0,0,.12),0 4px 10px rgba(0,0,0,.45);color:#283038}
  .du-plate::before{content:"";position:absolute;left:4px;top:6px;bottom:6px;width:3px;border-radius:2px;background:var(--tc)}
  .du-plate .pl-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .du-plate .pl-top b{font:900 15px ${F};color:#283038;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .du-plate .tp{font:800 10px ${F};padding:2px 7px;border-radius:9px;flex:none}
  .du-plate .pl-bar{display:flex;align-items:center;gap:5px;margin-top:4px;padding:2px 4px 2px 3px;border-radius:7px;background:#38485a}
  .du-plate .lbl{font:900 10px ${F};color:#f8b800;letter-spacing:.5px}
  .du-plate .du-hp{position:relative;flex:1;width:auto!important;height:8px!important;border-radius:4px!important;background:#506070;border:1px solid #283038;overflow:hidden}
  .du-plate .du-hp i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;transition:width .9s cubic-bezier(.3,.8,.3,1),background .9s}
  .du-plate .pl-num{text-align:right;font:900 16px/1.1 ${F};color:#283038;margin-top:2px;font-variant-numeric:tabular-nums}
  .du-plate .pl-num small{font-size:12px;font-weight:800;color:#58606a}
  @media (max-width:760px){.bb-duel{grid-template-columns:1fr!important}.du-bottom{grid-template-columns:1fr}.du-plate{width:200px}.du-card,.du-act.me .du-card,.du-empty{height:clamp(150px,30vh,260px)}}

  /* =============== ARÈNE v4 : plein écran, cartes au maximum, loupe =============== */
  .bb-duel{position:fixed!important;inset:0!important;z-index:2147483200!important;border-radius:0;grid-template-columns:1fr!important}
  .bb-duel.logon{grid-template-columns:1fr 260px!important}
  .bb-duel .du-log{display:none}
  .bb-duel.logon .du-log{display:block}
  .du-head{padding:8px 14px!important;gap:10px!important}
  .du-title{font-size:15px!important;white-space:nowrap}
  .du-last{flex:1;min-width:0;font:600 13px ${F};color:#cfcbe0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:6px;border-left:2px solid rgba(255,255,255,.12)}
  .du-head .sp{display:none}
  .du-head .bb-btn{padding:8px 12px;font-size:13px}
  .du-main{padding:6px 16px 10px!important;gap:4px!important}
  .du-field{gap:clamp(12px,3vw,60px)!important}
  .du-card,.du-act.me .du-card,.du-empty{max-height:none!important;min-height:140px}
  .du-role{display:none}
  .du-plate{width:min(280px,30vw)}
  .du-badges{min-height:0!important}
  .du-row.opp{padding:3px 12px!important}
  .du-call{top:14%!important}
  .du-loupe{position:fixed;left:0;top:0;z-index:60;height:min(92vh,980px);aspect-ratio:961/1336;transform:scale(.35);opacity:0;pointer-events:none;
    transition:opacity .14s,transform .16s cubic-bezier(.2,.8,.3,1);border-radius:2.5%/1.8%;overflow:hidden;box-shadow:0 0 0 3px rgba(255,255,255,.85),0 24px 70px rgba(0,0,0,.8)}
  .du-loupe.on{opacity:1;transform:scale(1)}
  .du-loupe img{width:100%;height:100%;object-fit:cover;display:block}
  .du-info img{width:auto!important;height:min(82vh,860px);max-width:52vw}
  .du-info .in{max-width:96vw!important}
  @media (hover:none){.du-loupe{display:none}}

  /* =============== TÉLÉPHONE (écrans de moins de 640 px de large : la version PC n'est pas touchée) =============== */
  @media (max-width:640px){
    .bb-win{width:100vw;height:100%;max-height:100dvh;border-radius:0;border:0}
    .bb-head{flex-wrap:wrap;gap:8px;padding:10px 12px}
    .bb-head h2{font-size:17px}
    .bb-head > div:first-child{flex:1;min-width:0}
    .bb-tabs{order:5;width:100%;margin-left:0}
    .bb-tab{flex:1;padding:8px 4px;font-size:13px}
    .bb-tab i{margin-left:3px;padding:1px 5px}
    .bb-x{width:34px;height:34px;font-size:16px}
    .bb-body{padding:12px}
    .bb-pile{height:300px}
    .bb-kinds{grid-template-columns:1fr}
    .dh-sel{flex-wrap:wrap;gap:6px}
    .dh-slot{width:58px}
    .dh-plus{font-size:16px}
    .dh-card,.dh-card img{width:64px}

    /* arène */
    .bb-duel,.bb-duel.logon{grid-template-columns:1fr!important;grid-template-rows:auto minmax(0,1fr)!important}
    .du-head{flex-wrap:wrap;gap:6px 8px!important;padding:8px 10px!important}
    .du-title{flex:1 1 auto;min-width:0;font-size:13px!important;overflow:hidden;text-overflow:ellipsis}
    .du-turn,.du-turn.mine{white-space:nowrap;font-size:12px!important;padding:4px 10px!important}
    .du-last{order:9;flex:1 1 100%;border-left:0;padding-left:0;font-size:12px;white-space:normal;max-height:2.6em;overflow:hidden}
    .du-head .bb-btn{padding:6px 9px;font-size:12px}
    .du-head .bb-x{width:30px;height:30px;font-size:14px}
    .bb-duel.logon .du-log{position:absolute;left:0;right:0;top:auto;bottom:0;height:45vh;z-index:40;background:#14121d;border-top:1px solid #33344a;overflow:auto}
    .du-main{display:flex!important;flex-direction:column;gap:6px!important;padding:6px 8px 10px!important;overflow-y:auto;overflow-x:hidden}
    .du-row.opp{flex-wrap:wrap;gap:6px 10px;padding:4px 8px!important}
    .du-row .du-who{min-width:0;font-size:13px}
    .du-field{flex:none;gap:6px!important;align-items:flex-start!important;justify-content:center;overflow:visible}
    .du-act{flex:1 1 0;max-width:calc(50% - 22px);height:auto;justify-content:flex-start}
    .du-card,.du-act.me .du-card,.du-empty{flex:none!important;width:100%!important;max-width:min(42vw,calc(30vh * 961 / 1336))!important;height:auto!important;min-height:0!important}
    .du-vs{font-size:20px!important;align-self:center;flex:none}
    .du-plate{width:100%!important;max-width:min(42vw,200px);padding:4px 7px 4px 11px;border-width:2px}
    .du-plate .pl-top b{font-size:12px}
    .du-plate .tp{font-size:9px;padding:1px 5px}
    .du-plate .pl-num{font-size:13px}
    .du-plate .pl-num small{font-size:10px}
    .du-badges .bd{font-size:10px;padding:1px 5px}
    .du-help{flex-wrap:wrap;gap:4px;font-size:11px;min-height:0}
    .du-main > *{flex-shrink:0}
    .du-sup .lb{max-width:50px;font-size:8px}
    .du-help .st{padding:3px 8px}
    .du-help .st b{width:16px;height:16px;font-size:10px}
    .du-help .ar{display:none}
    .du-bottom{grid-template-columns:1fr!important;gap:8px}
    .du-bottom .du-row.me{padding:6px 8px 16px!important;gap:2px 10px;display:flex!important;flex-wrap:wrap;align-items:flex-start}
    .du-bottom .du-row.me .du-who{flex:1 1 100%}
    .du-bench,.du-sups{flex-wrap:wrap}
    .du-row.opp .du-grp.r{margin-left:0}
    .du-actions{gap:6px;min-height:0}
    .du-atk{min-width:0!important;max-width:none!important;width:100%;padding:7px 10px}
    .du-atk .ic{font-size:20px}
    .du-actions > .bb-btn{flex:1;padding:9px 8px}
    .du-call{font-size:18px!important}
    .du-pick{justify-content:flex-start;overflow-y:auto;padding:14px 8px}
    .du-pick h3{font-size:16px;text-align:center}
    .du-pick-row{gap:10px}
    .du-pick-c,.du-pick-c img{width:min(40vw,150px)}
    .du-info{padding:10px;align-items:flex-start;overflow-y:auto}
    .du-info .in{flex-direction:column;align-items:center;gap:12px;padding:12px}
    .du-info img{height:auto!important;width:min(70vw,320px)!important;max-width:none!important}
  }
  `;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css, id: 'bb-style' }));
  document.documentElement.style.setProperty('--bb-cardback', `url("${CARDBACK_IMG}")`);

  /* ======================================================================
   *  ÉLÉMENTS RÉUTILISABLES
   * ==================================================================== */
  function bigCard(id) {
    const host = win ? ($('.bb-duel', win) || $('.bb-win', win)) : document.body;
    const z = h(`<div class="bb-zoom bb-big"><img src="${esc(byId[id].img)}" alt="${esc(cname(id))}"></div>`);
    z.onclick = () => z.remove(); host.appendChild(z);
    if (VAUD[id]) { try { const a = new Audio(blobUrl(VAUD[id])); a.volume = 0.7; a.play().catch(() => {}); } catch (e) {} }
  }
  function cardEl(c, holo) {
    const el = h(`<div class="bb-card${holo ? ' holo' : ''}${c.golden ? ' golden' : ''}"><img src="${esc(c.img)}" alt="${esc(c.name)}" loading="lazy" draggable="false"><div class="shine"></div><div class="glint"></div></div>`);
    if (holo) {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    }
    return el;
  }
  function packEl(w = 210, kind = 'normal') {
    return h(`<div class="bb-pack idle" style="--w:${w}px"><img src="${KINDS[kind].img}" alt="${KINDS[kind].alt}" draggable="false"></div>`);
  }
  function backEl() { return h(`<div class="face bb-back"><b>NNN</b><span>2026</span></div>`); }

  /* ---------------- électricité (cartes ex) ---------------- */
  const PAD = 34;
  function boltPts(x1, y1, x2, y2, disp, depth = 5) {
    let pts = [[x1, y1], [x2, y2]];
    for (let d = 0; d < depth; d++) {
      const nx = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const off = (Math.random() - 0.5) * disp;
        nx.push(pts[i], [(ax + bx) / 2 + (-(by - ay) / len) * off, (ay + by) / 2 + ((bx - ax) / len) * off]);
      }
      nx.push(pts[pts.length - 1]);
      pts = nx; disp /= 1.9;
    }
    return pts;
  }
  const toD = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  function edgePoint(w, hgt) {      // point au hasard sur le bord de la carte
    const per = 2 * (w + hgt); let r = Math.random() * per;
    if (r < w) return [PAD + r, PAD];
    r -= w; if (r < hgt) return [PAD + w, PAD + r];
    r -= hgt; if (r < w) return [PAD + w - r, PAD + hgt];
    r -= w; return [PAD, PAD + hgt - r];
  }
  function drawBolts(svg, w, hgt, n) {
    let html = '';
    for (let i = 0; i < n; i++) {
      const a = edgePoint(w, hgt);
      let b;
      if (Math.random() < 0.55) b = edgePoint(w, hgt);   // arc qui court le long de la carte
      else {                                              // éclair qui jaillit vers l'extérieur
        const cx = PAD + w / 2, cy = PAD + hgt / 2, k = 1 + Math.random() * 0.25;
        b = [cx + (a[0] - cx) * k + (Math.random() - 0.5) * 30, cy + (a[1] - cy) * k + (Math.random() - 0.5) * 30];
      }
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const pts = boltPts(a[0], a[1], b[0], b[1], Math.min(90, len * 0.45));
      let d = toD(pts);
      if (Math.random() < 0.6) {                          // petite branche
        const s = pts[Math.floor(pts.length * (0.3 + Math.random() * 0.4))];
        d += ' ' + toD(boltPts(s[0], s[1], s[0] + (Math.random() - 0.5) * 70, s[1] + (Math.random() - 0.5) * 70, 26, 4));
      }
      html += `<path class="g" d="${d}"/><path class="m" d="${d}"/><path class="c" d="${d}"/>`;
    }
    svg.innerHTML = html;
  }
  // burst = durée de la décharge initiale (ms) ; idle = petites décharges ensuite tant que l'élément est affiché
  function zap(host, { burst = 0, idle = false, rate = 1 } = {}) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'bb-zap');
    host.appendChild(svg);
    // optimisé : entre deux décharges, le minuteur dort (aucun calcul) ; rien ne tourne si l'onglet est caché
    const t0 = Date.now();
    let crackleUntil = 0, nextCrackle = t0 + burst + 600 + Math.random() * 1200, tm = null, w = 0, hgt = 0, dead = false;
    const measure = () => { w = host.clientWidth; hgt = host.clientHeight; if (w) svg.setAttribute('viewBox', `0 0 ${w + 2 * PAD} ${hgt + 2 * PAD}`); };
    const step = () => {
      if (dead || !svg.isConnected) return;
      const now = Date.now();
      if (now - t0 < burst) { if (!w) measure(); if (w) drawBolts(svg, w, hgt, 3 + Math.floor(Math.random() * 3 * rate)); tm = setTimeout(step, 55); return; }
      if (!idle) { svg.remove(); return; }
      if (document.hidden) { svg.innerHTML = ''; tm = setTimeout(step, 1500); return; }
      if (now < crackleUntil) { drawBolts(svg, w, hgt, 1 + Math.floor(Math.random() * 2)); tm = setTimeout(step, 70); return; }
      if (svg.firstChild) svg.innerHTML = '';
      if (now >= nextCrackle) { measure(); crackleUntil = now + 160 + Math.random() * 260; nextCrackle = now + (900 + Math.random() * 2200) / rate; if (w) { tm = setTimeout(step, 0); return; } }
      tm = setTimeout(step, Math.max(60, nextCrackle - now));
    };
    tm = setTimeout(step, 0);
    return () => { dead = true; clearTimeout(tm); svg.remove(); };
  }

  let toastT;
  function toast(msg, gold) {
    let t = $('.bb-toast');
    if (!t) { t = h('<div class="bb-toast"></div>'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.toggle('gold', !!gold);
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3800);
    if (gold) { const f = $('.bb-fab'); if (f) { f.classList.remove('bb-pulse'); void f.offsetWidth; f.classList.add('bb-pulse'); } }
  }

  /* ---------------- bouton flottant ---------------- */
  function refreshFab() {
    const s = load();
    let f = $('.bb-fab');
    if (!f) {
      f = h(`<button class="bb-fab" type="button"><div class="bb-mini"><b>NNN</b></div>
        <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="4"/>
        <circle class="ring" cx="32" cy="32" r="30" fill="none" stroke="#ffd25a" stroke-width="4" stroke-linecap="round" transform="rotate(-90 32 32)" stroke-dasharray="188.5" stroke-dashoffset="188.5"/></svg>
        <span class="bb-badge"></span></button>`);
      $('.bb-mini', f).style.setProperty('--bb-pack', `url("${BOOSTER_IMG}")`);
      // bouton déplaçable : on le fait glisser (souris ou doigt), sa place est retenue
      let drag = null, moved = false;
      const place = (x, y) => { const W = window.innerWidth, H = window.innerHeight; x = Math.max(4, Math.min(W - 68, x)); y = Math.max(4, Math.min(H - 68, y));
        Object.assign(f.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' }); return [x, y]; };
      try { const p = JSON.parse(GM_getValue('bb_fab_pos', 'null')); if (p) place(p[0] * window.innerWidth, p[1] * window.innerHeight); } catch (e) {}
      f.addEventListener('pointerdown', (e) => { const r = f.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY }; moved = false; });
      window.addEventListener('pointermove', (e) => {
        if (!drag) return;
        if (!moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
        if (!moved) { moved = true; try { f.setPointerCapture(e.pointerId); } catch (err) {} }
        e.preventDefault(); place(e.clientX - drag.dx, e.clientY - drag.dy);
      }, { passive: false });
      window.addEventListener('pointercancel', () => { drag = null; moved = false; });
      window.addEventListener('pointerup', () => {
        if (drag && moved) { const r = f.getBoundingClientRect(); GM_setValue('bb_fab_pos', JSON.stringify([r.left / window.innerWidth, r.top / window.innerHeight])); }
        drag = null;
      });
      f.addEventListener('click', (e) => { if (moved) { moved = false; e.preventDefault(); return; } openWin(totalPacks(load()) > 0 ? 'shop' : 'binder'); });
      f.title = 'Cartes NNN (fais-le glisser pour le déplacer)';
      f.style.touchAction = 'none';
      document.body.appendChild(f);
    }
    const prog = (s.xp || 0) % XP_PER_LEVEL, tot = totalPacks(s);
    $('.ring', f).setAttribute('stroke-dashoffset', (188.5 * (1 - prog / XP_PER_LEVEL)).toFixed(1));
    const b = $('.bb-badge', f); b.textContent = tot; b.classList.toggle('zero', tot === 0);
    f.title = `${tot} booster(s) à ouvrir${dailyReady(s) ? ' (dont le quotidien)' : ''} · niveau ${levelOf(s)} : ${prog}/${XP_PER_LEVEL} XP`;
    if (win) renderTabs();
  }


  /* ---------------- animations des cartes ex ---------------- */
  const SVG = {
    straw: `<svg viewBox="0 0 32 38"><path d="M16 36C7 32 2 23 3 15c1-5 6-7 13-7s12 2 13 7c1 8-4 17-13 21z" fill="#e8243c"/><path d="M8 13c-2 4-1 11 3 16" fill="none" stroke="#ff7a8a" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
      <g fill="#ffe08a"><ellipse cx="11" cy="16" rx="1" ry="1.5"/><ellipse cx="17" cy="14" rx="1" ry="1.5"/><ellipse cx="23" cy="17" rx="1" ry="1.5"/><ellipse cx="14" cy="22" rx="1" ry="1.5"/><ellipse cx="20" cy="23" rx="1" ry="1.5"/><ellipse cx="17" cy="29" rx="1" ry="1.5"/><ellipse cx="9" cy="21" rx="1" ry="1.5"/><ellipse cx="25" cy="22" rx="1" ry="1.5"/></g>
      <path d="M16 10 9 4l5 3-2-6 4 5 4-5-2 6 5-3z" fill="#3fae3a" stroke="#257a22" stroke-width=".8" stroke-linejoin="round"/></svg>`,
    leaf: (c) => `<svg viewBox="0 0 30 30"><path d="M3 27C3 12 13 3 27 3c0 14-9 24-24 24z" fill="${c}"/><path d="M4 26C11 19 17 12 25 5" stroke="rgba(20,70,20,.7)" stroke-width="1.4" fill="none"/></svg>`,
    heart: (c) => `<svg viewBox="0 0 32 30"><path d="M16 28C4 19 1 13 1 8.5 1 4 4.5 1 8.5 1c3 0 5.5 2 7.5 4.5C18 3 20.5 1 23.5 1 27.5 1 31 4 31 8.5 31 13 28 19 16 28z" fill="${c}"/></svg>`,
    spark: (c) => `<svg viewBox="0 0 20 20"><path d="M10 0 11.8 8.2 20 10l-8.2 1.8L10 20l-1.8-8.2L0 10l8.2-1.8z" fill="${c}"/></svg>`,
    shard: `<svg viewBox="0 0 20 28"><path d="M10 0 19 9 13 28 3 20 1 7z" fill="#8fd2ff"/><path d="M10 0 13 28 3 20z" fill="#3d8fd6" opacity=".75"/><path d="M10 0 1 7 3 20z" fill="#d6f0ff" opacity=".6"/></svg>`,
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function spawn(layer, html, x, y, size, frames, opts, cls = '') {
    const el = document.createElement('div');
    el.className = 'bb-pt ' + cls;
    el.innerHTML = html;
    el.style.width = size + 'px'; el.style.height = (cls === 'streak' ? 3 : size) + 'px';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    layer.appendChild(el);
    const a = el.animate(frames, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.2,.6,.35,1)' }, opts));
    a.onfinish = () => el.remove();
    return el;
  }
  const T = (dx, dy, r = 0, sc = 1) => `translate(-50%,-50%) translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${r.toFixed(0)}deg) scale(${sc})`;
  function burst(layer, cx, cy, n, makeHtml, { dist = [120, 320], size = [16, 30], dur = [1300, 2000], grav = 260, spin = 540 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), d = rnd(dist[0], dist[1]), dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.8, r = rnd(-spin, spin);
      spawn(layer, makeHtml(), cx, cy, rnd(size[0], size[1]), [
        { transform: T(0, 0, 0, 0.2), opacity: 1 },
        { offset: 0.3, transform: T(dx * 0.75, dy * 0.75 - 40, r * 0.4, 1), opacity: 1 },
        { transform: T(dx, dy + grav, r, 0.85), opacity: 0 },
      ], { duration: rnd(dur[0], dur[1]), delay: rnd(0, 120) });
    }
  }
  function rain(layer, n, makeHtml, { size = [18, 30], dur = [2200, 3400], over = 2400 } = {}) {
    const W = layer.clientWidth, H = layer.clientHeight;
    for (let i = 0; i < n; i++) {
      const x = rnd(0, W), sway = rnd(-60, 60), r = rnd(-360, 360);
      spawn(layer, makeHtml(), x, -40, rnd(size[0], size[1]), [
        { transform: T(0, 0, 0), opacity: 0 }, { offset: 0.08, opacity: 1 },
        { offset: 0.5, transform: T(sway, H * 0.55, r * 0.5) },
        { transform: T(-sway * 0.5, H + 80, r), opacity: 1 },
      ], { duration: rnd(dur[0], dur[1]), delay: rnd(0, over), easing: 'cubic-bezier(.4,.1,.7,1)' });
    }
  }
  function spiral(layer, cx, cy, n, makeHtml) {
    for (let i = 0; i < n; i++) {
      const a0 = rnd(0, Math.PI * 2), dirn = Math.random() < 0.7 ? 1 : -1, frames = [];
      for (let k = 0; k <= 10; k++) {
        const a = a0 + dirn * k * 0.55, rad = 30 + k * rnd(20, 30);
        frames.push({ transform: T(Math.cos(a) * rad, Math.sin(a) * rad * 0.7 - k * 12, k * 50 * dirn, k === 0 ? 0.3 : 1), opacity: k === 10 ? 0 : 1 });
      }
      spawn(layer, makeHtml(), cx, cy, rnd(16, 28), frames, { duration: rnd(1700, 2600), delay: rnd(0, 500), easing: 'cubic-bezier(.3,.3,.4,1)' });
    }
  }
  function fireflies(layer, cx, cy, n, spread = 160) {
    for (let i = 0; i < n; i++) {
      const x = cx + rnd(-spread, spread), y = cy + rnd(-spread * 0.6, spread * 0.8), dx = rnd(-50, 50), dy = -rnd(120, 280);
      spawn(layer, '', x, y, rnd(10, 18), [
        { transform: T(0, 0), opacity: 0 }, { offset: 0.2, opacity: 1 }, { offset: 0.4, opacity: 0.35 },
        { offset: 0.6, transform: T(dx * 0.6, dy * 0.6), opacity: 1 }, { offset: 0.8, opacity: 0.4 }, { transform: T(dx, dy), opacity: 0 },
      ], { duration: rnd(2200, 3600), delay: rnd(0, 900), easing: 'ease-in-out' }, 'fly');
    }
  }
  function flash(stage, kind) {
    const fl = h(`<div class="bb-flash ${kind || ''}"></div>`);
    stage.appendChild(fl); setTimeout(() => fl.remove(), 800);
  }
  function centerIn(layer, el) {
    const a = layer.getBoundingClientRect(), b = el.getBoundingClientRect();
    return [b.left - a.left + b.width / 2, b.top - a.top + b.height / 2, b.width, b.height];
  }
  const strawHtml = () => SVG.straw;
  const heartHtml = () => SVG.heart(pick(['#ff4f8b', '#ff8fb8', '#ffffff', '#ff2f6d']));
  const leafHtml = () => SVG.leaf(pick(['#5fbf3a', '#8fe05a', '#3e9a2c', '#b6ea6a']));
  const redSpark = () => SVG.spark(pick(['#ff2a3a', '#ff5a5a', '#ffd0d0']));
  const goldSpark = () => SVG.spark(pick(['#fff3b0', '#ffd34d', '#ffffff']));

  // Ouverture : f = carte qui se retourne, front = face avant, stage = scène. go() retourne vraiment la carte.
  const SVG_CLOUD = '<svg viewBox="0 0 120 64" class="cl"><g fill="#fff"><circle cx="30" cy="40" r="18"/><circle cx="55" cy="28" r="24"/><circle cx="83" cy="35" r="20"/><circle cx="102" cy="44" r="14"/><rect x="16" y="40" width="96" height="20" rx="10"/></g></svg>';
  const guySvg = (c) => `<svg viewBox="0 0 60 84"><path d="M0 84C0 60 13 52 30 52S60 60 60 84Z" fill="${c}"/><g class="hd"><rect x="24" y="40" width="12" height="14" fill="${c}"/><circle cx="30" cy="30" r="17" fill="${c}"/><ellipse cx="23" cy="29" rx="5" ry="6" fill="#fff"/><ellipse cx="37" cy="29" rx="5" ry="6" fill="#fff"/><circle class="pu" cx="23" cy="30" r="2.6" fill="#0b0b12"/><circle class="pu" cx="37" cy="30" r="2.6" fill="#0b0b12"/><ellipse class="mo" cx="30" cy="40" rx="3" ry="1.8" fill="#0b0b12"/></g></svg>`;
  const SVG_FEATHER = () => `<svg viewBox="0 0 20 40"><path d="M10 0C17 9 18 23 10 40C2 23 3 9 10 0Z" fill="${pick(['#ffb3d1', '#ff9cc5', '#ffd1e3', '#ffffff'])}"/><path d="M10 5V38" stroke="rgba(255,255,255,.8)" stroke-width="1"/></svg>`;
  const SVG_DIE = () => `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="6" fill="${pick(['#d8202a', '#b3121c', '#2a2a40'])}"/><circle cx="9" cy="9" r="2.8" fill="#fff"/><circle cx="15" cy="15" r="2.8" fill="#fff"/><circle cx="21" cy="21" r="2.8" fill="#fff"/></svg>`;
  const SVG_SPADE = () => `<svg viewBox="0 0 30 34"><path d="M15 1C9 10 2 14 2 20a6.5 6.5 0 0011 4.5L11 33h8l-2-8.5A6.5 6.5 0 0028 20C28 14 21 10 15 1z" fill="${pick(['#111', '#2a0a14', '#ffffff'])}"/></svg>`;
  // ---- Dragon doré (L'appel du dragon chibrax) : un long corps qui serpente le long d'une courbe et file vers sa cible ----
  function dragonFlight(layer, pts, { dur = 2200, size = 26, onEnd } = {}) {
    // échantillonne une courbe de Catmull-Rom qui passe par les points
    const P = [pts[0], ...pts, pts[pts.length - 1]], path = [[...pts[0]]];
    for (let k = 1; k < P.length - 2; k++) for (let j = 1; j <= 24; j++) {
      const t = j / 24, t2 = t * t, t3 = t2 * t, [a, b, c, d] = [P[k - 1], P[k], P[k + 1], P[k + 2]];
      path.push([0, 1].map((q) => 0.5 * (2 * b[q] + (-a[q] + c[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + d[q]) * t3)));
    }
    const cum = [0]; for (let k = 1; k < path.length; k++) cum.push(cum[k - 1] + Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]));
    const L = cum[cum.length - 1];
    const at = (d) => { d = Math.max(0, Math.min(L, d)); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m; else hi = m; } const k = (d - cum[lo]) / ((cum[hi] - cum[lo]) || 1); return [path[lo][0] + (path[hi][0] - path[lo][0]) * k, path[lo][1] + (path[hi][1] - path[lo][1]) * k]; };
    // Le dragon : un long corps de serpent doré dessiné à chaque image (il ondule vraiment), avec la tête de l'illustration
    const lw = layer.clientWidth, lh = layer.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.className = 'bb-dragoncv';
    cv.width = Math.round(lw * dpr); cv.height = Math.round(lh * dpr); cv.style.width = lw + 'px'; cv.style.height = lh + 'px';
    layer.appendChild(cv);
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const R = size, N = 64, gap = R * 0.52, bodyLen = N * gap;
    // avant le début de la courbe, le corps continue tout droit (il arrive de hors champ)
    const d0 = [path[1][0] - path[0][0], path[1][1] - path[0][1]], n0 = Math.hypot(d0[0], d0[1]) || 1;
    const atX = (d) => (d >= 0 ? at(d) : [path[0][0] + (d0[0] / n0) * d, path[0][1] + (d0[1] / n0) * d]);
    const head = dragonHeadImg(), pat = dragonScales(ctx);
    const prof = (u) => (u < 0.06 ? 0.62 + u * 5 : Math.pow(1 - u, 0.75) * 0.98 + 0.04);
    const t0 = performance.now(), total = L + bodyLen * 0.92;
    let lastSpark = 0, sd = 1;   // sd : côté du dos (+1 ou −1 par rapport à la normale), choisi pour que le dos soit en haut
    (function frame(now) {
      if (!cv.isConnected) return;
      const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, sHead = e * total, tm = now / 1000;
      ctx.clearRect(0, 0, lw, lh);
      // colonne vertébrale : points le long de la trajectoire + ondulation latérale
      const sp = [];
      for (let i = 0; i <= N; i++) {
        const d = sHead - i * gap;
        if (d > L) continue;   // déjà entré dans la cible
        const [x, y] = atX(d), [x2, y2] = atX(d + 3), tl = Math.hypot(x2 - x, y2 - y) || 1, tx = (x2 - x) / tl, ty = (y2 - y) / tl;
        const wave = Math.sin(tm * 7 - i * 0.33) * R * 0.75 * Math.min(1, i / 7);
        sp.push({ i, u: i / N, x: x - ty * wave, y: y + tx * wave });
      }
      if (sp.length > 2) {
        sp.forEach((q, j) => {   // tangentes et normales recalculées après ondulation
          const a = sp[Math.max(0, j - 1)], b = sp[Math.min(sp.length - 1, j + 1)];
          const dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1;
          q.tx = dx / l; q.ty = dy / l; q.nx = -q.ty; q.ny = q.tx; q.w = R * prof(q.u);
        });
        { const ny = sp[Math.min(4, sp.length - 1)].ny * sd; if (ny > 0.35) sd = -sd; }   // le dos reste vers le haut de l'écran
        sp.forEach((q) => { q.nx *= sd; q.ny *= sd; });
        // nageoires dorsales (flammes) derrière le corps
        for (let j = 3; j < sp.length - 4; j += 2) {
          const q = sp[j], f = R * (0.9 + 0.5 * Math.sin(tm * 9 + j)) * (1 - q.u * 0.8);
          const bx = q.x + q.nx * q.w * 0.75, by = q.y + q.ny * q.w * 0.75;
          const g = ctx.createLinearGradient(bx, by, bx + q.nx * f, by + q.ny * f);
          g.addColorStop(0, '#ffcf3a'); g.addColorStop(1, 'rgba(255,120,20,0)');
          ctx.fillStyle = g; ctx.beginPath();
          ctx.moveTo(bx + q.tx * gap * 0.9, by + q.ty * gap * 0.9);
          ctx.quadraticCurveTo(bx + q.nx * f * 0.6 + q.tx * gap * 0.4, by + q.ny * f * 0.6 + q.ty * gap * 0.4, bx + q.nx * f - q.tx * gap * 0.8, by + q.ny * f - q.ty * gap * 0.8);
          ctx.lineTo(bx - q.tx * gap * 0.7, by - q.ty * gap * 0.7); ctx.closePath(); ctx.fill();
        }
        // pattes griffues
        [9, 30].forEach((ii) => {
          const q = sp.find((z) => z.i === ii); if (!q) return;
          const sw = Math.sin(tm * 6 + ii) * 0.5, lx = q.x - q.nx * q.w * 0.6, ly = q.y - q.ny * q.w * 0.6, len = R * 1.7;
          const ex = lx - q.nx * len + q.tx * len * (0.3 + sw * 0.3), ey = ly - q.ny * len + q.ty * len * (0.3 + sw * 0.3);
          ctx.strokeStyle = '#e0a52a'; ctx.lineCap = 'round'; ctx.lineWidth = R * 0.42;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx - q.nx * len * 0.6 - q.tx * len * 0.3, ly - q.ny * len * 0.6 - q.ty * len * 0.3, ex, ey); ctx.stroke();
          ctx.lineWidth = R * 0.14; ctx.strokeStyle = '#fff0b0';
          for (let c = -1; c <= 1; c++) { ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - q.nx * R * 0.5 + q.tx * R * 0.45 * c, ey - q.ny * R * 0.5 + q.ty * R * 0.45 * c); ctx.stroke(); }
        });
        // contour du corps
        const body = new Path2D();
        sp.forEach((q, j) => { const x = q.x + q.nx * q.w, y = q.y + q.ny * q.w; if (j) body.lineTo(x, y); else body.moveTo(x, y); });
        for (let j = sp.length - 1; j >= 0; j--) { const q = sp[j]; body.lineTo(q.x - q.nx * q.w, q.y - q.ny * q.w); }
        body.closePath();
        ctx.save(); ctx.shadowColor = 'rgba(255,190,40,.95)'; ctx.shadowBlur = R * 1.8; ctx.fillStyle = '#d8962a'; ctx.fill(body); ctx.restore();
        // relief : bande claire sur le dos, ventre plus sombre
        ctx.save(); ctx.clip(body);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let j = 1; j < sp.length; j++) {
          const a = sp[j - 1], b = sp[j];
          ctx.strokeStyle = '#ffd760'; ctx.lineWidth = b.w * 1.15;
          ctx.beginPath(); ctx.moveTo(a.x + a.nx * a.w * 0.2, a.y + a.ny * a.w * 0.2); ctx.lineTo(b.x + b.nx * b.w * 0.2, b.y + b.ny * b.w * 0.2); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,248,210,.85)'; ctx.lineWidth = b.w * 0.32;
          ctx.beginPath(); ctx.moveTo(a.x + a.nx * a.w * 0.45, a.y + a.ny * a.w * 0.45); ctx.lineTo(b.x + b.nx * b.w * 0.45, b.y + b.ny * b.w * 0.45); ctx.stroke();
        }
        ctx.globalAlpha = 0.55; ctx.fillStyle = pat; ctx.fillRect(0, 0, lw, lh); ctx.globalAlpha = 1;
        // plaques du ventre
        ctx.strokeStyle = 'rgba(120,70,10,.55)'; ctx.lineWidth = 1.4;
        for (let j = 1; j < sp.length; j += 1) { const q = sp[j]; ctx.beginPath(); ctx.moveTo(q.x - q.nx * q.w, q.y - q.ny * q.w); ctx.lineTo(q.x - q.nx * q.w * 0.45 + q.tx * 3, q.y - q.ny * q.w * 0.45 + q.ty * 3); ctx.stroke(); }
        ctx.restore();
        ctx.strokeStyle = 'rgba(110,60,5,.8)'; ctx.lineWidth = 1.6; ctx.stroke(body);
        // tête (illustration), orientée dans le sens du vol
        const hq = sp[0];
        if (hq.i === 0 && head.complete && head.naturalWidth) {
          const ang = Math.atan2(-hq.ty, -hq.tx), hh = R * 4.1, hw = hh * head.naturalWidth / head.naturalHeight, th = ang + Math.PI;
          const flip = (Math.sin(th) * hq.nx - Math.cos(th) * hq.ny) < 0 ? -1 : 1;   // le haut de la tête du côté du dos
          ctx.save(); ctx.translate(hq.x, hq.y); ctx.rotate(th); ctx.scale(1, flip);
          ctx.shadowColor = 'rgba(255,200,60,.9)'; ctx.shadowBlur = R * 1.2;
          ctx.drawImage(head, -hw * (205 / 237), -hh * (100 / 152), hw, hh);
          ctx.restore();
          if (now - lastSpark > 35) {
            lastSpark = now;
            spawn(layer, SVG.spark(pick(['#fff6c0', '#ffd34d', '#ffb020', '#ffffff'])), hq.x + rnd(-R, R), hq.y + rnd(-R, R), rnd(8, 18), [{ transform: T(0, 0, 0, 1), opacity: 1 }, { transform: T(rnd(-30, 30), rnd(-30, 30), 140, 0.2), opacity: 0 }], { duration: rnd(500, 900) });
          }
        }
      }
      if (k < 1) requestAnimationFrame(frame); else { cv.remove(); if (onEnd) onEnd(pts[pts.length - 1]); }
    })(t0);
  }
  let dHeadImg = null, dScaleCv = null;
  function dragonHeadImg() { if (!dHeadImg) { dHeadImg = new Image(); dHeadImg.src = I.dragon_head; } return dHeadImg; }
  function dragonScales(ctx) {   // motif d'écailles
    if (!dScaleCv) {
      dScaleCv = document.createElement('canvas'); dScaleCv.width = 16; dScaleCv.height = 12;
      const c = dScaleCv.getContext('2d');
      c.strokeStyle = 'rgba(120,70,10,.9)'; c.lineWidth = 1.2;
      [[0, 0], [8, 6], [16, 0], [0, 12], [16, 12]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 6.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); });
      c.strokeStyle = 'rgba(255,245,200,.7)'; c.lineWidth = 0.8;
      [[0, -1], [8, 5], [16, -1], [0, 11], [16, 11]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 5, 0.3 * Math.PI, 0.7 * Math.PI); c.stroke(); });
    }
    return ctx.createPattern(dScaleCv, 'repeat');
  }
  function goldBurst(layer, x, y, big = 1) {
    for (let i = 0; i < 26 * big; i++) { const a = rnd(0, Math.PI * 2), d = rnd(40, 160) * big; spawn(layer, SVG.spark(pick(['#fff6c0', '#ffd34d', '#ffb020', '#ffffff'])), x, y, rnd(10, 22), [{ transform: T(0, 0, 0, 0.3), opacity: 1 }, { transform: T(Math.cos(a) * d, Math.sin(a) * d, rnd(-180, 180), 1), opacity: 0 }], { duration: rnd(600, 1100), easing: 'cubic-bezier(.2,.7,.4,1)' }); }
    spawn(layer, '<i class="rg" style="border:5px solid #ffd34d;box-shadow:0 0 20px #ffb020,inset 0 0 14px #ffd34d"></i>', x, y, 160 * big, [{ transform: T(0, 0, 0, 0.1), opacity: 1 }, { transform: T(0, 0, 0, 1), opacity: 0 }], { duration: 650, easing: 'ease-out' });
  }
  /* ---------- Cinossonic Prime ex : aura façon Super Saiyan ---------- */
  // Dessine sur un canvas qui couvre `host` : flammes dorées qui montent autour de la carte, étincelles, débris, éclairs,
  // puis un flash et une onde de choc au moment de la transformation. r = la carte {x, y, w, h} en coordonnées de `host`.
  // onFlash() est appelé à l'instant de la transformation (c'est là qu'on change l'image), onEnd() à la fin.
  function saiyanAura(host, r, { dur = 3900, hole = true, onFlash, onEnd } = {}) {
    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    host.appendChild(cv);
    const ctx = cv.getContext('2d');
    const FLASH = 0.64, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const tongues = [];
    for (let i = 0; i < 22; i++) {   // les langues de flamme partent des bords et du bas de la carte
      const side = i < 12 ? 0 : i < 17 ? -1 : 1;
      tongues.push(side === 0
        ? { bx: r.x - r.w * 0.4 + r.w * 1.8 * ((i + 0.5) / 12), by: r.y + r.h * 1.0, k: 0.8 + Math.random() * 0.7 }
        : { bx: side < 0 ? r.x - r.w * 0.07 : r.x + r.w * 1.07, by: r.y + r.h * (0.3 + 0.7 * Math.random()), k: 0.6 + Math.random() * 0.6 });
      Object.assign(tongues[i], { ph: Math.random() * 6.28, sp: 5 + Math.random() * 5 });
    }
    const sparks = [], rocks = [], bolts = [];
    const rr = (x, y, w, h, rad) => { ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath(); };
    const t0 = performance.now(); let last = t0, flashed = false, rockT = 0;
    function tongue(bx, by, hh, ww, sway, col) {
      const g = ctx.createLinearGradient(bx, by, bx, by - hh);
      g.addColorStop(0, `rgba(${col},0.9)`); g.addColorStop(0.55, `rgba(${col},0.45)`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(bx - ww, by);
      ctx.bezierCurveTo(bx - ww * 1.15, by - hh * 0.4, bx + sway * 0.55 - ww * 0.3, by - hh * 0.72, bx + sway, by - hh);
      ctx.bezierCurveTo(bx + sway * 0.55 + ww * 0.3, by - hh * 0.72, bx + ww * 1.15, by - hh * 0.4, bx + ww, by);
      ctx.closePath(); ctx.fill();
    }
    function frame(now) {
      const tm = Math.max(0, now - t0), p = Math.min(1, tm / dur), dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);
      const post = p > FLASH ? (p - FLASH) / (1 - FLASH) : 0;
      const I = p < FLASH ? 0.12 + 0.95 * Math.pow(p / FLASH, 1.5) : 0.5 + 0.65 * Math.pow(1 - post, 2);
      if (!flashed && p >= FLASH) { flashed = true; if (onFlash) onFlash(); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const colA = post ? `${Math.round(255 - 25 * post)},${Math.round(205 + 50 * post)},${Math.round(60 + 110 * post)}` : '255,196,40';   // or → jaune pâle verdâtre une fois transformé
      const colB = post ? '255,255,215' : '255,236,110', colC = '255,255,255';
      // débris qui se soulèvent du sol (avant l'additif, pour que l'aura les éclaire)
      rockT += dt;
      if (p > 0.18 && p < FLASH + 0.06 && rockT > 0.07 && rocks.length < 26) { rockT = 0; rocks.push({ x: r.x - r.w * 0.5 + Math.random() * r.w * 2, y: H * (0.9 + Math.random() * 0.1), vy: -(25 + Math.random() * 70), vx: (Math.random() - 0.5) * 18, s: 4 + Math.random() * 11, a: Math.random() * 6, va: (Math.random() - 0.5) * 3, life: 0 }); }
      for (let i = rocks.length - 1; i >= 0; i--) {
        const k = rocks[i]; k.life += dt; k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt;
        const al = Math.max(0, 1 - k.life / 2.6); if (al <= 0) { rocks.splice(i, 1); continue; }
        ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.a); ctx.globalAlpha = 0.85 * al; ctx.fillStyle = '#3b3326';
        ctx.beginPath(); ctx.moveTo(-k.s, -k.s * 0.4); ctx.lineTo(-k.s * 0.2, -k.s); ctx.lineTo(k.s, -k.s * 0.3); ctx.lineTo(k.s * 0.6, k.s * 0.8); ctx.lineTo(-k.s * 0.7, k.s * 0.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,214,110,.55)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      // halo derrière la carte + sol qui rougeoie
      let g = ctx.createRadialGradient(cx, cy, r.h * 0.08, cx, cy, r.h * (0.62 + 0.5 * I));
      g.addColorStop(0, `rgba(${colA},${0.55 * Math.min(1, I)})`); g.addColorStop(0.55, `rgba(${colA},${0.22 * I})`); g.addColorStop(1, `rgba(${colA},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      g = ctx.createRadialGradient(cx, r.y + r.h, 2, cx, r.y + r.h, r.w * (0.6 + 0.7 * I));
      g.addColorStop(0, `rgba(${colB},${0.7 * I})`); g.addColorStop(1, `rgba(${colA},0)`);
      ctx.save(); ctx.translate(0, r.y + r.h); ctx.scale(1, 0.28); ctx.translate(0, -(r.y + r.h)); ctx.fillStyle = g; ctx.fillRect(0, r.y + r.h - r.w * 1.4, W, r.w * 2.8); ctx.restore();
      // les flammes (trois couches : or, jaune, blanc)
      for (const f of tongues) {
        const fl = 0.72 + 0.28 * Math.sin(tm / 1000 * f.sp + f.ph), hh = r.h * 0.95 * I * f.k * fl, ww = r.w * (0.09 + 0.07 * I) * (0.8 + 0.4 * f.k);
        const sw = Math.sin(tm / 1000 * (f.sp * 0.6) + f.ph * 2) * ww * 1.8;
        tongue(f.bx, f.by, hh, ww, sw, colA); tongue(f.bx, f.by, hh * 0.72, ww * 0.62, sw * 0.7, colB); tongue(f.bx, f.by, hh * 0.42, ww * 0.32, sw * 0.4, colC);
      }
      // étincelles
      const n = Math.round(1 + 4 * I);
      for (let i = 0; i < n && p < 0.97; i++) sparks.push({ x: r.x - r.w * 0.1 + Math.random() * r.w * 1.2, y: r.y + r.h * (0.3 + Math.random() * 0.7), vx: (Math.random() - 0.5) * 50, vy: -(90 + Math.random() * 230) * (0.6 + I * 0.6), life: 0, max: 0.6 + Math.random() * 0.8 });
      for (let i = sparks.length - 1; i >= 0; i--) {
        const k = sparks[i]; k.life += dt; k.x += k.vx * dt; k.y += k.vy * dt;
        if (k.life >= k.max) { sparks.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255,${post ? 245 : 225},${post ? 190 : 120},${1 - k.life / k.max})`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x - k.vx * 0.04, k.y - k.vy * 0.045); ctx.stroke();
      }
      // éclairs qui crépitent autour de la carte
      if (p > 0.3 && p < FLASH + 0.2 && Math.random() < 0.4) {
        const a = Math.random() * 6.28, d0 = Math.max(r.w, r.h) * 0.45, pts = [[cx + Math.cos(a) * d0 * 0.9, cy + Math.sin(a) * d0 * 1.1]];
        for (let j = 1; j <= 7; j++) { const q = pts[j - 1], aa = a + (Math.random() - 0.5) * 0.9; pts.push([q[0] + Math.cos(aa) * (14 + Math.random() * 22) + (Math.random() - 0.5) * 18, q[1] + Math.sin(aa) * (14 + Math.random() * 22) + (Math.random() - 0.5) * 18]); }
        bolts.push({ pts, until: now + 90 + Math.random() * 70 });
      }
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]; if (now > b.until) { bolts.splice(i, 1); continue; }
        ctx.shadowColor = '#9fdcff'; ctx.shadowBlur = 14; ctx.strokeStyle = 'rgba(190,235,255,.95)'; ctx.lineWidth = 3;
        ctx.beginPath(); b.pts.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      // onde de choc au moment de la transformation
      if (post > 0 && post < 0.7) {
        const q = post / 0.7, rad = q * Math.max(W, H) * 0.75;
        ctx.strokeStyle = `rgba(255,248,200,${0.85 * (1 - q)})`; ctx.lineWidth = 16 * (1 - q) + 2;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.28); ctx.stroke();
        ctx.strokeStyle = `rgba(255,214,90,${0.5 * (1 - q)})`; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, cy, rad * 0.78, 0, 6.28); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      if (hole) { ctx.globalCompositeOperation = 'destination-out'; rr(r.x, r.y, r.w, r.h, r.w * 0.045); ctx.fillStyle = '#000'; ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      if (p < 1) requestAnimationFrame(frame);
      else {
        cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).onfinish = () => cv.remove();
        if (onEnd) onEnd();
      }
    }
    requestAnimationFrame(frame);
    return cv;
  }
  // Duel : la carte « L'élu » est jouée → Cinossonic (normal) s'embrase au centre de l'écran puis devient Cinossonic Prime ex.
  function duelSaiyan(box, done) {
    if (reduceMotion() || !box.isConnected) { done && done(); return; }
    const W = box.clientWidth, H = box.clientHeight, w = Math.min(270, W * 0.56, H * 0.52 * 520 / 728), hh = w * 728 / 520, x = (W - w) / 2, y = Math.max(8, (H - hh) / 2 - 6);
    const ov = h(`<div class="du-saiyan"><div class="sy-dim"></div><img class="sy-card" src="${esc(I.cinossonic)}" alt="" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px"></div>`);
    box.appendChild(ov);
    const card = $('.sy-card', ov), dim = $('.sy-dim', ov);
    dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' });
    card.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 450, fill: 'forwards', easing: 'ease-out' });
    sfx.powerup(2.5); sfx.rumble();
    setTimeout(() => card.animate([{ translate: '0 0' }, { translate: '-3px 2px' }, { translate: '3px -2px' }, { translate: '-2px -3px' }, { translate: '2px 3px' }, { translate: '0 0' }], { duration: 160, iterations: 14 }), 500);
    saiyanAura(ov, { x, y, w, h: hh }, { dur: 3900, hole: true,
      onFlash: () => { card.src = I.cinossonic_prime; flash(box, 'gold'); sfx.zap(); sfx.roar(); card.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'ease-out' }); },
      onEnd: () => { setTimeout(() => { dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }); card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => ov.remove(); done && done(); }, 450); } });
  }

  function exReveal(kind, f, front, stage, go) {
    kind = fxAnim(kind);
    const layer = $('.bb-fx', stage) || stage.appendChild(h('<div class="bb-fx"></div>'));
    const rm = reduceMotion();
    if (kind === 'horror') {
      // Jumpscare façon FNAF : noir et silence, la tête fonce sur l'écran en hurlant, flash blanc, neige de télé, puis la carte
      const dark = h('<div class="bb-dark"></div>'); stage.appendChild(dark);
      const [cx, cy] = centerIn(stage, f);
      const eyes = h('<div class="bb-eyes"><i></i><i></i></div>'); eyes.style.left = cx + 'px'; eyes.style.top = (cy - 30) + 'px'; stage.appendChild(eyes);
      dark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, fill: 'forwards' });
      eyes.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 0.9, offset: 0.75 }, { opacity: 0.9 }], { duration: 650, fill: 'forwards' });
      const img = ($('img', front) || {}).src;
      if (rm) { setTimeout(() => { eyes.remove(); dark.remove(); go(); exIdle(front, 'horror', 1.2); }, 400); return; }
      setTimeout(() => {
        // 1) la tête bondit vers l'écran
        eyes.remove();
        sfx.scream();
        const jump = h('<div class="bb-jump"></div>');
        jump.style.backgroundImage = `url("${img}")`;
        stage.appendChild(jump);
        const sh = []; for (let k = 0; k <= 12; k++) sh.push({ transform: `translate(${rnd(-14, 14).toFixed(0)}px,${rnd(-10, 10).toFixed(0)}px) scale(${(0.35 + 2.1 * Math.pow(k / 12, 1.6)).toFixed(2)}) rotate(${rnd(-4, 4).toFixed(1)}deg)`, opacity: k === 0 ? 0 : 1 });
        jump.animate(sh, { duration: 620, fill: 'forwards', easing: 'cubic-bezier(.5,0,.9,.6)' });
        setTimeout(() => {
          // 2) flash blanc qui bugue
          jump.remove();
          const wb = h('<div class="bb-whitebars"><i></i><i></i><i></i></div>');
          $$('i', wb).forEach((bar) => { bar.style.top = rnd(5, 80) + '%'; bar.style.height = rnd(6, 22) + '%'; });
          stage.appendChild(wb);
          setTimeout(() => {
            wb.remove();
            // 3) neige de télé
            const tv = h('<canvas class="bb-static" width="192" height="108"></canvas>');
            stage.appendChild(tv);
            const ctx = tv.getContext('2d'), im = ctx.createImageData(192, 108), t0 = performance.now(), DUR = 1500;
            sfx.static(DUR / 1000);
            dark.remove();
            (function loop() {
              if (!tv.isConnected) return;
              const el = performance.now() - t0, d = im.data, bar = ((el / 7) % 160) - 30;
              for (let y = 0; y < 108; y++) {
                const band = Math.abs(y - bar) < 6 ? 70 : 0;
                for (let x = 0; x < 192; x++) { const v = Math.min(255, ((Math.random() * 200) | 0) + band), i = (y * 192 + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
              }
              ctx.putImageData(im, 0, 0);
              if (Math.random() < 0.12) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(0, (Math.random() * 108) | 0, 192, 2 + Math.random() * 6); }
              if (el < DUR) requestAnimationFrame(loop);
            })();
            setTimeout(() => {
              // 4) l'image revient : la carte est là
              go();
              tv.animate([{ opacity: 1 }, { opacity: 0.6, offset: 0.3 }, { opacity: 0.9, offset: 0.45 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).onfinish = () => tv.remove();
              setTimeout(() => {
                f.classList.add('bb-jolt', 'bb-glitch'); setTimeout(() => f.classList.remove('bb-glitch'), 700);
                const [x, y] = centerIn(layer, f);
                burst(layer, x, y, 14, redSpark, { size: [10, 20], grav: 60, spin: 200 });
                exIdle(front, 'horror', 1.2);
              }, 300);
            }, DUR - 250);
          }, 130);
        }, 600);
      }, 650);
      return;
    }
    if (kind === 'darkfire') {
      // Inspiré d'une technique de feu : le noir, des yeux rouges, le nom du talent qui s'allume, un flash, un mur de flammes, puis la foudre bleue
      const dark = h('<div class="bb-dark"></div>'); stage.appendChild(dark);
      const [cx, cy] = centerIn(stage, f);
      dark.animate([{ opacity: 0 }, { opacity: 0.92 }], { duration: 350, fill: 'forwards' });
      if (rm) { setTimeout(() => { dark.remove(); go(); exIdle(front, 'darkfire', 1.2); }, 400); return; }
      sfx.rumble();
      const eyes = h('<div class="bb-eyes red"><i></i><i></i></div>'); eyes.style.left = cx + 'px'; eyes.style.top = (cy - 30) + 'px'; stage.appendChild(eyes);
      eyes.animate([{ opacity: 0, scale: 0.6 }, { opacity: 0, offset: 0.25 }, { opacity: 1, scale: 1 }], { duration: 700, fill: 'forwards' });
      const title = h('<div class="bb-katon">Fiorino\'s destructor</div>'); stage.appendChild(title);
      title.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)', filter: 'blur(8px)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', filter: 'blur(0)', offset: 0.35 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.04)' }],
        { duration: 1100, delay: 500, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1)' });
      setTimeout(() => {
        eyes.remove(); title.remove();
        flash(stage, 'white');
        sfx.roar();
        // mur de flammes qui balaie l'écran
        const W = layer.clientWidth, H = layer.clientHeight;
        dark.animate([{ opacity: 0.92 }, { opacity: 0.6 }], { duration: 400, fill: 'forwards' });
        const tint = h('<div class="bb-firetint"></div>'); stage.appendChild(tint);
        tint.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0.85, offset: 0.7 }, { opacity: 0 }], { duration: 1700, fill: 'forwards' }).onfinish = () => tint.remove();
        const wall = h('<div class="bb-firewall"></div>'); stage.appendChild(wall);
        wall.animate([{ transform: 'translateX(-110%) skewX(-8deg)', opacity: 0.4 }, { transform: 'translateX(30%) skewX(-4deg)', opacity: 1, offset: 0.55 }, { transform: 'translateX(170%) skewX(0deg)', opacity: 0 }],
          { duration: 1500, easing: 'cubic-bezier(.35,.1,.45,1)', fill: 'forwards' }).onfinish = () => wall.remove();
        for (let i = 0; i < 170; i++) {
          const y = rnd(-0.05, 1.05) * H, sz = rnd(110, 260), d0 = rnd(0, 650);
          spawn(layer, '', -sz, y, sz, [
            { transform: T(0, 0, 0, 0.6), opacity: 0 }, { offset: 0.12, opacity: 1 },
            { offset: 0.6, transform: T(W * 0.75, rnd(-60, 30), rnd(-40, 40), 1.25), opacity: 0.95 },
            { transform: T(W + sz * 2, rnd(-120, -20), rnd(-60, 60), 0.8), opacity: 0 },
          ], { duration: rnd(900, 1400), delay: d0, easing: 'cubic-bezier(.3,.1,.5,1)' }, 'flame');
        }
        setTimeout(() => {
          dark.animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => dark.remove();
          go();
          setTimeout(() => {
            flash(stage); f.classList.add('bb-jolt'); sfx.zap();
            zap(front, { burst: 1600, idle: true, rate: 1.3 });
            const [x, y] = centerIn(layer, f);
            for (let i = 0; i < 30; i++) {
              const a = rnd(-Math.PI, 0), dd = rnd(80, 260);
              spawn(layer, '', x + rnd(-60, 60), y + rnd(-40, 80), rnd(6, 12), [{ transform: T(0, 0), opacity: 1 }, { transform: T(Math.cos(a) * dd * 0.6, -rnd(140, 320)), opacity: 0 }], { duration: rnd(1200, 2200), delay: rnd(0, 400), easing: 'ease-out' }, 'ember');
            }
            exIdle(front, 'darkfire', 1.2);
          }, 300);
        }, 1150);
      }, 1700);
      return;
    }
    if (kind === 'rainbow') {
      // Carte secrète : flash arc-en-ciel, pluie d'étoiles multicolores
      go();
      setTimeout(() => {
        flash(stage, 'rainbow'); f.classList.add('bb-pop'); sfx.chime(); setTimeout(() => sfx.berries(), 250);
        if (!rm) {
          const [x, y] = centerIn(layer, f), cols = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#5ce65c', '#3ec9ff', '#7a6bff', '#ff6bd6', '#ffffff'];
          burst(layer, x, y, 36, () => SVG.spark(pick(cols)), { size: [12, 26] });
          rain(layer, 34, () => SVG.spark(pick(cols)), { size: [10, 20], over: 2600 });
        }
        exIdle(front, 'rainbow', 1.2);
      }, 300);
      return;
    }
    if (kind === 'saiyan') {
      // Cinossonic Prime ex : la carte se retourne sur Cinossonic, qui libère une aura façon Super Saiyan, puis se transforme
      const imgEl = $('img', front), prime = imgEl ? imgEl.src : null;
      if (rm || !imgEl) { go(); exIdle(front, 'saiyan', 1.2); return; }
      imgEl.src = I.cinossonic;
      go();
      const dark = h('<div class="bb-dark"></div>'); stage.appendChild(dark);
      dark.animate([{ opacity: 0 }, { opacity: 0.78 }], { duration: 900, delay: 400, fill: 'forwards' });
      f.style.zIndex = 29;   // la carte reste au-dessus du voile noir
      setTimeout(() => {
        const lr = layer.getBoundingClientRect(), r = f.getBoundingClientRect();
        sfx.powerup(2.5); sfx.rumble();
        f.animate([{ translate: '0 0' }, { translate: '-3px 2px' }, { translate: '3px -2px' }, { translate: '-2px -3px' }, { translate: '2px 3px' }, { translate: '0 0' }], { duration: 160, iterations: 18 });
        saiyanAura(layer, { x: r.left - lr.left, y: r.top - lr.top, w: r.width, h: r.height }, { dur: 3900, hole: true,
          onFlash: () => { imgEl.src = prime; flash(stage, 'gold'); sfx.zap(); sfx.roar(); f.classList.add('bb-jolt'); },
          onEnd: () => { dark.animate([{ opacity: 0.78 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }).onfinish = () => { dark.remove(); f.style.zIndex = ''; }; exIdle(front, 'saiyan', 1.2); } });
      }, 800);
      return;
    }
    if (kind === 'dragon') {
      // L'appel du dragon chibrax : la carte se retourne, un dragon doré surgit, fait le tour de l'écran et plonge sur Korochiku
      go();
      if (rm) { exIdle(front, 'dragon', 1.2); return; }
      const dark = h('<div class="bb-dark"></div>'); stage.appendChild(dark);
      dark.animate([{ opacity: 0 }, { opacity: 0.75 }], { duration: 400, fill: 'forwards' });
      const glow = h('<div class="bb-goldsky"></div>'); stage.appendChild(glow);
      glow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: 'forwards' });
      sfx.rumble();
      setTimeout(() => {
        const W = layer.clientWidth, H = layer.clientHeight, lr = layer.getBoundingClientRect(), r = front.getBoundingClientRect();
        const tx = r.left - lr.left + r.width * 0.38, ty = r.top - lr.top + r.height * 0.33;   // le visage de Korochiku sur l'illustration
        sfx.roar();
        dragonFlight(layer, [[W + 160, H * 0.12], [W * 0.62, H * 0.2], [W * 0.15, H * 0.3], [W * 0.2, H * 0.82], [W * 0.75, H * 0.85], [W * 0.88, H * 0.45], [tx + 120, ty - 90], [tx, ty]],
          { dur: 2800, size: Math.max(18, Math.min(32, W / 38)), onEnd: () => {
            flash(stage, 'gold'); sfx.zap(); f.classList.add('bb-jolt'); goldBurst(layer, tx, ty, 1.2);
            [dark, glow].forEach((e) => e.animate([{ opacity: e === dark ? 0.75 : 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }).onfinish = () => e.remove());
            exIdle(front, 'dragon', 1.2);
          } });
      }, 750);
      return;
    }
    if (kind === 'puppet') {
      // Isssoufle ex : ambiance casino, des fils de marionnettiste descendent, plumes roses, le NNN est lancé
      if (rm) { go(); exIdle(front, 'puppet', 1.2); return; }
      const dark = h('<div class="bb-dark"></div>'); stage.appendChild(dark);
      dark.animate([{ opacity: 0 }, { opacity: 0.88 }], { duration: 350, fill: 'forwards' });
      const tint = h('<div class="bb-casino"></div>'); stage.appendChild(tint);
      tint.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' });
      sfx.rumble();
      const strings = h('<div class="bb-strings"></div>'); stage.appendChild(strings);
      for (let i = 0; i < 18; i++) {
        const st0 = h('<i></i>'); st0.style.left = rnd(3, 97).toFixed(1) + '%'; st0.style.height = rnd(35, 95).toFixed(0) + '%';
        strings.appendChild(st0);
        st0.animate([{ transform: 'scaleY(0) rotate(0deg)' }, { transform: `scaleY(1) rotate(${rnd(-3, 3).toFixed(1)}deg)` }], { duration: 450, delay: 150 + i * 45, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
      }
      rain(layer, 26, SVG_FEATHER, { size: [16, 26], over: 2400 });
      const words = [['NO', 22, 18, -12, '#7fd3ff'], ['NUT', 46, 14, 6, '#ff4d4d'], ['NOVEMBER', 72, 26, 64, '#ffffff'], ['2K26', 82, 12, 0, '#ffffff']];
      words.forEach(([w, x, y, r, c], k) => setTimeout(() => {
        const el = h(`<div class="bb-nnn" style="left:${x}%;top:${y}%;color:${c}">${w}</div>`); stage.appendChild(el);
        el.animate([{ transform: `translate(-50%,-50%) rotate(${r}deg) scale(2.4)`, opacity: 0 }, { transform: `translate(-50%,-50%) rotate(${r}deg) scale(.92)`, opacity: 1, offset: 0.25 }, { transform: `translate(-50%,-50%) rotate(${r}deg) scale(1)`, opacity: 1, offset: 0.8 }, { transform: `translate(-50%,-50%) rotate(${r}deg) scale(1.1)`, opacity: 0 }],
          { duration: 1500 - k * 180, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1)' }).onfinish = () => el.remove();
        sfx.hit(30 + k * 15);
      }, 450 + k * 230));
      setTimeout(() => {
        flash(stage, 'pink'); sfx.chime(); setTimeout(() => sfx.berries(), 200);
        go();
        strings.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-40%)' }], { duration: 700, fill: 'forwards', easing: 'ease-in' }).onfinish = () => strings.remove();
        [dark, tint].forEach((e) => e.animate([{ opacity: e === dark ? 0.88 : 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }).onfinish = () => e.remove());
        setTimeout(() => {
          f.classList.add('bb-pop');
          const [x, y] = centerIn(layer, f);
          burst(layer, x, y, 12, SVG_DIE, { size: [20, 32], spin: 720 });
          burst(layer, x, y, 10, SVG_SPADE, { size: [16, 26] });
          burst(layer, x, y, 18, SVG_FEATHER, { size: [16, 28], grav: 80, spin: 200 });
          exIdle(front, 'puppet', 1.2);
        }, 200);
      }, 1950);
      return;
    }
    if (kind === 'inferno') {
      // Kaidoo ex : le feu monte du bas de l'écran, un sceau « Immunitax » s'embrase puis éclate
      if (rm) { go(); exIdle(front, 'inferno', 1.2); return; }
      const dark = h('<div class="bb-dark"></div>'); stage.appendChild(dark);
      dark.animate([{ opacity: 0 }, { opacity: 0.9 }], { duration: 300, fill: 'forwards' });
      sfx.rumble();
      const W = layer.clientWidth, H = layer.clientHeight, t0 = performance.now();
      const tint = h('<div class="bb-heat"></div>'); stage.appendChild(tint);
      tint.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, fill: 'forwards' });
      const iv = setInterval(() => {   // flammes qui montent, de plus en plus haut
        const k = Math.min(1, (performance.now() - t0) / 1500);
        for (let n = 0; n < 7; n++) {
          const sz = rnd(70, 150) * (0.6 + k);
          spawn(layer, '', rnd(-0.05, 1.05) * W, H + sz * 0.3, sz, [{ transform: T(0, 0, 0, 0.7), opacity: 0 }, { offset: 0.2, opacity: 1 }, { transform: T(rnd(-30, 30), -H * (0.2 + 0.55 * k) * rnd(0.6, 1), rnd(-8, 8), 1.2), opacity: 0 }],
            { duration: rnd(700, 1100), easing: 'cubic-bezier(.3,.2,.5,1)' }, 'flame tall');
        }
        for (let n = 0; n < 3; n++) spawn(layer, '', rnd(0, W), H, rnd(5, 10), [{ transform: T(0, 0), opacity: 1 }, { transform: T(rnd(-60, 60), -H * rnd(0.5, 1)), opacity: 0 }], { duration: rnd(1200, 2000) }, 'ember');
      }, 90);
      const [cx, cy] = centerIn(stage, f);
      const seal = h('<div class="bb-seal"><b>IMMUNITAX</b></div>'); seal.style.left = cx + 'px'; seal.style.top = cy + 'px'; stage.appendChild(seal);
      seal.animate([{ transform: 'translate(-50%,-50%) scale(.2) rotate(-90deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.08) rotate(8deg)', opacity: 1, offset: 0.6 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 }],
        { duration: 650, delay: 900, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1)' });
      setTimeout(() => sfx.roar(), 950);
      setTimeout(() => {
        clearInterval(iv);
        flash(stage, 'red'); sfx.hit(90);
        seal.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1, filter: 'brightness(1)' }, { transform: 'translate(-50%,-50%) scale(1.8)', opacity: 0, filter: 'brightness(2.5)' }], { duration: 450, fill: 'forwards', easing: 'ease-out' }).onfinish = () => seal.remove();
        go();
        [dark, tint].forEach((e) => e.animate([{ opacity: e === dark ? 0.9 : 1 }, { opacity: 0 }], { duration: 800, fill: 'forwards' }).onfinish = () => e.remove());
        setTimeout(() => {
          f.classList.add('bb-jolt');
          const [x, y] = centerIn(layer, f);
          burst(layer, x, y, 30, () => '', { size: [6, 12], grav: -80 });
          for (let i = 0; i < 26; i++) { const a = rnd(0, Math.PI * 2), d = rnd(90, 260); spawn(layer, '', x, y, rnd(6, 11), [{ transform: T(0, 0), opacity: 1 }, { transform: T(Math.cos(a) * d, Math.sin(a) * d - 60), opacity: 0 }], { duration: rnd(800, 1400), easing: 'cubic-bezier(.2,.7,.4,1)' }, 'ember'); }
          for (let i = 0; i < 10; i++) spawn(layer, '', x + rnd(-80, 80), y + rnd(40, 120), rnd(60, 110), [{ transform: T(0, 0, 0, 0.6), opacity: 0.9 }, { transform: T(rnd(-20, 20), -rnd(120, 220), 0, 1.1), opacity: 0 }], { duration: rnd(700, 1000) }, 'flame');
          exIdle(front, 'inferno', 1.2);
        }, 150);
      }, 2000);
      return;
    }
    if (kind === 'cloud') {
      // RouteANuage ex : le ciel s'ouvre, elle traverse l'écran sur son nuage pendant qu'une rangée de mecs la suit du regard
      if (rm) { go(); exIdle(front, 'cloud', 1.2); return; }
      const sky = h('<div class="bb-sky"></div>'); stage.appendChild(sky);
      sky.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: 'forwards' });
      sfx.wind();
      const W = stage.clientWidth, H = stage.clientHeight;
      for (let i = 0; i < 7; i++) {   // nuages de fond qui défilent
        const c = h(`<div class="bb-bgcloud">${SVG_CLOUD}</div>`), w = rnd(140, 280);
        c.style.width = w + 'px'; c.style.top = rnd(4, 52) + '%'; c.style.opacity = rnd(0.55, 0.95).toFixed(2);
        sky.appendChild(c);
        c.animate([{ transform: `translateX(${W + 40}px)` }, { transform: `translateX(${-w - 40}px)` }], { duration: rnd(4500, 8000), delay: -rnd(0, 4000), iterations: Infinity });
      }
      // la voyageuse
      const img = ($('img', front) || {}).src || '';
      const rider = h(`<div class="bb-rider"><i class="halo"></i><i class="pt"></i>${SVG_CLOUD}</div>`);
      const pt = $('.pt', rider), PS = 108, BW = PS / 0.28;
      pt.style.backgroundImage = `url("${img}")`; pt.style.backgroundSize = BW + 'px auto';
      pt.style.backgroundPosition = `${(-(0.616 * BW - PS / 2)).toFixed(1)}px ${(-(0.335 * BW * 1.4 - PS / 2)).toFixed(1)}px`;
      stage.appendChild(rider);
      const [cx, cy] = centerIn(stage, f);
      const path = [];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20, x = -0.12 * W + t * (W * 0.86), y = H * 0.2 + Math.sin(t * Math.PI * 2.2) * H * 0.07;
        path.push({ transform: `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) rotate(${(Math.cos(t * Math.PI * 2.2) * -7).toFixed(1)}deg)`, opacity: 1, offset: t * 0.78 });
      }
      path.push({ transform: `translate(${(cx - 110).toFixed(0)}px,${(cy - 120).toFixed(0)}px) scale(1.15)`, opacity: 1, offset: 0.9 });
      path.push({ transform: `translate(${(cx - 110).toFixed(0)}px,${(cy - 120).toFixed(0)}px) scale(1.6)`, opacity: 0 });
      const DUR = 3600;
      rider.animate(path, { duration: DUR, fill: 'forwards', easing: 'linear' });
      // les mecs en bas de l'écran
      const guys = h('<div class="bb-guys"></div>'); stage.appendChild(guys);
      const N = Math.max(6, Math.min(11, Math.round(W / 130))), cols = ['#1d2540', '#2a2140', '#20313a', '#33263a', '#1f2a2a', '#2b2b45'];
      const list = [];
      for (let i = 0; i < N; i++) {
        const g = h(`<div class="guy">${guySvg(pick(cols))}</div>`), sz = rnd(90, 135);
        g.style.left = ((i + 0.5) / N * 100 + rnd(-2.5, 2.5)).toFixed(1) + '%'; g.style.width = sz + 'px';
        guys.appendChild(g);
        g.animate([{ transform: 'translate(-50%,110%)' }, { transform: 'translate(-50%,8%)' }], { duration: 500, delay: 150 + i * 60, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1.2)' });
        list.push({ g, hd: $('.hd', g), pu: $$('.pu', g), mo: $('.mo', g), said: false });
      }
      const LINES = ['😳', '👀', 'Wow…', '!!', 'Elle vole ?!', '❤️', 'Qui c\'est ?', '😮'];
      const t0 = performance.now();
      let lastPuff = 0;
      (function look(now) {
        if (!rider.isConnected) return;
        const r = rider.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        const rx = r.left + r.width / 2, ry = r.top + r.height / 2;
        list.forEach((o) => {
          const b = o.g.getBoundingClientRect(), hx = b.left + b.width / 2, hy = b.top + b.height * 0.35;
          const vx = rx - hx, vy = ry - hy, d = Math.hypot(vx, vy) || 1;
          o.pu.forEach((p) => p.setAttribute('transform', `translate(${(vx / d * 2.6).toFixed(2)},${(vy / d * 2.6).toFixed(2)})`));
          o.hd.style.transform = `rotate(${Math.max(-22, Math.min(22, vx / sr.width * 40)).toFixed(1)}deg)`;
          const near = Math.max(0, 1 - Math.abs(vx) / (sr.width * 0.25));
          o.mo.setAttribute('ry', (1.8 + near * 3.5).toFixed(2));
          if (!o.said && near > 0.7 && now - t0 > 500 && Math.random() < 0.6) {
            o.said = true;
            const bub = h(`<span class="bub">${esc(pick(LINES))}</span>`); o.g.appendChild(bub);
            bub.animate([{ transform: 'translate(-50%,10px) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { transform: 'translate(-50%,-14px) scale(1)', opacity: 0 }], { duration: 1500, fill: 'forwards' });
            sfx.pop();
          } else if (near > 0.7) o.said = true;
        });
        if (now - lastPuff > 70 && now - t0 < DUR * 0.85) {   // traînée de petits nuages
          lastPuff = now;
          spawn(layer, SVG_CLOUD, rx - sr.left - 80 + rnd(-10, 10), ry - sr.top + 50 + rnd(-8, 8), rnd(26, 46), [{ transform: T(0, 0, 0, 0.6), opacity: 0.9 }, { transform: T(rnd(-40, -10), rnd(-6, 10), 0, 1.3), opacity: 0 }], { duration: rnd(700, 1100) });
        }
        requestAnimationFrame(look);
      })(t0);
      setTimeout(() => {
        flash(stage); sfx.chime(); sfx.berries();
        rider.remove();
        go();
        guys.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(110%)' }], { duration: 700, delay: 900, fill: 'forwards', easing: 'ease-in' }).onfinish = () => guys.remove();
        sky.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 700, fill: 'forwards' }).onfinish = () => sky.remove();
        setTimeout(() => {
          f.classList.add('bb-pop');
          const [x, y] = centerIn(layer, f);
          burst(layer, x, y, 16, () => SVG_CLOUD, { size: [30, 60], grav: -40, spin: 30 });
          burst(layer, x, y, 16, () => SVG.spark(pick(['#ffffff', '#bfe9ff', '#ffe27a'])), { size: [12, 22] });
          exIdle(front, 'cloud', 1.2);
        }, 250);
      }, DUR * 0.9);
      return;
    }
    go();
    setTimeout(() => {
      if (kind === 'strawberry') {
        flash(stage, 'pink'); f.classList.add('bb-pop'); sfx.berries();
        if (!rm) {
          const [x, y] = centerIn(layer, f);
          burst(layer, x, y, 16, strawHtml, { size: [22, 34] });
          burst(layer, x, y, 14, heartHtml, { size: [14, 24], grav: -120, spin: 60 });
          burst(layer, x, y, 8, leafHtml, { size: [14, 22] });
          rain(layer, 26, () => (Math.random() < 0.75 ? SVG.straw : heartHtml()), { over: 2600 });
        }
        exIdle(front, 'strawberry', 1.2);
      } else if (kind === 'leaves') {
        flash(stage, 'green'); f.classList.add('bb-sway'); sfx.wind();
        if (!rm) {
          const [x, y] = centerIn(layer, f);
          spiral(layer, x, y, 34, leafHtml);
          fireflies(layer, x, y, 26);
          setTimeout(() => rain(layer, 14, leafHtml, { size: [16, 26], over: 1800 }), 600);
        }
        exIdle(front, 'leaves', 1.2);
      } else {   // zap (éclairs) : animation d'origine
        flash(stage); f.classList.add('bb-jolt'); sfx.zap();
        zap(front, { burst: 1800, idle: true, rate: 1.4 });
      }
    }, 300);
  }
  // Petit effet permanent (classeur, zoom, carte retournée)
  function exIdle(host, kind, rate = 1) {
    kind = fxAnim(kind);
    if (kind === 'zap') return zap(host, { idle: true, rate: 0.5 * rate });
    if (kind === 'darkfire') zap(host, { idle: true, rate: 0.35 * rate });
    if (reduceMotion()) return;
    const layer = h('<div class="bb-fxl"></div>'); host.appendChild(layer);
    if (kind === 'rainbow') layer.appendChild(h(`<i class="bb-shine" style="-webkit-mask-image:url('${I.sx_mask}');mask-image:url('${I.sx_mask}')"></i>`));
    let t = setTimeout(function tick() {
      if (!layer.isConnected) return;
      const W = layer.clientWidth, H = layer.clientHeight;
      if (kind === 'strawberry') {
        const x = rnd(W * 0.25, W * 0.75);
        spawn(layer, Math.random() < 0.6 ? heartHtml() : SVG.straw, x, H - 40, rnd(12, 20), [{ transform: T(0, 0, 0, 0.4), opacity: 0 }, { offset: 0.2, opacity: 1 }, { transform: T(rnd(-30, 30), -H * 0.7, rnd(-40, 40), 1), opacity: 0 }], { duration: rnd(1800, 2600), easing: 'ease-out' });
      } else if (kind === 'leaves') {
        if (Math.random() < 0.6) spawn(layer, leafHtml(), -10, rnd(H * 0.1, H * 0.6), rnd(12, 18), [{ transform: T(0, 0, 0), opacity: 0 }, { offset: 0.15, opacity: 1 }, { offset: 0.5, transform: T(W * 0.5, rnd(20, 60), 180) }, { transform: T(W + 20, rnd(60, 120), 360), opacity: 0 }], { duration: rnd(2200, 3000), easing: 'ease-in-out' });
        else spawn(layer, '', rnd(W * 0.2, W * 0.8), rnd(H * 0.3, H * 0.9), rnd(8, 12), [{ transform: T(0, 0), opacity: 0 }, { offset: 0.3, opacity: 1 }, { offset: 0.6, opacity: 0.3 }, { transform: T(rnd(-20, 20), -rnd(60, 120)), opacity: 0 }], { duration: rnd(1800, 2600) }, 'fly');
      } else if (kind === 'rainbow') {   // petites étincelles sur « CARTE SECRÈTE »
        const iw = W - 60, ih = H - 60;
        for (let k = 0; k < 2; k++) spawn(layer, SVG.spark(pick(['#ffffff', '#fff6b0', '#ffd1f5', '#c9f3ff'])), 30 + iw * rnd(0.1, 0.9), 30 + ih * rnd(0.2, 0.31), rnd(10, 18),
          [{ transform: T(0, 0, 0, 0), opacity: 0 }, { offset: 0.45, transform: T(0, 0, 90, 1), opacity: 1 }, { transform: T(0, 0, 180, 0), opacity: 0 }], { duration: rnd(700, 1100), delay: k * rnd(100, 400) });
      } else if (kind === 'saiyan') {
        for (let k = 0; k < 3; k++) spawn(layer, SVG.spark(pick(['#fff6b0', '#ffe25a', '#ffffff'])), 30 + (W - 60) * rnd(0.05, 0.95), H * rnd(0.55, 0.98), rnd(8, 14), [{ transform: T(0, 0, 0, 0), opacity: 0 }, { offset: 0.3, transform: T(0, -20, 60, 1), opacity: 1 }, { transform: T(rnd(-10, 10), -rnd(50, 120), 180, 0.2), opacity: 0 }], { duration: rnd(1100, 1800), delay: k * 150 });
      } else if (kind === 'dragon') {
        const iw = W - 60, ih = H - 60;
        spawn(layer, '<i class="rg" style="border:2px solid #ffd34d;box-shadow:0 0 10px #ffb020"></i>', 30 + iw * 0.38, 30 + ih * 0.33, iw * 0.3, [{ transform: T(0, 0, 0, 0.3), opacity: 0.9 }, { transform: T(0, 0, 0, 1), opacity: 0 }], { duration: 1200, easing: 'ease-out' });
        for (let k = 0; k < 3; k++) spawn(layer, SVG.spark(pick(['#fff6c0', '#ffd34d', '#ffb020'])), 30 + iw * rnd(0.1, 0.9), 30 + ih * rnd(0.15, 0.7), rnd(8, 14), [{ transform: T(0, 0, 0, 0), opacity: 0 }, { offset: 0.4, transform: T(0, -10, 90, 1), opacity: 1 }, { transform: T(0, -30, 180, 0), opacity: 0 }], { duration: 1300, delay: k * 200 });
      } else if (kind === 'puppet') {
        spawn(layer, SVG_FEATHER(), rnd(W * 0.15, W * 0.85), -10, rnd(12, 18), [{ transform: T(0, 0, 0), opacity: 0 }, { offset: 0.15, opacity: 1 }, { offset: 0.5, transform: T(rnd(-25, 25), H * 0.5, rnd(-60, 60)) }, { transform: T(rnd(-25, 25), H * 0.95, rnd(-90, 90)), opacity: 0 }], { duration: rnd(3000, 4200), easing: 'linear' });
        if (Math.random() < 0.4) spawn(layer, Math.random() < 0.5 ? SVG_DIE() : SVG_SPADE(), rnd(W * 0.2, W * 0.8), rnd(H * 0.2, H * 0.7), rnd(12, 18), [{ transform: T(0, 0, 0, 0), opacity: 0 }, { offset: 0.4, transform: T(0, -10, 90, 1), opacity: 1 }, { transform: T(0, -30, 200, 0.6), opacity: 0 }], { duration: 1400 });
      } else if (kind === 'inferno') {
        for (let k = 0; k < 3; k++) spawn(layer, '', rnd(W * 0.1, W * 0.9), H * rnd(0.8, 1), rnd(5, 9), [{ transform: T(0, 0), opacity: 0 }, { offset: 0.15, opacity: 1 }, { transform: T(rnd(-30, 30), -H * rnd(0.5, 0.9)), opacity: 0 }], { duration: rnd(1600, 2600) }, 'ember');
        if (Math.random() < 0.5) spawn(layer, '', rnd(W * 0.15, W * 0.85), H - 30, rnd(30, 50), [{ transform: T(0, 0, 0, 0.6), opacity: 0 }, { offset: 0.3, opacity: 0.85 }, { transform: T(0, -rnd(40, 80), 0, 1), opacity: 0 }], { duration: rnd(700, 1000) }, 'flame');
      } else if (kind === 'cloud') {
        spawn(layer, SVG_CLOUD, -30, rnd(H * 0.08, H * 0.5), rnd(30, 52), [{ transform: T(0, 0), opacity: 0 }, { offset: 0.15, opacity: 0.9 }, { offset: 0.85, opacity: 0.9 }, { transform: T(W + 60, rnd(-15, 15)), opacity: 0 }], { duration: rnd(4500, 6500), easing: 'linear' });
        if (Math.random() < 0.5) spawn(layer, SVG.spark(pick(['#ffffff', '#ffe27a'])), rnd(W * 0.2, W * 0.8), rnd(H * 0.15, H * 0.5), rnd(10, 16), [{ transform: T(0, 0, 0, 0), opacity: 0 }, { offset: 0.4, transform: T(0, 0, 90, 1), opacity: 1 }, { transform: T(0, 0, 180, 0), opacity: 0 }], { duration: 1200 });
      } else if (kind === 'darkfire') {
        for (let k = 0; k < 3; k++) spawn(layer, '', rnd(W * 0.15, W * 0.85), H * rnd(0.75, 1), rnd(5, 10), [{ transform: T(0, 0), opacity: 0 }, { offset: 0.15, opacity: 1 }, { transform: T(rnd(-30, 30), -H * rnd(0.5, 0.9)), opacity: 0 }], { duration: rnd(1400, 2200), delay: k * 200, easing: 'ease-out' }, 'ember');
      } else if (kind === 'horror') {
        spawn(layer, redSpark(), rnd(W * 0.25, W * 0.75), rnd(H * 0.2, H * 0.6), rnd(12, 20), [{ transform: T(0, 0, 0, 0), opacity: 0 }, { offset: 0.4, transform: T(0, 0, 90, 1), opacity: 1 }, { transform: T(0, 0, 180, 0), opacity: 0 }], { duration: 900, easing: 'ease-in-out' });
        if (Math.random() < 0.35) { const card = host.closest('.bb-flip, .bb-slot, .zc') || host; card.classList.add('bb-glitch'); setTimeout(() => card.classList.remove('bb-glitch'), 700); }
      }
      t = setTimeout(tick, rnd(1100, 2400) / rate);
    }, rnd(300, 900));
  }


  /* ======================================================================
   *  PARTAGE : image de l'ouverture ou du classeur, à poster sur NoelShack
   * ==================================================================== */
  const imgCache = {};
  function loadImg(src) {
    if (imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise((resolve) => {
      const done = (url) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => resolve(null); im.src = url; };
      if (src.startsWith('data:') || src.startsWith('blob:') || typeof GM_xmlhttpRequest !== 'function') return done(src);
      GM_xmlhttpRequest({ method: 'GET', url: src, responseType: 'blob',
        onload: (r) => (r.status === 200 && r.response ? done(URL.createObjectURL(r.response)) : resolve(null)), onerror: () => resolve(null) });
    });
    return imgCache[src];
  }
  function rr(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const displayPseudo = () => { const el = $('.headerAccount__pseudo'); return el ? el.textContent.trim() : 'Anonyme'; };
  function shareBg(ctx, W, H) {
    const g = ctx.createRadialGradient(W / 2, H * 0.38, 40, W / 2, H * 0.45, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#2f2056'); g.addColorStop(0.55, '#17122a'); g.addColorStop(1, '#0c0b12');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    for (let i = 0; i < 70; i++) { ctx.beginPath(); ctx.arc((i * 137.5) % W, (i * 89.3) % H, 1 + (i % 3), 0, Math.PI * 2); ctx.fill(); }
  }
  function drawCard(ctx, im, x, y, w, hh, { glow, holo, missing, num } = {}) {
    ctx.save();
    if (missing) {
      rr(ctx, x, y, w, hh, w * 0.05); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#4b4862'; ctx.textAlign = 'center'; ctx.font = `800 ${Math.round(w * 0.28)}px system-ui,Segoe UI,Arial`; ctx.fillText('?', x + w / 2, y + hh / 2 + w * 0.06);
      ctx.font = `700 ${Math.round(w * 0.11)}px system-ui,Segoe UI,Arial`; ctx.fillText('N° ' + num, x + w / 2, y + hh / 2 + w * 0.24);
      ctx.restore(); return;
    }
    ctx.shadowColor = glow || 'rgba(0,0,0,.6)'; ctx.shadowBlur = glow ? 28 : 18; ctx.shadowOffsetY = glow ? 0 : 8;
    rr(ctx, x, y, w, hh, w * 0.045); ctx.fillStyle = '#111'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save(); rr(ctx, x, y, w, hh, w * 0.045); ctx.clip();
    if (im) ctx.drawImage(im, x, y, w, hh);
    if (holo) {
      const lg = ctx.createLinearGradient(x, y, x + w, y + hh);
      ['rgba(255,90,190,0)', 'rgba(255,90,190,.28)', 'rgba(80,200,255,.28)', 'rgba(150,255,90,.24)', 'rgba(255,210,70,.28)', 'rgba(255,210,70,0)'].forEach((c, i) => lg.addColorStop(i / 5, c));
      ctx.globalCompositeOperation = 'color-dodge'; ctx.fillStyle = lg; ctx.fillRect(x, y, w, hh); ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    if (glow) { rr(ctx, x - 1.5, y - 1.5, w + 3, hh + 3, w * 0.05); ctx.strokeStyle = glow; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
  }
  function pill(ctx, text, cx, y, bg, fg, size = 18) {
    ctx.save(); ctx.font = `900 ${size}px system-ui,Segoe UI,Arial`; const w = ctx.measureText(text).width + size * 1.4, hh = size * 1.7;
    rr(ctx, cx - w / 2, y - hh / 2, w, hh, hh / 2); ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx, y + 1); ctx.restore();
  }
  async function renderOpeningImage(pulls) {
    const W = 1200, H = 780, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    shareBg(ctx, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '900 46px system-ui,Segoe UI,Arial'; ctx.fillText('Mon booster NNN 2026', W / 2, 78);
    ctx.fillStyle = '#b9b3d1'; ctx.font = '600 22px system-ui,Segoe UI,Arial'; ctx.fillText(`Ouvert par ${displayPseudo()} · cartes illustrées par Balade92`, W / 2, 116);
    const n = pulls.length, gap = n > 3 ? 24 : 44, cw = n > 3 ? Math.floor((W - 80 - (n - 1) * gap) / n) : 300, ch = Math.round(cw * 1336 / 961), x0 = (W - (n * cw + (n - 1) * gap)) / 2, y = n > 3 ? 230 : 180;
    const ims = await Promise.all(pulls.map((p) => loadImg(byId[p.id].img)));
    pulls.forEach((p, i) => {
      const c = byId[p.id], k = fxOf(c), x = x0 + i * (cw + gap);
      drawCard(ctx, ims[i], x, y, cw, ch, { glow: k ? FX[k].color : p.holo ? '#ffd25a' : null, holo: p.holo });
      if (k) pill(ctx, FX[k].icon + ' ' + fxLabel(k) + (p.holo ? ' BRILLANTE' : ''), x + cw / 2, y - 8, FX[k].color, '#14203a');
      else pill(ctx, p.holo ? '✨ NOUVELLE BRILLANTE' : '★ NOUVELLE', x + cw / 2, y - 8, '#ffd25a', '#3b2400');
    });
    const s = load(), owned = CARDS.filter((c) => s.cards[c.id] && s.cards[c.id].n).length, VCn = visibleCards(s).length;
    ctx.fillStyle = '#8f89aa'; ctx.font = '700 20px system-ui,Segoe UI,Arial'; ctx.textAlign = 'center';
    ctx.fillText(`Collection : ${owned}/${VCn} cartes · topic No Nut November 2026`, W / 2, H - 34);
    return cv;
  }
  async function renderBinderImage() {
    const s = load(), VC = visibleCards(s), cols = 8, cw = 132, ch = Math.round(cw * 1336 / 961), gap = 16, pad = 60, rows = Math.ceil(VC.length / cols);
    const W = pad * 2 + cols * cw + (cols - 1) * gap, top = 190, H = top + rows * ch + (rows - 1) * gap + 90;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    shareBg(ctx, W, H);
    const owned = VC.filter((c) => s.cards[c.id] && s.cards[c.id].n), exAll = VC.filter((c) => c.rarity === 'ex'), exOwned = exAll.filter((c) => s.cards[c.id] && s.cards[c.id].n);
    const holos = owned.filter((c) => s.cards[c.id].holo).length;
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '900 44px system-ui,Segoe UI,Arial'; ctx.fillText(`Le classeur de ${displayPseudo()}`, pad, 80);
    ctx.fillStyle = '#b9b3d1'; ctx.font = '600 22px system-ui,Segoe UI,Arial';
    ctx.fillText(`${owned.length}/${VC.length} cartes · ${exOwned.length}/${exAll.length} ex · ${holos} brillante${holos > 1 ? 's' : ''} · NNN 2026, cartes de Balade92`, pad, 118);
    rr(ctx, pad, 142, W - pad * 2, 14, 7); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
    const pw = (W - pad * 2) * owned.length / VC.length;
    if (pw > 0) { const lg = ctx.createLinearGradient(pad, 0, pad + pw, 0); lg.addColorStop(0, '#7b3fe0'); lg.addColorStop(1, '#e04aa0'); rr(ctx, pad, 142, Math.max(14, pw), 14, 7); ctx.fillStyle = lg; ctx.fill(); }
    const list = VC.slice().sort((a, b) => a.num - b.num);
    const ims = await Promise.all(list.map((c) => (s.cards[c.id] && s.cards[c.id].n ? loadImg(c.img) : null)));
    list.forEach((c, i) => {
      const x = pad + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap), own = s.cards[c.id] && s.cards[c.id].n, k = fxOf(c);
      drawCard(ctx, ims[i], x, y, cw, ch, own ? { glow: k ? FX[k].color : null, holo: s.cards[c.id].holo } : { missing: true, num: c.num });
    });
    ctx.fillStyle = '#8f89aa'; ctx.font = '700 18px system-ui,Segoe UI,Arial'; ctx.textAlign = 'center';
    ctx.fillText('Topic No Nut November 2026 · jeuxvideo.com', W / 2, H - 34);
    return cv;
  }
  // Envoi direct sur NoelShack : renvoie le lien direct (image.noelshack.com/fichiers/…)
  function nsDirect(u) {
    u = String(u || '').trim().replace(/^http:/, 'https:');
    if (/image\.noelshack\.com\/fichiers\//.test(u)) return u;
    const m = u.match(/noelshack\.com\/(\d{4})-(\d{1,2})-(\d+)-(.+)$/);   // https://www.noelshack.com/2026-45-4-1762…-nom.png
    return m ? `https://image.noelshack.com/fichiers/${m[1]}/${m[2]}/${m[3]}/${m[4]}` : u;
  }
  function nsFind(txt) {
    let j = null; try { j = JSON.parse(txt); } catch (e) { j = null; }
    const cands = [];
    const walk = (v) => { if (typeof v === 'string') cands.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    if (j) walk(j);
    (String(txt).match(/https?:\\?\/\\?\/[^"'\s<>]*noelshack\.com[^"'\s<>]*/g) || []).forEach((u) => cands.push(u.replace(/\\\//g, '/')));
    const u = cands.map((x) => x.replace(/\\\//g, '/')).find((x) => /noelshack\.com\/(fichiers\/|\d{4}-)/.test(x));
    return u ? nsDirect(u) : '';
  }
  function nsPost(url, field, blob, name) {
    return new Promise((resolve, reject) => {
      const fd = new FormData(); fd.append(field, blob, name);
      GM_xmlhttpRequest({
        method: 'POST', url, data: fd, timeout: 30000,
        headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json, text/javascript, */*; q=0.01', Referer: 'https://www.noelshack.com/', Origin: 'https://www.noelshack.com' },
        onload: (r) => { const u = nsFind(r.responseText || ''); if (u) resolve(u); else reject(new Error('réponse inattendue (' + r.status + ')')); },
        onerror: () => reject(new Error('réseau')), ontimeout: () => reject(new Error('délai dépassé')),
      });
    });
  }
  async function noelshackUpload(blob, name) {
    try { return await nsPost('https://www.noelshack.com/envoi.json', 'fichier[]', blob, name); }
    catch (e) { return nsPost('https://www.noelshack.com/api.php', 'fichier', blob, name); }
  }
  async function openShare(kind, data) {
    if (!win) return;
    sfx.tick();
    const box = h(`<div class="bb-zoom bb-share"><div class="bb-share-in"><div class="bb-muted">Création de l'image…</div></div><button class="bb-x">✕</button></div>`);
    $('.bb-win', win).appendChild(box);
    $('.bb-x', box).onclick = () => box.remove();
    box.addEventListener('mousedown', (e) => { if (e.target === box) box.remove(); });
    let cv;
    try { cv = kind === 'binder' ? await renderBinderImage() : await renderOpeningImage(data); } catch (e) { $('.bb-share-in', box).innerHTML = '<p class="bb-muted">Impossible de créer l\'image.</p>'; return; }
    const url = cv.toDataURL('image/png');
    const name = kind === 'binder' ? 'classeur-nnn-2026.png' : 'booster-nnn-2026.png';
    $('.bb-share-in', box).innerHTML = `<img class="bb-share-img" src="${url}" alt="Aperçu de l'image à partager">
      <p class="bb-muted bb-ns-msg">Clique sur « Envoyer sur NoelShack » : l'image est mise en ligne et tu reçois directement le lien à coller sur le topic.</p>
      <div class="bb-ns-link" style="display:none;margin:8px 0"><input class="bb-ns-url" readonly style="width:min(520px,80vw);padding:7px 10px;border-radius:8px;border:1px solid #555;background:#111;color:#fff;font:600 13px monospace"> <button class="bb-btn gold bb-ns-cp">Copier le lien</button></div>
      <div class="row"><button class="bb-btn gold bb-ns">⬆ Envoyer sur NoelShack</button><button class="bb-btn bb-cp">Copier l'image</button><a class="bb-btn ghost" download="${name}" href="${url}">Télécharger</a></div>`;
    $('.bb-ns', box).onclick = async (e) => {
      const b = e.currentTarget, msg = $('.bb-ns-msg', box);
      b.disabled = true; b.textContent = 'Envoi en cours…';
      try {
        const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
        const link = await noelshackUpload(blob, name);
        $('.bb-ns-link', box).style.display = ''; $('.bb-ns-url', box).value = link;
        msg.textContent = 'Image en ligne ! Copie le lien et colle-le dans ton message.';
        b.textContent = '✔ Envoyée';
        try { await navigator.clipboard.writeText(link); msg.textContent = 'Image en ligne ! Le lien est déjà copié : colle-le dans ton message (Ctrl+V).'; } catch (err) { /* copie manuelle */ }
      } catch (err) {
        b.disabled = false; b.textContent = '⬆ Réessayer';
        msg.textContent = 'Envoi impossible (' + err.message + '). Tu peux toujours télécharger l\'image et l\'envoyer sur noelshack.com.';
      }
    };
    $('.bb-ns-cp', box).onclick = async () => { const i = $('.bb-ns-url', box); i.select(); try { await navigator.clipboard.writeText(i.value); toast('Lien copié !'); } catch (e) { document.execCommand('copy'); toast('Lien copié !'); } };
    $('.bb-cp', box).onclick = async (e) => {
      const b = e.currentTarget;
      try {
        const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        b.textContent = 'Image copiée'; toast('Image copiée. Colle-la sur NoelShack avec Ctrl+V.');
      } catch (err) { b.textContent = 'Copie impossible : télécharge-la'; }
    };
  }

  /* ======================================================================
   *  DUELS — moteur de jeu (règles complètes, talents compris)
   *  Chaque joueur aligne jusqu'à 4 forumeurs et 2 cartes Dresseur.
   *  Un forumeur actif de chaque côté ; on joue à tour de rôle :
   *  une carte Dresseur (facultatif, 1 par tour) puis une attaque (ou passer).
   *  Le premier qui n'a plus de forumeur capable de combattre a perdu.
   * ==================================================================== */
  // tags : 'caca' (attaques de type caca), 'coom' (attaques liées au fait de juter)
  const CB = {
    rigodrolax:    { atk: [{ n: 'Boulettes de chiasse', d: 60, tags: ['caca'] }], cacaAura: 20, talent: 'Chieur fou : +20 aux attaques « caca » de ses équipiers.' },
    audd:          { atk: [{ n: 'QLF', d: 40, bonusIfTeam: { id: 'balade', d: 30 } }, { n: 'Chef cuisto', d: 90, self: 30 }] },
    cinossonic:    { atk: [{ n: 'Biffle instantanée', d: 70 }], req: 'ko3', talent: 'Dernier rempart : ne vient que si 3 équipiers sont vaincus.' },
    haut_de_forme: { atk: [{ n: 'Pisse énigmatique', d: 40 }], cap: 50, talent: 'Sang froid : ne subit jamais plus de 50 dégâts par attaque.' },
    broxo:         { atk: [{ n: 'Coom', d: 40, tags: ['coom'] }], talent: 'Traumatisme : permet de jouer « Gilbert ».' },
    cheuns_ex:     { atk: [{ n: 'Tempête de sperme', d: 70, tags: ['coom'], ramp: 10 }], req: 'sacrifice', talent: 'Sacrifice : ne vient que si Balade a été sacrifié avec « Éliminé ».' },
    dextro:        { atk: [{ n: 'Lickage de feet', d: 20, selfBuff: { atk: 20, hp: 20 } }, { n: 'Enculage forcé', d: 50, tags: ['sexe'], bonusIfTeam: { id: 'broxo', d: 20 } }] },
    moderna:       { atk: [{ n: 'Urinoir', d: 30, bonusIfTeam: { id: 'dextro', d: 10 } }], sero: true, talent: 'Séropositif : perd 40 PV à chacun de ses tours sur le terrain. Tout clef qui lui inflige une pénétration ou du sexe oral (attaques « sexe ») hérite de ce talent.' },
    cadavre_roti:  { atk: [{ n: 'Biffle', d: 50 }, { n: 'Les fions à la salle putain', d: 80, once: true, tags: ['sexe'] }] },
    domesklufoc7:  { atk: [{ n: 'Jusqu\'au dernier souffle', d: 50, tags: ['caca'], lowHp: { hp: 30, d: 30 } }], immuneTag: 'coom', talent: 'Anti coomer : les attaques « coom » ne lui font rien.' },
    dicaprisun:    { atk: [{ n: 'Caprisun', d: 20 }, { n: 'Fake Free Nut', d: 30, once: true, stun: 1 }, { n: 'Coomcktail empoisonné', d: 20, tags: ['coom'], learn: 'coomcktail', toxic: { atk: 0, hp: 30 } }] },
    balade:        { atk: [{ n: 'Dhiarrée fulgurante', d: 60, tags: ['caca'] }], aura: 20, talent: 'Tous ensemble : +20 d\'attaque à ses équipiers.' },
    kenshiroow:    { atk: [{ n: 'Coom sacré', d: 60, tags: ['coom'], self: 20 }, { n: 'Atatatatatata YAAAAA', d: 90, once: true }] },
    ent_la_paz_ex: { atk: [{ n: 'Bouffage de Shnecks', d: 60 }], req: 'sacrifice', immuneStatus: true, talent: 'Menace silencieuse : ne vient que si Balade a été sacrifié ; immunisé aux handicaps.' },
    risipknot:     { atk: [{ n: 'À quoi bon…', d: 0, mark: 'aquoibon' }, { n: 'Biffle du renouveau', d: 90, needMark: 'aquoibon' }] },
    eneruru:       { atk: [{ n: 'DDB fulgurante', d: 70, needHurt: true, tags: ['ddb'] }, { n: 'Chibre foudroyant', d: 90, once: true, exBonus: 20 }] },
    advent_force:  { atk: [{ n: 'C\'est la merde putain', d: 50, tags: ['caca'] }], legacy: true, talent: 'Héritage : vaincu, il donne +10 d\'attaque et +20 PV à Dextro.' },
    nisara:        { atk: [{ n: 'T\'as besoin d\'aide ?', d: 50, tags: ['coom'], makeCoom: true }], first: true, talent: 'Ghostfag : son équipe commence si elle ouvre le duel.' },
    lemmancheur:   { atk: [{ n: 'Giclée policière', d: 60, tags: ['coom'], ramp: -10 }], corrupt: true, talent: 'Corruption : si l\'adversaire joue « Gilbert », c\'est lui qui va en prison.' },
    nougatine_ex:  { atk: [{ n: 'L\'abstinence c\'est MAINTENANT', d: 60, bonusIfTeam: { id: 'balade', d: 10 } }], req: 'exko', shieldOnEnter: true, talent: 'Cimer le VPN : vient si un ex ennemi a été vaincu ; intouchable 1 tour en arrivant.' },
    prolissou:     { atk: [{ n: 'Chiasse de nuit', d: 70, tags: ['caca'], recover: true }], riposte: 20, talent: 'Revanchard : riposte 20 dégâts à chaque attaque reçue.' },
    korochiku:     { atk: [{ n: 'Découpe du samouraï', d: 70 }], aura: 10, talent: 'Car Korochiku veille : +10 d\'attaque à ses équipiers.' },
    peau_de_kiwi:  { atk: [{ n: 'La honte', d: 20, debuff: 10 }, { n: 'Explosion de coom', d: 80, tags: ['coom'], self: 80 }] },
    nirfar:        { atk: [{ n: 'The Last Coom', d: 100, tags: ['coom'], once: true }], doom: 2, talent: 'Post ou cancer : il a le cancer et meurt à la fin de son 2e tour en jeu.' },
    olr666_ex:     { atk: [{ n: 'Irl entre kheyous', d: 60 }, { n: 'Balade en montagne', d: 100, leave: true }], req: 'unhurt', talent: 'Ne vient que si tous ses équipiers sont indemnes.' },
    fry_aurafarmer:{ atk: [{ n: 'Makankosacum', d: 90, tags: ['coom'], charge: true }], shieldTeam: 20, talent: 'L\'élite : son équipe subit 20 dégâts de moins.' },
    jv_dragonite:  { atk: [{ n: 'Ba sort', d: 0, heal: 30 }, { n: 'Mp de troie', d: 60, debuff: 10 }] },
    bresilien_deter: { atk: [{ n: 'Cum tribute', d: 40, tags: ['coom'], aoe: true, leave: true }] },
    slavic_doomix: { atk: [{ n: 'Blackpill', d: 50 }], nullify: true, immuneFrom: ['smokey'], talent: 'Bas les couilles : tant qu\'il est sur le terrain, aucun talent adverse ne s\'applique (le SIDA non plus). Insensible aux dénigrements et harcèlements de Smokey.' },
    hipopotamerde: { atk: [{ n: 'Épée de merde', d: 10, tags: ['caca'], ramp: 10 }], lastStand: 10, talent: 'Il n\'en restera qu\'un : +10 d\'attaque pour chaque équipier vaincu.' },
    vingt_cm:      { atk: [{ n: 'Calomnie', d: 40, debuff: 10 }, { n: 'Défouraillement', d: 90, self: 30, tags: ['sexe'] }] },
    kadode:        { atk: [{ n: 'Donut', d: 70, perKill: 20, tags: ['sexe'] }], solitaire: 20, talent: 'Solitaire : la première fois qu\'il entre sur le terrain, ses équipiers perdent 20 PV chacun.' },
    lunske:        { atk: [{ n: 'Sainte pisse', d: 70, fx: 'sword' }, { n: 'Bande de tarax putain..', d: 80, selfKo: true, fx: 'sword' }] },
    route_a_nuage: { atk: [{ n: 'Pisse céleste', d: 60 }], startHp: 30, talent: 'Asexuelle : ses équipiers commencent le duel avec 30 PV de plus.' },
    maghla_queen:  { atk: [{ n: 'Pringles Illusoirs', d: 60, tags: ['ddb'], bonusIfTeam: { id: 'lemmancheur', d: 20 } }], biffleAura: 10, talent: 'Seigneur des bites : les attaques « Biffle » de ses équipiers font +10.' },
    caca_de_teen:  { atk: [{ n: 'Sechia Power', d: 10, tags: ['caca'], perCaca: 10 }] },
    shiho_miyano:  { atk: [{ n: 'Signal Gouv', d: 30, tags: ['ddb'], perHit: 20, bonusIfTeam: { id: 'lemmancheur', d: 20 } }], baladeBuddy: 20, talent: 'Coup de pouce : si Balade est dans l\'équipe, Shiho et Balade commencent avec 20 PV de plus.' },
    thunder0301:   { atk: [{ n: 'Toxico', d: 20, toxic: { atk: 10, hp: 20 } }, { n: 'Disque de pisse', d: 10, aoe: true }] },
    riri_uchiwa:   { atk: [{ n: 'Biffle salutaire', d: 30, gainHp: 10 }, { n: 'One pipe man', d: 0, oneShot: true, needField: 3, tags: ['sexe'] }] },
    isssoufle_ex:  { atk: [{ n: 'Multiclonage de disque de chiasses', d: 60, tags: ['caca'] }], aura: 30, nnnBan: true, talent: 'Organisateur du no nut november : ses équipiers ont +30 d\'attaque, mais ceux qui utilisent une attaque « coom » sont retirés du combat.' },
    frushtuckkk:   { atk: [{ n: 'Un petit dej comme les autres', d: 20, debuff: 10 }], revive: true, talent: 'Secondaire : la première fois qu\'il est vaincu, il revient avec tous ses PV.' },
    raratatouilele: { atk: [{ n: 'Double attitude', d: 20, nextHp: 20 }], guard: true, talent: 'Tout pour mon kheyou : le prochain équipier envoyé sur le terrain est intouchable et immunisé aux handicaps pendant 1 tour (une seule fois par partie).' },
    kaidoo_ex:     { atk: [{ n: 'Coom brûlant', d: 60, tags: ['coom'] }], noBuffs: true, talent: 'Immunitax : les bonus d\'attaque de l\'adversaire ne comptent pas contre lui, et les PV bonus de sa cible ne la protègent pas.' },
    your_usual_goat: { atk: [{ n: 'Penalty', d: 70 }, { n: 'Torsion testiculaire', d: 90, wishes: 2 }] },
    chatte_moustache: { atk: [{ n: 'Objectif 0 couille', d: 60, menOnly: true, tags: ['sexe'] }], freeSup: true, talent: 'Seconde chance : une fois par duel, la carte Dresseur classique (pas celles qui prennent 2 places) jouée pendant qu\'elle est sur le terrain n\'est pas consommée.' },
    hardmoine:     { atk: [{ n: 'Méditation', d: 0, selfAtk: 40 }, { n: 'Fluide spirituel', d: 50, tags: ['coom'] }] },
    chocorat:      { atk: [{ n: 'Boule de merde', d: 20, tags: ['caca'] }], noHurt: ['nougatine_ex', 'route_a_nuage', 'chatte_moustache', 'charlotte_chiasse'], talent: 'Simp : ne peut pas blesser les femmes (Nougatine, RouteANuage, Chatte Moustache, Charlotte).' },
    leloupzeur:    { atk: [{ n: 'Vocaroo', d: 0, healTeam: 20, pool: 'voca' }, { n: 'Biffle musicale', d: 30 }] },
    usoconders:    { atk: [{ n: 'Esprit tarax', d: 0, selfMul: 2 }, { n: 'Tout pour les feets', d: 40 }] },
    smokey:        { atk: [{ n: 'Dénigrement', d: 40, debuff: 10 }, { n: 'Harcèlement moral', d: 80, self: 20 }] },
    cinossonic_prime: { atk: [{ n: 'Biffle Stellaire', d: 100 }], evo: 'cinossonic', regen: 20, talent: 'Thérapie de 8/10 : regagne 20 PV perdus à la fin de chacun de ses tours. Évolution de Cinossonic, grâce à « L\'élu ».' },
    dark_dextro_ex:{ atk: [{ n: 'Feet-ility', d: 60 }], evo: 'dextro', dot: 20, talent: 'Fiorino\'s destructor : inflige 20 dégâts au forumeur adverse à la fin de chacun de ses tours (c\'est une pénétration). Évolution de Dextro, grâce à « Tombe de Moderna ».' },
    // ---- nouvelles cartes (v2.17) ----
    levodpa2:      { noDmg: true, atk: [{ n: 'Questionnement', d: 0, say: '« Est-ce que c\'est si grave que ça de coom ? » Levodpa2 se questionne.' }, { n: 'Coom', d: 0, tags: ['coom'], say: 'Levodpa2 a coom dans du sopalin, il se sent nul et regrette un peu.' }] },
    pingkungfu:    { atk: [{ n: 'Plainte à la modération', d: 70, ramp: 20, warmup: 1, tags: ['ddb'] }], warmCut: 40, talent: 'Échauffement : PingKungFu s\'échauffe, prêt à en découdre avec le clef ennemi. Le premier tour il bénéficie d\'une réduction de 40 dégâts.' },
    antoine_foot:  { atk: [{ n: 'DDB pornographie', d: 60, ramp: 10, tags: ['ddb'] }], crasseux: 2, talent: 'Crasseux : les statuts « Toxico » et « Séropositif » lui infligent 2 fois plus de dégâts.' },
    nof4p3nt:      { atk: [{ n: 'Hacking zinzin', d: 60 }], noCoomAll: true, talent: 'Annihilation du coom : toutes les attaques « coom » (des deux camps) sont bloquées pendant toute la partie.' },
    purification:  { atk: [{ n: 'Branlette en scred', d: 30, tags: ['coom', 'sexe'], secret: true }], oracle: 20, talent: 'Oracle : si Prolissou est dans l\'équipe, il se fait redpill et gagne +20 d\'attaque pour tout le duel (même évolué). Sa Branlette en scred n\'est jamais déclarée : Isssoufle ne la voit pas.' },
    celestinoux:   { atk: [{ n: 'Bouteilles de pisses', d: 80, ramp: 10 }], plagiat: true, talent: 'Plagiat : en arrivant sur le terrain, il copie le talent de l\'équipier qui était sur le terrain juste avant lui (s\'il n\'y en avait pas, il ne copie rien).' },
    kervizic:      { atk: [{ n: 'Esprit chevaleresque', d: 20, tags: ['sexe'], buffAlly: { id: 'domesklufoc7', atk: 20 } }], silence: true, talent: 'Limite de messages : tant que Kervizic est sur le terrain, l\'adversaire ne peut pas jouer de carte Dresseur.' },
    pasdidee_ex:   { atk: [{ n: 'Bouffage de couilles', d: 40, ramp: 10, tags: ['sexe'] }], echange: true, talent: 'Échange : face au premier adversaire rencontré, Pasdidee et lui échangent leurs PV (bonus compris). Usage unique.' },
    charlotte_chiasse: { atk: [{ n: 'Tu mange ma merde ?', d: 0, tags: ['caca'], sick: 30 }, { n: 'Double chiasse', d: 30, tags: ['caca'], hits: 2 }] },
    lunske_survivant: { atk: [{ n: 'Traversée de l\'enfer', d: 70, fx: 'sword' }, { n: 'Plus jamais', d: 110, once: true, grow: 10, fx: 'sword' }], evo: 'lunske', talent: 'Évolution de Lunske, grâce à « Survivant de l\'enfer ». Plus jamais gagne +10 dégâts à chaque tour qui passe après l\'évolution.' },
    laooze:        { atk: [{ n: 'Réclamation', d: 0, gainHp: 40, tags: ['ddb'] }, { n: 'Crève oeil', d: 40, debuff: 20, tags: ['sexe'] }] },
    trente_cm:     { atk: [{ n: 'Feets éblouissants', d: 0, debuffTeam: 20 }, { n: 'Enculage à sec', d: 90, ramp: 10, tags: ['sexe'] }], evo: 'vingt_cm', talent: 'Évolution de 20cm o repos, grâce à « Champi magique ».' },
    cigarette_ex:  { atk: [{ n: 'J\'irai chier chez vous', d: 30, tags: ['caca'] }], cacaAura: 30, talent: 'Scato Originel : les attaques « caca » du reste de l\'équipe font +30.' },
    m165:          { atk: [{ n: 'Relax', d: 20, gainHp: 30 }, { n: 'Relâchement', d: 1, lostDmg: true, once: true }] },
    flooder_paca:  { atk: [{ n: 'Flood', d: 70 }], rsa: true, talent: 'Cotisations RSA : au début du duel, toute l\'équipe (lui compris) perd 20 PV. Le dernier équipier envoyé sur le terrain (le RSAiste) reçoit 80 PV.' },
    pc_gamer:      { atk: [{ n: 'Dénigrement', d: 40, debuff: 10, bonusIfTeam: { id: 'smokey', d: 20 } }], aah: true, talent: 'Allocations AAH : au début du duel, toute l\'équipe perd 10 d\'attaque. Le dernier équipier envoyé sur le terrain gagne 40 d\'attaque.' },
    odoki:         { atk: [{ n: 'Censure', d: 30, ddbUp: 20 }] },
    rouge_vif:     { atk: [{ n: 'Free biffle', d: 40, bonusIfTeam: { id: 'advent_force', d: 20 } }], immuneTag: 'ddb', ddbProof: true, talent: 'Oldfag : immunisé aux DDB et signalements (attaques « ddb », Abondance et Avalanche de DDB, Gladosed).' },
    spartivento:   { atk: [{ n: 'Lancer de bites', d: 30, ramp: 10 }], girlBoost: 20, talent: 'L\'abstinence rend locco : son attaque augmente de 20 pour chaque fille dans l\'équipe.' },
    anorectal:     { atk: [{ n: 'Dépistage de la prostate', d: 30, tags: ['sexe'] }], inspect: 20, talent: 'Inspection : à la fin de chaque tour complet, le forumeur en face perd 20 d\'attaque à vie (c\'est un contact « sexe »). Utilisable sur les 2 premiers adversaires.' },
    cuckcinellent_ex: { atk: [{ n: 'Drague de rue', d: 40, selfBuff: { atk: 10, hp: 10 } }], copycat: true, talent: 'Le kheyou copieur : il peut utiliser les attaques de tous les adversaires qu\'il a croisés pendant la partie.' },
    eggishfart:    { atk: [{ n: 'Fart Again !', d: 10, ramp: 30 }, { n: 'Spécialité du chef', d: 40, once: true, benchDmg: 10 }] },
    cacareacprout: { atk: [{ n: 'Merde congelée', d: 60, tags: ['caca'] }], seroImmune: true, talent: 'Capote géante : protégé face au SIDA.' },
    brigadierriz:  { atk: [{ n: 'Pute chinoise', d: 30, ramp: 20 }], torch: true, talent: 'Transmission de flambeau : quand il quitte le terrain, le prochain équipier envoyé apprend « Pute chinoise » (avec ses bonus d\'utilisation).' },
    fliver477:      { atk: [{ n: 'Coom Slayer', d: 30, tags: ['biffle'], coomerMul: 2 }], mage: 1, talent: 'Mage noir : peut utiliser les cartes Magie Noire. Coom Slayer fait ×2 (bonus compris) sur ceux qui ont une attaque ou un talent « coom », même appris (Rasencoom…).' },
    lord_is_back:   { atk: [{ n: 'Biffle de l\'enfer', d: 30, tags: ['biffle'], bonusIfTeam: { id: 'fliver477', d: 20 } }], mage: 2, talent: 'Mage noir suprême : tant qu\'il est sur le terrain, il utilise les cartes Magie Noire sans les consommer, même celles déjà jouées.' },
    levensoufl:     { atk: [{ n: 'Fusillade', d: 40 }], coomerHate: 30, talent: 'Coomer\'s Destructor : +30 dégâts contre les forumeurs liés au coom (attaque, talent ou Dresseur).' },
    ginjo_kugo:     { atk: [{ n: 'Biffle spirituelle', d: 40, tags: ['biffle'], perDead: 10 }, { n: 'Coomkai', d: 100, tags: ['coom'], once: true, self: 30 }] },
    vaho:           { atk: [{ n: 'Up entre potes', d: 0, buffIds: { ids: ['domesklufoc7', 'zunge'], atk: 20, hp: 20 } }, { n: 'Never Giver Up', d: 10, ramp: 30 }] },
    moine_combat:   { atk: [{ n: 'Disque de pisse ancestrale', d: 30, tags: ['pisse'], hpIfTeam: { id: 'hardmoine', hp: 30 } }], growAtk: 5, gainRound: 5, talent: 'Apaisé mais pas fragile : +5 d\'attaque et +5 PV à chaque tour complet.' },
    gaspacho:       { atk: [], contest: 3, talent: 'Contestation : à sa 1re arrivée, l\'équipe adverse ne peut plus jouer de carte Dresseur pendant 3 tours.' },
    thuin:          { atk: [{ n: 'Raid', d: 20, debuff: 10 }], invoker: true, talent: 'Invocateur : peut jouer les cartes Invocation (Kaido, Allah).' },
    kaido_agressif: { atk: [{ n: 'Libido draconique', d: 0, selfAtk: 40 }, { n: 'La fureur du dragon', d: 70, bonusIfTeam: { id: 'korochiku', d: 10 } }], summon: true, talent: 'Invocation : se bat aux côtés de Thuin et encaisse les coups à sa place.' },
    kaido_tank:     { atk: [{ n: 'Chiasse royale', d: 20, tags: ['caca'], noSupT: 1 }, { n: 'Chibrax solide', d: 30, debuff: 10 }], summon: true, talent: 'Invocation : se bat aux côtés de Thuin et encaisse les coups à sa place.' },
    allah:          { atk: [{ n: 'Menace', d: 10, debuff: 20 }], summon: true, talent: 'Puceau Originel : des milliards d\'années d\'existence… Invocation : se bat aux côtés de Thuin et encaisse les coups à sa place.' },
    descolin38:     { atk: [{ n: 'Bâton magique', d: 60, tags: ['biffle'] }], allocs: true, immuneStatus: true, talent: 'Versement d\'allocs : à chacun de ses tours, il regagne la moitié des PV perdus au tour précédent. Immunisé aux altérations de statut.' },
    jv_angel:       { atk: [{ n: 'Violence nécessaire', d: 0, lastHitDmg: true }], immuneTag: 'ddb', karma: true, talent: 'Karma : immunisé aux DDB, et tout dénigrement se retourne contre l\'adversaire.' },
    castello_lukeba:{ atk: [{ n: 'Frappe allemande', d: 20, ramp: 20 }], gainRound: 20, talent: 'Sportif : +20 PV à chaque tour complet.' },
    pavepalu:       { atk: [{ n: 'G pas lu', d: 0, debuff: 30 }, { n: 'Pavé césar', d: 60 }] },
    roi_chancla:    { atk: [{ n: 'Dick Pic', d: 70, tags: ['sexe'] }], flambeau: true, talent: 'Passage de flambeau : copie le talent de l\'adversaire en face et le transmet au dernier équipier envoyé sur le terrain (une seule fois).' },
    sperme_chinois: { atk: [], growAtk: 10, gainRound: 20, talent: 'I just want coom : +10 d\'attaque à chaque tour complet. Trolls quotidiens : +20 PV à chaque tour complet.' },
    basico:        { atk: [{ n: 'Lickage de feets en règle', d: 10, bonusIfTeam: { id: 'broxo', d: 30 } }], bomb: { d: 70, bench: 10 }, talent: 'Djihadiste for ever : au tout premier dégât subi, il explose : 70 dégâts au forumeur en face et 10 à son banc.' },
    hallowiine:    { atk: [{ n: 'Qu\'est-ce que je vous sert ?', d: 0, teamParty: { atk: 30, hp: 20 } }, { n: 'Voeu', d: 0, say: 'Hallowiine fait un souhait… devinerez-vous lequel ?' }] },
    lactionnaire:  { atk: [{ n: 'Vol de couilles', d: 80, menOnly: true, takeBalls: true }], noBalls: 20, talent: 'Crash boursier : perd 20 PV à chaque tour complet sur le terrain jusqu\'à ce qu\'il vole des couilles (Vol de couilles réussi sur un homme).' },
    itsuki:        { atk: [{ n: 'Royal fart', d: 30, bonusIfTeam: { id: 'eggishfart', d: 20 }, toxic: { atk: 0, hp: 10 } }], flash: 10, talent: 'J\'ai une bite les gars : quand il arrive sur le terrain pour la 1re fois, toute l\'équipe adverse perd 10 d\'attaque.' },
    baladrolax_ex: { atk: [{ n: 'Chiasse for all', d: 100, ramp: 10, tags: ['caca'] }], evo: 'balade', growAtk: 10, gainRound: 10, talent: 'Scatophile : +10 PV et +10 d\'attaque à chaque tour complet. Fusion de Balade et Rigodrolax, grâce à « Promenade à Tokyo ».' },
    fox_mccloud:   { atk: [{ n: 'Nique la modération', d: 130, onlyVs: 'odoki', selfKo: true }] },
    eternalglace:  { atk: [{ n: 'Accompagnement musical', d: 20, boostPool: { k: 'voca', v: 20 } }], teamHp: 10, talent: 'People in fire : quand il arrive sur le terrain pour la 1re fois, ses équipiers gagnent 10 PV.' },
    jusdeaurange:  { atk: [{ n: 'Alors déjà commence par parler poliment', d: 50, vsCat: { cat: 'harcelement', d: 10 } }], freeze: 3, talent: 'Tu vas rien faire : quand il arrive sur le terrain pour la 1re fois, tous les bonus d\'attaque de la partie (des deux camps) sont neutralisés pendant 3 tours.' },
    soulking:      { atk: [{ n: 'Vol de compte', d: 40, freeGilbert: 2 }], cacaAura: 10, talent: 'King du laxatif : les attaques « caca » du reste de l\'équipe font +10.' },
    peacelove:     { atk: [{ n: 'Cadeau', d: 0, gift: 40 }], noDmg: true, pacifist: true, talent: 'Pacifiste : ne peut infliger aucun dégât direct à l\'ennemi (cartes Dresseur comprises) tant qu\'il est sur le terrain.' },
    temp_422542:   { atk: [{ n: 'La boucle', d: 40 }], learner: 10, talent: 'Apprentissage : les attaques apprises grâce à une carte Dresseur font +10.' },
    potdechambre:  { atk: [{ n: 'JusdEauRange le bro', d: 0, broBoost: 'jusdeaurange' }] },
    inasbau:       { atk: [{ n: 'Même tarif pour tous', d: 1, pctMax: 0.4, tags: ['ddb'] }], anticap: true, talent: 'Anti-plafond : tant qu\'il est dans l\'équipe, toute son équipe ignore les plafonds et réductions de dégâts adverses (Sang froid, L\'élite, Elsa…). Son attaque fait toujours exactement 40 % des PV max de la cible.' },
    zunge:         { atk: [{ n: 'Sainte pisse', d: 30 }], knight: true, talent: 'Chevalerie : la 1re fois que DomeskLufoc7 arrive sur le terrain, il est intouchable et immunisé aux handicaps pendant un tour.' },
    elsa:          { atk: [{ n: 'Oui j\'ai craqué et alors ?', d: 20 }, { n: 'On est là pour s\'entraider', d: 0, teamCut: 10 }] },
    advent_chad:   { atk: [{ n: 'Branlette for all', d: 30, tags: ['coom'] }], evo: 'advent_force', leader: 20, coomAura: 10, talent: 'Leader suprême : en évoluant, il donne +20 PV et +20 d\'attaque à tout le reste de l\'équipe. Les attaques « coom » de ses équipiers font +10. Évolution d\'Advent-Force, grâce à « Légion d\'honneur ».' },
    prolissou_time: { atk: [{ n: 'Coompocalypse', d: 70, tags: ['coom'] }], evo: 'prolissou', riposte: 20, talent: 'Revanchard : riposte 20 dégâts à chaque attaque reçue. Évolution de Prolissou, grâce à « Arc prophétique ».' },
  };
  // Propriétés de talent (Celestinoux « Plagiat » copie celles de l'équipier qui l'a précédé sur le terrain)
  const TALENT_KEYS = ['warmCut', 'contest', 'teamHp', 'baladeBuddy', 'guard', 'cap', 'immuneTag', 'immuneStatus', 'revive', 'legacy', 'nullify', 'solitaire', 'shieldOnEnter', 'regen', 'dot', 'doom', 'freeSup', 'noHurt', 'noBuffs', 'corrupt',
    'freeze', 'pacifist', 'learner', 'anticap', 'knight', 'seroImmune', 'girlBoost', 'inspect', 'growAtk', 'gainRound', 'bomb', 'noBalls', 'flash', 'riposte', 'zenkai', 'lastStand', 'biffleAura', 'aura', 'cacaAura', 'coomAura', 'shieldTeam', 'first', 'nnnBan', 'sero', 'crasseux', 'noCoomAll', 'silence', 'echange', 'immuneFrom', 'mage', 'invoker', 'coomerHate', 'contest', 'allocs', 'karma'];
  // Talents de « boost » : ils ne s'activent qu'une fois que leur porteur est passé sur le terrain
  const BOOST_KEYS = ['aura', 'cacaAura', 'coomAura', 'biffleAura', 'shieldTeam'];
  const tpOn = (F, k) => (F && (F.seen || !BOOST_KEYS.includes(k)) ? tp(F, k) : undefined);
  const NOCOPY = ['atk', 'talent', 'req', 'evo', 'summon', 'plagiat', 'flambeau', 'mirror'];
  const tp = (F, k) => {
    if (!F || !CB[F.id]) return undefined;
    const c = CB[F.mirror || F.id];
    if (c[k] !== undefined) return c[k];
    if (F.copy && CB[F.copy] && !NOCOPY.includes(k)) return CB[F.copy][k];
    return undefined;
  };
  Object.assign(CB, XS.cb);
  // Évolutions : forme évoluée → forme de base et carte Dresseur qui la déclenche
  const EVOS = {
    cinossonic_prime: { base: 'cinossonic', sup: 'elu' },
    dark_dextro_ex:   { base: 'dextro', sup: 'tombe_moderna' },
    lunske_survivant: { base: 'lunske', sup: 'survivant_enfer' },
    prolissou_time:   { base: 'prolissou', sup: 'arc_prophetique' },
    advent_chad:      { base: 'advent_force', sup: 'legion_honneur' },
    trente_cm:        { base: 'vingt_cm', sup: 'champi_magique' },
    baladrolax_ex:    { base: 'balade', sup: 'promenade_tokyo' },
  };
  Object.assign(EVOS, XS.evos);
  renumberCards();
  const SERO_DMG = 40;
  // Attaques apprises en cours de duel (God Hand, Rasencoom, Pute chinoise transmise, attaques copiées par Cuckcinellent)
  const EXTRA = {
    godhand:   { n: 'God Hand', d: 90, viaSup: true, tags: ['coom'], gainHp: 30, sacrifice: true },
    rasencoom: { n: 'Rasencoom', d: 60, viaSup: true, ramp: 10, tags: ['coom'] },
    pute:      { n: 'Pute chinoise', d: 30, ramp: 20 },
    golden:    { n: 'Golden shower', d: 60, ramp: 20, viaSup: true },
    cumroyal:  { n: 'Cum Royal', d: 40, ramp: 30, viaSup: true, tags: ['coom'] },
    multiclonage: { n: 'Multiclonage de bites', d: 80, self: 30, viaSup: true },
  };
  const atksOf = (F) => { if (!F || !CB[F.id]) return []; const b = CB[F.mirror || F.id].atk; return (F.extra || []).length && !F.frozen ? b.concat(F.extra.map((x) => (x.x ? EXTRA[x.x] : CB[x.id].atk[x.i]))) : b; };
  const SUPS = {
    dextro_world:  'Dextro (dans ton équipe) gagne +20 d\'attaque et +20 PV.',
    toujours_en_course: 'Cinossonic (dans ton équipe) gagne +20 d\'attaque et +10 PV. Il faut Cinossonic dans l\'équipe.',
    elimine:       'Ton forumeur actif est éliminé (sacrifice). Sacrifier Balade débloque Cheuns ex et Ent_La_Paz ex.',
    cum_royal:             'Récompense (bats 3 adversaires avec Cadavre Rôti). Cadavre Rôti doit être sur le terrain : il apprend « Cum Royal » (40 dégâts, +30 à chaque utilisation).',
    purification_flammes:  'Magie Noire (il faut un mage noir sur le terrain) : toute l\'équipe adverse perd 20 PV.',
    atomisation_foudre:    'Magie Noire (il faut un mage noir sur le terrain) : le forumeur adverse perd 50 PV, +10 à chaque utilisation.',
    pucellerie_salvatrice: 'Magie Noire (il faut un mage noir sur le terrain) : le reste de l\'équipe récupère 10 PV perdus à chaque tour (régénération, pas un bonus ; non cumulable).',
    degradation_poison:    'Magie Noire (il faut un mage noir sur le terrain) : le forumeur adverse perd exactement 20 PV par tour jusqu\'à sa mort, sans réduction ni plafond (non cumulable).',
    gele_couilles:         'Magie Noire (il faut un mage noir sur le terrain) : les attaques, talents et Dresseurs « biffle » et « coom » de l\'adversaire sont gelés pendant 2 tours (cumulable).',
    multiclonage:          'Carte secrète (joue Nisara dans 10 parties). Nisara apprend l\'attaque « Multiclonage de bites » : 80 dégâts, mais il perd 30 PV à chaque utilisation. Nisara n\'a pas besoin d\'être sur le terrain.',
    kaido_invoc:           'Invocation (il faut le talent « Invocateur » sur le terrain) : Kaido (forme Agressive ou Tank, au choix) attaque en même temps que Thuin et encaisse les coups à sa place. Il disparaît si Thuin est changé ou vaincu. Prend la place de 2 soutiens.',
    allah_invoc:           'Invocation (il faut le talent « Invocateur » sur le terrain) : Allah attaque en même temps que Thuin et encaisse les coups à sa place. Il disparaît si Thuin est changé ou vaincu.',
    serment_nnn:           'Statut, sur l\'équipier de ton choix (même sur le banc) qui a une attaque « coom » : +30 d\'attaque et +30 PV, mais il meurt s\'il coom (s\'il utilise une attaque « coom », ou si Nisara le fait coom avec « T\'as besoin d\'aide ? »).',
    gilbert:       'Le forumeur adverse part en prison : ni attaque ni Dresseur pendant 1 tour. Il faut avoir joué Broxo.',
    la_purge:      'Les deux forumeurs actifs qui ont une attaque « coom » perdent 50 PV.',
    avalanche_ddb: 'Chaque forumeur de l\'équipe adverse perd 10 PV.',
    souillure_broxo: 'Le Broxo adverse perd 30 d\'attaque et 10 PV. Il faut Dextro sur le terrain et Broxo en face.',
    glissade:      'Le terrain devient glissant : Balade attaque 2 fois ce tour. Il faut Balade sur le terrain.',
    anti_coom:     'Les attaques « coom » de l\'équipe adverse sont bloquées pendant 2 tours. Peut aussi contrer une « Volée pornographique » au moment où elle est jouée.',
    appel_dragon:  'Le dragon doré de Korochiku inflige 80 dégâts au forumeur actif adverse et 10 à chaque forumeur de son banc. Il faut Korochiku sur le terrain. Cette carte prend la place de 2 soutiens.',
    sainte_chastete: 'DomeskLufoc7 (dans ton équipe) gagne +10 d\'attaque et +30 PV. Il faut DomeskLufoc7 dans l\'équipe.',
    abondance_ddb: 'Le forumeur actif adverse perd 50 PV. Il faut Chatte Moustache sur le terrain.',
    elu:           'Ton Cinossonic évolue en Cinossonic Prime ex. Il faut Cinossonic sur le terrain. Cette carte prend la place de 2 soutiens.',
    tombe_moderna: 'Ton Dextro évolue en Dark Dextro ex. Il faut Dextro en vie dans l\'équipe et Dark Dextro ex en évolution.',
    survivant_enfer: 'Ton Lunske évolue en Lunske le survivant ex. Il faut Lunske sur le terrain, qu\'il ait déjà vaincu un adversaire, et Lunske le survivant ex en évolution.',
    arc_prophetique: 'Ton Prolissou évolue en Prolissou Time ex. Il faut Prolissou sur le terrain, au moins 3 attaques « coom » utilisées dans la partie (peu importe le camp) et Prolissou Time ex en évolution.',
    agression_sexuelle: 'Dextro saute sur le forumeur actif adverse : −20 d\'attaque et −20 PV. N\'affecte pas Slavic_Doomix ; Broxo perd 20 PV de plus. Il faut Dextro sur le terrain.',
    discours_motivation: 'Toute ton équipe gagne +30 d\'attaque jusqu\'à la fin du duel. Il faut Isssoufle en vie dans l\'équipe.',
    pompes_funebres: 'Le cadavre de Cadavre Rôti se relève : le forumeur actif adverse perd 60 PV. Il faut que Cadavre Rôti soit tombé au combat.',
    gladosed:      'L\'adversaire est DDB et banni 1 tour : ni attaque, ni carte Dresseur, ni changement. Cette carte prend la place de 2 soutiens.',
    video_feets:   'Dextro et Moderna adverses perdent 50 PV chacun, même s\'ils sont sur le banc. Il faut Dextro ou Moderna dans l\'équipe adverse.',
    volee_porno:   'Chaque forumeur adverse qui a une attaque « coom » perd 30 PV. Il faut au moins un coomer en face. L\'adversaire peut la contrer avec « Anti-Coom ». Cette carte prend la place de 2 soutiens.',
    sake:          'Ton forumeur sur le terrain va boire un verre avec Rika : +40 PV (+50 si c\'est Ent_La_Paz).',
    coomcktail:    'Di-Caprisun apprend l\'attaque « Coomcktail empoisonné » : 20 dégâts directs + 30 de poison à chaque tour (cumulable). Il faut Di-Caprisun en vie dans l\'équipe.',
    caprice_dieux: 'Di-Caprisun profite d\'un caprice des dieux au bord de la mer : +50 PV. Il faut Di-Caprisun dans l\'équipe.',
    champi_magique: 'Toute ton équipe gagne 20 PV, et ton 20cm o repos évolue en 30cm o repos ex (si tu l\'as en évolution). Cette carte prend la place de 2 soutiens.',
    kheyouken:     'Ton forumeur sur le terrain double son attaque mais perd 50 PV à chaque tour complet. L\'effet s\'arrête s\'il est rappelé sur le banc. Il faut un khey horny sur le terrain (tous sauf RouteANuage).',
    baguette_scato: 'Ton forumeur sur le terrain (avec une attaque « caca ») prend la baguette : ses attaques « caca » font +40. Quand il est vaincu, c\'est le forumeur adverse en face qui la récupère.',
    ghostfag:      'Pendant 1 tour, ton forumeur sur le terrain ne craint plus aucune attaque, aucun Dresseur ni talent ennemi, mais ne peut plus faire de dégâts. Les dégâts passifs (poison, SIDA…) continuent.',
    saint_split:   'Le Split a eu lieu ! Pendant 1 tour, tous les dégâts ennemis sont divisés par 2.',
    socialisme:    'S\'active tout seul dès le début du duel : le RSA prélève 30 PV pour en donner 120, l\'AAH prélève 20 d\'attaque pour en donner 80. Il faut FlooderPACA ou Pc Gamer dans l\'équipe.',
    tour_coom:     'Un coomer de ton banc peut utiliser ses attaques « coom » en plus du forumeur sur le terrain pendant ce tour. Il faut un coomer en vie sur le banc.',
    err410:        'Erreur 410 : pendant son prochain tour, les attaques et Dresseurs de l\'adversaire qui feraient plus de 100 dégâts sont annulés.',
    blackpill:     'Slavic_Doomix gagne +40 d\'attaque mais perd 10 PV à chaque tour complet. Il faut Slavic_Doomix en vie dans l\'équipe.',
    oqtf:          'Le kheyou adverse est expulsé : il est remplacé par un autre membre de son équipe et ne pourra revenir qu\'en dernier (avant-dernier si Cinossonic est dans l\'équipe). Il faut que l\'adversaire ait un autre kheyou disponible.',
    sequestration: 'Le clef d\'en face est enfermé dans une cave : il ne peut pas être changé pendant 2 tours.',
    god_hand:      'Ton forumeur sur le terrain débloque l\'attaque « God Hand » : 90 dégâts et +30 PV (cumulable), mais il faut sacrifier un équipier (au choix) à chaque utilisation. Cette carte prend la place de 2 soutiens.',
    invocation_milfs: 'Le kheyou ennemi perd 30 d\'attaque et l\'adversaire ne peut plus jouer de carte Dresseur de toute la partie. Il faut Pc Gamer sur le terrain et un homme en face.',
    rasencoom:     'Ton forumeur sur le terrain apprend le Rasencoom : 60 dégâts, +10 à chaque utilisation.',
    momoshicoom:   'Le Dieu des coomers bénit Cheuns ex : +10 PV et +10 d\'attaque à chaque tour complet passé sur le terrain (pas sur le banc). Il faut avoir vaincu 2 adversaires et Cheuns ex sur le terrain.',
    golden_dextro: 'Carte Golden : posée au-dessus de Dextro (ou Dark Dextro) sur le terrain, elle lui donne l\'attaque « Golden shower » (60, +20 à chaque utilisation). Cette carte prend la place de 2 soutiens.',
    la_boucle:     'Le forumeur adverse perd 20 d\'attaque et 20 PV (30 et 30 si Temp-422542 est en vie dans ton équipe).',
    journee_smokey: 'Tous les Smokey en jeu perdent 50 PV, même sur le banc (le tien aussi !). Il faut un Smokey en vie dans l\'une des deux équipes.',
    ba_sors:       'Smokey et Slavic_Doomix vont se balader ensemble : tous les Smokey et Doomix des deux équipes quittent le combat. Il en faut au moins un en jeu. Cette carte prend la place de 2 soutiens.',
    omnipotence:   'Pendant 2 tours, les deux forumeurs sur le terrain (même après un changement) échangent leurs talents et leurs attaques. Les PV et les bonus ne changent pas. Cette carte prend la place de 2 soutiens.',
    promenade_tokyo: 'Balade et Rigodrolax fusionnent en Baladrolax ex. Il faut les deux en vie dans l\'équipe et Baladrolax ex en évolution. Cette carte prend la place de 2 soutiens.',
    legion_honneur: 'Ton Advent-Force évolue en Advent-Chad ex. Il faut Advent-Force en vie dans l\'équipe, aucun équipier vaincu, et Advent-Chad ex en évolution.',
  };
  const ATK_NOTES = (a) => [a.once && 'usage unique', a.selfMul && `son attaque ×${a.selfMul} (cumulable)`, a.self && `perd ${a.self} PV`, a.selfKo && 'puis il est vaincu', a.selfBuff && `+${a.selfBuff.atk} atk +${a.selfBuff.hp} PV`, a.heal && `soigne ${a.heal} PV`, a.debuff && `adversaire −${a.debuff} atk`,
    a.stun && 'bloque l\'adversaire 1 tour', a.recover && 'puis 1 tour de repos', a.charge && 'se charge 1 tour', a.leave && 'puis quitte le jeu', a.needMark && 'après « À quoi bon… »',
    a.needHurt && 'si déjà blessé', a.ramp > 0 && `+${a.ramp} à chaque usage`, a.ramp < 0 && `${a.ramp} à chaque usage`, a.mark && 'pas de dégâts', a.aoe && 'touche toute l\'équipe adverse', a.perKill && `+${a.perKill} par ennemi vaincu`, a.healTeam && `+${a.healTeam} PV à ses équipiers`, a.perCaca && `+${a.perCaca} par attaque caca de l'équipe`, a.perHit && `+${a.perHit} par attaque subie`, a.toxic && `poison : −${a.toxic.atk} atk et −${a.toxic.hp} PV par tour`, a.gainHp && `+${a.gainHp} PV`, a.oneShot && 'KO direct', a.needField && `après ${a.needField} tours complets sur le terrain sans changer`, a.nextHp && `+${a.nextHp} PV au prochain équipier envoyé`, a.wishes && `ne frappe qu'à partir du ${a.wishes}e vœu`, a.menOnly && 'seulement sur les hommes', a.selfAtk && `+${a.selfAtk} atk (cumulable)`,
    a.warmup && 'rien la 1re fois', a.onlyVs && `ne touche que ${cname(a.onlyVs)}`, a.pctMax && `${Math.round(a.pctMax * 100)} % des PV max de la cible`, a.boostPool && `Vocaroo +${a.boostPool.v} (cumulable)`, a.vsCat && `+${a.vsCat.d} contre les « ${CATS[a.vsCat.cat].l} »`, a.freeGilbert && 'Gilbert gratuit à la 2e utilisation', a.gift && `l'adversaire perdra ${a.gift} PV à chaque attaque sur lui (cumulable)`, a.broBoost && 'booste JusdEauRange31 (+10 atk, +20 PV, +30 atk…)', a.benchDmg && `+${a.benchDmg} à chaque forumeur du banc adverse`, a.sacrifice && 'sacrifie un équipier', a.teamParty && `équipe +${a.teamParty.atk} atk et −${a.teamParty.hp} PV`, a.takeBalls && 'récupère des couilles', a.learn && 'à apprendre avec « Coomcktail empoisonné »', a.debuffTeam && `toute l'équipe adverse −${a.debuffTeam} atk (cumulable)`, a.lostDmg && 'dégâts = PV perdus pendant la partie', a.ddbUp && `+${a.ddbUp} aux DDB de l'équipe (cumulable)`, a.exBonus && `+${a.exBonus} contre les cartes ex`, a.teamCut && `l'équipe subit ${a.teamCut} dégâts de moins (cumulable)`, a.sick && `malade : −${a.sick} PV par tour jusqu'à sa mort`, a.hits > 1 && `frappe ${a.hits} fois`, a.secret && 'coom secret (Isssoufle ne voit rien)',
    a.buffAlly && `+${a.buffAlly.atk} atk à ${cname(a.buffAlly.id)}`, a.grow && `+${a.grow} par tour depuis l'évolution`, a.d === 0 && !a.mark && !a.heal && !a.healTeam && !a.selfMul && !a.selfAtk && !a.oneShot && !a.sick && !a.teamCut && !a.gainHp && !a.debuffTeam && !a.teamParty && !a.say && !a.gift && !a.broBoost && 'ne fait rien'].filter(Boolean);
  const REQ_TXT = { ko3: '3 équipiers vaincus', sacrifice: 'Balade sacrifié avec « Éliminé »', exko: 'un ex ennemi vaincu', unhurt: 'tous les équipiers indemnes' };
  const OTHER = { a: 'b', b: 'a' };
  const MAX_TURNS = 80;
  const isFighter = (id) => !!CB[id];
  const isEvo = (id) => !!(CB[id] && CB[id].evo);
  const isSup = (id) => !!SUPS[id];
  const hasTag = (id, t) => CB[id].atk.some((a) => (a.tags || []).includes(t));
  const dclone = (o) => JSON.parse(JSON.stringify(o));
  const cname = (id) => (byId[id] ? byId[id].name : id);

  const arr = (x) => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : []);   // Firebase peut renvoyer un tableau sous forme d'objet
  function newDuel(teamA, teamB, nameA, nameB, seed) {
    teamA = { f: arr(teamA.f), s: arr(teamA.s), e: arr(teamA.e) }; teamB = { f: arr(teamB.f), s: arr(teamB.s), e: arr(teamB.e) };
    const mk = (t, name) => ({
      name, active: -1, lead: null, prison: 0, noCoom: 0, stun: 0, supThisTurn: false, broxoSeen: false, sacrificedBalade: false, enemyExKO: false, koCount: 0, extraAtk: 0, evo: (t.e || []).slice(0, 1), evolved: false,
      team: t.f.filter((id) => !isEvo(id)).map((id) => ({ id, hp: byId[id].pv, max: byId[id].pv, atkB: 0, debuff: 0, ko: false, gone: false, hurt: false, uses: {}, marks: {}, onField: 0, shield: 0, charging: false, recovering: 0 })),
      sups: t.s.map((id) => ({ id, used: false })),
    });
    const st = { seed: seed >>> 0, phase: 'lead', turn: null, turnNo: 0, P: { a: mk(teamA, nameA), b: mk(teamB, nameB) }, pending: [], winner: null, log: [], ev: [] };
    // Asexuelle (RouteANuage) et Coup de pouce (Shiho) : appliqués quand elles arrivent sur le terrain pour la 1re fois (voir enter)
    for (const P of [st.P.a, st.P.b]) {
      P.team.forEach((r) => { const k = CB[r.id].startHp; if (k) { P.team.forEach((g) => { if (g !== r) { g.hp += k; g.max += k; } }); L(st, `${CB[r.id].talent.split(' :')[0]} : les équipiers de ${P.name} commencent avec ${k} PV de plus.`, 'fx'); } });
      P.cacaUses = 0; P.nextHp = 0; P.teamAtk = 0; P.ban = 0; P.lastOut = null; P.dmgCut = 0; P.followUp = null; P.ddbBonus = 0; P.learned = {}; P.split = 0; P.e410 = 0;
      // Cotisations RSA (FlooderPACA) et Allocations AAH (Pc Gamer) : on cotise dès le début, le dernier envoyé sur le terrain touche
      // Socialisme : s'il est dans le deck, il s'active tout seul dès le début (RSA 30 → 120, AAH 20 → 80)
      const soc = P.sups.find((x) => x.id === 'socialisme'), socOn = !!soc && P.team.some((f) => CB[f.id].rsa || CB[f.id].aah);
      if (socOn) { soc.used = true; P.socialisme = true; L(st, `Socialisme : Mélenchon est passé aux présidentielles, les allocations de ${P.name} augmentent dès le début !`, 'fx'); }
      if (P.team.some((f) => CB[f.id].rsa)) { const tk = socOn ? 30 : 20; P.rsa = { take: tk, give: socOn ? 120 : 80, to: -1 }; P.team.forEach((g) => { g.hp = Math.max(1, g.hp - tk); }); L(st, `Cotisations RSA : toute l'équipe de ${P.name} (FlooderPACA compris) perd ${tk} PV pour payer le RSA.`, 'fx'); }
      if (P.team.some((f) => CB[f.id].aah)) { const tk = socOn ? 20 : 10; P.aah = { take: tk, give: socOn ? 80 : 40, to: -1 }; P.team.forEach((g) => { g.atkB -= tk; }); L(st, `Allocations AAH : toute l'équipe de ${P.name} (Pc Gamer compris) cotise (−${tk} atk).`, 'fx'); }
      // Solitaire (Kadode) : dès le début du duel, même s'il n'est pas sur le terrain
      P.team.forEach((k) => { const v = CB[k.id].solitaire; if (!v) return; k.solDone = true; L(st, `Solitaire : ${cname(k.id)} n'apprécie pas la compagnie, les équipiers de ${P.name} perdent ${v} PV.`, 'fx'); P.team.forEach((g) => { if (g !== k) g.hp = Math.max(1, g.hp - v); }); });
      P.team.forEach((f) => { if (CB[f.id].sero) f.sero = true; });   // Séropositif (Pingkungfu)
      // Oracle (Purification) : Prolissou se fait redpill (+20 atk pour tout le duel)
      const pu = P.team.find((f) => CB[f.id].oracle), pr = P.team.find((f) => f.id === 'prolissou');
      if (pu && pr) { pr.atkB += CB[pu.id].oracle; L(st, `Oracle : Purification prévoit un destin sombre… ${P.name} : Prolissou se fait redpill (+${CB[pu.id].oracle} atk).`, 'fx'); }
    }
    st.coomCount = 0;
    return st;
  }
  const FEMMES = ['nougatine_ex', 'route_a_nuage', 'chatte_moustache', 'charlotte_chiasse', 'elsa'];
  const isLike = (f, id) => f.id === id || (CB[f.id] && CB[f.id].evo === id);   // Dark Dextro compte comme Dextro
  // Bas les couilles : les talents de « side » sont coupés tant que Slavic_Doomix adverse est sur le terrain
  const blocked = (st, side) => { const O = st.P[OTHER[side]], F = O.team[O.active]; return !!(F && !F.ko && !F.gone && tp(F, 'nullify')); };
  // Annihilation du coom (Nof4p3nt) : dès qu'il est dans une équipe, plus aucune attaque « coom » de toute la partie
  const coomBan = (st) => ['a', 'b'].some((s) => !blocked(st, s) && st.P[s].team.some((f) => tp(f, 'noCoomAll')));
  const isCoomer = (f) => !f.ko && !f.gone && hasTag(f.id, 'coom');
  const isCoomId = (id) => hasTag(id, 'coom') || !!(CB[id] && CB[id].coomAura) || (CATS.coom && CATS.coom.ids.includes(id));   // lié au coom (attaque, talent ou Dresseur)
  const MAGIC = ['purification_flammes', 'atomisation_foudre', 'pucellerie_salvatrice', 'degradation_poison', 'gele_couilles'];
  const INVOC = { kaido_invoc: ['kaido_agressif', 'kaido_tank'], allah_invoc: ['allah'] };
  const GELE_SUPS = ['rasencoom', 'tour_coom', 'god_hand', 'volee_porno', 'multiclonage', 'kheyouken'];
  const isCoomF = (F) => !!F && (isCoomId(F.id) || atksOf(F).some((a) => (a.tags || []).includes('coom')) || !!(F.copy && CB[F.copy] && CB[F.copy].coomAura));
  const sermentOk = (f) => !!f && !f.ko && !f.gone && !f.serment && atksOf(f).some((a) => (a.tags || []).includes('coom'));
  const isBiffleAtk = (a) => (a.tags || []).includes('biffle') || /biffle/i.test(a.n);
  // Dégâts infligés par une carte Dresseur au forumeur i du côté Y (intouchable et Sang froid comptent)
  function supHit(st, Y, i, d, why) {
    const F = st.P[Y].team[i];
    if (!F || F.ko || F.gone) return 0;
    if (ghost(F)) d = 0;                                  // Ghostfag
    { const AX = st.P[OTHER[Y]], PA = AX.team[AX.active]; if (PA && !PA.ko && tp(PA, 'pacifist') && !blocked(st, OTHER[Y])) d = 0; }   // Pacifiste
    if (st.P[Y].split) d = Math.floor(d / 2);              // Le Saint Split
    if (st.P[OTHER[Y]].e410 && d > 100) d = 0;             // 410
    if (F.shield > 0 && !blocked(st, Y)) d = 0;
    const antiS = antiOf(st, OTHER[Y]);
    if (tp(F, 'cap') && !blocked(st, Y) && !antiS) d = Math.min(d, tp(F, 'cap'));
    if (!antiS) d = Math.max(0, d - teamCut(st, Y, F) + ((!blocked(st, Y) && st.P[Y].team.some((f) => !f.gone && tpOn(f, 'shieldTeam'))) ? 20 : 0));   // (L'élite ne protège pas des Dresseurs)
    hurt(st, Y, i, d, why);
    return d;
  }
  // SIDA : transmis par une attaque « sexe » (pénétration, oral, morsure…) faite sur un porteur
  function seroCatch(st, X, A, D) {
    if (!A || !D || A.ko || A.gone || A.sero || !D.sero || D.shield > 0) return;
    if (ghost(A) || ghost(D)) return;
    if (tp(A, 'seroImmune')) { L(st, `Capote géante : ${cname(A.id)} est protégé, pas de SIDA.`, 'fx'); return; }
    if (tp(A, 'nullify')) { L(st, `${cname(A.id)} annule les talents : il n'attrape pas le SIDA.`, 'fx'); return; }
    if (tp(A, 'immuneStatus') && !blocked(st, X)) { L(st, `${cname(A.id)} est immunisé : il n'attrape rien.`, 'fx'); return; }
    A.sero = true; L(st, `${cname(A.id)} a fait ça sans capote avec ${cname(D.id)}… il attrape le SIDA (−${SERO_DMG} PV à la fin de chaque tour).`, 'fx');
  }
  // Ent_La_Paz (et talents immunisés) : ni prison, ni ban, ni blocage, ni interdiction de Dresseur ou de changement
  // allSups : peut jouer n'importe quelle carte Dresseur (le bonus va alors sur lui)
  const allSups = (st, X) => { const P = st.P[X], F = P.team[P.active]; return !!(F && !F.ko && !F.gone && CB[F.id].allSups && !blocked(st, X)); };
  const actLike = (st, X, id) => { const F = st.P[X].team[st.P[X].active]; return !!F && !F.ko && !F.gone && (isLike(F, id) || (!!F.mirror && (F.mirror === id || (CB[F.mirror] && CB[F.mirror].evo === id)))); };
  const own = (st, X, id) => { const P = st.P[X]; return P.team.find((f) => isLike(f, id) && !f.ko && !f.gone) || (allSups(st, X) || actLike(st, X, id) ? P.team[P.active] : null); };
  const ghost = (F) => !!(F && F.ghost > 0);
  const selfImmune = (st, X) => { const P = st.P[X], F = P.team[P.active]; return !!(F && !F.ko && !F.gone && tp(F, 'immuneStatus') && !blocked(st, X)); };
  // Réductions de dégâts d'équipe : L'élite (Fry, -20) et On est là pour s'entraider (Elsa, cumulable)
  // L'élite (Fry) + On est là pour s'entraider (Elsa : pour le reste de l'équipe, pas pour elle) + Échauffement (Pingkungfu, 1er tour)
  const elsaCut = (P, D) => (P.dmgCut && !(D && P.dmgCutSrc != null && P.team[P.dmgCutSrc] === D) ? P.dmgCut : 0);
  const teamCut = (st, Y, D) => { const P = st.P[Y]; return (!blocked(st, Y) && P.team.some((f) => !f.gone && tpOn(f, 'shieldTeam')) ? 20 : 0) + elsaCut(P, D) + (D && D.warmT > 0 && tp(D, 'warmCut') && !blocked(st, Y) ? tp(D, 'warmCut') : 0); };
  const antiOf = (st, X) => !blocked(st, X) && st.P[X].team.some((f) => !f.gone && tp(f, 'anticap'));   // Inasbau dans l'équipe : plus aucun plafond ni réduction
  // Échange (Pasdidee ex) : avec le premier adversaire rencontré, les PV (bonus compris) sont échangés
  function checkEchange(st) {
    for (const s of ['a', 'b']) {
      const P = st.P[s], O = st.P[OTHER[s]], F = P.team[P.active], D = O.team[O.active];
      if (!F || F.ko || F.gone || F.echDone || !tp(F, 'echange') || !D || D.ko || D.gone) continue;
      F.echDone = true;
      if (blocked(st, s)) { L(st, `Échange : ${cname(D.id)} bloque les talents, l'échange est perdu.`, 'fx'); continue; }
      if (D.shield > 0 || (tp(D, 'immuneStatus') && !blocked(st, OTHER[s]))) { L(st, `Échange : ${cname(D.id)} est immunisé, l'échange est perdu.`, 'fx'); continue; }
      const fh = F.hp, fm = F.max;
      F.hp = D.hp; F.max = D.max; D.hp = fh; D.max = fm;
      L(st, `Échange : ${cname(F.id)} et ${cname(D.id)} échangent leurs PV (${F.hp} ↔ ${D.hp}) !`, 'fx');
      const fi = P.active, di = O.active;
      if (F.hp !== fh) {   // F.hp est l'ancien total de D, fh celui de F
        st.ev.push({ k: F.hp > fh ? 'heal' : 'dmg', side: s, i: fi, v: Math.abs(F.hp - fh), why: 'echange' });
        st.ev.push({ k: fh > F.hp ? 'heal' : 'dmg', side: OTHER[s], i: di, v: Math.abs(F.hp - fh), why: 'echange' });
      }
    }
  }
  // Passage de flambeau (Roi Chancla) : le talent du 1er adversaire qu'il affronte ira au dernier équipier envoyé (en plus du sien)
  function checkFlambeau(st) {
    for (const s of ['a', 'b']) {
      const P = st.P[s], F = P.team[P.active], O = st.P[OTHER[s]], D = O.team[O.active];
      if (!F || F.ko || F.gone || !CB[F.id].flambeau || P.flambeauTried || !D || D.ko || D.gone) continue;
      P.flambeauTried = true;
      if (blocked(st, s)) continue;
      if (CB[D.id].talent) { P.flambeau = D.id; L(st, `Passage de flambeau : ${cname(F.id)} copie le talent de ${cname(D.id)} (${CB[D.id].talent.split(' :')[0]}) pour le transmettre au dernier équipier envoyé.`, 'fx');
        const last = P.flambeauDone ? null : P.team.find((g) => g.seen && !g.ko && !g.gone && g !== F && P.team.every((h2) => h2.seen || h2.ko || h2.gone));
        if (last && !CB[last.id].flambeau) { P.flambeauDone = true; last.copy = P.flambeau; L(st, `Passage de flambeau : ${cname(last.id)} reçoit le talent de ${cname(P.flambeau)} !`, 'fx'); } }
      else L(st, `Passage de flambeau : ${cname(D.id)} n'a pas de talent à copier.`, 'fx');
    }
  }
  const aliveIn = (P, id) => P.team.some((f) => isLike(f, id) && !f.ko && !f.gone);
  function canEnter(st, side, i) {
    const P = st.P[side], F = P.team[i];
    if (!F || F.ko || F.gone || P.active === i) return false;
    if (F.oqtf && P.team.some((g, j) => j !== i && !g.ko && !g.gone && !isLike(g, 'cinossonic') && !g.oqtf)) return false;   // expulsé : revient en dernier
    const r = CB[F.id].req;
    if (r === 'ko3') return P.koCount >= 3;
    if (r === 'sacrifice') return P.sacrificedBalade;
    if (r === 'exko') return P.enemyExKO;
    if (r === 'unhurt') return P.team.every((g, j) => j === i || (!g.ko && !g.gone && g.hp >= g.max));
    return true;
  }
  const candidates = (st, side) => st.P[side].team.map((f, i) => i).filter((i) => canEnter(st, side, i));
  const L = (st, txt, cls = '') => st.log.push({ t: txt, c: cls });

  function calcDmg(st, X, ai, ti) {
    const Y = OTHER[X], PX = st.P[X], PY = st.P[Y], A = PX.team[PX.active], D = PY.team[ti == null ? PY.active : ti];
    if (!A) return 0;
    const atk = atksOf(A)[ai];
    if (!atk) return 0;
    const pool = atk.pool ? (PX[atk.pool] || 0) : 0;   // Vocaroo boosté par EternalGlace
    if ((!atk.d && !atk.oneShot && !pool && !atk.lastHitDmg) || (atk.charge && !A.charging) || CB[A.id].noDmg) return 0;   // Levodpa2 ne fait jamais de dégâts
    if (atk.wishes && (A.uses[atk.n] || 0) + 1 < atk.wishes) return 0;   // Torsion testiculaire : d'abord un vœu
    if (atk.warmup && (A.uses[atk.n] || 0) < atk.warmup) return 0;          // Plainte à la modération : rien la 1re fois
    const bx = blocked(st, X), by = blocked(st, Y);
    if (atk.oneShot) {   // One pipe man : met KO d'un coup (sauf protections)
      if (!D) return 0;
      let o = D.hp;
      if (D.shield > 0 && !by) o = 0;
      if (!by && tp(D, 'cap')) o = Math.min(o, tp(D, 'cap'));
      if (!bx && (tp(A, 'noHurt') || []).includes(D.id)) o = 0;
      return o;
    }
    if (ghost(A)) return 0;   // Ghostfag : ne peut plus faire de dégâts
    if (atk.pctMax || atk.lastHitDmg) {   // valeur exacte : 40 % des PV max (Inasbau) / dégâts du dernier coup reçu (JV Angel) — ni bonus, ni plafond, ni réduction
      if (!D) return atk.lastHitDmg ? (A.lastHit || 0) : 0;
      if ((D.shield > 0 && !by) || ghost(D)) return 0;
      if (!st.noImm && !by && tp(D, 'immuneTag') && (atk.tags || []).includes(tp(D, 'immuneTag'))) return 0;
      if (!by && (tp(D, 'immuneFrom') || []).includes(A.id)) return 0;
      return Math.max(0, Math.round(atk.lastHitDmg ? (A.lastHit || 0) : D.max * atk.pctMax));
    }
    let d = (atk.lastHitDmg ? (A.lastHit || 0) : atk.lostDmg ? (A.lost || 0) : atk.pctMax ? (D ? Math.round(D.max * atk.pctMax) : 0) : atk.d) + pool + (atk.ramp || 0) * Math.max(0, (A.uses[atk.n] || 0) - (atk.warmup || 0)), buff = 0;
    if (atk.grow) d += atk.grow * (A.age || 0);   // Plus jamais : +10 par tour depuis l'évolution   // buff : bonus venus d'effets (ignorés contre Kaidoo ex)
    const add = (v) => { d += v; buff += v; };
    if (atk.bonusIfTeam && aliveIn(PX, atk.bonusIfTeam.id)) add(atk.bonusIfTeam.d);
    if (atk.lowHp && A.hp <= atk.lowHp.hp) d += atk.lowHp.d;
    if (atk.perCaca) d += atk.perCaca * (PX.cacaUses || 0);   // Sechia Power
    if (atk.perHit) d += atk.perHit * (A.hitsTaken || 0);     // Signal Gouv
    d -= A.debuff; if (A.atkB > 0) add(A.atkB); else d += A.atkB;
    // bonus d'équipe : Balade (+20), Korochiku (+10), Isssoufle (+30), Rigodrolax (+20 caca), Maghla Queen (+10 biffles)… et ceux copiés par Celestinoux
    if (!bx) PX.team.forEach((f, i) => {
      if (i === PX.active || f.gone) return;   // un talent de boost reste actif même si son porteur est vaincu
      if (tpOn(f, 'aura')) add(tpOn(f, 'aura'));
      if (tpOn(f, 'cacaAura') && (atk.tags || []).includes('caca')) add(tpOn(f, 'cacaAura'));
      if (tpOn(f, 'coomAura') && (atk.tags || []).includes('coom') && !(PX.gele > 0)) add(tpOn(f, 'coomAura'));
      if (tpOn(f, 'biffleAura') && /biffle/i.test(atk.n) && !(PX.gele > 0)) add(tpOn(f, 'biffleAura'));
    });
    if (PX.teamAtk) add(PX.teamAtk);   // Discours de motivation
    if (!bx && tp(A, 'girlBoost')) add(tp(A, 'girlBoost') * PX.team.filter((f) => FEMMES.includes(f.id) && !f.ko && !f.gone).length);   // Spartivento
    if (PX.ddbBonus && (atk.tags || []).includes('ddb')) add(PX.ddbBonus);   // Censure (Odoki)
    if (st.wand && st.wand.side === X && st.wand.i === PX.active && (atk.tags || []).includes('caca')) add(40);   // La baguette de Scato
    if (A.kheyouken) add(Math.max(0, d));   // Kheyouken : attaque doublée
    if (atk.perKill) d += atk.perKill * (A.kills || 0);   // Donut de Kadode
    if (atk.perDead) d += atk.perDead * PX.team.filter((f) => f.ko || f.gone).length;   // Biffle spirituelle (Ginjo)
    if (!bx && tp(A, 'lastStand')) add(tp(A, 'lastStand') * PX.team.filter((f, i) => i !== PX.active && f.ko).length);   // Il n'en restera qu'un
    if ((atk.viaSup || atk.learn) && tp(A, 'learner')) add(tp(A, 'learner'));   // Apprentissage (Temp-422542)
    if ((A.mul || 1) > 1) add(Math.max(0, d) * (A.mul - 1));
    if (st.noBuff > 0) { d -= buff; buff = 0; }   // Tu vas rien faire (JusdEauRange31)   // Esprit tarax : l'attaque est multipliée (cumulable)
    if (!D) return Math.max(0, d);
    if (!by && tp(D, 'noBuffs')) d -= buff;   // Immunitax : Kaidoo ignore les bonus de l'adversaire
    if (!bx && tp(A, 'noBuffs')) d += Math.max(0, D.max - byId[D.id].pv);   // … et les PV bonus de sa cible
    if (atk.exBonus && byId[D.id].rarity === 'ex') d += atk.exBonus;
    if (!bx && tp(A, 'coomerHate') && isCoomF(D)) d += tp(A, 'coomerHate');   // Coomer's Destructor (LevenSoufl)
    if (atk.coomerMul && isCoomF(D)) d *= atk.coomerMul;                         // Coom Slayer (Fliver477) : ×2, bonus compris
    if (atk.vsCat && catsOf(D.id).includes(atk.vsCat.cat)) d += atk.vsCat.d;
    const anti = antiOf(st, X);   // Anti-plafond (Inasbau)   // Chibre foudroyant
    if (!st.noImm && !by && tp(D, 'immuneTag') && (atk.tags || []).includes(tp(D, 'immuneTag'))) d = 0;
    if (!by && (tp(D, 'immuneFrom') || []).includes(A.id)) d = 0;      // Doomix insensible à Smokey
    if (D.shield > 0 && !by) d = 0;
    if (!by && !anti && tp(D, 'cap')) d = Math.min(d, tp(D, 'cap'));            // Sang froid…
    if (!anti) d -= teamCut(st, Y, D);                                             // … puis L'élite, Elsa et Échauffement
    if (!bx && (tp(A, 'noHurt') || []).includes(D.id)) d = 0;   // Simp
    if (atk.menOnly && FEMMES.includes(D.id)) d = 0;   // Objectif 0 couille
    if (ghost(D)) d = 0;                                  // Ghostfag
    if (atk.onlyVs && D.id !== atk.onlyVs) d = 0;          // Nique la modération : seulement Odoki
    if (PY.split) d = Math.floor(d / 2);                  // Le Saint Split
    if (PX.e410 && d > 100) d = 0;                        // 410 : les coups de plus de 100 sont annulés
    return Math.max(0, Math.round(d));
  }
  function attackBlock(st, X, ai) {
    const P = st.P[X], A = P.team[P.active];
    if (!A) return 'aucun forumeur';
    const atk = atksOf(A)[ai];
    if (!atk) return 'attaque inconnue';
    const imm = selfImmune(st, X);
    if (P.ban > 0 && !imm) return 'banni (Gladosed)';
    if (P.prison > 0 && !imm) return 'en prison';
    if (P.stun > 0 && !imm) return 'bloqué ce tour';
    if (P.gele > 0 && ((atk.tags || []).includes('coom') || isBiffleAtk(atk))) return `Gèle Couilles (${P.gele} tour${P.gele > 1 ? 's' : ''})`;
    if (P.noCoom > 0 && (atk.tags || []).includes('coom')) return `Anti-Coom (${P.noCoom} tour${P.noCoom > 1 ? 's' : ''})`;
    if ((atk.tags || []).includes('coom') && coomBan(st)) return 'Annihilation du coom (Nof4p3nt)';
    if (A.recovering > 0) return 'se repose';
    if (atk.once && A.uses[atk.n]) return 'déjà utilisée';
    if (atk.needMark && !A.marks[atk.needMark]) return 'il faut d\'abord « À quoi bon… »';
    if (atk.needHurt && !A.hurt) return 'pas encore blessé';
    if (atk.learn && !P.learned[atk.learn]) return 'à apprendre avec « Coomcktail empoisonné »';
    if (atk.needField && (A.rounds || 0) < atk.needField) return `après ${atk.needField} tours complets sur le terrain sans changer (${A.rounds || 0}/${atk.needField})`;
    return null;
  }
  function supBlock(st, X, si) {
    const P = st.P[X], s = P.sups[si];
    if (!s) return 'déjà jouée';
    if (s.used) { const CM = P.team[P.active]; if (!(CM && MAGIC.includes(s.id) && tp(CM, 'mage') === 2 && !CM.ko && !blocked(st, X)) && !(CM && tp(CM, 'freeSup') && !P.freeSupDone && !blocked(st, X) && (SUP_SLOTS[s.id] || 1) < 2)) return 'déjà jouée'; }
    const imm = selfImmune(st, X);
    if (P.ban > 0 && !imm) return 'banni (Gladosed)';
    if (P.prison > 0 && !imm) return 'en prison';
    if (P.supThisTurn) return '1 Dresseur par tour';
    if (P.noSupT > 0 && !selfImmune(st, X)) return `plus de Dresseur (${P.noSupT} tour${P.noSupT > 1 ? 's' : ''})`;
    if (P.gele > 0 && GELE_SUPS.includes(s.id)) return `Gèle Couilles (${P.gele} tour${P.gele > 1 ? 's' : ''})`;
    { const Y = OTHER[X], K = st.P[Y].team[st.P[Y].active]; if (!imm && !ghost(P.team[P.active]) && K && !K.ko && !K.gone && tp(K, 'silence') && !blocked(st, Y)) return `Limite de messages (${cname(K.id)} sur le terrain)`; }
    if (s.id === 'legion_honneur') {
      if (P.evolved || !P.evo.includes('advent_chad')) return 'il faut Advent-Chad ex en évolution';
      if (!P.team.some((f) => f.id === 'advent_force' && !f.ko && !f.gone)) return 'pas d\'Advent-Force en vie';
      if (P.team.some((f) => f.ko || f.gone)) return 'aucun équipier ne doit être tombé';
    }
    if (s.id === 'sake' && !(P.team[P.active] && !P.team[P.active].ko)) return 'personne sur le terrain';
    const OA = st.P[OTHER[X]], OD = OA.team[OA.active], ME = P.team[P.active], ALL = allSups(st, X);
    if ((P.noSupAll || (ME && ME.noSup)) && !imm) return 'trop excité pour jouer un Dresseur (Invocation de milfs)';
    const anyAlive = (id) => ['a', 'b'].some((z) => st.P[z].team.some((f) => f.id === id && !f.ko && !f.gone));
    if (MAGIC.includes(s.id) && !(ME && !ME.ko && tp(ME, 'mage')) && !ALL) return 'il faut un mage noir sur le terrain (Fliver477, Lord is back)';
    if ((s.id === 'atomisation_foudre' || s.id === 'degradation_poison') && (!OD || OD.ko || OD.gone)) return 'personne en face';
    if (INVOC[s.id]) { if (!(ME && !ME.ko && tp(ME, 'invoker')) && !ALL) return 'il faut le talent « Invocateur » sur le terrain (Thuin)'; if (ME && ME.summon) { const maxi = P.team.length >= 6; if (!maxi) return 'une invocation est déjà sur le terrain'; if (ME.summon2 || INVOC[s.id].includes(ME.summon.id)) return 'déjà invoqué (en Maxi Duel : Kaido et Allah peuvent être là ensemble)'; } }
    if (s.id === 'serment_nnn' && !P.team.some((f) => sermentOk(f))) return 'il faut un équipier (même sur le banc) avec une attaque « coom » et sans serment';
    if (s.id === 'multiclonage') { const ns = P.team.find((f) => isLike(f, 'nisara') && !f.ko && !f.gone); if (!ns) return 'il faut Nisara en vie dans l\'équipe'; if ((ns.extra || []).some((x) => x.x === 'multiclonage')) return 'Nisara connaît déjà l\'attaque'; }
    if (s.id === 'cum_royal' && !(actLike(st, X, 'cadavre_roti') || ALL)) return 'Cadavre Rôti doit être sur le terrain';
    if (s.id === 'cum_royal' && ME && (ME.extra || []).some((x) => x.x === 'cumroyal')) return 'déjà appris';

    if (s.id === 'journee_smokey' && !anyAlive('smokey')) return 'il faut un Smokey en vie (n\'importe quel camp)';
    if (s.id === 'ba_sors' && !anyAlive('smokey') && !anyAlive('slavic_doomix')) return 'il faut Smokey ou Doomix en jeu';
    if (s.id === 'la_boucle' && (!OD || OD.ko)) return 'personne en face';
    if (s.id === 'golden_dextro' && !(actLike(st, X, 'dextro') || ALL)) return 'Dextro doit être sur le terrain';
    if (s.id === 'golden_dextro' && ME.golden) return 'déjà posée';
    if (s.id === 'momoshicoom' && OA.koCount < 2) return `il faut avoir vaincu 2 adversaires (${OA.koCount}/2)`;
    if (s.id === 'momoshicoom' && !(actLike(st, X, 'cheuns_ex') || ALL)) return 'Cheuns ex doit être sur le terrain';
    if (s.id === 'momoshicoom' && ME.momo) return 'déjà béni';
    if (s.id === 'omnipotence' && st.omni > 0) return 'déjà en cours';
    if (s.id === 'promenade_tokyo') {
      if (P.evolved || !P.evo.includes('baladrolax_ex')) return 'il faut Baladrolax ex en évolution';
      if (!P.team.some((f) => f.id === 'balade' && !f.ko && !f.gone) || !P.team.some((f) => f.id === 'rigodrolax' && !f.ko && !f.gone)) return 'il faut Balade et Rigodrolax en vie';
    }
    if (s.id === 'oqtf' && !(OD && !OD.ko && OA.team.some((f, j) => j !== OA.active && !f.ko && !f.gone && !f.oqtf))) return 'l\'adversaire n\'a personne pour le remplacer';
    if ((s.id === 'god_hand' || s.id === 'rasencoom') && !ME) return 'personne sur le terrain';
    if (s.id === 'god_hand' && (ME.extra || []).some((x) => x.x === 'godhand')) return 'déjà appris';
    if (s.id === 'rasencoom' && (ME.extra || []).some((x) => x.x === 'rasencoom')) return 'déjà appris';
    if (s.id === 'invocation_milfs' && !(actLike(st, X, 'pc_gamer') || ALL)) return 'Pc Gamer doit être sur le terrain';
    if (s.id === 'invocation_milfs' && (!OD || FEMMES.includes(OD.id))) return 'il faut un homme en face';
    if (s.id === 'coomcktail' && !own(st, X, 'dicaprisun')) return 'pas de Di-Caprisun en vie';
    if (s.id === 'coomcktail' && !P.team.some((f) => f.id === 'dicaprisun' && !f.ko && !f.gone)) return 'pas de Di-Caprisun en vie';
    if (s.id === 'caprice_dieux' && !own(st, X, 'dicaprisun')) return 'pas de Di-Caprisun dans l\'équipe';
    if (s.id === 'kheyouken' && (!ME || ME.id === 'route_a_nuage')) return 'il faut un khey horny sur le terrain (pas RouteANuage)';
    if (s.id === 'kheyouken' && ME.kheyouken) return 'déjà en mode Kheyouken';
    if (s.id === 'baguette_scato' && !(ME && (hasTag(ME.id, 'caca') || ALL))) return 'il faut un forumeur avec une attaque « caca » sur le terrain';
    if (s.id === 'ghostfag' && !ME) return 'personne sur le terrain';
    if (s.id === 'socialisme' && !(P.rsa || P.aah)) return 'il faut FlooderPACA ou Pc Gamer dans l\'équipe';
    if (s.id === 'socialisme' && P.socialisme) return 'déjà joué';
    if (s.id === 'tour_coom' && !P.team.some((f, i) => i !== P.active && isCoomer(f))) return 'il faut un coomer en vie sur le banc';
    if (s.id === 'blackpill' && !own(st, X, 'slavic_doomix')) return 'pas de Slavic_Doomix en vie';
    if (s.id === 'survivant_enfer') {
      if (P.evolved || !P.evo.includes('lunske_survivant')) return 'il faut Lunske le survivant ex en évolution';
      if (!(ME && ME.id === 'lunske')) return 'Lunske doit être sur le terrain';
      if (!(ME.kills > 0)) return 'Lunske doit avoir vaincu un adversaire';
    }
    if (s.id === 'arc_prophetique') {
      if (P.evolved || !P.evo.includes('prolissou_time')) return 'il faut Prolissou Time ex en évolution';
      if (!(ME && ME.id === 'prolissou')) return 'Prolissou doit être sur le terrain';
      if ((st.coomCount || 0) < 3) return `il faut 3 attaques coom dans la partie (${st.coomCount || 0}/3)`;
    }
    if (s.id === 'agression_sexuelle') { if (!(actLike(st, X, 'dextro') || ALL)) return 'Dextro doit être sur le terrain'; if (!OD || OD.ko || OD.gone) return 'personne en face'; }
    if (s.id === 'discours_motivation' && !aliveIn(P, 'isssoufle_ex') && !ALL) return 'pas d\'Isssoufle en vie';
    if (s.id === 'pompes_funebres' && !ALL && !P.team.some((f) => f.id === 'cadavre_roti' && f.ko)) return 'Cadavre Rôti doit être tombé au combat';
    if (s.id === 'pompes_funebres' && (!OD || OD.ko || OD.gone)) return 'personne en face';
    if (s.id === 'video_feets' && !OA.team.some((f) => !f.ko && !f.gone && (isLike(f, 'dextro') || f.id === 'moderna'))) return 'pas de Dextro ni de Moderna en face';
    if (s.id === 'volee_porno' && !OA.team.some(isCoomer)) return 'pas de coomer en face';
    if (s.id === 'gilbert' && !P.broxoSeen && !ALL) return 'il faut avoir joué Broxo';
    if (s.id === 'dextro_world' && !own(st, X, 'dextro')) return 'pas de Dextro en vie';
    if (s.id === 'appel_dragon' && !ALL && !actLike(st, X, 'korochiku')) return 'Korochiku doit être sur le terrain';
    if (s.id === 'sainte_chastete' && !own(st, X, 'domesklufoc7')) return 'pas de DomeskLufoc7 en vie';
    if (s.id === 'toujours_en_course' && !own(st, X, 'cinossonic')) return 'pas de Cinossonic en vie';
    if (s.id === 'souillure_broxo') { const O = st.P[OTHER[X]], A = P.team[P.active], B = O.team[O.active]; if (!(actLike(st, X, 'dextro') || ALL)) return 'Dextro doit être sur le terrain'; if (!(B && B.id === 'broxo' && !B.ko)) return 'il faut Broxo en face'; }
    if (s.id === 'glissade' && !actLike(st, X, 'balade')) return 'Balade doit être sur le terrain';
    if (s.id === 'abondance_ddb' && !ALL && !actLike(st, X, 'chatte_moustache')) return 'Chatte Moustache doit être sur le terrain';
    if (s.id === 'elu') {
      if (P.evolved || !P.evo.includes('cinossonic_prime')) return 'il faut Cinossonic Prime ex en évolution';
      if (!(P.team[P.active] && P.team[P.active].id === 'cinossonic')) return 'Cinossonic doit être sur le terrain';
    }
    if (s.id === 'tombe_moderna') {
      if (P.evolved || !P.evo.includes('dark_dextro_ex')) return 'il faut Dark Dextro ex en évolution';
      if (!P.team.some((f) => f.id === 'dextro' && !f.ko && !f.gone)) return 'pas de Dextro en vie';
    }
    if (s.id === 'elimine') {
      const t = dclone(st); t.ev = []; t.log = [];
      const PT = t.P[X], F = PT.team[PT.active];
      if (!F) return 'aucun forumeur actif';
      F.ko = true; PT.koCount++; if (F.id === 'balade') PT.sacrificedBalade = true; PT.active = -1;
      if (!candidates(t, X).length) return 'personne pour le remplacer';
    }
    return null;
  }
  function legal(st, side) {
    if (st.winner) return [];
    const P = st.P[side], out = [{ t: 'ff' }];
    if (st.phase === 'lead') {
      if (P.lead === null) candidates(st, side).forEach((i) => out.push({ t: 'lead', i }));
      return out;
    }
    if (st.react) {   // contre (Anti-Coom face à une Volée pornographique)
      if (st.react.side === side) out.push({ t: 'react' }, { t: 'noreact' });
      return out;
    }
    if (st.pending.length) {
      if (st.pending[0] === side) candidates(st, side).forEach((i) => out.push({ t: 'next', i }));
      return out;
    }
    if (st.turn !== side) return out;
    if (P.atkDone === st.turnNo) {   // attaque faite : il reste l'attaque depuis la tour de coom
      if (P.tower === st.turnNo && !P.towerUsed && P.active >= 0) P.team.forEach((f, j) => {
        if (j === P.active || j !== P.towerJ || !isCoomer(f)) return;
        atksOf(f).forEach((a, i) => { if ((a.tags || []).includes('coom') && !a.sacrifice && !towerBlock(st, side, j, i)) out.push({ t: 'tower', j, i }); });
      });
      out.push({ t: 'pass' }); return out;
    }
    P.sups.forEach((s, i) => {
      if (supBlock(st, side, i)) return;
      if (s.id === 'tour_coom') P.team.forEach((f, j) => { if (j !== P.active && isCoomer(f)) out.push({ t: 'sup', i, j }); });   // on choisit le coomer
      else if (s.id === 'serment_nnn') P.team.forEach((f, j) => { if (sermentOk(f)) out.push({ t: 'sup', i, j }); });   // on choisit qui prête serment
      else if (INVOC[s.id] && INVOC[s.id].length > 1) INVOC[s.id].forEach((x, j) => out.push({ t: 'sup', i, j }));   // Kaido : forme au choix
      else out.push({ t: 'sup', i });
    });
    if (!P.switched && P.active >= 0 && ((!(P.ban > 0) && !(P.noSwitch > 0)) || selfImmune(st, side))) candidates(st, side).forEach((i) => out.push({ t: 'switch', i }));   // changer de forumeur : 1 fois par tour, gratuit
    const A = P.team[P.active];
    if (A) atksOf(A).forEach((a, i) => {
      if (attackBlock(st, side, i)) return;
      if (a.sacrifice) P.team.forEach((g, j) => { if (j !== P.active && !g.ko && !g.gone) out.push({ t: 'atk', i, j }); });   // God Hand : on choisit qui sacrifier
      else out.push({ t: 'atk', i });
    });
    if (P.tower === st.turnNo && !P.towerUsed && P.active >= 0) P.team.forEach((f, j) => {   // Tour de coom
      if (j === P.active || j !== P.towerJ || !isCoomer(f)) return;
      atksOf(f).forEach((a, i) => { if ((a.tags || []).includes('coom') && !a.sacrifice && !towerBlock(st, side, j, i)) out.push({ t: 'tower', j, i }); });
    });
    out.push({ t: 'pass' });
    return out;
  }
  // Tour de coom : on fait attaquer un coomer du banc comme s'il était sur le terrain, le temps d'une attaque
  function asAttacker(st, X, j, fn) {
    const P = st.P[X], keep = P.active; P.active = j;
    try { return fn(); } finally { if (P.active === j) P.active = keep; else if (P.active === -1 && keep !== j) P.active = keep; }
  }
  const towerBlock = (st, X, j, i) => asAttacker(st, X, j, () => attackBlock(st, X, i));
  // Le kheyou copieur : Cuckcinellent apprend les attaques de chaque adversaire qu'il croise
  // Tu vas rien faire (JusdEauRange31) : bonus d'attaque, immunités ajoutées et attaques apprises gelés ; ceux gagnés pendant le gel sont perdus
  function freezeAll(st, on) {
    for (const s of ['a', 'b']) st.P[s].team.forEach((f) => {
      if (on) { f.fz = { atkB: f.atkB, ex: (f.extra || []).length }; f.frozen = true; f.ghost = 0; if (!tp(f, 'shieldOnEnter')) f.shield = 0; }
      else if (f.fz) { f.atkB = Math.min(f.atkB, f.fz.atkB); f.extra = (f.extra || []).slice(0, f.fz.ex); f.frozen = false; delete f.fz; }
    });
  }
  function updateOmni(st) {
    for (const s of ['a', 'b']) {
      st.P[s].team.forEach((f) => { delete f.mirror; });
      if (!(st.omni > 0)) continue;
      const F = st.P[s].team[st.P[s].active], O = st.P[OTHER[s]], D = O.team[O.active];
      if (F && D && !F.ko && !D.ko) F.mirror = D.id;
    }
  }
  function copyFoes(st) {
    for (const s of ['a', 'b']) {
      const P = st.P[s], F = P.team[P.active], O = st.P[OTHER[s]], D = O.team[O.active];
      if (!F || !D || F.ko || D.ko || !CB[F.id].copycat || blocked(st, s)) continue;
      F.extra = F.extra || [];
      if (F.extra.some((x) => x.id === D.id)) continue;
      const add = CB[D.id].atk.map((a, i) => ({ id: D.id, i })).filter((x) => !CB[x.id].atk[x.i].learn);
      if (!add.length) continue;
      F.extra = F.extra.concat(add);
      L(st, `Le kheyou copieur : ${cname(F.id)} copie les attaques de ${cname(D.id)} !`, 'fx');
    }
  }
  function enter(st, side, i) {
    const P = st.P[side], F = P.team[i];
    P.active = i; F.onField = 0; F.rounds = 0;
    if (F.id === 'broxo') P.broxoSeen = true;
    if (CB[F.id].plagiat) {   // Plagiat (Celestinoux) : copie le talent de l'équipier qui était sur le terrain juste avant lui
      const prev = P.lastOut && CB[P.lastOut] && !CB[P.lastOut].plagiat ? P.lastOut : null;
      F.copy = prev && CB[prev].talent ? prev : null;
      L(st, F.copy ? `Plagiat : ${cname(F.id)} copie le talent de ${cname(F.copy)} (${CB[F.copy].talent.split(' :')[0]}).` : prev ? `Plagiat : ${cname(prev)} n'avait pas de talent, ${cname(F.id)} ne copie rien.` : `Plagiat : ${cname(F.id)} n'a personne à copier.`, 'fx');
      if (tp(F, 'sero')) F.sero = true;
    }
    if (P.torch && F.id !== 'brigadierriz') {   // Transmission de flambeau
      F.extra = (F.extra || []).concat([{ x: 'pute' }]); F.uses['Pute chinoise'] = P.torch.uses; P.torch = null;
      L(st, `Transmission de flambeau : ${cname(F.id)} reprend « Pute chinoise » de BrigadierRiz !`, 'fx');
    }
    if (!F.seen && tp(F, 'flash') && !blocked(st, side)) {   // J'ai une bite les gars
      const O = st.P[OTHER[side]]; O.team.forEach((g) => { if (!g.ko && !g.gone && !(tp(g, 'immuneStatus'))) g.debuff += tp(F, 'flash'); });
      L(st, `J'ai une bite les gars : ${cname(F.id)} se dévoile, l'équipe de ${O.name} est sous le choc (−${tp(F, 'flash')} atk).`, 'fx');
    }
    if (!F.seen && tp(F, 'freeze') && !blocked(st, side)) { st.noBuff = tp(F, 'freeze'); freezeAll(st, true); L(st, `Tu vas rien faire : ${cname(F.id)} pose ses oranges sur la table… tous les bonus d'attaque sont neutralisés pendant ${st.noBuff} tours.`, 'fx'); }
    if (!F.seen && tp(F, 'contest') && !blocked(st, side)) { const O = st.P[OTHER[side]]; O.noSupT = Math.max(O.noSupT || 0, tp(F, 'contest')); L(st, `Contestation : ${cname(F.id)} met ${O.name} en dissonance cognitive, plus de carte Dresseur pendant ${tp(F, 'contest')} tours.`, 'fx'); }
    if (!F.seen && tp(F, 'warmCut') && !blocked(st, side)) { F.warmT = 1; L(st, `Échauffement : ${cname(F.id)} s'échauffe, il subira ${tp(F, 'warmCut')} dégâts de moins pendant son premier tour.`, 'fx'); }
    if (F.id === 'domesklufoc7' && !F.zDone && P.team.some((g) => tp(g, 'knight') && !g.ko && !g.gone) && !blocked(st, side) && !(st.noBuff > 0)) { F.zDone = true; F.shield = Math.max(F.shield, 1); L(st, 'Chevalerie : Zunge protège son compagnon DomeskLufoc7, intouchable pendant un tour.', 'fx'); }
    if (!F.seen) {   // 1re arrivée sur le terrain : les talents de soutien s'activent
      F.seen = true;
      if (P.team.every((g) => g === F || g.seen || g.ko || g.gone)) {   // dernier équipier invoqué : RSA / AAH
        const fi = P.team.indexOf(F);
        if (P.rsa && P.rsa.to < 0) { P.rsa.to = fi; F.hp += P.rsa.give; F.max += P.rsa.give; L(st, `Cotisations RSA : ${cname(F.id)} est le RSAiste du groupe, il touche ${P.rsa.give} PV !`, 'fx'); }
        if (P.flambeau && !P.flambeauDone && !CB[F.id].flambeau) { P.flambeauDone = true; F.copy = P.flambeau; L(st, `Passage de flambeau : ${cname(F.id)} reçoit le talent de ${cname(P.flambeau)} (${CB[P.flambeau].talent.split(' :')[0]}) !`, 'fx'); }
        if (P.aah && P.aah.to < 0) { P.aah.to = fi; F.atkB += P.aah.give; L(st, `Allocations AAH : ${cname(F.id)} touche l'AAH (+${P.aah.give} atk) !`, 'fx'); }
      }
      const k = tp(F, 'teamHp');
      if (k) { P.team.forEach((g) => { if (g !== F && !g.ko && !g.gone) { g.hp += k; g.max += k; } }); L(st, `${CB[F.copy && !CB[F.id].teamHp ? F.copy : F.id].talent.split(' :')[0]} : ${cname(F.id)} arrive, ses équipiers gagnent ${k} PV.`, 'fx'); }
      const b = tp(F, 'baladeBuddy'), bal = P.team.find((g) => g.id === 'balade' && !g.ko && !g.gone);
      if (b && bal) { [F, bal].forEach((g) => { g.hp += b; g.max += b; }); L(st, `Coup de pouce : ${cname(F.id)} et Balade gagnent ${b} PV.`, 'fx'); }
      if (BOOST_KEYS.some((x) => tp(F, x)) && !blocked(st, side)) L(st, `${cname(F.id)} est sur le terrain : son talent de soutien est actif.`, 'fx');
    }
    if (P.guardNext && !tp(F, 'guard') && !blocked(st, side) && !(st.noBuff > 0)) { P.guardNext = false; P.guardUsed = true; F.shield = Math.max(F.shield, 1); L(st, `Tout pour mon kheyou : Raratatouilele protège ${cname(F.id)}, intouchable et immunisé pendant 1 tour.`, 'fx'); }
    if (P.nextHp && !tp(F, 'guard')) { F.hp += P.nextHp; F.max += P.nextHp; L(st, `Le MP de soutien de Raratatouilele donne +${P.nextHp} PV à ${cname(F.id)}.`, 'fx'); P.nextHp = 0; }
    if (tp(F, 'shieldOnEnter') && !blocked(st, side)) { F.shield = 1; L(st, `${cname(F.id)} se connecte à un VPN : intouchable pendant 1 tour.`, 'fx'); }
    st.ev.push({ k: 'enter', side, i });
    L(st, `${P.name} envoie ${cname(F.id)} !`);
    if (F.copy && tp(F, 'solitaire') && !F.solDone && !blocked(st, side)) {   // Solitaire copié par Celestinoux
      F.solDone = true;
      L(st, `Solitaire : ${cname(F.id)} n'apprécie pas la compagnie, ses équipiers perdent ${tp(F, 'solitaire')} PV.`, 'fx');
      P.team.forEach((g, j) => { if (j !== i && !g.ko && !g.gone) hurt(st, side, j, tp(F, 'solitaire'), 'solitaire'); });
    }
    checkEchange(st); copyFoes(st); updateOmni(st); checkFlambeau(st);
    if (tp(F, 'guard') && !blocked(st, side) && !P.guardUsed) P.guardNext = true;   // Tout pour mon kheyou : le prochain envoyé APRÈS lui (une seule fois par partie)
    if (tp(F, 'nullify')) L(st, `Bas les couilles : tant que ${cname(F.id)} est sur le terrain, les talents de ${st.P[OTHER[side]].name} ne s'appliquent plus.`, 'fx');
  }
  function checkWinner(st) {
    for (const s of ['a', 'b']) if (!st.winner && st.P[s].team.every((f) => f.ko || f.gone)) { st.winner = OTHER[s]; L(st, `${st.P[s].name} n'a plus de forumeur. ${st.P[OTHER[s]].name} gagne !`, 'win'); }
  }
  function koFighter(st, side, idx, why) {
    const P = st.P[side], F = P.team[idx];
    if (F.ko || F.gone) return;
    if (tp(F, 'revive') && !F.revived && why !== 'leave' && why !== 'nnn' && !blocked(st, side)) {   // Secondaire (Frushtuckkk)
      F.revived = true; F.hp = F.max;
      st.ev.push({ k: 'heal', side, i: idx, v: F.max });
      L(st, `« Osef il me reste un secondaire » : ${cname(F.id)} revient avec tous ses PV !`, 'fx');
      return;
    }
    if (why === 'basors') { F.gone = true; L(st, `${cname(F.id)} sort se balader et quitte le combat en remerciant son équipe.`, 'ko'); }
    else if (why === 'nnn') { F.gone = true; L(st, `${cname(F.id)} a craqué pendant le No Nut November : Isssoufle le retire du combat !`, 'ko'); }
    else if (why === 'leave') { F.gone = true; L(st, F.id === 'bresilien_deter' ? `${cname(F.id)} se fait bannir aussitôt et quitte le jeu.` : `${cname(F.id)} prend perpet et quitte le jeu.`, 'ko'); }
    else { F.ko = true; L(st, why === 'elimine' ? `${cname(F.id)} est sacrifié… ÉLIMINÉ !` : why === 'doom' ? `${cname(F.id)} n'a pas posté sur le topic « post ou cancer »… il décède.` : `${cname(F.id)} est vaincu !`, 'ko'); }
    F.hp = 0; P.koCount++;
    st.ev.push({ k: 'ko', side, i: idx });
    if (byId[F.id].rarity === 'ex' && why !== 'elimine' && why !== 'leave' && why !== 'doom') st.P[OTHER[side]].enemyExKO = true;
    if (tp(F, 'legacy') && !blocked(st, side)) {
      const dx = P.team.find((f) => isLike(f, 'dextro') && !f.ko && !f.gone);
      if (dx) { dx.atkB += 10; dx.hp += 20; dx.max = Math.max(dx.max, dx.hp); L(st, `Héritage : l'esprit d'Advent-Force encourage Dextro (+10 atk, +20 PV).`, 'fx'); }
    }
    if (P.active === idx && tp(F, 'nullify')) L(st, `${cname(F.id)} quitte le terrain : les talents de ${st.P[OTHER[side]].name} refonctionnent.`, 'fx');
    if (st.wand && st.wand.side === side && st.wand.i === idx) {   // La baguette de Scato change de propriétaire
      const O = st.P[OTHER[side]], W = O.team[O.active];
      if (W && !W.ko && !W.gone) { st.wand = { side: OTHER[side], i: O.active }; L(st, `${cname(W.id)} ramasse la baguette de Scato !`, 'fx'); } else st.wand = null;
    }
    if (P.active === idx && CB[F.id].torch) P.torch = { uses: F.uses['Pute chinoise'] || 0 };
    if (F.summon) { L(st, `${byId[F.summon.id].name} disparaît avec ${cname(F.id)}.`, 'fx'); F.summon = null; }
    if (F.summon2) { L(st, `${byId[F.summon2.id].name} disparaît avec ${cname(F.id)}.`, 'fx'); F.summon2 = null; }
    if (P.active === idx) { P.active = -1; P.lastOut = F.id; F.kheyouken = false; }
    checkWinner(st);
  }
  const NO_REDIRECT = ['self', 'kheyouken', 'blackpill', 'crash', 'cocktail', 'poison', 'sick', 'sero', 'guilt', 'mpoison', 'secret'];
  function hurt(st, side, idx, amt, why) {
    const F = st.P[side].team[idx];
    if (!F || F.ko || F.gone) return;
    if (F.summon && F.summon.hp > 0 && amt > 0 && !NO_REDIRECT.includes(why)) {   // l'invocation encaisse à la place de Thuin
      const two = F.summon2 && F.summon2.hp > 0, k2 = two && F.summon2.id.startsWith('kaido') && !F.summon.id.startsWith('kaido');   // Kaido encaisse en premier
      const S = k2 ? F.summon2 : F.summon; S.hp = Math.max(0, S.hp - amt);
      st.ev.push({ k: 'dmg', side, i: idx, v: amt, why });
      L(st, `${byId[S.id].name} encaisse le coup à la place de ${cname(F.id)} (−${amt} PV, reste ${S.hp}).`, 'fx');
      if (S.hp <= 0) { if (k2) F.summon2 = null; else { F.summon = F.summon2 || null; F.summon2 = null; } L(st, `${byId[S.id].name} est vaincu et disparaît !`, 'ko'); }
      return;
    }
    const lost = Math.min(F.hp, amt); F.lost = (F.lost || 0) + lost;   // Relâchement (1m65maisgentil)
    F.hp = Math.max(0, F.hp - amt);
    if (amt > 0 && CB[F.id].pacifist && st.atkBy && st.atkBy.side !== side && !st.inGuilt) {   // Cadeau de Peacelove
      const G = st.P[st.atkBy.side].team[st.atkBy.i];
      if (G && G.guilt && !G.ko && !G.gone) { st.inGuilt = true; L(st, `${cname(G.id)} culpabilise d'avoir blessé ${cname(F.id)} (−${G.guilt} PV).`, 'fx'); hurt(st, st.atkBy.side, st.atkBy.i, G.guilt, 'guilt'); st.inGuilt = false; }
    }
    if (amt > 0) F.hurt = true;
    st.ev.push({ k: 'dmg', side, i: idx, v: amt, why });
    if (why === 'atk' || why === 'invocation' || why === 'karma') F.lastHit = amt;   // Violence nécessaire (JV Angel)
    const bomb = tp(F, 'bomb');
    if (bomb && amt > 0 && !F.bombDone && !blocked(st, side)) {   // Djihadiste for ever : au premier dégât subi
      F.bombDone = true;
      const Y = OTHER[side], O = st.P[Y];
      L(st, `Djihadiste for ever : la ceinture de ${cname(F.id)} explose !`, 'fx');
      O.team.forEach((g, j) => { if (!g.ko && !g.gone) supHit(st, Y, j, j === O.active ? bomb.d : bomb.bench, 'bombe'); });
    }
    if (F.hp <= 0 && !F.ko) koFighter(st, side, idx);
  }
  function resolvePending(st) {
    if (st.winner) { st.pending = []; return; }
    st.pending = st.pending.filter((s) => st.P[s].active === -1);
    for (const s of [st.turn, OTHER[st.turn]]) {
      if (!s || st.P[s].active !== -1 || st.pending.includes(s)) continue;
      if (!candidates(st, s).length) { st.winner = OTHER[s]; L(st, `${st.P[s].name} n'a plus personne capable de combattre. ${st.P[OTHER[s]].name} gagne !`, 'win'); st.pending = []; return; }
      st.pending.push(s);
    }
  }
  const immune = (st, side) => { const P = st.P[side], F = P.team[P.active]; return !!F && ((tp(F, 'immuneStatus') && !blocked(st, side)) || F.shield > 0 || ghost(F)); };
  // Réactions du défenseur à chaque attaque reçue : Zenkaï (Moderna) et Revanchard (Prolissou, Prolissou Time)
  function onHit(st, X, A, D) {
    const Y = OTHER[X], PX = st.P[X];
    if (!D || D.ko || D.gone || blocked(st, Y)) return;
    if (tp(D, 'zenkai')) { D.atkB += tp(D, 'zenkai'); L(st, `Zenkaï : la douleur rend ${cname(D.id)} plus fort (+${tp(D, 'zenkai')} atk).`, 'fx'); }
    if (tp(D, 'riposte') && A && !A.ko && !A.gone) { L(st, `Revanchard : ${cname(D.id)} riposte !`, 'fx'); hurt(st, X, PX.team.indexOf(A), tp(D, 'riposte'), 'riposte'); }
  }
  function followUpHits(st, X) {
    const Y = OTHER[X], PX = st.P[X], PY = st.P[Y], f = PX.followUp, A = PX.team[PX.active];
    PX.followUp = null;
    if (!f || !A || A.ko || A.gone) return;
    for (let k = 0; k < f.n && !st.winner; k++) {
      const di = PY.active, D = PY.team[di];
      if (!D || D.ko || D.gone) { PX.followUp = { ai: f.ai, n: f.n - k }; return; }
      const d2 = calcDmg(st, X, f.ai);
      L(st, `${cname(A.id)} enchaîne sur ${cname(D.id)} : ${d2} dégâts.`, 'fx');
      st.ev.push({ k: 'atk', side: X, name: atksOf(A)[f.ai].n, id: A.id });
      D.hitsTaken = (D.hitsTaken || 0) + 1;
      hurt(st, Y, di, d2, 'atk');
      onHit(st, X, A, D);
      if (A.ko || A.gone) return;
    }
  }
  // Invocation (Kaido, Allah) : attaque juste après Thuin, avec sa propre attaque
  function summonAct(st, X, S) {
    const PX = st.P[X], A = PX.team[PX.active], Y = OTHER[X], PY = st.P[Y], D = PY.team[PY.active];
    S = S || (A && A.summon);
    if (!S || S.hp <= 0 || A.ko || A.gone || !D || D.ko || D.gone || st.winner) return;
    const def = CB[S.id], n = ++S.n;
    const atk = S.id === 'kaido_agressif' ? def.atk[S.boosted ? 1 : 0] : S.id === 'kaido_tank' ? def.atk[n % 2 ? 0 : 1] : def.atk[0];
    S.uses[atk.n] = (S.uses[atk.n] || 0) + 1;
    st.ev.push({ k: 'atk', side: X, name: atk.n, id: S.id });
    if (atk.selfAtk) { S.atkB += atk.selfAtk; S.boosted = true; L(st, `${byId[S.id].name} utilise ${atk.n} : son attaque augmente de ${atk.selfAtk}.`, 'fx'); return; }
    // l'invocation profite des bonus de Thuin (bonus d'attaque, bonus d'équipe, discours de motivation)
    let inh = 0;
    if (!(st.noBuff > 0)) { inh += Math.max(0, A.atkB) + (PX.teamAtk || 0); if (!blocked(st, X)) PX.team.forEach((f, i) => { if (i !== PX.active && !f.gone && tpOn(f, 'aura')) inh += tpOn(f, 'aura'); }); }
    let d = atk.d + S.atkB - S.debuff + inh + (atk.bonusIfTeam && aliveIn(PX, atk.bonusIfTeam.id) ? atk.bonusIfTeam.d : 0);
    d = Math.max(0, d);
    L(st, `${byId[S.id].name} attaque aussi : ${atk.n} (${d} dégâts).`, 'fx');
    const got = supHit(st, Y, PY.active, d, 'invocation');
    if (D.ko || D.gone) return;
    const imm = (tp(D, 'immuneStatus') && !blocked(st, Y)) || D.shield > 0 || ghost(D);
    if (atk.debuff) { if (imm) L(st, `${cname(D.id)} est immunisé.`, 'fx'); else { D.debuff += atk.debuff; L(st, `${cname(D.id)} perd ${atk.debuff} d'attaque.`, 'fx'); } }
    if (atk.noSupT) { if (imm) L(st, `${cname(D.id)} est immunisé.`, 'fx'); else { PY.noSupT = (PY.noSupT || 0) + atk.noSupT; L(st, `${PY.name} est piégé dans la merde : plus de Dresseur pendant ${PY.noSupT} tour${PY.noSupT > 1 ? 's' : ''}.`, 'fx'); } }
    return got;
  }
  function doAttack(st, X, ai, sac) {
    const Y = OTHER[X], PX = st.P[X], PY = st.P[Y], A = PX.team[PX.active], atk = atksOf(A)[ai], di = PY.active, D = PY.team[di];
    st.atkBy = { side: X, i: PX.active };
    if (atk.sacrifice && sac != null) { const g = PX.team[sac]; L(st, `God Hand : ${cname(g.id)} est sacrifié pour le nectar divin…`, 'fx'); koFighter(st, X, sac, 'elimine'); if (st.winner) return; }
    st.ev.push({ k: 'atk', side: X, name: atk.n, id: A.id });
    const koBefore = PY.team.filter((f) => f.ko).length;
    if (D && atk.d && !blocked(st, X) && (tp(A, 'noHurt') || []).includes(D.id)) L(st, `Simp : ${cname(A.id)} ne peut pas blesser ${cname(D.id)}.`, 'fx');
    if (atk.charge && !A.charging) { A.charging = true; L(st, `${cname(A.id)} charge son ${atk.n}…`, 'fx'); return; }
    const dmg = calcDmg(st, X, ai);
    if (dmg >= 500) PX.big500 = true;   // pour la carte « Puissance »
    A.uses[atk.n] = (A.uses[atk.n] || 0) + 1;
    if (D && !D.ko && tp(D, 'karma') && !blocked(st, Y) && (/d[ée]nigr/i.test(atk.n) || (atk.tags || []).includes('denigr'))) {   // Karma (JV Angel)
      st.noImm = true; const rdm = calcDmg(st, X, ai); st.noImm = false;   // ce que le coup aurait fait, renvoyé tel quel ; Angel ne prend rien
      L(st, `Karma : ${cname(D.id)} renvoie le dénigrement de ${cname(A.id)} (${rdm} dégâts${atk.debuff ? `, −${atk.debuff} atk` : ''} pour lui) !`, 'fx');
      if (atk.debuff) A.debuff += atk.debuff;
      hurt(st, X, PX.active, rdm, 'karma');
      return;
    }
    if ((atk.tags || []).includes('caca')) PX.cacaUses = (PX.cacaUses || 0) + (atk.hits || 1);   // Double chiasse compte pour 2 (Sechia Power)
    if ((atk.tags || []).includes('coom')) st.coomCount = (st.coomCount || 0) + 1;   // pour « Arc prophétique »
    if (atk.charge) A.charging = false;
    if (atk.mark) A.marks[atk.mark] = true;
    L(st, `${cname(A.id)} utilise ${atk.n}` + (atk.d || dmg ? ` : ${dmg} dégâts${atk.hits > 1 ? ` (×${atk.hits})` : ''}.` : '.'));
    if (atk.say) L(st, atk.say, 'fx');
    if (atk.warmup && A.uses[atk.n] <= atk.warmup) L(st, `${cname(A.id)} se plaint à la modération… pour l'instant, rien ne se passe.`, 'fx');
    if (atk.aoe) {
      const hits = PY.team.map((f, i) => (!f.ko && !f.gone ? calcDmg(st, X, ai, i) : 0));
      L(st, `Toute l'équipe de ${PY.name} est touchée : ` + PY.team.map((f, i) => (!f.ko && !f.gone ? `${cname(f.id)} −${hits[i]}` : null)).filter(Boolean).join(', ') + '.', 'fx');
      PY.team.forEach((f, i) => { if (!f.ko && !f.gone) { f.hitsTaken = (f.hitsTaken || 0) + 1; hurt(st, Y, i, hits[i], 'atk'); } });
      onHit(st, X, A, D);
    } else if ((atk.d || atk.oneShot || dmg > 0) && D) {
      D.hitsTaken = (D.hitsTaken || 0) + 1;
      if (atk.oneShot) L(st, dmg >= D.hp ? `One pipe man : ${cname(D.id)} perd son NNN d'un coup !` : `${cname(D.id)} encaisse sans tout perdre.`, 'fx');
      if (D.shield > 0 && dmg === 0 && !blocked(st, Y)) L(st, `${cname(D.id)} est intouchable ce tour-ci !`, 'fx');
      else if (CB[D.id].immuneTag && (atk.tags || []).includes(CB[D.id].immuneTag) && !blocked(st, Y)) L(st, `Anti coomer : ${cname(D.id)} ne sent rien.`, 'fx');
      hurt(st, Y, di, dmg, 'atk');
      if ((atk.tags || []).includes('sexe')) seroCatch(st, X, A, D);
      onHit(st, X, A, D);
      for (let k = 1; k < (atk.hits || 1) && !A.ko && !A.gone && !st.winner; k++) {   // Double chiasse
        if (D.ko || D.gone || PY.active !== di) { PX.followUp = { ai, n: (atk.hits || 1) - k }; L(st, `${cname(D.id)} est tombé : le coup suivant ira sur le prochain forumeur.`, 'fx'); break; }
        const d2 = calcDmg(st, X, ai);
        L(st, `${cname(A.id)} remet ça : ${d2} dégâts.`, 'fx');
        D.hitsTaken = (D.hitsTaken || 0) + 1;
        hurt(st, Y, di, d2, 'atk');
        onHit(st, X, A, D);
      }
    }
    if (atk.debuffTeam) {   // Feets éblouissants
      PY.team.forEach((f) => { if (!f.ko && !f.gone && !(tp(f, 'immuneStatus') && !blocked(st, Y)) && !(f.shield > 0) && !ghost(f)) f.debuff += atk.debuffTeam; });
      L(st, `Toute l'équipe de ${PY.name} est subjuguée : −${atk.debuffTeam} d'attaque.`, 'fx');
    }
    if (atk.gift && D && !D.ko && !D.gone) { D.guilt = (D.guilt || 0) + atk.gift; L(st, `${cname(A.id)} offre un cadeau à ${cname(D.id)} avec un mot sympa : il perdra ${D.guilt} PV à chaque fois qu'il l'attaquera.`, 'fx'); }
    if (atk.boostPool && !A.ko) { PX[atk.boostPool.k] = (PX[atk.boostPool.k] || 0) + atk.boostPool.v; L(st, `${cname(A.id)} accompagne Leloupzeur : son Vocaroo fera +${PX[atk.boostPool.k]} dégâts.`, 'fx'); }
    if (atk.freeGilbert && A.uses[atk.n] === atk.freeGilbert && D && !D.ko) {
      if (immune(st, Y)) L(st, `${cname(D.id)} est immunisé à la prison.`, 'fx');
      else { PY.prison = 1; L(st, `Vol de compte : les messages de ${cname(D.id)} arrivent chez Gilbert… ${PY.name} part en prison pour 1 tour.`, 'fx'); }
    }
    if (atk.broBoost && !A.ko) {
      const J = PX.team.find((f) => f.id === atk.broBoost && !f.ko && !f.gone), n = A.uses[atk.n], v = 10 * n;
      if (!J) L(st, `${cname(A.id)} cherche son bro JusdEauRange31… qui n'est pas là.`, 'fx');
      else if (n % 2) { J.atkB += v; L(st, `JusdEauRange le bro : ${cname(J.id)} gagne +${v} d'attaque.`, 'fx'); }
      else { J.hp += v; J.max += v; st.ev.push({ k: 'heal', side: X, i: PX.team.indexOf(J), v }); L(st, `JusdEauRange le bro : ${cname(J.id)} gagne +${v} PV.`, 'fx'); }
    }
    if (atk.benchDmg) PY.team.forEach((f, i) => { if (i !== PY.active && !f.ko && !f.gone) supHit(st, Y, i, atk.benchDmg, 'banc'); });
    if (atk.teamParty && !A.ko) {   // Qu'est-ce que je vous sert ?
      L(st, `${cname(A.id)} prépare un cocktail : l'équipe de ${PX.name} gagne ${atk.teamParty.atk} d'attaque mais perd ${atk.teamParty.hp} PV.`, 'fx');
      PX.team.forEach((f, i) => { if (!f.ko && !f.gone) { f.atkB += atk.teamParty.atk; hurt(st, X, i, atk.teamParty.hp, 'cocktail'); } });
    }
    if (atk.takeBalls && D && !FEMMES.includes(D.id) && A.noBalls !== false && !A.ko) { A.noBalls = false; L(st, `${cname(A.id)} s'approprie les couilles de ${cname(D.id)} : fini le crash boursier !`, 'fx'); }
    if (atk.ddbUp && !A.ko) { PX.ddbBonus = (PX.ddbBonus || 0) + atk.ddbUp; L(st, `Censure : les DDB et signalements de ${PX.name} font +${PX.ddbBonus} dégâts.`, 'fx'); }
    if (atk.teamCut && !A.ko) { PX.dmgCut = (PX.dmgCut || 0) + atk.teamCut; PX.dmgCutSrc = PX.active; L(st, `${cname(A.id)} apporte son soutien au forum : le reste de l'équipe de ${PX.name} subira ${PX.dmgCut} dégâts de moins par coup.`, 'fx'); }
    if (atk.sick && D && !D.ko && !D.gone) {   // « Tu mange ma merde ? »
      if ((tp(D, 'immuneStatus') && !blocked(st, Y)) || D.shield > 0 || ghost(D)) L(st, `${cname(D.id)} est immunisé.`, 'fx');
      else if (D.sick) L(st, `${cname(D.id)} a déjà une infection intestinale sévère.`, 'fx');
      else { D.sick = atk.sick; L(st, `${cname(A.id)} force ${cname(D.id)} à manger ses excréments : infection intestinale sévère (−${atk.sick} PV par tour jusqu'à sa mort).`, 'fx'); }
    }
    if (atk.buffAlly && !A.ko) {   // Esprit chevaleresque
      const al = PX.team.find((f) => f.id === atk.buffAlly.id && !f.ko && !f.gone);
      if (al) { al.atkB += atk.buffAlly.atk; L(st, `Esprit chevaleresque : ${cname(al.id)} gagne +${atk.buffAlly.atk} d'attaque.`, 'fx'); }
    }
    if (atk.heal && !A.ko) { const h0 = A.hp; A.hp = Math.min(A.max, A.hp + atk.heal); st.ev.push({ k: 'heal', side: X, i: PX.active, v: A.hp - h0 }); L(st, `${cname(A.id)} sort de sa chambre et récupère ${A.hp - h0} PV.`, 'fx'); }
    if (atk.healTeam && !A.ko) { PX.team.forEach((f, i) => { if (!f.ko && !f.gone && i !== PX.active) { f.hp += atk.healTeam; f.max = Math.max(f.max, f.hp); st.ev.push({ k: 'heal', side: X, i, v: atk.healTeam }); } }); L(st, `Les vocaroos redonnent de l'énergie : +${atk.healTeam} PV à tous ses équipiers (pas à lui).`, 'fx'); }
    if (atk.selfBuff && !A.ko) { A.atkB += atk.selfBuff.atk; A.hp += atk.selfBuff.hp; A.max = Math.max(A.max, A.hp); st.ev.push({ k: 'heal', side: X, i: PX.active, v: atk.selfBuff.hp }); L(st, `${cname(A.id)} reprend des forces (+${atk.selfBuff.atk} atk, +${atk.selfBuff.hp} PV).`, 'fx'); }
    if (atk.debuff && D && !D.ko) { if (tp(D, 'immuneStatus') || D.shield > 0 || ghost(D) || (tp(D, 'immuneFrom') || []).includes(A.id)) L(st, `${cname(D.id)} est immunisé.`, 'fx'); else { D.debuff += atk.debuff; L(st, `${cname(D.id)} est déstabilisé (−${atk.debuff} atk).`, 'fx'); } }
    if (atk.stun && D && !D.ko) { if (immune(st, Y)) L(st, `${cname(D.id)} est immunisé.`, 'fx'); else { PY.stun = Math.max(PY.stun, 1); L(st, `${PY.name} a cash sur un faux ticket : il ne peut pas attaquer au prochain tour.`, 'fx'); } }
    if (atk.recover && !A.ko) A.recovering = 2;
    if (atk.wishes && A.uses[atk.n] < atk.wishes) L(st, `${cname(A.id)} formule un vœu (${A.uses[atk.n]}/${atk.wishes})… la prophétie ne s'est pas encore réalisée.`, 'fx');
    if (atk.menOnly && D && FEMMES.includes(D.id)) L(st, `${cname(D.id)} n'a pas de couilles : l'attaque ne fait rien.`, 'fx');
    if (atk.selfMul && !A.ko) { A.mul = (A.mul || 1) * atk.selfMul; L(st, `${cname(A.id)} concentre sa folie : son attaque est multipliée par ${atk.selfMul} (×${A.mul} au total).`, 'fx'); }
    if (atk.selfAtk && !A.ko) { A.atkB += atk.selfAtk; L(st, `${cname(A.id)} médite… son attaque augmente de ${atk.selfAtk} (total +${A.atkB}).`, 'fx'); }
    if (atk.toxic && D && !D.ko && !D.gone) { if (tp(D, 'immuneStatus') || D.shield > 0 || ghost(D) || ghost(A)) L(st, `${cname(D.id)} est immunisé.`, 'fx'); else { D.debuff += atk.toxic.atk; D.poison = (D.poison || 0) + atk.toxic.hp; L(st, `${cname(D.id)} est drogué : −${atk.toxic.atk} atk, et perd ${D.poison} PV par tour.`, 'fx'); } }
    if (atk.gainHp && !A.ko) { A.hp += atk.gainHp; A.max += atk.gainHp; st.ev.push({ k: 'heal', side: X, i: PX.active, v: atk.gainHp }); L(st, `${cname(A.id)} y prend du plaisir : +${atk.gainHp} PV.`, 'fx'); }
    if (atk.nextHp && !A.ko) { const had = 0; PX.nextHp = (PX.nextHp || 0) + atk.nextHp; L(st, had ? `${cname(A.id)} renvoie un MP de soutien (toujours +${PX.nextHp} PV, ce n'est pas cumulable).` : `${cname(A.id)} envoie un MP de soutien (+${PX.nextHp} PV au prochain équipier envoyé).`, 'fx'); }
    if ((atk.tags || []).includes('coom') && !atk.secret && !A.ko && !A.gone && !tp(A, 'nnnBan') && PX.team.some((f) => f !== A && !f.ko && !f.gone && tp(f, 'nnnBan')) && !blocked(st, X)) koFighter(st, X, PX.team.indexOf(A), 'nnn');
    if ((atk.tags || []).includes('coom') && atk.secret && PX.team.some((f) => f !== A && !f.ko && !f.gone && tp(f, 'nnnBan'))) L(st, `${cname(A.id)} ne déclare rien : Isssoufle n'y voit que du feu.`, 'fx');
    if (atk.selfKo && !A.ko) { L(st, `${cname(A.id)} quitte la partie, rageux.`); hurt(st, X, PX.team.indexOf(A), A.hp, 'self'); }
    if (atk.self && !A.ko) { L(st, `${cname(A.id)} perd ${atk.self} PV.`); hurt(st, X, PX.team.indexOf(A), atk.self, 'self'); }
    if (atk.leave && !A.ko) koFighter(st, X, PX.team.indexOf(A), 'leave');
    if (atk.buffIds && !A.ko) {   // Up entre potes (Vaho)
      const pals = PX.team.filter((f) => atk.buffIds.ids.some((id) => isLike(f, id)) && !f.ko && !f.gone);
      if (!pals.length) L(st, `${cname(A.id)} up les topics de ses potes… qui ne sont pas là.`, 'fx');
      pals.forEach((f) => { f.atkB += atk.buffIds.atk; f.hp += atk.buffIds.hp; f.max += atk.buffIds.hp; st.ev.push({ k: 'heal', side: X, i: PX.team.indexOf(f), v: atk.buffIds.hp }); L(st, `Up entre potes : ${cname(f.id)} gagne +${atk.buffIds.atk} atk et +${atk.buffIds.hp} PV.`, 'fx'); });
    }
    if (atk.hpIfTeam && !A.ko && aliveIn(PX, atk.hpIfTeam.id)) { A.hp += atk.hpIfTeam.hp; A.max += atk.hpIfTeam.hp; st.ev.push({ k: 'heal', side: X, i: PX.active, v: atk.hpIfTeam.hp }); L(st, `Hardmoine est là : ${cname(A.id)} gagne +${atk.hpIfTeam.hp} PV.`, 'fx'); }
    if (atk.makeCoom && D && D.serment && !D.ko && !D.gone) { L(st, `${cname(A.id)} fait coom ${cname(D.id)}… il a rompu son Serment de NNN et en meurt !`, 'ko'); koFighter(st, Y, di, 'serment'); }
    if (A.serment && (atk.tags || []).includes('coom') && !A.ko && !A.gone) { L(st, `${cname(A.id)} a rompu son Serment de NNN… il en meurt.`, 'ko'); koFighter(st, X, PX.team.indexOf(A), 'serment'); }
    A.kills = (A.kills || 0) + PY.team.filter((f) => f.ko).length - koBefore;
    if (!A.ko && !A.gone && A.summon) summonAct(st, X, A.summon);
    if (!A.ko && !A.gone && A.summon2 && !st.winner) summonAct(st, X, A.summon2);
  }
  // Évolution : la carte garde ses PV perdus et ses bonus, mais repart avec de nouvelles attaques
  function evolve(st, X, i, to) {
    const P = st.P[X], F = P.team[i], from = F.id;
    const lost = F.max - F.hp, extra = F.max - byId[from].pv;
    F.id = to; F.max = byId[to].pv + Math.max(0, extra); F.hp = Math.max(10, F.max - lost);
    F.uses = {}; F.marks = {}; F.charging = false; F.recovering = 0; F.age = 0;
    P.evolved = true;
    st.ev.push({ k: 'evolve', side: X, i, id: to });
    const ld = CB[to].leader;
    if (ld) { P.team.forEach((g, j) => { if (j !== i && !g.ko && !g.gone) { g.hp += ld; g.max += ld; g.atkB += ld; } }); L(st, `Leader suprême : ${cname(to)} part sur le front, le reste de l'équipe gagne +${ld} PV et +${ld} d'attaque !`, 'fx'); }
  }
  function voleeHits(st, X) {
    const Y = OTHER[X], PY = st.P[Y];
    L(st, `La volée de contenus porno s'abat sur ${PY.name} : chaque coomer perd 30 PV.`, 'fx');
    PY.team.forEach((f, i) => { if (isCoomer(f)) supHit(st, Y, i, 30, 'porno'); });
  }
  function doSup(st, X, si, sj) {
    const Y = OTHER[X], PX = st.P[X], PY = st.P[Y], s = PX.sups[si];
    st.atkBy = { side: X, i: PX.active };
    const CM0 = PX.team[PX.active], lordRe = s.used && MAGIC.includes(s.id) && CM0 && tp(CM0, 'mage') === 2 && !blocked(st, X);
    const reused = s.used && !lordRe;
    s.used = true; PX.supThisTurn = true;
    if (lordRe) L(st, `Mage noir suprême : ${cname(CM0.id)} ressort « ${cname(s.id)} » de son grimoire !`, 'fx');
    if (reused) { PX.freeSupDone = true; L(st, `Seconde chance : Chatte Moustache réutilise « ${cname(s.id)} » !`, 'fx'); }
    const CM = PX.team[PX.active];
    if (!reused && CM && tp(CM, 'freeSup') && !PX.freeSupDone && !blocked(st, X) && !((SUP_SLOTS[s.id] || 1) > 1)) { PX.freeSupDone = true; s.used = false; L(st, `Chatte Moustache garde « ${cname(s.id)} » : la carte pourra resservir.`, 'fx'); }
    st.ev.push({ k: 'sup', side: X, id: s.id });
    L(st, `${PX.name} joue « ${cname(s.id)} ».`, 'sup');
    const ME0 = PX.team[PX.active], OD0 = PY.team[PY.active];
    if (MAGIC.includes(s.id) && ME0 && tp(ME0, 'mage') === 2 && !blocked(st, X)) { s.used = false; L(st, `Mage noir suprême : ${cname(ME0.id)} garde « ${cname(s.id)} » (non consommée).`, 'fx'); }
    if (s.id === 'purification_flammes') {
      L(st, `Purification par les flammes : un torrent de feu carbonise l'équipe de ${PY.name} (−20 PV chacun).`, 'fx');
      PY.team.forEach((f, i) => { if (!f.ko && !f.gone) supHit(st, Y, i, 20, 'flammes'); });
    } else if (s.id === 'atomisation_foudre') {
      const v = 50 + 10 * (PX.atomN || 0); PX.atomN = (PX.atomN || 0) + 1;
      L(st, `Atomisation par la foudre : ${cname(OD0.id)} se fait raffaler d'éclairs (${v} dégâts).`, 'fx'); supHit(st, Y, PY.active, v, 'foudre');
    } else if (s.id === 'pucellerie_salvatrice') {
      PX.regen = 10; PX.regenEx = PX.active;   // régénération : on récupère des PV perdus (jamais au-dessus du max), 10 par tour, non cumulable
      L(st, `Pucellerie salvatrice : le reste de l'équipe de ${PX.name} récupère 10 PV perdus à chaque tour.`, 'fx');
    } else if (s.id === 'degradation_poison') {
      if (OD0.mpoison) L(st, `Dégradation par le poison : ${cname(OD0.id)} est déjà empoisonné (non cumulable).`, 'fx');
      else { OD0.mpoison = 20; L(st, `Dégradation par le poison : ${cname(OD0.id)} est empoisonné (−20 PV par tour jusqu'à sa mort, sans réduction possible).`, 'fx'); }
    } else if (s.id === 'gele_couilles') {
      PY.gele = (PY.gele || 0) + 2;
      L(st, `Gèle Couilles : les biffles et le coom de ${PY.name} sont gelés pendant ${PY.gele} tours.`, 'fx');
    } else if (s.id === 'multiclonage') {
      const ns = PX.team.find((f) => isLike(f, 'nisara') && !f.ko && !f.gone);
      if (ns) { ns.extra = (ns.extra || []).concat([{ x: 'multiclonage' }]); L(st, `Multiclonage de bites : ${cname(ns.id)} apprend l'attaque « Multiclonage de bites » (80 dégâts, −30 PV à chaque utilisation) !`, 'fx'); }
    } else if (INVOC[s.id]) {
      const id = INVOC[s.id][sj || 0] || INVOC[s.id][0];
      const SN = { id, hp: byId[id].pv, max: byId[id].pv, atkB: 0, debuff: 0, uses: {}, n: 0 };
      if (ME0.summon) ME0.summon2 = SN; else ME0.summon = SN;
      L(st, `Invocation : ${byId[id].name} apparaît aux côtés de ${cname(ME0.id)} !`, 'fx');
      st.ev.push({ k: 'summon', side: X, i: PX.active, id });
    } else if (s.id === 'cum_royal') {
      ME0.extra = (ME0.extra || []).concat([{ x: 'cumroyal' }]);
      L(st, `Cum Royal : ${cname(ME0.id)} débloque son attaque royale !`, 'fx');
    } else if (s.id === 'serment_nnn') {
      const ti = sj != null && PX.team[sj] ? sj : PX.active, T0 = PX.team[ti];
      T0.serment = true; T0.atkB += 30; T0.hp += 30; T0.max += 30; st.ev.push({ k: 'heal', side: X, i: ti, v: 30 });
      L(st, `Serment de NNN : ${cname(T0.id)} jure de ne JAMAIS coom ce mois-ci (+30 atk, +30 PV). S'il coom, il meurt.`, 'fx');
    } else if (s.id === 'toujours_en_course') {
      const cs = own(st, X, 'cinossonic');
      cs.atkB += 20; cs.hp += 10; cs.max += 10; L(st, 'Toujours en course : l\'abstinence rend Cinossonic plus fort (+20 atk, +10 PV).', 'fx');
    } else if (s.id === 'dextro_world') {
      const dx = own(st, X, 'dextro');
      dx.atkB += 20; dx.hp += 20; dx.max = Math.max(dx.max, dx.hp); L(st, 'Dextro devient euphorique (+20 atk, +20 PV).', 'fx');
    } else if (s.id === 'elimine') {
      const i = PX.active, F = PX.team[i];
      if (F.id === 'balade') { PX.sacrificedBalade = true; L(st, 'Balade a été sacrifié : les cartes ex qui l\'exigent peuvent venir.', 'fx'); }
      koFighter(st, X, i, 'elimine');
    } else if (s.id === 'gilbert') {
      const DA = PY.team[PY.active];
      if (DA && PY.team.some((f) => !f.ko && !f.gone && tp(f, 'corrupt')) && !blocked(st, Y)) {
        L(st, 'Corruption : Lemmancheur a des contacts… c\'est toi qui pars en prison !', 'fx');
        if (immune(st, X)) L(st, 'Mais ton forumeur est immunisé.', 'fx'); else PX.prison = 2;
      } else if (immune(st, Y)) L(st, `${cname(DA.id)} est immunisé à la prison.`, 'fx');
      else { PY.prison = 1; L(st, `« Ça sera 2 sucres pour le café, et deux ans de taule pour toi. » ${PY.name} part en prison pour 1 tour.`, 'fx'); }
    } else if (s.id === 'la_purge') {
      for (const sd of [X, Y]) { const P = st.P[sd], F = P.team[P.active]; if (F && !F.ko && hasTag(F.id, 'coom')) { L(st, `La purge frappe ${cname(F.id)} (−50 PV).`, 'fx'); hurt(st, sd, P.active, 50, 'purge'); } }
    } else if (s.id === 'glissade') {
      PX.extraAtk = 1; L(st, 'Balade donne son avis… le terrain devient glissant : Balade pourra attaquer 2 fois ce tour !', 'fx');
    } else if (s.id === 'souillure_broxo') {
      const i = PY.active, B = PY.team[i];
      if (tp(B, 'immuneStatus')) L(st, 'Broxo est immunisé.', 'fx');
      else { B.debuff += 30; L(st, 'Dextro s\'installe sur Broxo… Broxo tombe en dépression (−30 atk, −10 PV).', 'fx'); hurt(st, Y, i, 10, 'souillure'); }
    } else if (s.id === 'tombe_moderna') {
      evolve(st, X, PX.team.findIndex((f) => f.id === 'dextro' && !f.ko && !f.gone), 'dark_dextro_ex');
      L(st, 'Rongé par les ténèbres devant la tombe de Moderna, Dextro évolue en Dark Dextro ex !', 'fx');
    } else if (s.id === 'survivant_enfer') {
      evolve(st, X, PX.active, 'lunske_survivant');
      L(st, '90 jours à lutter contre ses propres démons… Libéré de sa dépendance, Lunske évolue en Lunske le survivant ex !', 'fx');
    } else if (s.id === 'arc_prophetique') {
      evolve(st, X, PX.active, 'prolissou_time');
      L(st, `« Le jour où 3 cooms auront lieu dans une seule bataille… » La prophétie se réalise : Prolissou évolue en Prolissou Time ex !`, 'fx');
    } else if (s.id === 'agression_sexuelle') {
      const i = PY.active, B = PY.team[i], DX = PX.team[PX.active];
      if (B.id === 'slavic_doomix') L(st, 'Dextro s\'approche de Slavic_Doomix… qui ne se laisse pas faire. Aucun effet.', 'fx');
      else {
        L(st, `« Mais c'était pour jouer ! » Dextro saute sur ${cname(B.id)} et le tripote.`, 'fx');
        if ((tp(B, 'immuneStatus') && !blocked(st, Y)) || B.shield > 0) L(st, `${cname(B.id)} est immunisé au traumatisme.`, 'fx');
        else { B.debuff += 20; L(st, `${cname(B.id)} est traumatisé (−20 atk).`, 'fx'); }
        supHit(st, Y, i, B.id === 'broxo' ? 40 : 20, 'agression');
        seroCatch(st, X, DX, B);
      }
    } else if (s.id === 'discours_motivation') {
      PX.teamAtk = (PX.teamAtk || 0) + 30;
      L(st, '« Nous avons tous un idéal commun : annihiler le coom de notre vie ! » Isssoufle motive ses camarades : +30 d\'attaque à toute l\'équipe.', 'fx');
    } else if (s.id === 'pompes_funebres') {
      const i = PY.active, B = PY.team[i];
      L(st, `Cadavre Rôti a été abattu… attendez ?! Le cadavre de Cadavre se relève et fait une pompe funèbre à ${cname(B.id)}.`, 'fx');
      supHit(st, Y, i, 60, 'pompes');
    } else if (s.id === 'gladosed' && PY.team[PY.active] && tp(PY.team[PY.active], 'ddbProof') && !blocked(st, Y)) {
      L(st, `Oldfag : ${cname(PY.team[PY.active].id)} esquive la DDB, le ban ne passe pas.`, 'fx');
    } else if (s.id === 'gladosed') {
      PY.ban = 1;
      L(st, `« Salut ça les clefs, comment ça se passe ? » DDB pour apologie du terrorisme… et elle est passée. ${PY.name} est banni 1 tour : il ne peut RIEN jouer.`, 'fx');
    } else if (s.id === 'video_feets') {
      L(st, 'La vidéo de feets de trop… Dextro et Moderna craquent au NNN.', 'fx');
      PY.team.forEach((f, i) => { if (!f.ko && !f.gone && (isLike(f, 'dextro') || f.id === 'moderna')) supHit(st, Y, i, 50, 'feets'); });
    } else if (s.id === 'volee_porno') {
      L(st, `Une volée de contenus porno part vers ${PY.name}…`, 'fx');
      if (PY.sups.some((x) => x.id === 'anti_coom' && !x.used)) { st.react = { side: Y, from: X, kind: 'volee' }; L(st, `${PY.name} peut contrer avec « Anti-Coom » !`, 'fx'); }
      else voleeHits(st, X);
    } else if (s.id === 'sake') {
      const F = PX.team[PX.active], v = F.id === 'ent_la_paz_ex' ? 50 : 40;
      F.hp += v; F.max += v; st.ev.push({ k: 'heal', side: X, i: PX.active, v });
      L(st, `${cname(F.id)} fait une pause pour boire un verre de sake avec Rika : +${v} PV.`, 'fx');
    } else if (s.id === 'legion_honneur') {
      evolve(st, X, PX.team.findIndex((f) => f.id === 'advent_force' && !f.ko && !f.gone), 'advent_chad');
      L(st, '3 tours et aucune perte… bravo champion ! Advent-Force reçoit la Légion d\'honneur et évolue en Advent-Chad ex !', 'fx');
    } else if (s.id === 'abondance_ddb') {
      const i = PY.active, B = PY.team[i];
      if (B && !B.ko && !B.gone) {
        if (tp(B, 'ddbProof') && !blocked(st, Y)) L(st, `Oldfag : ${cname(B.id)} esquive les signalements.`, 'fx');
        else { L(st, `Chatte Moustache se crée des comptes à la chaîne et signale le chef de ${PY.name}.`, 'fx'); supHit(st, Y, i, 50 + (PX.ddbBonus || 0), 'ddb'); }
      }
    } else if (s.id === 'elu') {
      evolve(st, X, PX.active, 'cinossonic_prime');
      L(st, 'La mère émeraude désigne Cinossonic comme l\'élu… il évolue en Cinossonic Prime ex !', 'fx');
    } else if (s.id === 'appel_dragon') {
      L(st, 'Korochiku se fap à la vitesse de la lumière… un dragon doré jaillit !', 'fx');
      PY.team.forEach((f, i) => {
        if (f.ko || f.gone) return;
        let d = i === PY.active ? 80 : 10;
        if (f.shield > 0 && !blocked(st, Y)) d = 0;
        if (tp(f, 'cap') && !blocked(st, Y)) d = Math.min(d, tp(f, 'cap'));
        hurt(st, Y, i, d, 'dragon');
      });
    } else if (s.id === 'sainte_chastete') {
      const dk = own(st, X, 'domesklufoc7');
      dk.atkB += 10; dk.hp += 30; dk.max += 30; L(st, 'La sainte chasteté : un esprit chevaleresque parcourt DomeskLufoc7 (+10 atk, +30 PV).', 'fx');
    } else if (s.id === 'anti_coom') {
      PY.noCoom = 2; L(st, `« Interdiction formelle de edge ! » Les attaques « coom » de ${PY.name} sont bloquées pendant 2 tours.`, 'fx');
    } else if (s.id === 'coomcktail') {
      PX.learned.coomcktail = true;
      L(st, 'Di-Caprisun se branle et jute dans un verre, puis y ajoute du poison… il apprend l\'attaque « Coomcktail empoisonné » !', 'fx');
    } else if (s.id === 'caprice_dieux') {
      const dc = own(st, X, 'dicaprisun'), i = PX.team.indexOf(dc);
      dc.hp += 50; dc.max += 50; st.ev.push({ k: 'heal', side: X, i, v: 50 });
      L(st, `${cname(dc.id)} se pose avec un caprice des dieux et une 7/10 au bord de la mer : +50 PV.`, 'fx');
    } else if (s.id === 'champi_magique') {
      PX.team.forEach((f, i) => { if (!f.ko && !f.gone) { f.hp += 20; f.max += 20; st.ev.push({ k: 'heal', side: X, i, v: 20 }); } });
      L(st, `Le champignon magique fait effet : toute l'équipe de ${PX.name} gagne 20 PV (et quelques centimètres).`, 'fx');
      const vi = PX.team.findIndex((f) => f.id === 'vingt_cm' && !f.ko && !f.gone);
      if (vi >= 0 && !PX.evolved && PX.evo.includes('trente_cm')) { evolve(st, X, vi, 'trente_cm'); L(st, '+2cm, +2cm, +2cm… 20cm o repos évolue en 30cm o repos ex !', 'fx'); }
    } else if (s.id === 'kheyouken') {
      const F = PX.team[PX.active]; F.kheyouken = true;
      L(st, `« KHEYOUKEN ! RAAAAARGHHH !! » ${cname(F.id)} passe en mode rut de l'extrême : attaque doublée, mais −50 PV à chaque tour.`, 'fx');
    } else if (s.id === 'baguette_scato') {
      st.wand = { side: X, i: PX.active };
      L(st, `${cname(PX.team[PX.active].id)} brandit la baguette de Scato : ses attaques « caca » font +40 !`, 'fx');
    } else if (s.id === 'ghostfag') {
      const F = PX.team[PX.active]; F.ghost = st.noBuff > 0 ? 0 : 1;
      L(st, `${PX.name} se déconnecte : ${cname(F.id)} devient un ghostfag, insensible à tout pendant 1 tour… mais il ne peut plus faire de dégâts.`, 'fx');
    } else if (s.id === 'saint_split') {
      PX.split = 1;
      L(st, 'La 5000e page est remplie, le Split a eu lieu ! Pendant 1 tour, tous les dégâts ennemis sont divisés par 2.', 'fx');
    } else if (s.id === 'socialisme') {
      PX.socialisme = true;
      L(st, 'Mélenchon est passé aux présidentielles : les allocations augmentent !', 'fx');
      if (PX.rsa) {
        PX.team.forEach((g) => { if (!CB[g.id].rsa && !g.ko && !g.gone) g.hp = Math.max(1, g.hp - 10); });
        PX.rsa.take = 30; PX.rsa.give = 120;
        const R0 = PX.team[PX.rsa.to]; if (R0 && !R0.ko && !R0.gone) { R0.hp += 40; R0.max += 40; }
        L(st, 'Le RSA prélève désormais 30 PV (−10 de plus) pour en donner 120.', 'fx');
      }
      if (PX.aah) {
        PX.team.forEach((g) => { if (!g.ko && !g.gone) g.atkB -= 10; });
        PX.aah.take = 20; PX.aah.give = 80;
        const R1 = PX.team[PX.aah.to]; if (R1 && !R1.ko && !R1.gone) R1.atkB += 40;
        L(st, 'L\'AAH prélève désormais 20 d\'attaque (−10 de plus) pour en donner 80.', 'fx');
      }
    } else if (s.id === 'tour_coom') {
      PX.tower = st.turnNo; PX.towerJ = sj != null ? sj : PX.team.findIndex((f, i) => i !== PX.active && isCoomer(f));
      L(st, `La tour de coom est en place : ${cname(PX.team[PX.towerJ].id)} peut utiliser ses attaques « coom » depuis le banc ce tour-ci.`, 'fx');
    } else if (s.id === 'err410') {
      PY.e410 = 1;
      L(st, `Erreur 410 : pas de chance, le topic de ${PY.name} a sauté. Ses coups de plus de 100 dégâts sont annulés pendant son prochain tour.`, 'fx');
    } else if (s.id === 'blackpill') {
      const dm = own(st, X, 'slavic_doomix'); dm.atkB += 40; dm.blackpill = (dm.blackpill || 0) + 10;
      L(st, `Le topic fake BG Tinder de trop… ${cname(dm.id)} avale la blackpill : +40 d'attaque, mais −10 PV à chaque tour.`, 'fx');
    } else if (s.id === 'golden_dextro') {
      const F = PX.team[PX.active]; F.golden = 'golden_dextro'; F.extra = (F.extra || []).concat([{ x: 'golden' }]);
      L(st, `La carte Golden se pose sur ${cname(F.id)} : il apprend « Golden shower » !`, 'fx');
    } else if (s.id === 'momoshicoom') {
      PX.team[PX.active].momo = true;
      L(st, `Deux clefs ennemis abattus… Momoshicoom, le Dieu des coomers, est invoqué et bénit ${cname(PX.team[PX.active].id)} (+10 PV et +10 atk à chaque tour sur le terrain) !`, 'fx');
    } else if (s.id === 'la_boucle') {
      const t = aliveIn(PX, 'temp_422542') ? 30 : 20, B = PY.team[PY.active];
      L(st, `« Hypergamie », « blackpill », « moins de 1m85 = nabot »… ${cname(B.id)} encaisse une décennie de boucle (−${t} atk, −${t} PV).`, 'fx');
      if (!((tp(B, 'immuneStatus') && !blocked(st, Y)) || ghost(B) || B.shield > 0)) B.debuff += t;
      supHit(st, Y, PY.active, t, 'boucle');
    } else if (s.id === 'journee_smokey') {
      L(st, 'Smokey n\'a pas appliqué le « bah sors stp ? » et rumine en boucle chez lui (−50 PV).', 'fx');
      for (const z of [Y, X]) st.P[z].team.forEach((f, i) => { if (f.id === 'smokey' && !f.ko && !f.gone) { if (z === Y) supHit(st, Y, i, 50, 'smokey'); else hurt(st, X, i, 50, 'smokey'); } });
    } else if (s.id === 'ba_sors') {
      L(st, 'Smokey sort de chez lui, croise Doomer en chemin… ils discutent, rigolent, et laissent tomber le combat.', 'fx');
      for (const z of [X, Y]) st.P[z].team.forEach((f, i) => { if ((f.id === 'smokey' || f.id === 'slavic_doomix') && !f.ko && !f.gone) koFighter(st, z, i, 'basors'); });
    } else if (s.id === 'omnipotence') {
      st.omni = 2; updateOmni(st);
      L(st, 'L\'ordre du monde est bouleversé : pendant 2 tours, les forumeurs sur le terrain échangent leurs talents et leurs attaques !', 'fx');
    } else if (s.id === 'promenade_tokyo') {
      const A0 = PX.team[PX.active], keep = A0 && (A0.id === 'balade' || A0.id === 'rigodrolax') ? PX.active : PX.team.findIndex((f) => f.id === 'balade' && !f.ko && !f.gone);
      const other = PX.team.findIndex((f, i) => i !== keep && (f.id === 'balade' || f.id === 'rigodrolax') && !f.ko && !f.gone);
      const B0 = PX.team[keep], O0 = PX.team[other];
      const lost = (B0.max - B0.hp) + (O0.max - O0.hp), extra = Math.max(0, B0.max - byId[B0.id].pv) + Math.max(0, O0.max - byId[O0.id].pv);
      const atkB = B0.atkB + O0.atkB, debuff = B0.debuff + O0.debuff;
      evolve(st, X, keep, 'baladrolax_ex');
      B0.max = byId.baladrolax_ex.pv + extra; B0.hp = Math.max(10, B0.max - lost); B0.atkB = atkB; B0.debuff = debuff;
      O0.gone = true; O0.hp = 0;
      L(st, 'Après une soirée à coder le TCG NNN, Balade et Rigodrolax se baladent sous la pluie à Tokyo… et fusionnent en Baladrolax ex !', 'fx');
    } else if (s.id === 'oqtf') {
      const i = PY.active, B = PY.team[i];
      if ((tp(B, 'immuneStatus') && !blocked(st, Y)) || ghost(B)) L(st, `${cname(B.id)} est immunisé : impossible de l'expulser.`, 'fx');
      else {
        B.oqtf = true; PY.active = -1; PY.lastOut = B.id; B.kheyouken = false;
        if (CB[B.id].torch) PY.torch = { uses: B.uses['Pute chinoise'] || 0 };
        L(st, `OQTF : la France en a ras le bol, ${cname(B.id)} est expulsé ! ${PY.name} doit envoyer quelqu'un d'autre (il ne reviendra qu'en dernier).`, 'fx');
      }
    } else if (s.id === 'sequestration') {
      const B = PY.team[PY.active];
      if (B && ((tp(B, 'immuneStatus') && !blocked(st, Y)) || ghost(B))) L(st, `${cname(B.id)} est immunisé.`, 'fx');
      else { PY.noSwitch = 2; L(st, `« Chhhhh… pas bouger. » ${B ? cname(B.id) : 'Le clef d\'en face'} est séquestré dans une cave : il ne peut pas être changé pendant 2 tours.`, 'fx'); }
    } else if (s.id === 'god_hand' || s.id === 'rasencoom') {
      const F = PX.team[PX.active], k = s.id === 'god_hand' ? 'godhand' : 'rasencoom';
      F.extra = (F.extra || []).concat([{ x: k }]);
      L(st, s.id === 'god_hand' ? `À mi-chemin entre le divin et la chute… ${cname(F.id)} débloque l'attaque « God Hand » !` : `Après un travail acharné aux côtés de Coom Sensei, ${cname(F.id)} apprend le Rasencoom !`, 'fx');
    } else if (s.id === 'invocation_milfs') {
      const B = PY.team[PY.active];
      if ((tp(B, 'immuneStatus') && !blocked(st, Y)) || ghost(B) || B.shield > 0) L(st, `${cname(B.id)} reste de marbre.`, 'fx');
      else { B.debuff += 30; PY.noSupAll = true; L(st, `Pc Gamer invoque un harem de milfs… ${cname(B.id)} devient complètement locco : −30 d'attaque, et ${PY.name} ne pourra plus jouer de carte Dresseur de la partie.`, 'fx'); }
    } else if (s.id === 'avalanche_ddb') {
      const paci = PX.team[PX.active] && tp(PX.team[PX.active], 'pacifist') && !blocked(st, X);
      if (paci) L(st, 'Pacifiste : aucun dégât.', 'fx');
      else PY.team.forEach((f, i) => { if (!f.ko && !f.gone && !(tp(f, 'ddbProof') && !blocked(st, Y)) && !ghost(f)) hurt(st, Y, i, 10, 'ddb'); });
      L(st, `Avalanche de DDB : chaque forumeur de ${PY.name} perd 10 PV.`, 'fx');
    }
  }
  // Fin d'un tour complet (les deux camps ont joué) : SIDA, compte à rebours de One pipe man
  function roundEnd(st) {
    st.round = (st.round || 0) + 1;
    if (st.noBuff > 0 && !--st.noBuff) { freezeAll(st, false); L(st, 'Les bonus refonctionnent.', 'fx'); }
    if (st.omni > 0 && !--st.omni) { L(st, 'L\'ordre du monde est rétabli.', 'fx'); updateOmni(st); }
    for (const s of ['a', 'b']) {
      const P = st.P[s], F = P.team[P.active], O = st.P[OTHER[s]], D = O.team[O.active];
      const ak = F && Object.keys(CB).find((k) => CB[k].autoEvo && CB[k].evo === F.id);
      if (ak && !F.ko && !F.gone && (F.rounds || 0) + 1 >= CB[ak].autoEvo) {
        evolve(st, s, P.active, ak); F.rounds = -1;
        L(st, `…${CB[ak].talent.split(' :')[0]}. ${cname(EVOS[ak].base)} évolue en ${cname(ak)} !`, 'fx');
      } else if (F && !F.ko && !F.gone && CB[F.id].killer && (F.rounds || 0) >= 0 && D && !D.ko && !D.gone && !blocked(st, s) && !st.winner) {
        if (D.shield > 0 || ghost(D)) L(st, `${cname(F.id)} vise ${cname(D.id)}… qui lui échappe ce tour-ci.`, 'fx');
        else { L(st, `${CB[F.id].talent.split(' :')[0]} : ${cname(F.id)} met ${cname(D.id)} K-O !`, 'fx'); hurt(st, OTHER[s], O.active, D.hp, 'secret'); }
      }
    }
    if (st.winner) return;
    for (const s of [st.first, OTHER[st.first]]) {
      const P = st.P[s], F = P.team[P.active];
      if (!F || F.ko || F.gone || st.winner) continue;
      F.rounds = (F.rounds || 0) + 1;
      const O2 = st.P[OTHER[s]], D2 = O2.team[O2.active];
      if (!blocked(st, s)) {
        F.insp = F.insp || [];
        const ik = O2.active, iok = F.insp.includes(ik) || F.insp.length < 2;
        if (tp(F, 'inspect') && iok && D2 && !D2.ko && !D2.gone && !(D2.shield > 0) && !ghost(D2)) {   // Inspection (Anorectal) : 2 premiers adversaires
          if (!F.insp.includes(ik)) F.insp.push(ik);
          if (tp(D2, 'immuneStatus') && !blocked(st, OTHER[s])) L(st, `${cname(D2.id)} échappe à l'inspection.`, 'fx');
          else { D2.debuff += tp(F, 'inspect'); L(st, `Inspection : ${cname(F.id)} inspecte ${cname(D2.id)}… traumatisé, il perd ${tp(F, 'inspect')} d'attaque à vie.`, 'fx'); seroCatch(st, s, F, D2); }
        }
        if (tp(F, 'growAtk')) { F.atkB += tp(F, 'growAtk'); L(st, `${cname(F.id)} se renforce (+${tp(F, 'growAtk')} atk).`, 'fx'); }
        if (tp(F, 'gainRound')) { const v = tp(F, 'gainRound'); F.hp += v; F.max += v; st.ev.push({ k: 'heal', side: s, i: P.active, v }); L(st, `${cname(F.id)} récupère (+${v} PV).`, 'fx'); }
        if (tp(F, 'noBalls') && F.noBalls !== false && !st.winner) { L(st, `Crash boursier : ${cname(F.id)} souffre sans ses couilles (−${tp(F, 'noBalls')} PV).`, 'fx'); hurt(st, s, P.active, tp(F, 'noBalls'), 'crash'); if (F.ko || st.winner) continue; }
      }
      if (F.kheyouken && !st.winner) { L(st, `Kheyouken : ${cname(F.id)} brûle son corps (−50 PV).`, 'fx'); hurt(st, s, P.active, 50, 'kheyouken'); if (F.ko || st.winner) continue; }
      if (F.blackpill && !st.winner) { L(st, `Blackpill : la haine consume ${cname(F.id)} (−${F.blackpill} PV).`, 'fx'); hurt(st, s, P.active, F.blackpill, 'blackpill'); if (F.ko || st.winner) continue; }
      if (F.sero && !F.shield && !blocked(st, s) && !(tp(F, 'immuneStatus')) && !tp(F, 'seroImmune')) {
        const v = SERO_DMG * (tp(F, 'crasseux') || 1);
        L(st, `SIDA : ${cname(F.id)} perd ${v} PV.`, 'fx'); hurt(st, s, P.active, v, 'sero');
      }
    }
  }
  function endTurn(st, X) {
    const Y = OTHER[X], PX = st.P[X], A = PX.team[PX.active];
    st.atkBy = null;
    PX.team.forEach((f, i) => {   // Toxico : le poison ronge à chaque tour de son équipe (Crasseux : ×2)
      if (i === PX.active && f.poison > 0 && !f.ko && !f.gone && !st.winner) { if (f.shield > 0) return; const v = f.poison * (tp(f, 'crasseux') || 1); L(st, `Toxico : ${cname(f.id)} perd ${v} PV.`, 'fx'); hurt(st, X, i, v, 'poison'); }
    });
    PX.team.forEach((f, i) => {   // Malade (Charlotte Chiasse) : jusqu'à sa mort
      if (i === PX.active && f.sick > 0 && !f.ko && !f.gone && !st.winner) { if (f.shield > 0) return; L(st, `${cname(f.id)} est malade : il perd ${f.sick} PV.`, 'fx'); hurt(st, X, i, f.sick, 'sick'); }
    });
    PX.team.forEach((f, i) => {   // Dégradation par le poison : ni réduction ni plafond
      if (i === PX.active && f.mpoison > 0 && !f.ko && !f.gone && !st.winner) { L(st, `Poison du mage noir : ${cname(f.id)} perd ${f.mpoison} PV.`, 'fx'); hurt(st, X, i, f.mpoison, 'mpoison'); }
    });
    if (PX.regen > 0 && !st.winner) {   // Pucellerie salvatrice : le reste de l'équipe
      const healed = [];
      PX.team.forEach((f, i) => { if (i === PX.regenEx || f.ko || f.gone || f.hp >= f.max) return; const h0 = f.hp; f.hp = Math.min(f.max, f.hp + PX.regen); healed.push(cname(f.id)); st.ev.push({ k: 'heal', side: X, i, v: f.hp - h0 }); });
      if (healed.length) L(st, `Pucellerie salvatrice : ${healed.join(', ')} régénère${healed.length > 1 ? 'nt' : ''} jusqu'à ${PX.regen} PV.`, 'fx');
    }
    PX.team.forEach((f) => { if (!f.ko && !f.gone && CB[f.id].atk.some((a) => a.grow)) f.age = (f.age || 0) + 1; });   // Plus jamais (Lunske le survivant)
    if (st.winner) return;
    if (A && !A.ko && !A.gone && tp(A, 'regen') && !blocked(st, X) && A.hp < A.max) {   // Thérapie de 8/10
      const h0 = A.hp; A.hp = Math.min(A.max, A.hp + tp(A, 'regen'));
      st.ev.push({ k: 'heal', side: X, i: PX.active, v: A.hp - h0 });
      L(st, `Thérapie de 8/10 : ${cname(A.id)} regagne ${A.hp - h0} PV.`, 'fx');
    }
    if (A && !A.ko && !A.gone && tp(A, 'dot') && !blocked(st, X)) {   // Fiorino's destructor
      const PY = st.P[Y], D = PY.team[PY.active];
      if (D && !D.ko && !D.gone) {
        let d = tp(A, 'dot');
        if (D.shield > 0) d = 0;
        if (!antiOf(st, X)) { if (tp(D, 'cap')) d = Math.min(d, tp(D, 'cap')); d -= teamCut(st, Y, D); }   // (Dark Dextro n'est pas Doomix : les talents adverses jouent)
        d = Math.max(0, d);
        L(st, `Fiorino's destructor : ${cname(A.id)} inflige ${d} dégâts à ${cname(D.id)}.`, 'fx');
        hurt(st, Y, PY.active, d, 'dot');
        seroCatch(st, X, A, D);   // c'est une pénétration
        if (st.winner) return;
      }
    }
    if (A && !A.ko && !A.gone) {
      A.onField++;
      if (A.recovering > 0) A.recovering--;
      if (tp(A, 'doom') && A.onField >= tp(A, 'doom') && !blocked(st, X)) koFighter(st, X, PX.active, 'doom');
    }
    if (PX.prison > 0) PX.prison--;
    if (PX.ban > 0) PX.ban--;
    if (PX.noSwitch > 0) PX.noSwitch--;
    if (PX.noCoom > 0) PX.noCoom--;
    if (A && !A.ko && !A.gone) A.hpMark = A.hp;   // Versement d'allocs : PV au début du tour adverse
    { const PY1 = st.P[Y], W = PY1.team[PY1.active]; if (W && W.warmT > 0) W.warmT--; }   // Échauffement : fini après le 1er tour adverse subi
    { const PY2 = st.P[Y], NA = PY2.team[PY2.active];
      if (NA && !NA.ko && !NA.gone && tp(NA, 'allocs') && !blocked(st, Y) && NA.hpMark != null && NA.hpMark > NA.hp) {
        const v = Math.floor((NA.hpMark - NA.hp) / 2); NA.hp = Math.min(NA.max, NA.hp + v); NA.hpMark = null;
        if (v > 0) { st.ev.push({ k: 'heal', side: Y, i: PY2.active, v }); L(st, `Versement d'allocs : ${cname(NA.id)} touche son chômage et regagne ${v} PV.`, 'fx'); }
      } }
    if (PX.gele > 0) PX.gele--;
    if (PX.noSupT > 0) PX.noSupT--;
    if (PX.stun > 0) PX.stun--;
    st.P[Y].team.forEach((f) => { if (f.shield > 0) f.shield--; if (f.ghost > 0) f.ghost--; });
    if (st.P[Y].split > 0) st.P[Y].split--;   // Le Saint Split dure jusqu'à la fin du tour adverse
    if (PX.e410 > 0) PX.e410--;               // 410 : seulement le prochain tour de la cible
    if (st.winner) return;
    st.turn = Y; st.turnNo++; st.P[Y].supThisTurn = false; st.P[Y].switched = false; st.P[Y].towerUsed = false;
    { const NA = st.P[Y].team[st.P[Y].active]; if (NA && NA.momo && !NA.ko && !NA.gone) { NA.atkB += 10; NA.hp += 10; NA.max += 10; st.ev.push({ k: 'heal', side: Y, i: st.P[Y].active, v: 10 }); L(st, `Bénédiction de Momoshicoom : ${cname(NA.id)} gagne +10 PV et +10 atk.`, 'fx'); } }
    if (Y === st.first) { roundEnd(st); if (st.winner) return; }   // les deux joueurs ont joué : fin du tour complet
    if (st.turnNo > MAX_TURNS) {   // anti-blocage : au-delà de 80 tours, le plus de PV restants gagne
      const pct = (P) => P.team.reduce((a, f) => a + (f.ko || f.gone ? 0 : f.hp / f.max), 0);
      const pa = pct(st.P.a), pb = pct(st.P.b);
      st.winner = pa > pb ? 'a' : pb > pa ? 'b' : (st.seed % 2 ? 'b' : 'a');
      L(st, `Le duel s'éternise (${MAX_TURNS} tours) : ${st.P[st.winner].name} gagne avec le plus de PV restants.`, 'win');
      return;
    }
    st.ev.push({ k: 'turn', side: Y });
  }
  function sameMove(a, b) { return a.t === b.t && (a.i === undefined || a.i === b.i) && (a.j === undefined || a.j === b.j); }
  // Applique un coup et renvoie le nouvel état (ne modifie pas l'ancien). Coup illégal → null.
  function applyMove(st0, side, mv) {
    if (!legal(st0, side).some((m) => sameMove(m, mv))) return null;
    const st = dclone(st0); st.ev = [];
    const P = st.P[side];
    if (mv.t === 'ff') { st.winner = OTHER[side]; L(st, `${P.name} abandonne. ${st.P[OTHER[side]].name} gagne !`, 'win'); return st; }
    if (mv.t === 'lead') {
      P.lead = mv.i;
      if (st.P.a.lead !== null && st.P.b.lead !== null) {
        enter(st, 'a', st.P.a.lead); enter(st, 'b', st.P.b.lead);
        const na = !!tp(st.P.a.team[st.P.a.lead], 'first') && !blocked(st, 'a'), nb = !!tp(st.P.b.team[st.P.b.lead], 'first') && !blocked(st, 'b');
        st.turn = na && !nb ? 'a' : nb && !na ? 'b' : (st.seed % 2 ? 'a' : 'b');
        if (na !== nb) L(st, 'Ghostfag : Nisara attaque toujours en premier.', 'fx');
        st.phase = 'play'; st.turnNo = 1; st.first = st.turn;
        L(st, `${st.P[st.turn].name} commence.`, 'turn');
        st.ev.push({ k: 'turn', side: st.turn });
      }
      return st;
    }
    if (mv.t === 'next') {
      enter(st, side, mv.i); st.pending.shift();
      if (st.P[side].followUp) st.P[side].followUp = null;
      const OS = OTHER[side], OF = st.P[OS].team[st.P[OS].active];
      if (tp(P.team[mv.i], 'first') && st.turn !== side && !blocked(st, side)) {   // Ghostfag : Nisara attaque TOUJOURS avant son adversaire
        st.turn = side; P.supThisTurn = false; P.switched = false; P.towerUsed = false; L(st, 'Ghostfag : Nisara surgit de l\'ombre et attaque avant son adversaire !', 'fx'); st.ev.push({ k: 'turn', side });
      } else if (OF && !OF.ko && !OF.gone && tp(OF, 'first') && st.turn === side && !blocked(st, OS) && !st.pending.length) {   // … même face à un nouvel adversaire
        const O = st.P[OS]; st.turn = OS; O.supThisTurn = false; O.switched = false; O.towerUsed = false;
        L(st, `Ghostfag : face à ${cname(P.team[mv.i].id)}, ${cname(OF.id)} frappe encore en premier !`, 'fx'); st.ev.push({ k: 'turn', side: OS });
      }
      resolvePending(st);
      const T = st.turn, PT = st.P[T];
      if (!st.winner && PT && PT.followUp && !st.pending.length && T !== side) {   // Double chiasse : le coup restant part sur le nouveau forumeur
        followUpHits(st, T);
        if (!st.winner && !PT.followUp) endTurn(st, T);
        resolvePending(st);
      }
      return st;
    }
    if (mv.t === 'tower') {
      P.towerUsed = true;
      L(st, `🗼 Depuis la tour de coom, ${cname(P.team[mv.j].id)} attaque en parallèle !`, 'fx');
      asAttacker(st, side, mv.j, () => doAttack(st, side, mv.i));
      if (P.followUp) P.followUp = null;
      if (P.atkDone === st.turnNo && !st.winner) { P.atkDone = 0; resolvePending(st); if (!st.winner && st.turn === side) endTurn(st, side); }
      resolvePending(st); return st;
    }
    if (mv.t === 'react' || mv.t === 'noreact') {
      const R0 = st.react; st.react = null;
      if (mv.t === 'react') {
        const k = P.sups.findIndex((x) => x.id === 'anti_coom' && !x.used); P.sups[k].used = true;
        st.ev.push({ k: 'sup', side, id: 'anti_coom' });
        L(st, `${P.name} contre avec « Anti-Coom » ! « Interdiction formelle de edge ! » La volée est bloquée et les attaques « coom » de ${st.P[R0.from].name} sont bloquées 2 tours.`, 'fx');
        st.P[R0.from].noCoom = 2;
      } else voleeHits(st, R0.from);
      resolvePending(st); return st;
    }
    if (mv.t === 'sup') { doSup(st, side, mv.i, mv.j); resolvePending(st); return st; }
    if (mv.t === 'switch') {
      const old = P.team[P.active];
      P.switched = true; P.extraAtk = 0;
      L(st, `${P.name} rappelle ${cname(old.id)} sur le banc.`);
      if (tp(old, 'nullify')) L(st, `${cname(old.id)} quitte le terrain : les talents de ${st.P[OTHER[side]].name} refonctionnent.`, 'fx');
      if (old.summon) { L(st, `${byId[old.summon.id].name} disparaît (Thuin quitte le terrain).`, 'fx'); old.summon = null; }
      if (old.summon2) { L(st, `${byId[old.summon2.id].name} disparaît (Thuin quitte le terrain).`, 'fx'); old.summon2 = null; }
      old.charging = false; P.lastOut = old.id; if (CB[old.id].torch && !P.torch) P.torch = { uses: old.uses['Pute chinoise'] || 0 }; if (old.kheyouken) { old.kheyouken = false; L(st, `${cname(old.id)} se calme : fin du Kheyouken.`, 'fx'); }
      enter(st, side, mv.i);
      resolvePending(st); return st;
    }
    if (mv.t === 'atk') {
      doAttack(st, side, mv.i, mv.j);
      const A = P.team[P.active];
      if (!st.winner && P.extraAtk > 0 && A && (isLike(A, 'balade') || A.mirror === 'balade') && !A.ko) { P.extraAtk--; L(st, 'Glissade : Balade glisse et enchaîne une deuxième attaque !', 'fx'); resolvePending(st); return st; }
      P.extraAtk = 0;
      if (!st.winner && !P.followUp && P.tower === st.turnNo && !P.towerUsed && P.active >= 0 && !P.team[P.active].ko) {   // Tour de coom : l'attaque du coomer de la tour reste possible après
        P.atkDone = st.turnNo;
        if (legal(st, side).some((m) => m.t === 'tower')) { resolvePending(st); return st; }
        P.atkDone = 0;
      }
      if (!st.winner && P.followUp) { resolvePending(st); if (!st.pending.length) { followUpHits(st, side); if (!st.winner && !P.followUp) endTurn(st, side); resolvePending(st); } return st; }
      if (!st.winner) endTurn(st, side); resolvePending(st); return st;
    }
    if (mv.t === 'pass') { if (P.atkDone !== st.turnNo) L(st, `${P.name} passe son tour.`); P.atkDone = 0; P.extraAtk = 0; endTurn(st, side); resolvePending(st); return st; }
    return null;
  }
  // Qui doit jouer maintenant ? (côtés qui ont un choix à faire)
  function toMove(st) {
    if (st.winner) return [];
    if (st.phase === 'lead') return ['a', 'b'].filter((s) => st.P[s].lead === null);
    if (st.react) return [st.react.side];
    if (st.pending.length) return [st.pending[0]];
    return [st.turn];
  }
  // Rejoue une partie à partir de sa liste de coups (mode en ligne)
  function replay(base, moves) {
    let st = base;
    for (const m of moves) { const n = applyMove(st, m.s, m.m); if (n) st = n; }
    return st;
  }

  /* ---------------- IA d'entraînement ---------------- */
  function fighterScore(st, side, i) {
    const F = st.P[side].team[i];
    return F.hp + Math.max(0, ...atksOf(F).map((a) => a.d)) * 1.4 + (CB[F.id].shieldTeam ? 25 : 0) + (CB[F.id].aura ? 15 : 0);
  }
  const PX_has = (P, id) => P.team.some((f) => f.id === id && !f.ko && !f.gone);
  function aiMove(st, side) {
    const moves = legal(st, side);
    if (moves.some((m) => m.t === 'react')) return { t: 'react' };
    const tw = moves.find((m) => m.t === 'tower'); if (tw) return tw;
    const pickers = moves.filter((m) => m.t === 'lead' || m.t === 'next');
    if (pickers.length) {
      const P = st.P[side];
      const wantSac = P.team.some((f) => CB[f.id].req === 'sacrifice') && P.sups.some((s) => s.id === 'elimine' && !s.used);
      return pickers.slice().sort((x, y) => {
        const fx = P.team[x.i].id === 'balade' && wantSac ? 1000 : 0, fy = P.team[y.i].id === 'balade' && wantSac ? 1000 : 0;
        return (fy + fighterScore(st, side, y.i)) - (fx + fighterScore(st, side, x.i));
      })[0];
    }
    const P = st.P[side], Y = OTHER[side], PY = st.P[Y], A = P.team[P.active], D = PY.team[PY.active];
    // cartes Dresseur
    let bestSup = null, bestS = 20;
    moves.filter((m) => m.t === 'sup').forEach((m) => {
      const id = P.sups[m.i].id; let sc = 0;
      if (id === 'gilbert') sc = D && CB[D.id].corrupt ? -50 : 60;
      if (id === 'avalanche_ddb') sc = PY.team.filter((f) => !f.ko && !f.gone).length * 10 + PY.team.filter((f) => !f.ko && !f.gone && f.hp <= 10).length * 40;
      if (id === 'la_purge') sc = (D && hasTag(D.id, 'coom') ? (D.hp <= 50 ? 120 : 50) : 0) - (A && hasTag(A.id, 'coom') ? (A.hp <= 50 ? 120 : 50) : 0);
      if (id === 'dextro_world') sc = 35;
      if (id === 'toujours_en_course') sc = 35;
      if (id === 'sainte_chastete') sc = 35;
      if (id === 'appel_dragon') sc = (D ? Math.min(140, D.hp) + (D.hp <= 140 ? 60 : 0) : 0) + PY.team.filter((f, i) => i !== PY.active && !f.ko && !f.gone).length * 15;
      if (id === 'anti_coom') sc = PY.noCoom ? -50 : (D && hasTag(D.id, 'coom') ? 45 : 0) + PY.team.filter((f) => !f.ko && !f.gone && hasTag(f.id, 'coom')).length * 12 - 10;
      if (id === 'tombe_moderna' || id === 'elu' || id === 'survivant_enfer' || id === 'arc_prophetique') sc = 95;
      if (id === 'agression_sexuelle') sc = D ? (D.id === 'slavic_doomix' ? -50 : 45 + (D.id === 'broxo' ? 20 : 0) + (D.hp <= (D.id === 'broxo' ? 40 : 20) ? 90 : 0) - (D.sero && !A.sero ? 60 : 0)) : 0;
      if (id === 'discours_motivation') sc = 60;
      if (id === 'pompes_funebres') sc = D ? (D.hp <= 60 ? 130 : 60) : 0;
      if (id === 'gladosed') sc = 65;
      if (id === 'video_feets') sc = PY.team.filter((f) => !f.ko && !f.gone && (isLike(f, 'dextro') || f.id === 'moderna')).length * 45;
      if (id === 'volee_porno') sc = PY.team.filter(isCoomer).length * 35 - (PY.sups.some((x) => x.id === 'anti_coom' && !x.used) ? 40 : 0);
      if (id === 'sake') sc = A && A.hp < A.max * 0.6 ? 70 : 30;
      if (id === 'legion_honneur') sc = 95;
      if (id === 'coomcktail') sc = 55;
      if (id === 'la_boucle') sc = 50;
      if (id === 'momoshicoom') sc = 70;
      if (id === 'golden_dextro') sc = 75;
      if (id === 'cum_royal') sc = 80;
      if (id === 'purification_flammes') sc = PY.team.filter((f) => !f.ko && !f.gone).length * 18;
      if (id === 'atomisation_foudre') sc = D ? (D.hp <= 50 + 10 * (P.atomN || 0) ? 130 : 70) : 0;
      if (id === 'pucellerie_salvatrice') sc = P.regen ? -20 : 55;
      if (id === 'degradation_poison' && D && D.mpoison) sc = -20;
      if (id === 'degradation_poison') sc = D ? (D.hp > 50 ? 70 : 30) : 0;
      if (id === 'gele_couilles') sc = PY.gele ? 10 : (D && (hasTag(D.id, 'coom') || CB[D.id].atk.some(isBiffleAtk)) ? 70 : 20);
      if (id === 'multiclonage') sc = 70;
      if (INVOC[id]) sc = 90 + (m.j === 1 && A && A.hp < 60 ? 10 : 0);
      if (id === 'serment_nnn') { const T1 = P.team[m.j]; sc = !T1 ? 0 : (atksOf(T1).every((a) => (a.tags || []).includes('coom')) ? -60 : 55 + (m.j === P.active ? 5 : 0)); }
      if (id === 'journee_smokey') sc = PY.team.some((f) => f.id === 'smokey' && !f.ko && !f.gone) ? 55 : -50;
      if (id === 'ba_sors') sc = (PY.team.filter((f) => ['smokey', 'slavic_doomix'].includes(f.id) && !f.ko && !f.gone).length - P.team.filter((f) => ['smokey', 'slavic_doomix'].includes(f.id) && !f.ko && !f.gone).length) * 60;
      if (id === 'omnipotence') sc = 15;
      if (id === 'promenade_tokyo') sc = 95;
      if (id === 'oqtf') sc = D && D.hp > 60 ? 50 : 15;
      if (id === 'sequestration') sc = 20;
      if (id === 'god_hand') sc = 30;
      if (id === 'rasencoom') sc = 55;
      if (id === 'invocation_milfs') sc = 55;
      if (id === 'caprice_dieux') sc = 45;
      if (id === 'champi_magique') sc = 60;
      if (id === 'kheyouken') sc = A && A.hp > 120 ? 60 : -20;
      if (id === 'baguette_scato') sc = 55;
      if (id === 'ghostfag') sc = A && A.hp < 40 ? 50 : 10;
      if (id === 'saint_split') sc = 45;
      if (id === 'socialisme') sc = 40;
      if (id === 'tour_coom') sc = 60;
      if (id === 'err410') sc = 35;
      if (id === 'blackpill') sc = 50;
      if (id === 'abondance_ddb') sc = D ? (D.hp <= 50 ? 130 : 55) : 0;
      if (id === 'souillure_broxo') sc = 40;
      if (id === 'glissade') sc = 70;
      if (id === 'elimine') sc = A && A.id === 'balade' && P.team.some((f) => CB[f.id].req === 'sacrifice' && !f.ko) ? 90 : A && A.hp <= 15 ? 25 : -100;
      if (sc > bestS) { bestS = sc; bestSup = m; }
    });
    if (bestSup) return bestSup;
    // changer de forumeur s'il est presque KO et qu'un équipier en forme peut venir
    const sw = moves.filter((m) => m.t === 'switch');
    if (sw.length && A && A.hp <= A.max * 0.25 && !(D && atksOf(A).some((a, i) => moves.some((m) => m.t === 'atk' && m.i === i) && calcDmg(st, side, i) >= D.hp))) {
      const best = sw.slice().sort((x, y) => fighterScore(st, side, y.i) - fighterScore(st, side, x.i))[0];
      if (P.team[best.i].hp > A.hp * 2) return best;
    }
    // attaque
    let best = null, bestV = -Infinity;
    moves.filter((m) => m.t === 'atk').forEach((m) => {
      const atk = atksOf(A)[m.i], dmg = calcDmg(st, side, m.i) * (atk.hits || 1);
      if (atk.sacrifice) { const g = P.team[m.j]; if (P.team.some((x, k) => k !== P.active && k !== m.j && !x.ko && !x.gone && x.hp < g.hp)) return; }
      let v = dmg + (D && dmg >= D.hp ? 100 : 0);
      if (atk.selfKo) v -= (D && dmg >= D.hp && PY.team.filter((f) => !f.ko && !f.gone).length === 1) ? -100 : 120 + A.hp * 0.5;
      if (atk.self) v -= atk.self >= A.hp ? (D && dmg >= D.hp && PY.team.filter((f) => !f.ko && !f.gone).length === 1 ? -100 : 200) : atk.self * 0.6;
      if (atk.charge && !A.charging) v = 45;
      if (atk.selfAtk) v = A.hp > 40 ? 45 : 5;
      if (atk.selfMul) v = 70 / (A.mul || 1);
      if (atk.wishes && (A.uses[atk.n] || 0) + 1 < atk.wishes) v = 35;
      if (atk.heal) v = A.max - A.hp >= 25 ? 35 : 5;
      if (atk.mark && !A.marks[atk.mark]) v = 30;
      if (atk.selfBuff) v += 30;
      if (atk.debuff) v += 8;
      if (atk.stun) v += 25;
      if (atk.once) v -= 5;
      if (atk.leave) v -= P.team.filter((f) => !f.ko && !f.gone).length > 1 ? 30 : 200;
      if (atk.recover) v -= 10;
      if (atk.sick) v = D && !D.sick && !tp(D, 'immuneStatus') && D.hp > 50 ? 55 : 3;
      if (atk.buffAlly && PX_has(P, atk.buffAlly.id)) v += 15;
      if (atk.warmup && (A.uses[atk.n] || 0) < atk.warmup) v = 20;
      if (atk.sacrifice) v -= 70;
      if (atk.gift) v = D && !D.guilt ? 40 : 15;
      if (atk.broBoost) v = P.team.some((f) => f.id === 'jusdeaurange' && !f.ko && !f.gone) ? 35 : 2;
      if (atk.boostPool) v += 10;
      if (atk.teamParty) v = 30;
      if (atk.teamCut) v = 25 + 15 / (1 + (P.dmgCut || 0) / 10);
      if (atk.gainHp && !atk.d) v = A.hp < A.max ? 35 : 10;
      if (atk.debuffTeam) v = 30;
      if (atk.ddbUp) v += 10;
      if ((atk.tags || []).includes('sexe') && D && D.sero && !A.sero) v -= 40;
      if (v > bestV) { bestV = v; best = m; }
    });
    return best || { t: 'pass' };
  }

  /* ======================================================================
   *  DUELS — interface : équipe, arène, entraînement contre l'ordi
   * ==================================================================== */
  let TEAM_MAX_F = 4, TEAM_MAX_S = 2, DUEL_MODE = 'classic';
  // Maxi Duel : 6 forumeurs, 3 places de Dresseur, 2 cartes ex autorisées (classique : 4, 2 et 1 ex)
  function setMode(m) { DUEL_MODE = m === 'maxi' ? 'maxi' : 'classic'; TEAM_MAX_F = DUEL_MODE === 'maxi' ? 6 : 4; TEAM_MAX_S = DUEL_MODE === 'maxi' ? 3 : 2; }
  const EX_MAX = () => (DUEL_MODE === 'maxi' ? 2 : 1);
  const exCount = (t) => t.f.concat(t.e || []).filter((id) => byId[id] && byId[id].rarity === 'ex').length;
  const SUP_SLOTS = { elu: 2, gladosed: 2, volee_porno: 2, appel_dragon: 2, champi_magique: 2, god_hand: 2, ba_sors: 2, omnipotence: 2, promenade_tokyo: 2, golden_dextro: 2, kaido_invoc: 2 };   // ces cartes prennent la place de 2 soutiens
  const supSlots = (arr) => arr.reduce((a, id) => a + (SUP_SLOTS[id] || 1), 0);
  const fitSups = (arr) => { const out = []; for (const id of arr) if (supSlots(out) + (SUP_SLOTS[id] || 1) <= TEAM_MAX_S) out.push(id); return out; };
  const leadable = (id) => !CB[id].evo && (!CB[id].req || CB[id].req === 'unhurt');
  const isPoolFighter = (id) => isFighter(id) && !isEvo(id) && !CB[id].summon;   // les invocations ne vont pas dans l'équipe
  function ownedIds(s) { return CARDS.filter((c) => owns(s, c)).map((c) => c.id); }
  // Decks : plusieurs équipes préparées à l'avance (l'ancienne équipe devient le « Deck 1 »)
  const DECKS_MAX = 12;
  function loadDecks() {
    let d = null; try { d = JSON.parse(GM_getValue('bb_decks', 'null')); } catch (e) { d = null; }
    if (!d || !Array.isArray(d.list) || !d.list.length) {
      let t = GM_getValue('bb_team', null);
      if (typeof t === 'string') { try { t = JSON.parse(t); } catch (e) { t = null; } }
      d = { cur: 0, list: [{ name: 'Deck 1', f: (t && t.f) || [], s: (t && t.s) || [], e: (t && t.e) || [], edited: !!(t && t.f && t.f.length) }] };
    }
    d.cur = Math.max(0, Math.min(d.list.length - 1, d.cur | 0));
    return d;
  }
  const saveDecks = (d) => GM_setValue('bb_decks', JSON.stringify(d));
  function autoTeam(own) {
    const fs = [...own].filter(isPoolFighter).sort((a, b) => (leadable(b) - leadable(a)) || byId[b].pv - byId[a].pv);
    return { f: fs.slice(0, TEAM_MAX_F), s: fitSups([...own].filter((id) => isSup(id) && !SUP_SLOTS[id])), e: [] };
  }
  function loadTeam() {
    const s = load(), own = new Set(ownedIds(s)), D = loadDecks(), dk = D.list[D.cur];
    setMode(dk && dk.mode);
    let t = dk;
    t = t && t.f ? { f: t.f.filter((id) => own.has(id) && isPoolFighter(id)).slice(0, TEAM_MAX_F), s: fitSups((t.s || []).filter((id) => own.has(id) && isSup(id))), e: (t.e || []).filter((id) => own.has(id) && isEvo(id)).slice(0, 1) } : null;
    if (!t || (!t.f.length && !dk.edited)) t = autoTeam(own);
    t.mode = DUEL_MODE;
    return t;
  }
  function saveTeam(t) {
    const D = loadDecks(); D.list[D.cur] = { ...D.list[D.cur], f: t.f.slice(), s: t.s.slice(), e: (t.e || []).slice(), edited: true };
    saveDecks(D); GM_setValue('bb_team', JSON.stringify(t));
  }
  function teamProblems(t) {
    const out = [];
    if (exCount(t) > EX_MAX()) out.push(`Trop de cartes ex : ${EX_MAX()} maximum ${DUEL_MODE === 'maxi' ? 'en Maxi Duel' : 'en duel classique'} (évolution comprise).`);
    const sh = shortage(t);
    if (t.f.length < TEAM_MAX_F) out.push(sh.f ? `Ta collection n'a pas encore ${TEAM_MAX_F} forumeurs : ${TEAM_MAX_F - t.f.length} forumeur(s) prêté(s) compléteront l'équipe le temps du duel.` : `Un duel se joue toujours à ${TEAM_MAX_F} forumeurs : choisis-en encore ${TEAM_MAX_F - t.f.length}.`);
    if (supSlots(t.s) < TEAM_MAX_S) out.push(sh.s ? `Ta collection n'a pas encore ${TEAM_MAX_S} cartes Dresseur : ${TEAM_MAX_S - supSlots(t.s)} carte(s) prêtée(s) compléteront l'équipe le temps du duel.` : `Un duel se joue toujours avec ${TEAM_MAX_S} places de Dresseur : choisis-en encore ${TEAM_MAX_S - supSlots(t.s)}.`);
    if (!t.f.length) {}
    else if (!t.f.some(leadable) && !sh.f) out.push('Il faut au moins un forumeur qui peut ouvrir le duel (sans condition d\'arrivée).');
    t.f.filter((id) => CB[id].req && CB[id].req !== 'unhurt').forEach((id) => out.push(`${cname(id)} ne viendra que si : ${REQ_TXT[CB[id].req]}.`));
    if (t.f.some((id) => CB[id].req === 'sacrifice') && !(t.f.includes('balade') && t.s.includes('elimine'))) out.push('Pour sacrifier Balade, il faut Balade et la carte « Éliminé » dans l\'équipe.');
    if (t.s.includes('glissade') && !t.f.includes('balade')) out.push('« Glissade » demande Balade dans l\'équipe.');
    if (t.s.includes('gilbert') && !t.f.includes('broxo')) out.push('« Gilbert » demande d\'avoir joué Broxo.');
    if (t.s.includes('appel_dragon') && !t.f.includes('korochiku')) out.push('« L\'appel du dragon chibrax » demande Korochiku dans l\'équipe (il doit être sur le terrain pour la jouer).');
    if (t.s.includes('sainte_chastete') && !t.f.includes('domesklufoc7')) out.push('« La sainte chasteté » demande DomeskLufoc7 dans l\'équipe.');
    if (t.s.includes('toujours_en_course') && !t.f.includes('cinossonic')) out.push('« Toujours en course » demande Cinossonic dans l\'équipe.');
    if (t.s.includes('souillure_broxo') && !t.f.includes('dextro')) out.push('« Souillure de Broxo » demande Dextro dans l\'équipe (sur le terrain, face à Broxo).');
    if (t.s.includes('dextro_world') && !t.f.includes('dextro')) out.push('« Dextro World » ne sert qu\'avec Dextro dans l\'équipe.');
    const e = t.e || [];
    if (t.s.includes('abondance_ddb') && !t.f.includes('chatte_moustache')) out.push('« Abondance de DDB » demande Chatte Moustache dans l\'équipe (sur le terrain).');
    if (e.includes('cinossonic_prime') && !t.f.includes('cinossonic')) out.push('Cinossonic Prime ex est l\'évolution de Cinossonic : ajoute Cinossonic à l\'équipe.');
    if (e.includes('cinossonic_prime') && !t.s.includes('elu')) out.push('Pour faire évoluer Cinossonic, il faut la carte « L\'élu » (elle prend la place de 2 soutiens).');
    if (t.s.includes('elu') && !e.includes('cinossonic_prime')) out.push('« L\'élu » demande Cinossonic Prime ex en évolution.');
    if (e.includes('cinossonic_prime') && t.s.includes('elu')) out.push('Joue « L\'élu » quand Cinossonic est sur le terrain pour le faire évoluer.');
    if (e.includes('dark_dextro_ex') && !t.f.includes('dextro')) out.push('Dark Dextro ex est l\'évolution de Dextro : ajoute Dextro à l\'équipe.');
    if (e.includes('dark_dextro_ex') && !t.s.includes('tombe_moderna')) out.push('Pour faire évoluer Dextro, il faut la carte « Tombe de Moderna ».');
    if (t.s.includes('tombe_moderna') && !e.includes('dark_dextro_ex')) out.push('« Tombe de Moderna » demande Dark Dextro ex en évolution.');
    if (e.includes('dark_dextro_ex') && t.s.includes('tombe_moderna')) out.push('Joue « Tombe de Moderna » quand Dextro est en vie pour le faire évoluer.');
    if (e.includes('lunske_survivant') && !t.f.includes('lunske')) out.push('Lunske le survivant ex est l\'évolution de Lunske : ajoute Lunske à l\'équipe.');
    if (e.includes('lunske_survivant') && !t.s.includes('survivant_enfer')) out.push('Pour faire évoluer Lunske, il faut la carte « Survivant de l\'enfer ».');
    if (t.s.includes('survivant_enfer') && !e.includes('lunske_survivant')) out.push('« Survivant de l\'enfer » demande Lunske le survivant ex en évolution.');
    if (e.includes('lunske_survivant') && t.s.includes('survivant_enfer')) out.push('Joue « Survivant de l\'enfer » quand Lunske est sur le terrain et qu\'il a déjà vaincu un adversaire.');
    if (e.includes('prolissou_time') && !t.f.includes('prolissou')) out.push('Prolissou Time ex est l\'évolution de Prolissou : ajoute Prolissou à l\'équipe.');
    if (e.includes('prolissou_time') && !t.s.includes('arc_prophetique')) out.push('Pour faire évoluer Prolissou, il faut la carte « Arc prophétique ».');
    if (t.s.includes('arc_prophetique') && !e.includes('prolissou_time')) out.push('« Arc prophétique » demande Prolissou Time ex en évolution.');
    if (e.includes('prolissou_time') && t.s.includes('arc_prophetique')) out.push('Joue « Arc prophétique » quand Prolissou est sur le terrain et qu\'au moins 3 attaques « coom » ont été utilisées dans la partie (peu importe le camp).');
    if (e.includes('prolissou_time') && t.f.includes('nof4p3nt')) out.push('Attention : Nof4p3nt bloque toutes les attaques « coom », la prophétie de Prolissou ne pourra jamais se réaliser.');
    if (t.s.includes('agression_sexuelle') && !t.f.includes('dextro')) out.push('« Agression sexuelle » demande Dextro dans l\'équipe (sur le terrain).');
    if (t.s.includes('discours_motivation') && !t.f.includes('isssoufle_ex')) out.push('« Discours de motivation » demande Isssoufle ex dans l\'équipe (en vie).');
    if (t.s.includes('pompes_funebres') && !t.f.includes('cadavre_roti')) out.push('« Pompes funèbres » demande Cadavre Rôti dans l\'équipe (il faut qu\'il soit tombé au combat).');
    if (t.s.includes('video_feets')) out.push('« Vidéo de feets » ne se joue que si l\'adversaire a Dextro ou Moderna.');
    if (t.s.includes('volee_porno')) out.push('« Volée pornographique » ne se joue que si l\'adversaire a au moins un coomer (attaque « coom »).');
    if (e.includes('baladrolax_ex') && !(t.f.includes('balade') && t.f.includes('rigodrolax'))) out.push('Baladrolax ex est la fusion de Balade et Rigodrolax : ajoute les deux à l\'équipe.');
    if (e.includes('baladrolax_ex') && !t.s.includes('promenade_tokyo')) out.push('Pour la fusion Baladrolax, il faut la carte « Promenade à Tokyo ».');
    if (t.s.includes('momoshicoom') && !t.f.includes('cheuns_ex')) out.push('« Momoshicoom » demande Cheuns ex sur le terrain.');
    if (t.s.includes('la_boucle') && !t.f.includes('temp_422542')) out.push('« La boucle » est plus forte avec Temp-422542 dans l\'équipe.');
    if (e.includes('trente_cm') && !t.f.includes('vingt_cm')) out.push('30cm o repos ex est l\'évolution de 20cm o repos : ajoute 20cm o repos à l\'équipe.');
    if (e.includes('trente_cm') && !t.s.includes('champi_magique')) out.push('Pour faire évoluer 20cm o repos, il faut la carte « Champi magique ».');
    if ((t.s.includes('coomcktail') || t.s.includes('caprice_dieux')) && !t.f.includes('dicaprisun')) out.push('« Coomcktail empoisonné » et « Di-Caprice des dieux » demandent Di-Caprisun dans l\'équipe.');
    if (t.s.includes('blackpill') && !t.f.includes('slavic_doomix')) out.push('« Blackpill » ne s\'utilise que sur Slavic_Doomix.');
    if (t.s.includes('socialisme') && !t.f.includes('flooder_paca') && !t.f.includes('pc_gamer')) out.push('« Socialisme » demande FlooderPACA ou Pc Gamer dans l\'équipe.');
    if (t.s.includes('tour_coom') && !t.f.some((id) => hasTag(id, 'coom'))) out.push('« Tour de coom » demande au moins un coomer dans l\'équipe (sur le banc).');
    if (t.f.includes('nof4p3nt')) { const c = t.f.filter((id) => id !== 'nof4p3nt' && hasTag(id, 'coom')); if (c.length) out.push(`Nof4p3nt bloque toutes les attaques « coom », celles de ton équipe aussi : ${c.map(cname).join(', ')}.`); }
    return out;
  }
  // Un duel se joue TOUJOURS à 4 forumeurs + 2 cartes Dresseur. Si la collection ne suffit pas encore,
  // les places vides sont complétées par des cartes prêtées (seulement le temps du duel).
  const LOAN_SUPS = ['avalanche_ddb', 'la_purge', 'anti_coom'];
  function shortage(t) {
    const own = ownedIds(load());
    return { f: Math.max(0, TEAM_MAX_F - own.filter(isPoolFighter).length), s: Math.max(0, TEAM_MAX_S - own.filter((id) => isSup(id) && !SUP_SLOTS[id]).length) };
  }
  function battleTeam(t) {
    const sh = shortage(t), f = t.f.slice(0, TEAM_MAX_F), s = fitSups(t.s), loan = [];
    const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    if (sh.f && f.length < TEAM_MAX_F) {
      const pool = shuffle(CARDS.map((c) => c.id).filter((id) => isPoolFighter(id) && leadable(id) && !CB[id].req && !f.includes(id)));
      while (f.length < TEAM_MAX_F && pool.length) { const id = pool.pop(); f.push(id); loan.push(id); }
    }
    if (sh.s && supSlots(s) < TEAM_MAX_S) {
      const pool = shuffle(LOAN_SUPS.filter((id) => !s.includes(id)));
      while (supSlots(s) < TEAM_MAX_S && pool.length) { const id = pool.pop(); s.push(id); loan.push(id); }
    }
    return { f, s, e: (t.e || []).slice(0, 1), loan };
  }
  const teamOk = (t) => {
    if (exCount(t) > EX_MAX()) return false;
    const sh = shortage(t);
    if (t.f.length < TEAM_MAX_F && !sh.f) return false;
    if (supSlots(t.s) < TEAM_MAX_S && !sh.s) return false;
    const b = battleTeam(t);
    return b.f.length === TEAM_MAX_F && supSlots(b.s) === TEAM_MAX_S && b.f.some(leadable);
  };
  function aiTeam() {
    const evoSups = Object.values(EVOS).map((e) => e.sup);
    const fs = CARDS.filter((c) => isPoolFighter(c.id)).map((c) => c.id), ss = CARDS.filter((c) => isSup(c.id) && !evoSups.includes(c.id)).map((c) => c.id);
    for (let k = 0; k < 50; k++) {
      const f = fs.slice().sort(() => Math.random() - 0.5).slice(0, TEAM_MAX_F);
      if (f.some(leadable) && f.filter((id) => byId[id].rarity === 'ex').length <= EX_MAX() && f.every((id) => !CB[id].req || CB[id].req === 'unhurt' || id === 'cinossonic')) {
        const need = { gilbert: 'broxo', dextro_world: 'dextro', souillure_broxo: 'dextro', toujours_en_course: 'cinossonic', abondance_ddb: 'chatte_moustache', appel_dragon: 'korochiku',
          sainte_chastete: 'domesklufoc7', glissade: 'balade', agression_sexuelle: 'dextro', discours_motivation: 'isssoufle_ex', pompes_funebres: 'cadavre_roti', coomcktail: 'dicaprisun', caprice_dieux: 'dicaprisun', blackpill: 'slavic_doomix', invocation_milfs: 'pc_gamer', golden_dextro: 'dextro', momoshicoom: 'cheuns_ex', socialisme: f.includes('pc_gamer') ? 'pc_gamer' : 'flooder_paca' };
        return { f, s: fitSups(ss.filter((id) => id !== 'elimine' && (!need[id] || f.includes(need[id]))).sort(() => Math.random() - 0.5)) };
      }
    }
    return { f: ['balade', 'broxo', 'dextro', 'audd', 'kenshiroow', 'nisara'].slice(0, TEAM_MAX_F), s: ['avalanche_ddb', 'gilbert', 'la_purge'].slice(0, TEAM_MAX_S) };
  }
  function cardTip(id) {
    if (isSup(id)) return `${cname(id)} (Dresseur) : ${SUPS[id]}`;
    const c = CB[id];
    return `${cname(id)} — ${byId[id].pv} PV${catsOf(id).length ? '\nCatégories : ' + catsOf(id).map((k) => CATS[k].l).join(', ') : ''}\n` + c.atk.map((a) => `• ${a.n}${a.d ? ' ' + a.d : ''}${ATK_NOTES(a).length ? ' (' + ATK_NOTES(a).join(', ') + ')' : ''}`).join('\n') + (c.talent ? `\nTalent : ${c.talent}` : '');
  }

  let deckQ = '';   // recherche du deck builder (gardée entre deux affichages)
  function renderDuelTab(body) {
    const s = load(), own = ownedIds(s), team = loadTeam();
    const el = h(`<div class="dh">
      <section class="dh-team">
        <h3>Ton équipe</h3>
        <div class="dh-decks"><select class="dh-dk"></select><button class="bb-btn ghost dh-dnew" title="Créer un nouveau deck vide">＋ Nouveau</button><button class="bb-btn ghost dh-dcp" title="Copier ce deck">⧉ Dupliquer</button><button class="bb-btn ghost dh-dren">✎ Renommer</button><button class="bb-btn ghost dh-ddel">🗑 Supprimer</button><button class="bb-btn ghost dh-dclr" title="Retirer toutes les cartes de ce deck">Vider</button><button class="bb-btn ghost dh-dauto" title="Remplir automatiquement avec tes meilleures cartes">⚡ Remplir auto</button>
          <label class="bb-muted">Mode <select class="dh-mode"><option value="classic">Duel classique (4 + 2, 1 ex)</option><option value="maxi">Maxi Duel (6 + 3, 2 ex)</option></select></label></div>
        <p class="bb-muted">Une équipe, c'est toujours ${TEAM_MAX_F} forumeurs et ${TEAM_MAX_S} cartes Dresseur, choisis parmi tes cartes. Clique pour ajouter ou retirer. Survole une carte pour voir ses attaques. Tu peux préparer plusieurs decks et passer de l'un à l'autre.</p>
        <div class="dh-sel"></div>
        <div class="dh-warn"></div>
        <h4>Tes forumeurs</h4><label class="dh-catf bb-muted">Catégorie <select class="dh-cat"><option value="">Toutes</option>${Object.keys(CATS).map((k) => `<option value="${k}">${CATS[k].i} ${esc(CATS[k].l)}</option>`).join('')}</select></label> <input class="dh-q" type="search" placeholder="🔍 Rechercher une carte…" style="padding:6px 10px;border-radius:9px;border:1px solid #4a4466;background:#141020;color:#fff;font:600 14px system-ui;min-width:160px;margin:4px 0 8px"><div class="dh-pool f"></div>
        <h4>Tes cartes Dresseur</h4><div class="dh-pool s"></div>
        <h4>Évolution <small class="bb-muted">(1 maximum, ne prend pas de place dans l'équipe)</small></h4><div class="dh-pool e"></div>
      </section>
      <section class="dh-play">
        <div class="dh-box"><h3>Entraînement</h3><p class="bb-muted">Affronte l'ordinateur avec ton équipe. Rien n'est gagné ni perdu.</p>
          <button class="bb-btn gold dh-ai">Jouer contre l'ordi</button>
          <h4 style="margin:12px 0 2px">🤖 Défis des bots</h4><p class="bb-muted">Des bots aux decks prédéfinis (duel classique). La première victoire contre chacun rapporte un booster de 3 cartes.</p><div class="dh-bots"></div></div>
        <div class="dh-box dh-online"><h3>En ligne</h3><div class="dh-net"></div></div>
        <details class="dh-rules"><summary>Règles du duel</summary>
          <ul>
            <li>Chaque équipe compte toujours 4 forumeurs et 2 cartes Dresseur (plus une évolution si tu en as une). Tant que ta collection est trop petite, des cartes prêtées complètent l'équipe.</li>
            <li>Chaque joueur choisit son forumeur de départ. Celui qui commence est tiré au sort (sauf Nisara, qui commence toujours).</li>
            <li>À ton tour : tu peux jouer une carte Dresseur et changer de forumeur (une fois chacun), puis tu attaques avec ton forumeur actif (ou tu passes).</li>
            <li>Quand ton forumeur est vaincu, tu en envoies un autre. Certains forumeurs ont une condition d'arrivée (Cheuns ex, Ent_La_Paz ex, Nougatine ex, Olr666 ex, Cinossonic).</li>
            <li>Une seule carte ex par équipe en duel classique, deux en Maxi Duel (6 forumeurs et 3 cartes Dresseur).</li>
            <li>Pour faire évoluer une carte en duel, il faut posséder la carte évolution dans ton classeur et la mettre dans la case « Évolution » de ton équipe. Le bouton « FAIRE ÉVOLUER » apparaît quand les conditions sont remplies.</li>
            <li>Les dégâts passifs (poison, infection, SIDA…) ne touchent que le forumeur sur le terrain : sur le banc, ils sont en pause.</li>
            <li>Évolutions (1 par équipe) : Cinossonic → Cinossonic Prime ex (« L'élu »), Dextro → Dark Dextro ex (« Tombe de Moderna »), Lunske → Lunske le survivant ex (« Survivant de l'enfer »), Prolissou → Prolissou Time ex (« Arc prophétique »).</li>
            <li>Un « tour complet », c'est quand les deux joueurs ont joué. Le SIDA frappe à la fin de chaque tour complet, et One pipe man de RiriUchiwa demande 3 tours complets sur le terrain sans être changé (compte à rebours rouge sur l'attaque).</li>
            <li>Statuts : TOXICO (poison, ne se transmet pas), SIDA (−40 PV par tour complet sur le terrain, transmis par les attaques « sexe »), INFECTION intestinale sévère (Charlotte Chiasse, jusqu'à la mort), CANCER (Nirfar), prison, ban (Gladosed : plus rien du tout).</li>
            <li>Les talents de soutien qui boostent l'équipe (Balade, Korochiku, Isssoufle, Rigodrolax, Maghla Queen, Fry, RouteANuage, Shiho…) ne s'activent qu'une fois que leur porteur est passé sur le terrain.</li>
            <li>Réactions : quand l'adversaire joue « Volée pornographique », tu peux la contrer avec « Anti-Coom » si tu l'as.</li>
            <li>Évolution d'Advent-Force → Advent-Chad ex avec « Légion d'honneur », de 20cm o repos → 30cm o repos ex avec « Champi magique ».</li>
            <li>Les talents écrits sur les cartes s'appliquent : bonus d'équipe de Balade et Korochiku, Sang froid, Anti coomer, Zenkaï, Revanchard, prison de Gilbert, Corruption, etc.</li>
            <li>Tu gagnes quand l'adversaire n'a plus aucun forumeur capable de combattre. Au-delà de 80 tours, celui qui a le plus de PV restants gagne.</li>
          </ul></details>
      </section></div>`);
    body.appendChild(el);
    const draw = () => {
      const sel = $('.dh-sel', el);
      sel.innerHTML = '';
      for (let i = 0; i < TEAM_MAX_F; i++) sel.appendChild(miniPick(team.f[i], 'forumeur'));
      sel.appendChild(h('<span class="dh-plus">+</span>'));
      const sslots = []; team.s.forEach((id) => { sslots.push(id); if ((SUP_SLOTS[id] || 1) > 1) sslots.push('~' + id); });
      for (let i = 0; i < TEAM_MAX_S; i++) sel.appendChild(miniPick(sslots[i], 'dresseur'));
      team.e = team.e || [];
      if (team.e.length) { sel.appendChild(h('<span class="dh-plus">↑</span>')); sel.appendChild(miniPick(team.e[0], 'évolution')); }
      const pf = $('.dh-pool.f', el), ps = $('.dh-pool.s', el), pe = $('.dh-pool.e', el);
      pf.innerHTML = ''; ps.innerHTML = ''; pe.innerHTML = '';
      const mk = (id, list, max, fits) => {
        const on = list.includes(id);
        const b = h(`<button class="dh-card${on ? ' on' : ''}" title="${esc(cardTip(id))}"><i class="zm" title="Voir en grand">🔍</i><img src="${esc(byId[id].img)}" alt="${esc(cname(id))}" loading="lazy"><span>${esc(cname(id))}</span>${isFighter(id) && CB[id].req && CB[id].req !== 'unhurt' ? '<i class="rq">condition</i>' : ''}</button>`);
        $('.zm', b).onclick = (e) => { e.stopPropagation(); bigCard(id); };
        b.onclick = () => { sfx.tick(); if (on) list.splice(list.indexOf(id), 1); else if (fits ? fits(id) : list.length < max) list.push(id); else toast(SUP_SLOTS[id] ? '« ' + cname(id) + ' » prend la place de 2 soutiens : retire d\'abord tes cartes Dresseur.' : fits ? 'Plus de place pour les Dresseurs. Retire d\'abord une carte.' : `Maximum ${max}. Retire d'abord une carte.`); saveTeam(team); draw(); };
        return b;
      };
      const dq = strip(deckQ), qok = (id) => !dq || strip(cname(id)).includes(dq) || strip(byId[id].type).includes(dq) || catsOf(id).some((k) => strip(CATS[k].l).includes(dq));
      own.filter(isPoolFighter).filter((id) => !catF || catsOf(id).includes(catF)).filter(qok).forEach((id) => pf.appendChild(mk(id, team.f, TEAM_MAX_F)));
      own.filter(isEvo).filter(qok).forEach((id) => pe.appendChild(mk(id, team.e, 1)));
      if (!own.some(isEvo)) pe.appendChild(h('<p class="bb-muted">Aucune carte évolution pour l\'instant.</p>'));
      own.filter(isSup).filter(qok).forEach((id) => ps.appendChild(mk(id, team.s, TEAM_MAX_S, (x) => supSlots(team.s) + (SUP_SLOTS[x] || 1) <= TEAM_MAX_S)));
      if (!own.some(isPoolFighter)) pf.appendChild(h('<p class="bb-muted">Aucun forumeur pour l\'instant : ouvre des boosters !</p>'));
      if (!own.some(isSup)) ps.appendChild(h('<p class="bb-muted">Aucune carte Dresseur pour l\'instant.</p>'));
      const pr = teamProblems(team);
      $('.dh-warn', el).innerHTML = pr.map((p) => `<div>${esc(p)}</div>`).join('');
      $('.dh-ai', el).disabled = !teamOk(team);
      if (typeof NET !== 'undefined') NET.renderPanel($('.dh-net', el), team);
    };
    function miniPick(id, kind) {
      if (!id) return h(`<div class="dh-slot empty${(kind === 'forumeur' ? shortage(team).f : kind === 'dresseur' ? shortage(team).s : 0) ? ' loan' : ''}">${kind}${(kind === 'forumeur' ? shortage(team).f : kind === 'dresseur' ? shortage(team).s : 0) ? '<small>prêtée</small>' : ''}</div>`);
      const twin = id[0] === '~'; if (twin) id = id.slice(1);
      const b = h(`<div class="dh-slot${twin ? ' twin' : ''}" title="${esc(cardTip(id))}"><img src="${esc(byId[id].img)}" alt="${esc(cname(id))}"></div>`);
      return b;
    }
    $('.dh-ai', el).onclick = () => { if (teamOk(team)) startAIDuel(team); };
    { const done = load().botsWon || [];
      BOTS.forEach((b) => {
        const row = h(`<div class="pl"><span><b>${esc(b.name)}</b><br><small class="bb-muted">${b.f.map(cname).map(esc).join(', ')}</small></span><button class="bb-btn${done.includes(b.id) ? ' ghost' : ' gold'}">${done.includes(b.id) ? 'Rejouer' : 'Défier 🎁'}</button></div>`);
        const bb = $('button', row);
        bb.disabled = !teamOk(team) || DUEL_MODE !== 'classic';
        if (DUEL_MODE !== 'classic') bb.title = 'Les bots se jouent en duel classique';
        bb.onclick = () => startAIDuel(loadTeam(), b);
        $('.dh-bots', el).appendChild(row);
      }); }
    // decks
    let catF = '';
    $('.dh-cat', el).onchange = (e) => { catF = e.target.value; draw(); };
    { const q = $('.dh-q', el); q.value = deckQ; let qt = null; q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { deckQ = q.value.trim(); draw(); }, 200); }; }
    const D = loadDecks(), dsel = $('.dh-dk', el);
    { const ms = $('.dh-mode', el); ms.value = DUEL_MODE;
      ms.onchange = () => { sfx.tick(); const X = loadDecks(); X.list[X.cur].mode = ms.value; saveDecks(X); render(); }; }
    dsel.innerHTML = D.list.map((d, i) => `<option value="${i}">${esc(d.name || 'Deck ' + (i + 1))}</option>`).join('');
    dsel.value = String(D.cur);
    const redo = (fn) => { sfx.tick(); const X = loadDecks(); fn(X); saveDecks(X); render(); };
    dsel.onchange = () => redo((X) => { X.cur = +dsel.value; });
    $('.dh-dnew', el).onclick = () => { if (D.list.length >= DECKS_MAX) return toast(`${DECKS_MAX} decks maximum.`); redo((X) => { X.list.push({ name: 'Deck ' + (X.list.length + 1), f: [], s: [], e: [], edited: true }); X.cur = X.list.length - 1; }); };
    $('.dh-dcp', el).onclick = () => { if (D.list.length >= DECKS_MAX) return toast(`${DECKS_MAX} decks maximum.`); redo((X) => { const c = X.list[X.cur]; X.list.push({ ...c, f: team.f.slice(), s: team.s.slice(), e: (team.e || []).slice(), name: (c.name || 'Deck') + ' (copie)', edited: true }); X.cur = X.list.length - 1; }); };
    $('.dh-dren', el).onclick = () => { const n = prompt('Nom du deck :', D.list[D.cur].name || ''); if (n && n.trim()) redo((X) => { X.list[X.cur].name = n.trim().slice(0, 30); }); };
    $('.dh-ddel', el).onclick = () => { if (D.list.length < 2) return toast('Il faut garder au moins un deck.'); if (confirm(`Supprimer « ${D.list[D.cur].name} » ?`)) redo((X) => { X.list.splice(X.cur, 1); X.cur = Math.max(0, X.cur - 1); }); };
    $('.dh-dclr', el).onclick = () => redo((X) => { Object.assign(X.list[X.cur], { f: [], s: [], e: [], edited: true }); });
    $('.dh-dauto', el).onclick = () => redo((X) => { Object.assign(X.list[X.cur], autoTeam(new Set(own)), { edited: true }); });
    draw();
  }

  /* ---------------- arène ---------------- */
  // Bots aux decks prédéfinis. plan(A, P) renvoie la liste des actions voulues ce tour (« sup:id », « switch:id », « atk:n »)
  const BOTS = [
    { id: 'gentils', name: 'Les gentils du forum', f: ['route_a_nuage', 'leloupzeur', 'raratatouilele', 'balade'], s: ['sake', 'glissade'],
      lead: 'route_a_nuage', next: ['leloupzeur', 'raratatouilele', 'balade'],
      plan: (A) => (A.id === 'balade' ? (A.onField === 0 ? ['sup:sake', 'atk:0'] : ['sup:glissade', 'atk:0']) : ['atk:0']) },
    { id: 'dextro', name: 'La team Dextro', f: ['leloupzeur', 'balade', 'isssoufle_ex', 'dextro'], s: ['dextro_world', 'agression_sexuelle'],
      lead: 'leloupzeur', next: ['balade', 'isssoufle_ex', 'dextro'],
      plan: (A) => (A.id === 'leloupzeur' ? ['sup:dextro_world', 'atk:0'] : A.id === 'dextro' ? ['sup:agression_sexuelle'] : ['atk:0']) },
    { id: 'chiasseux', name: 'Les chiasseux', f: ['caca_de_teen', 'balade', 'chocorat', 'charlotte_chiasse'], s: ['glissade', 'sake'],
      lead: 'caca_de_teen',
      next: ['balade', 'chocorat', 'charlotte_chiasse', 'caca_de_teen'],
      // Caca de teen encaisse le 1er coup sans attaquer et laisse sa place à Balade (Glissade puis attaque jusqu'à sa mort),
      // puis Chocorat et Charlotte attaquent jusqu'à leur mort, et Caca de teen revient avec « Un peu de saké ? »
      plan: (A, P) => (A.id === 'caca_de_teen' ? (P.team.some((f) => f.id === 'balade' && !f.seen && !f.ko && !f.gone) ? ['switch:balade', 'pass'] : ['sup:sake', 'atk:0'])
        : A.id === 'balade' ? ['sup:glissade', 'atk:0'] : A.id === 'charlotte_chiasse' ? ['atk:1', 'atk:0'] : ['atk:0']) },
    { id: 'tour', name: 'La tour de coom', f: ['raratatouilele', 'chatte_moustache', 'kaidoo_ex', 'balade'], s: ['tour_coom', 'glissade'],
      lead: 'raratatouilele', next: ['chatte_moustache', 'kaidoo_ex', 'balade'],
      // Chatte Moustache : Tour de coom avec Kaidoo (Coom brûlant) puis sa propre attaque, deux fois (Seconde chance), puis elle attaque
      plan: (A) => (A.id === 'chatte_moustache' ? ['sup:tour_coom@kaidoo_ex', 'tower', 'atk:0'] : A.id === 'balade' ? ['sup:glissade', 'atk:0'] : ['atk:0']) },
  ];
  function scriptMove(st, side, bot) {
    const moves = legal(st, side), P = st.P[side];
    if (moves.some((m) => m.t === 'react')) return { t: 'react' };
    const pk = moves.filter((m) => m.t === 'lead' || m.t === 'next');
    if (pk.length) {
      for (const id of [bot.lead].concat(bot.next)) { const m = pk.find((x) => P.team[x.i].id === id); if (m && (st.phase !== 'lead' || id === bot.lead)) return m; }
      return pk[0];
    }
    const A = P.team[P.active];
    if (!A) return { t: 'pass' };
    for (const s of bot.plan(A, P) || []) {
      const [k, v] = s.split(':');
      if (k === 'sup') { const [sid, tid] = v.split('@'), i = P.sups.findIndex((x) => x.id === sid), j = tid ? P.team.findIndex((f) => f.id === tid) : -1;
        const m = moves.find((x) => x.t === 'sup' && x.i === i && (j < 0 || x.j === j)); if (m) return m; }
      if (k === 'tower') { const m = moves.find((x) => x.t === 'tower'); if (m) return m; }
      if (k === 'switch') { const j = P.team.findIndex((f) => f.id === v); const m = moves.find((x) => x.t === 'switch' && x.i === j); if (m) return m; }
      if (k === 'atk') { const m = moves.find((x) => x.t === 'atk' && x.i === +v); if (m) return m; }
      if (k === 'pass' && moves.some((x) => x.t === 'pass')) return { t: 'pass' };
    }
    const fb = aiMove(st, side);
    return fb.t === 'sup' ? (moves.find((x) => x.t === 'atk') || { t: 'pass' }) : fb;   // les bots ne jouent que les Dresseurs prévus
  }
  function startAIDuel(team, bot) {
    const me = 'a', opp = bot ? { f: bot.f, s: bot.s, e: [] } : aiTeam(), bt = battleTeam(team), vs = bot ? bot.name : 'L\'ordi';
    if (bt.loan.length) toast('Cartes prêtées pour ce duel : ' + bt.loan.map(cname).join(', '));
    let st = newDuel(bt, opp, displayPseudo(), vs, (Math.random() * 1e9) | 0);
    const arena = openArena({
      me, vsName: vs, mode: 'ai', bot: !!bot,
      send(mv) { const n = applyMove(st, me, mv); if (n) { st = n; arena.update(st); think(); } },
      rematch() { arena.close(); startAIDuel(loadTeam(), bot); },
      onEnd(won) {   // 1re victoire contre un bot : un booster de 3 cartes
        if (!won || !bot) return;
        const got = update((s) => { s.botsWon = s.botsWon || []; if (s.botsWon.includes(bot.id)) return false; s.botsWon.push(bot.id); s.boosters = (s.boosters || 0) + 1; return true; });
        if (!got) return;
        refreshFab();
        toast(`🎁 Première victoire contre « ${bot.name} » : tu gagnes un booster de ${KINDS.normal.n} cartes !`, true);
      },
    });
    arena.update(st);
    function think() {
      if (st.winner) return;
      const sides = toMove(st);
      if (!sides.includes('b')) return;
      setTimeout(() => {
        if (!arena.alive()) return;
        const mv = bot ? scriptMove(st, 'b', bot) : aiMove(st, 'b'), n = applyMove(st, 'b', mv);
        if (n) { st = n; arena.update(st); think(); }
      }, st.phase === 'lead' ? 400 : 1100);
    }
    think();
  }

  const TYPE_ICON = { 'Eau': '💧', 'Feu': '🔥', 'Électrik': '⚡', 'Psy': '🔮', 'Combat': '👊', 'Obscurité': '🌑', 'Fée': '✨', 'Plante': '🍃', 'Métal': '⚙️', 'Dragon': '🐉', 'Incolore': '⭐', 'Dresseur': '🃏' };
  const typeOf = (id) => (byId[id] ? byId[id].type.split(' · ')[0] : 'Incolore');
  const lightType = (t) => ['Électrik', 'Incolore', 'Métal'].includes(t);

  // Animation d'attaque selon le type : un projectile part de l'attaquant et frappe la cible. Renvoie la durée (ms).
  function attackFx(box, fromEl, toEl, type, kind) {
    const layer = $('.du-fx', box);
    if (!layer || !fromEl || !toEl || reduceMotion()) return 0;
    const br = layer.getBoundingClientRect(), a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const x0 = a.left - br.left + a.width / 2, y0 = a.top - br.top + a.height / 2, x1 = b.left - br.left + b.width / 2, y1 = b.top - br.top + b.height / 2;
    const dx = x1 - x0, dy = y1 - y0, D = 430, col = TYPES[type] || '#ddd';
    if (kind === 'sword') {
      // Lunske : l'épée (Buster Sword) vole jusqu'à la cible et l'abat d'un grand coup de taille.
      // Le pivot de la rotation est la poignée : l'élément fait 0×0 et l'image est décalée pour que la poignée soit à l'origine.
      const g = dx >= 0 ? 1 : -1, w = Math.min(440, Math.max(170, b.width * 1.15)), hx = w * 398 / 410, hy = w * 12 / 410;
      const px = x1 - g * b.width * 0.5, py = y1 - b.height * 0.24;
      const tf = (x, y, r, sc) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(g * r).toFixed(0)}deg) scale(${sc})`;
      const el = document.createElement('div');
      el.className = 'du-sword';
      el.innerHTML = `<div class="m" style="transform:scaleX(${-g})"><img src="${I.sword}" alt="" style="width:${w}px;left:${(-hx).toFixed(1)}px;top:${(-hy).toFixed(1)}px"></div>`;
      el.style.left = px + 'px'; el.style.top = py + 'px';
      layer.appendChild(el);
      const sx = x0 - px - g * a.width * 0.2, sy = y0 - py - a.height * 0.1;
      el.animate([
        { transform: tf(sx, sy, -30, 0.5), opacity: 0 },
        { offset: 0.12, opacity: 1 },
        { offset: 0.42, transform: tf(0, -12, -95, 1), opacity: 1, easing: 'cubic-bezier(.75,0,.95,.45)' },
        { offset: 0.56, transform: tf(0, 0, 42, 1.03), opacity: 1 },
        { offset: 0.64, transform: tf(0, 3, 35, 1), opacity: 1 },
        { offset: 0.86, transform: tf(0, 3, 37, 1), opacity: 1 },
        { transform: tf(g * 16, 26, 56, 0.92), opacity: 0 },
      ], { duration: 900, fill: 'forwards', easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => el.remove();
      const hit = 500;
      setTimeout(() => { spawn(layer, '<i class="sl" style="background:linear-gradient(90deg,transparent,#fff 35%,#cfe9ff 55%,transparent);box-shadow:0 0 18px #bfe3ff"></i>', x1, y1, b.width * 1.6,
        [{ transform: `translate(-50%,-50%) rotate(${g * 58}deg) scaleX(0)`, opacity: 1 }, { offset: 0.35, transform: `translate(-50%,-50%) rotate(${g * 58}deg) scaleX(1)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${g * 58}deg) scaleX(1.1)`, opacity: 0 }],
        { duration: 420, easing: 'ease-out' }); }, hit - 40);
      setTimeout(() => sfx.blade(), hit - 210);
      setTimeout(() => {
        for (let i = 0; i < 14; i++) {
          const ang = rnd(0, Math.PI * 2), d = rnd(30, 110);
          spawn(layer, SVG.spark(pick(['#ffffff', '#dfefff', '#ffe9a8'])), x1, y1, rnd(8, 16), [{ transform: T(0, 0, 0, 0.3), opacity: 1 }, { transform: T(Math.cos(ang) * d, Math.sin(ang) * d, rnd(-180, 180), 1), opacity: 0 }],
            { duration: rnd(400, 700), easing: 'cubic-bezier(.2,.7,.4,1)' });
        }
        toEl.classList.remove('bb-jolt'); void toEl.offsetWidth; toEl.classList.add('bb-jolt');
      }, hit);
      return 900;
    }
    const fly = (html, size, n, spread, o = {}) => {
      for (let i = 0; i < n; i++) {
        const ox = rnd(-spread, spread), oy = rnd(-spread, spread);
        spawn(layer, html(), x0, y0, rnd(size[0], size[1]), [
          { transform: T(ox * 0.2, oy * 0.2, 0, 0.4), opacity: 0 }, { offset: 0.15, opacity: 1 },
          { transform: T(dx + ox, dy + oy, o.spin ? rnd(-o.spin, o.spin) : 0, o.grow || 1), opacity: o.keep ? 1 : 0.85 },
        ], { duration: D + rnd(-50, 60), delay: i * (o.stagger || 22), easing: o.ease || 'cubic-bezier(.45,0,.6,1)' }, o.cls || '');
      }
    };
    const pop = (html, n, size, o = {}) => setTimeout(() => {
      for (let i = 0; i < n; i++) {
        const ang = rnd(0, Math.PI * 2), d = rnd(o.dist ? o.dist[0] : 25, o.dist ? o.dist[1] : 85);
        spawn(layer, html(), x1, y1, rnd(size[0], size[1]), [{ transform: T(0, 0, 0, 0.3), opacity: 1 }, { transform: T(Math.cos(ang) * d, Math.sin(ang) * d + (o.grav || 0), rnd(-180, 180), 1), opacity: 0 }],
          { duration: rnd(450, 800), easing: 'cubic-bezier(.2,.7,.4,1)' }, o.cls || '');
      }
    }, D);
    const ring = (c, size, delay = D, w = 4) => setTimeout(() => spawn(layer, `<i class="rg" style="border:${w}px solid ${c};box-shadow:0 0 14px ${c},inset 0 0 10px ${c}"></i>`, x1, y1, size,
      [{ transform: T(0, 0, 0, 0.2), opacity: 1 }, { transform: T(0, 0, 0, 1), opacity: 0 }], { duration: 520, easing: 'ease-out' }), delay);
    const slash = (c, rot, delay) => setTimeout(() => spawn(layer, `<i class="sl" style="background:linear-gradient(90deg,transparent,#fff 40%,${c} 60%,transparent);box-shadow:0 0 14px ${c}"></i>`, x1, y1, b.width * 1.3,
      [{ transform: `translate(-50%,-50%) rotate(${rot}deg) scaleX(0)`, opacity: 1 }, { offset: 0.4, transform: `translate(-50%,-50%) rotate(${rot}deg) scaleX(1)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${rot}deg) scaleX(1.1)`, opacity: 0 }],
      { duration: 380, easing: 'ease-out' }), delay);
    const dot = (cs) => () => `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="${pick(cs)}"/></svg>`;
    switch (type) {
      case 'Eau':
        fly(() => `<svg viewBox="0 0 20 26"><path d="M10 0C10 0 2 11 2 17a8 8 0 0016 0C18 11 10 0 10 0z" fill="${pick(['#6fc3ff', '#a8dcff', '#3d9be0', '#ffffff'])}"/></svg>`, [16, 28], 18, 30, { spin: 40 });
        pop(dot(['#bfe6ff', '#6fc3ff', '#fff']), 14, [6, 12], { grav: 30 }); ring('#8fd2ff', b.width * 1.2); break;
      case 'Feu':
        fly(() => '', [44, 72], 13, 16, { cls: 'flame', stagger: 14, grow: 1.5 });
        pop(() => '', 14, [6, 11], { cls: 'ember', grav: -50, dist: [30, 110] }); ring('#ff8a2e', b.width * 1.3); break;
      case 'Électrik': {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'du-bolt'); layer.appendChild(svg);
        let k = 0; const iv = setInterval(() => {
          const pts = boltPts(x0, y0, x1, y1, Math.hypot(dx, dy) * 0.28), d = toD(pts);
          svg.innerHTML = k % 2 ? '' : `<path class="g" d="${d}"/><path class="m" d="${d}"/><path class="c" d="${d}"/>`;
          if (++k > 7) { clearInterval(iv); svg.remove(); }
        }, 55);
        setTimeout(() => zap(toEl, { burst: 450 }), 200);
        pop(() => SVG.spark(pick(['#fff6a0', '#ffe14d', '#ffffff'])), 10, [10, 18]); return 480;
      }
      case 'Psy':
        for (let i = 0; i < 4; i++) setTimeout(() => spawn(layer, '<i class="rg" style="border:3px solid #c58bff;box-shadow:0 0 12px #b06bff"></i>', x0, y0, 60,
          [{ transform: T(0, 0, 0, 0.4), opacity: 0.9 }, { transform: T(dx, dy, 0, 1.6), opacity: 0 }], { duration: D + 80, easing: 'ease-in' }), i * 90);
        pop(dot(['#e2c4ff', '#b06bff', '#fff']), 10, [6, 10]); ring('#c58bff', b.width * 1.4, D + 150); break;
      case 'Combat':
        setTimeout(() => {
          spawn(layer, '<svg viewBox="0 0 40 40"><path d="M20 0l5 12 13-4-8 11 10 9-13 1 1 13-8-10-8 10 1-13-13-1 10-9-8-11 13 4z" fill="#ffd34d" stroke="#b5652e" stroke-width="2" stroke-linejoin="round"/></svg>', x1, y1, b.width * 0.9,
            [{ transform: T(0, 0, -20, 0.2), opacity: 1 }, { offset: 0.4, transform: T(0, 0, 0, 1.1), opacity: 1 }, { transform: T(0, 0, 10, 1.2), opacity: 0 }], { duration: 520, easing: 'ease-out' });
        }, D - 120);
        ring('#ffd34d', b.width * 1.2, D - 80, 6); pop(dot(['#ffd34d', '#ffffff', '#ff9a3d']), 10, [6, 11], { dist: [40, 110] }); return D;
      case 'Obscurité':
        fly(() => '<i class="dk"></i>', [24, 40], 7, 16, { stagger: 30, grow: 1.3 });
        slash('#9b5cff', -35, D); slash('#5a2bb0', 35, D + 110); pop(dot(['#3a1a6a', '#7b3fe0', '#140a24']), 12, [8, 14]); break;
      case 'Fée':
        fly(() => (Math.random() < 0.5 ? SVG.spark(pick(['#ffd6ec', '#ffffff', '#ff8fc8'])) : SVG.heart(pick(['#ff8fb8', '#ffffff']))), [12, 22], 14, 24, { spin: 120 });
        pop(() => SVG.spark(pick(['#fff', '#ffd6ec'])), 12, [10, 16]); ring('#ff8fc8', b.width * 1.2); break;
      case 'Plante':
        fly(leafHtml, [14, 24], 14, 26, { spin: 360 });
        pop(leafHtml, 10, [12, 18], { grav: 40 }); break;
      case 'Métal':
        fly(() => `<svg viewBox="0 0 20 28"><path d="M10 0 19 9 13 28 3 20 1 7z" fill="${pick(['#d4d6dc', '#9aa0aa', '#ffffff'])}"/></svg>`, [10, 18], 10, 18, { spin: 300 });
        pop(() => SVG.spark(pick(['#ffffff', '#d4d6dc'])), 14, [8, 14], { dist: [30, 100] }); ring('#cfd3da', b.width * 1.1, D, 5); break;
      case 'Dragon':
        fly(() => SVG.spark(pick(['#ffd34d', '#b8932a', '#9b63c4', '#ffffff'])), [14, 24], 16, 30, { spin: 360, stagger: 15 });
        slash('#ffd34d', -20, D); pop(() => '', 10, [7, 12], { cls: 'ember', dist: [30, 100] }); ring('#b8932a', b.width * 1.3); break;
      default:
        ring('#ffffff', b.width * 1.3, D - 60, 5); pop(dot(['#ffffff', '#e8e2f5']), 10, [6, 10]);
    }
    return D;
  }

  // ctl : { me, vsName, mode, send(mv), rematch?(), onExit?(), onEnd?() }
  function openArena(ctl) {
    const me = ctl.me, op = OTHER[me];
    const box = h(`<div class="bb-duel"><div class="du-head"><b class="du-title"></b><span class="du-turn"></span><span class="du-last"></span><span class="sp"></span>
        <button class="bb-btn ghost du-logbtn" title="Afficher ou masquer le journal du duel">📜 Journal</button><button class="bb-btn ghost du-ff">Abandonner</button><button class="bb-x du-close" title="Quitter">✕</button></div>
      <div class="du-main">
        <div class="du-row opp"></div>
        <div class="du-field"><div class="du-act me"></div><div class="du-vs">VS</div><div class="du-act opp"></div></div>
        <div class="du-help"></div>
        <div class="du-bottom"><div class="du-row me"></div><div class="du-actions"></div></div>
      </div>
      <aside class="du-log"></aside><div class="du-fx"></div><div class="du-loupe"><img alt=""></div></div>`);
    win.appendChild(box);   // plein écran
    $('.du-logbtn', box).onclick = () => { box.classList.toggle('logon'); GM_setValue('bb_duellog', box.classList.contains('logon')); };
    if (GM_getValue('bb_duellog', false) && window.innerWidth > 1300) box.classList.add('logon');
    // Loupe : au survol d'une carte, on l'affiche en très grand pour lire son texte
    const loupe = $('.du-loupe', box), limg = $('img', loupe);
    box.addEventListener('mouseover', (e) => {
      const c = e.target.closest('[data-info]');
      if (!c || e.target.closest('.du-info, .du-pick')) { loupe.classList.remove('on'); return; }
      // la carte grossit sur place : la loupe est centrée sur la carte survolée (sans sortir de l'écran)
      const r = c.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      const lh = Math.min(H * 0.92, 980), lw = lh * 961 / 1336;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const left = Math.max(8, Math.min(W - lw - 8, cx - lw / 2)), top = Math.max(8, Math.min(H - lh - 8, cy - lh / 2));
      limg.src = byId[c.dataset.info].img;
      Object.assign(loupe.style, { left: left + 'px', top: top + 'px', height: lh + 'px', transformOrigin: `${cx - left}px ${cy - top}px` });
      loupe.classList.add('on');
    });
    box.addEventListener('mouseout', (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-info]')) loupe.classList.remove('on'); });
    let st = null, lastActive = { a: -1, b: -1 }, autoT = null, ended = false, lastStandMusic = false;
    const exit = () => { clearTimeout(autoT); box.dataset.quit = '1'; box.remove(); if (scene && scene !== 'ambiance') playMusic('ambiance'); if (ctl.onExit) ctl.onExit(); };
    let cardMusic = null;   // musique d'une carte (God Anubis) : la plus prioritaire, jusqu'à la fin du match
    const eventMusic = (name) => { if (!lastStandMusic && !cardMusic && !ended) playMusic(name, true); };
    const lockCardMusic = (m) => { if (cardMusic || ended || !(AUD()[m] || XS.aud[m] || VAUD[m])) return; cardMusic = m; track(m).loop = true; playMusic(m, true); };
    $('.du-close', box).onclick = () => {
      if (ctl.mode === 'spectate') { exit(); return; }
      if (st && !st.winner && !confirmLeave()) return;
      if (st && !st.winner) ctl.send({ t: 'ff' });
      exit();
    };
    $('.du-ff', box).onclick = () => { if (st && !st.winner && confirmLeave()) ctl.send({ t: 'ff' }); };
    function confirmLeave() {
      const b = $('.du-ff', box);
      if (b.dataset.sure) return true;
      b.dataset.sure = '1'; b.textContent = 'Sûr ? Clique encore'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Abandonner'; }, 2500);
      return false;
    }
    // clic sur une carte de l'arène : fiche détaillée
    box.addEventListener('click', (e) => {
      const c = e.target.closest('[data-info]');
      if (!c || e.target.closest('.du-sup.can')) return;
      showInfo(c.dataset.info);
    });
    function showInfo(id) {
      $('.du-info', box) && $('.du-info', box).remove();
      const t = typeOf(id), col = TYPES[t] || '#8a8f99', c = CB[id];
      const body = isSup(id) ? `<p>${esc(SUPS[id])}</p>`
        : `<div class="pvs">${byId[id].pv} PV</div>` + c.atk.map((a) => `<div class="ia" style="--tc:${col}"><b>${esc(a.n)}</b><span>${a.d ? a.d : '—'}</span>${ATK_NOTES(a).length || (a.tags || []).length ? `<small>${esc([...(a.tags || []), ...ATK_NOTES(a)].join(' · '))}</small>` : ''}</div>`).join('')
          + (c.talent ? `<p class="tl"><b>Talent</b> ${esc(c.talent.replace(/^[^:]+:\s*/, ''))}</p>` : '');
      const ov = h(`<div class="du-info"><div class="in"><img src="${esc(byId[id].img)}" alt=""><div class="tx"><span class="tp" style="background:${col}">${TYPE_ICON[t] || ''} ${esc(byId[id].type)}</span><h3>${esc(cname(id))}</h3>${catsOf(id).length ? `<div class="bb-cats">${catChips(id)}</div>` : ''}${body}<button class="bb-btn ghost">Fermer</button></div></div></div>`);
      ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('button')) ov.remove(); });
      box.appendChild(ov);
    }
    // Barre de PV façon Pokémon : la jauge glisse de l'ancienne valeur vers la nouvelle
    const hpMem = {};
    const hpCol = (p) => (p > 50 ? 'linear-gradient(#78f890,#38c858)' : p > 20 ? 'linear-gradient(#f8e070,#e0a800)' : 'linear-gradient(#f88870,#d83020)');
    function plate(side, i, F, t, col) {
      const key = side + i, to = Math.max(0, Math.min(100, (F.hp / F.max) * 100)), from = hpMem[key] == null ? to : hpMem[key];
      hpMem[key] = to;
      return `<div class="du-plate" style="--tc:${col}"><div class="pl-top"><b>${esc(cname(F.id))}</b><span class="tp" style="background:${col};color:${lightType(t) ? '#1a1a1a' : '#fff'}">${TYPE_ICON[t] || ''} ${esc(t)}</span></div>
        <div class="pl-bar"><span class="lbl">PV</span><div class="du-hp"><i data-to="${to}" data-col="${hpCol(to)}" style="width:${from}%;background:${hpCol(from)}"></i></div></div>
        <div class="pl-num">${F.hp}<small> / ${F.max}</small></div></div>`;
    }
    function hpBar(F) { const p = Math.max(0, Math.min(100, (F.hp / F.max) * 100)); return `<div class="du-hp"><i style="width:${p}%;background:${p > 50 ? 'linear-gradient(#6ff59a,#2fbf63)' : p > 25 ? 'linear-gradient(#ffe07a,#f0a81a)' : 'linear-gradient(#ff8a7a,#e0302a)'}"></i><span>${F.hp} / ${F.max} PV</span></div>`; }
    function badges(st, side, F) {
      const P = st.P[side], b = [];
      if (F.atkB > 0) b.push(`<i class="bd up" title="Bonus d'attaque">▲ +${F.atkB} atk</i>`); else if (F.atkB < 0) b.push(`<i class="bd dn" title="Malus d'attaque">▼ −${-F.atkB} atk</i>`);
      if (!blocked(st, side)) P.team.forEach((f) => {   // bonus d'équipe visibles (Balade, Korochiku, Isssoufle… ou talent copié)
        const v = tpOn(f, 'aura');
        if (v && f !== F && !f.gone) b.push(`<i class="bd up" title="Bonus d'équipe (talent de ${esc(cname(f.id))})">▲ +${v} ${esc(cname(f.id))}</i>`);
      });
      if (P.teamAtk) b.push(`<i class="bd up" title="Discours de motivation : toute l'équipe">▲ +${P.teamAtk} discours</i>`);
      if (F.copy) b.push(`<i class="bd up" title="Plagiat : talent copié">📋 ${esc(cname(F.copy))}</i>`);
      if (F.sero) b.push(`<i class="bd st sida" title="SIDA : perd ${SERO_DMG} PV à la fin de chaque tour complet sur le terrain, et le transmet par les attaques « sexe »">SIDA</i>`);
      if (F.sick) b.push(`<i class="bd st inf" title="Infection intestinale sévère : perd ${F.sick} PV par tour jusqu'à sa mort">INFECTION −${F.sick}</i>`);
      if (elsaCut(P, F)) b.push(`<i class="bd up" title="On est là pour s'entraider (Elsa)">🛡 −${P.dmgCut} dégâts subis</i>`);
      if (F.warmT > 0 && tp(F, 'warmCut')) b.push(`<i class="bd sh" title="Échauffement : 1er tour">🔥 −${tp(F, 'warmCut')} dégâts subis</i>`);
      if (st.P[OTHER[side]].react) b.push('<i class="bd pr">⏳ contre ?</i>');
      if (F.age && CB[F.id].atk.some((a) => a.grow)) b.push(`<i class="bd up" title="Plus jamais gagne des dégâts à chaque tour">⏳ +${F.age * 10} Plus jamais</i>`);
      if (P.ban) b.push(`<i class="bd pr" title="Ni attaque, ni carte Dresseur, ni changement">⛔ banni ${P.ban}</i>`);
      if (F.momo) b.push('<i class="bd up" title="+10 PV et +10 atk par tour sur le terrain">🙏 Momoshicoom</i>');
      if (F.oqtf) b.push('<i class="bd pr" title="Expulsé : ne peut revenir qu\'en dernier">✈️ OQTF</i>');
      if (P.noSwitch) b.push(`<i class="bd pr" title="Ne peut pas être changé">⛓ séquestré ${P.noSwitch}</i>`);
      if (F.noSup) b.push('<i class="bd pr" title="Ne peut plus jouer de Dresseur">🥵 milfs</i>');
      if (F.noBalls !== false && CB[F.id].noBalls) b.push('<i class="bd dn" title="Perd 20 PV par tour complet">📉 sans couilles</i>');
      if ((F.extra || []).length) b.push(`<i class="bd up" title="Attaques apprises">📖 +${F.extra.length} attaque${F.extra.length > 1 ? 's' : ''}</i>`);
      if (F.kheyouken) b.push('<i class="bd up" title="Attaque doublée, −50 PV par tour complet">🔥 KHEYOUKEN ×2</i>');
      if (F.ghost) b.push('<i class="bd st ghost" title="Insensible à tout pendant 1 tour, mais ne fait plus de dégâts">👻 GHOSTFAG</i>');
      if (F.blackpill) b.push(`<i class="bd dn" title="−${F.blackpill} PV par tour complet">💊 blackpill −${F.blackpill}</i>`);
      if (st.wand && st.wand.side === side && P.team[st.wand.i] === F) b.push(`<i class="bd st wand" title="Possesseur de la baguette de Scato : attaques « caca » +40${hasTag(F.id, 'caca') ? '' : ' (il n\'a pas d\'attaque caca : il ne peut pas s\'en servir)'}. Si il est vaincu, son vainqueur la récupère.">🪄 BAGUETTE</i>`);
      if (P.split) b.push('<i class="bd sh" title="Dégâts ennemis divisés par 2">🎉 Saint Split</i>');
      if (P.e410) b.push('<i class="bd pr" title="Ses coups de plus de 100 dégâts sont annulés">❌ erreur 410</i>');
      if (P.ddbBonus) b.push(`<i class="bd up" title="Censure (Odoki)">▲ DDB +${P.ddbBonus}</i>`);
      if (F.lost && CB[F.id].atk.some((a) => a.lostDmg)) b.push(`<i class="bd up" title="Relâchement infligera ce total">💢 ${F.lost} PV perdus</i>`);
      if ((F.mul || 1) > 1) b.push(`<i class="bd up" title="Esprit tarax : l'attaque est multipliée">▲ ×${F.mul} atk</i>`);
      if (F.debuff) b.push(`<i class="bd dn" title="Malus d'attaque">▼ −${F.debuff} atk</i>`);
      if (F.shield) b.push('<i class="bd sh" title="Ne subit aucun dégât">🛡 intouchable</i>');
      if (F.charging) b.push('<i class="bd ch" title="Attaque chargée, prête à partir">⚡ chargé</i>');
      if (F.recovering) b.push('<i class="bd rc" title="Ne peut pas attaquer ce tour">💤 repos</i>');
      if (tp(F, 'doom')) b.push(`<i class="bd st can" title="Cancer (Post ou cancer) : il meurt à la fin de son ${tp(F, 'doom')}e tour sur le terrain">CANCER ${Math.max(0, tp(F, 'doom') - F.onField)}</i>`);
      if (P.prison) b.push(`<i class="bd pr" title="Ni attaque ni carte Dresseur">🔒 prison ${P.prison}</i>`);
      if (F.poison) b.push(`<i class="bd st tox" title="Toxico : perd des PV à chaque tour (ne se transmet pas)">TOXICO −${F.poison}</i>`);
      if (P.noCoom) b.push(`<i class="bd pr" title="Attaques « coom » bloquées">🚫 coom ${P.noCoom}</i>`);
      [F.summon, F.summon2].forEach((S) => { if (S) b.push(`<i class="bd up" title="Invocation : attaque avec ${esc(cname(F.id))} (avec ses bonus) et encaisse les coups à sa place">🐉 ${esc(byId[S.id].name)} ${S.hp}/${S.max} PV</i>`); });
      if (F.copy && P.flambeauDone && F.copy === P.flambeau) b.push(`<i class="bd up" title="Passage de flambeau : talent reçu">🔥 ${esc(cname(F.copy))}</i>`);
      if (F.serment) b.push('<i class="bd up" title="+30 atk +30 PV, mais il meurt s\'il utilise une attaque « coom »">⛓ Serment de NNN</i>');
      if (F.mpoison) b.push(`<i class="bd st tox" title="Poison du mage noir : perd ce total chaque tour, sans réduction ni plafond">☠ POISON −${F.mpoison}</i>`);
      if (P.gele) b.push(`<i class="bd pr" title="Biffles et coom gelés (attaques, talents, Dresseurs)">🧊 gèle couilles ${P.gele}</i>`);
      if (P.noSupT) b.push(`<i class="bd pr" title="Ne peut plus jouer de carte Dresseur">🚫 Dresseurs ${P.noSupT}</i>`);
      if (P.regen) b.push(`<i class="bd up" title="Le reste de l'équipe régénère des PV à chaque tour">✚ régén ${P.regen}</i>`);
      if (P.stun) b.push('<i class="bd pr" title="Ne peut pas attaquer ce tour">💫 bloqué</i>');
      return b.join('');
    }
    function activeHtml(st, side) {
      const P = st.P[side];
      let i = P.active, ko = false;
      if (i === -1) { i = lastActive[side]; ko = true; }
      if (i === -1 || i == null) return `<div class="du-role">${side === me ? 'Ton forumeur' : 'Adversaire'}</div><div class="du-empty">${st.phase === 'lead' ? (P.lead === null ? 'choisit…' : 'prêt ✓') : '…'}</div>`;
      lastActive[side] = i;
      const F = P.team[i], c = byId[F.id], t = typeOf(F.id), col = TYPES[t] || '#888';
      const glow = !st.winner && st.phase === 'play' && st.turn === side && !ko ? ' turn' : '';
      return `<div class="du-role">${side === me ? 'Ton forumeur' : 'Adversaire'}</div>
        <div class="du-card${ko || F.ko || F.gone ? ' ko' : ''}${glow}${F.golden ? ' golden' + (F.id === 'dark_dextro_ex' ? ' gsmall' : '') : ''}" style="--tc:${col}" data-side="${side}" data-i="${i}" data-info="${F.id}" title="Voir la carte"><img src="${esc(c.img)}" alt="${esc(c.name)}">${F.golden ? `<div class="du-golden"><img src="${esc(byId[F.golden].img)}" alt=""></div>` : ''}${F.summon ? `<div class="du-summon" title="${esc(byId[F.summon.id].name)}"><img src="${esc(byId[F.summon.id].img)}" alt=""><b>${F.summon.hp}/${F.summon.max}</b></div>` : ''}${F.summon2 ? `<div class="du-summon s2" title="${esc(byId[F.summon2.id].name)}"><img src="${esc(byId[F.summon2.id].img)}" alt=""><b>${F.summon2.hp}/${F.summon2.max}</b></div>` : ''}</div>
        ${plate(side, i, F, t, col)}<div class="du-badges">${badges(st, side, F)}</div>`;
    }
    function rowHtml(st, side) {
      const P = st.P[side];
      const shown = P.active === -1 ? lastActive[side] : P.active;
      const bench = P.team.map((F, i) => i === shown ? '' : `<div class="du-mini${F.ko || F.gone ? ' ko' : ''}" data-side="${side}" data-i="${i}" data-info="${F.id}" title="${esc(cname(F.id))}"><img src="${esc(byId[F.id].img)}" alt=""><span>${F.ko || F.gone ? 'KO' : F.hp + ' PV'}</span></div>`).join('');
      const sups = P.sups.map((s, i) => side === me
        ? `<button class="du-sup${s.used ? ' used' : ''}" data-i="${i}" data-info="${s.id}"><img src="${esc(byId[s.id].img)}" alt=""><span class="lb">${s.used ? 'jouée' : esc(cname(s.id))}</span><span class="tip"><b>${esc(cname(s.id))}</b>${esc(SUPS[s.id])}</span></button>`
        : `<div class="du-sup back${s.used ? ' used' : ''}" ${s.used ? `data-info="${s.id}"` : ''} title="${s.used ? esc(cname(s.id)) + ' (jouée)' : 'Carte Dresseur cachée'}">${s.used ? `<img src="${esc(byId[s.id].img)}" alt="">` : ''}</div>`).join('');
      return `<div class="du-who"><b>${esc(P.name)}</b>${side === me ? ' <small>(toi)</small>' : ''}</div>
        <div class="du-grp"><small>Banc</small><div class="du-bench">${bench || '<em>vide</em>'}</div></div>
        <div class="du-grp r"><small>Dresseurs</small><div class="du-sups">${sups || '<em>aucun</em>'}</div></div>`;
    }
    let lastSig = '';
    function update(nst) {
      const sig = [nst.log.length, nst.turn, nst.phase, nst.pending.join(), nst.react ? 1 : 0, nst.winner || '', nst.P.a.lead, nst.P.b.lead].join('|');
      if (sig === lastSig && st) { st = nst; return; }   // rien n'a changé : on ne reconstruit pas les boutons (sinon des clics se perdent)
      lastSig = sig;
      const prev = st; st = nst;
      if (!box.isConnected) return;
      $('.du-title', box).innerHTML = `${avHtml(ctl.avMe, ctl.mode === 'online' ? st.P[me].name : '')}${esc(st.P[me].name)} contre ${avHtml(ctl.avOp, ctl.mode === 'online' ? st.P[op].name : '')}${esc(st.P[op].name)}`;
      $('.du-row.opp', box).innerHTML = rowHtml(st, op);
      $('.du-row.me', box).innerHTML = rowHtml(st, me);
      $('.du-act.opp', box).innerHTML = activeHtml(st, op);
      $('.du-act.me', box).innerHTML = activeHtml(st, me);
      requestAnimationFrame(() => requestAnimationFrame(() => $$('.du-plate .du-hp i[data-to]', box).forEach((el) => { el.style.width = el.dataset.to + '%'; el.style.background = el.dataset.col; })));
      const lg = $('.du-log', box);
      lg.innerHTML = '<h4>Journal du duel</h4>' + st.log.slice(-80).map((l) => `<p class="${l.c}">${esc(l.t)}</p>`).join('');
      const lastL = st.log[st.log.length - 1]; $('.du-last', box).textContent = lastL ? lastL.t : '';
      lg.scrollTop = lg.scrollHeight;
      const spec = ctl.mode === 'spectate', mine = spec ? [] : legal(st, me), myTurn = !spec && toMove(st).includes(me);
      const tt = $('.du-turn', box);
      tt.textContent = st.winner ? '' : spec ? `👁 Tour de ${st.P[toMove(st)[0] || st.turn] ? st.P[toMove(st)[0] || st.turn].name : '…'}` : st.phase === 'lead' ? 'Choisissez vos forumeurs de départ' : myTurn ? (st.pending.length ? 'Envoie un nouveau forumeur' : 'À toi de jouer !') : (ctl.mode === 'ai' ? 'L\'ordi réfléchit…' : `Au tour de ${st.P[op].name}…`);
      tt.classList.toggle('mine', myTurn && !st.winner);
      drawActions(mine, myTurn);
      askPrompts(mine);
      $$('.du-sup:not(.back)', box).forEach((b) => {
        const i = +b.dataset.i, ok = mine.some((m) => m.t === 'sup' && m.i === i);
        b.classList.toggle('can', ok);
        { const w0 = !ok && !b.classList.contains('used') ? supBlock(st, me, i) : null; b.classList.toggle('frozen', !!(w0 && w0.startsWith('Gèle'))); }
        if (!ok && !b.classList.contains('used') && st.phase === 'play' && st.turn === me && st.P[me].active >= 0) { const why = supBlock(st, me, i); if (why) b.querySelector('.tip').insertAdjacentHTML('beforeend', `<em>${esc(why)}</em>`); }
        b.onclick = (e) => {
          if (!ok) return; e.stopPropagation(); sfx.flip();
          const js = mine.filter((m) => m.t === 'sup' && m.i === i && m.j != null);
          if (js.length) return pickCoomer(i, js);
          ctl.send({ t: 'sup', i });
        };
      });
      $('.du-pick', box) && $('.du-pick', box).remove();
      const picks = mine.filter((m) => m.t === 'lead' || m.t === 'next');
      if (picks.length) showPick(picks);
      animate(prev, st);
      if (!spec && !st.winner && !lastStandMusic && !cardMusic && st.phase === 'play' && st.P[me].team.filter((f) => !f.ko && !f.gone).length === 1) { lastStandMusic = true; playMusic('dernier'); }
      if (st.winner && !ended) { ended = true; setTimeout(() => showEnd(), 1100); }
    }
    // Questions automatiques : contrer une Volée pornographique, jouer Pompes funèbres quand Cadavre Rôti est tombé
    let asked = {};
    function ask(key, img, title, text, yes, no, onYes, onNo) {
      if ($('.du-ask', box) && $('.du-ask', box).dataset.k === key) return;
      $('.du-ask', box) && $('.du-ask', box).remove();
      const a = h(`<div class="du-ask" data-k="${key}"><img src="${esc(img)}" alt=""><div><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row"><button class="bb-btn gold">${esc(yes)}</button><button class="bb-btn ghost">${esc(no)}</button></div></div></div>`);
      const [by, bn] = $$('button', a);
      by.onclick = () => { a.remove(); sfx.flip(); onYes(); };
      bn.onclick = () => { a.remove(); if (onNo) onNo(); };
      box.appendChild(a);
    }
    function askPrompts(mine) {
      if (ctl.mode === 'spectate' || st.winner) { $('.du-ask', box) && $('.du-ask', box).remove(); return; }
      if (mine.some((m) => m.t === 'react')) {
        ask('react' + st.log.length, byId.anti_coom.img, 'Volée pornographique en approche !', `${st.P[op].name} t'envoie une volée de contenus porno. Contrer avec « Anti-Coom » ? La volée est bloquée et ses attaques « coom » le sont aussi pendant 5 tours.`,
          'Contrer avec Anti-Coom', 'Laisser passer', () => ctl.send({ t: 'react' }), () => ctl.send({ t: 'noreact' }));
        return;
      }
      const $a = $('.du-ask', box); if ($a && $a.dataset.k.startsWith('react')) $a.remove();
      const pi = st.P[me].sups.findIndex((x) => x.id === 'pompes_funebres');
      if (pi >= 0 && !asked.pompes && mine.some((m) => m.t === 'sup' && m.i === pi)) {
        asked.pompes = true;
        ask('pompes', byId.pompes_funebres.img, 'Cadavre Rôti est tombé…', 'Attendez ?! Son cadavre peut encore servir : jouer « Pompes funèbres » maintenant (le forumeur adverse perd 60 PV) ?',
          'Jouer Pompes funèbres', 'Plus tard', () => ctl.send({ t: 'sup', i: pi }));
      }
    }
    function preview(dmg) {
      const hp = $('.du-act.opp .du-hp', box), O = st.P[op], D = O.team[O.active];
      if (!hp || !D) return;
      const cur = (D.hp / D.max) * 100, after = (Math.max(0, D.hp - dmg) / D.max) * 100;
      let pv = $('.pv', hp); if (!pv) { pv = h('<b class="pv"></b>'); hp.appendChild(pv); }
      pv.style.left = after + '%'; pv.style.width = (cur - after) + '%';
    }
    const clearPreview = () => { const pv = $('.du-act.opp .du-hp .pv', box); if (pv) pv.remove(); };
    function drawActions(mine, myTurn) {
      const bar = $('.du-actions', box), help = $('.du-help', box);
      clearTimeout(autoT);
      help.innerHTML = '';
      if (st.winner) { bar.innerHTML = ''; return; }
      if (ctl.mode === 'spectate') { bar.innerHTML = '<div class="du-waiting">👁 Mode spectateur</div>'; return; }
      if (st.react) { bar.innerHTML = st.react.side === me ? '' : `<div class="du-waiting"><span class="du-dots"><i></i><i></i><i></i></span>${esc(st.P[op].name)} décide s'il contre…</div>`; return; }
      if (st.phase !== 'play' || st.pending.length || st.turn !== me) {
        bar.innerHTML = myTurn ? '' : `<div class="du-waiting"><span class="du-dots"><i></i><i></i><i></i></span>${ctl.mode === 'ai' ? 'L\'ordi réfléchit' : esc(st.P[op].name) + ' réfléchit'}</div>`;
        return;
      }
      const P = st.P[me], A = P.team[P.active], O = st.P[op], D = O.team[O.active];
      const canSup = mine.some((m) => m.t === 'sup');
      help.innerHTML = `<span class="st ${canSup || mine.some((m) => m.t === 'switch') ? 'on' : 'off'}"><b>1</b>${canSup ? 'Carte Dresseur ou changement (facultatif)' : mine.some((m) => m.t === 'switch') ? 'Changer de forumeur (facultatif)' : P.supThisTurn ? 'Carte Dresseur jouée' : 'Aucune carte Dresseur jouable'}</span><span class="ar">›</span><span class="st on"><b>2</b>Choisis une attaque</span>`;
      bar.innerHTML = '';
      const t = typeOf(A.id), col = TYPES[t] || '#888';
      const evoSup = mine.find((m) => m.t === 'sup' && Object.values(EVOS).some((e) => e.sup === P.sups[m.i].id && e.base === A.id));   // seulement si CE forumeur peut évoluer avec cette carte
      if (evoSup) {
        const eb = h(`<button class="du-evo">✨ FAIRE ÉVOLUER ✨<br><small style="font-size:12px">avec « ${esc(cname(P.sups[evoSup.i].id))} »</small></button>`);
        eb.onclick = () => { sfx.flip(); ctl.send({ t: 'sup', i: evoSup.i }); };
        bar.appendChild(eb);
      }
      atksOf(A).forEach((a, i) => {
        if (a.learn && !P.learned[a.learn]) return;   // attaque pas encore apprise : on ne l'affiche pas
        const ok = mine.some((m) => m.t === 'atk' && m.i === i), why = attackBlock(st, me, i), dmg = calcDmg(st, me, i);
        const charging = a.charge && !A.charging;
        const ko = ok && D && (a.d || a.oneShot) && !charging && dmg > 0 && dmg * (a.hits || 1) >= D.hp;
        const big = charging ? '⚡' : a.oneShot ? (ok ? String(dmg) : '☠') : a.d ? String(dmg) + (a.hits > 1 ? '×' + a.hits : '') : a.heal ? '+' + a.heal : a.healTeam ? '+' + a.healTeam : a.sick ? '☠' : '★';
        const sub = charging ? 'charger' : a.oneShot ? 'KO direct' : a.d ? (dmg !== a.d ? `dégâts (base ${a.d})` : 'dégâts') : a.heal || a.healTeam ? 'PV' : 'effet';
        const chips = [...(a.tags || []), ...ATK_NOTES(a)].map((x) => `<i>${esc(x)}</i>`).join('');
        const cd = a.needField ? Math.max(0, a.needField - (A.rounds || 0)) : 0;
        const frozen = !ok && why && why.startsWith('Gèle'), white = a.n === 'Rasencoom' || a.n === 'God Hand';
        const b = h(`<button class="du-atk${lightType(t) || white ? ' lt' : ''}${a.needField && !cd ? ' fire' : ''}${frozen ? ' frozen' : ''}${white ? ' white' : ''}" style="--tc:${white ? '#f4f4f8' : col}">${frozen ? '<span class="lock">🔒</span>' : ''}${cd ? `<span class="cd" title="Tours complets restants avant de pouvoir l'utiliser">${cd}</span>` : ''}
          <span class="ic">${TYPE_ICON[t] || '⭐'}</span>
          <span class="nm"><b>${esc(a.n)}</b>${chips ? `<span class="chips">${chips}</span>` : ''}${!ok && why ? `<em>${esc(why)}</em>` : ''}</span>
          <span class="dm">${big}<small>${sub}</small></span>${ko ? '<span class="ko">KO !</span>' : ''}</button>`);
        b.disabled = !ok;
        b.onclick = () => {
          clearPreview();
          if (a.sacrifice) return pickSacrifice(i);   // God Hand : choisir l'équipier sacrifié
          ctl.send({ t: 'atk', i });
        };
        if (ok && (a.d || a.oneShot) && !charging) { const pd = dmg * (a.hits || 1); b.onmouseenter = () => preview(pd); b.onfocus = () => preview(pd); b.onmouseleave = clearPreview; b.onblur = clearPreview; }
        bar.appendChild(b);
      });
      mine.filter((m) => m.t === 'tower').forEach((m) => {   // Tour de coom
        const f = P.team[m.j], a = atksOf(f)[m.i];
        const b = h(`<button class="du-atk" style="--tc:#e8e8f0"><span class="ic">🗼</span><span class="nm"><b>${esc(a.n)}</b><span class="chips"><i>${esc(cname(f.id))} depuis la tour</i></span></span><span class="dm">★<small>en plus</small></span></button>`);
        b.onclick = () => ctl.send({ t: 'tower', j: m.j, i: m.i });
        bar.appendChild(b);
      });
      const swaps = mine.filter((m) => m.t === 'switch');
      if (swaps.length) {
        const sw = h('<button class="bb-btn ghost du-pass" title="Rappeler ton forumeur sur le banc et en envoyer un autre (1 fois par tour, tu peux attaquer ensuite)">🔄 Changer</button>');
        sw.onclick = () => showPick(swaps, true);
        bar.appendChild(sw);
      }
      const pass = h('<button class="bb-btn ghost du-pass" title="Finir ton tour sans attaquer">Passer</button>');
      pass.onclick = () => ctl.send({ t: 'pass' });
      bar.appendChild(pass);
      if (mine.every((m) => m.t === 'pass' || m.t === 'ff')) {
        help.innerHTML = `<span class="st off">${P.ban ? '⛔ Tu es banni (Gladosed) : ce tour est perdu.' : P.prison ? '🔒 Tu es en prison : ce tour est perdu.' : P.stun ? '💫 Tu es bloqué ce tour.' : 'Aucune action possible : ton tour passe.'}</span>`;
        autoT = setTimeout(() => ctl.send({ t: 'pass' }), 1800);
      }
    }
    function pickCoomer(i, js) {
      const P = st.P[me];
      $('.du-pick', box) && $('.du-pick', box).remove();
      if (INVOC[P.sups[i].id]) {
        const ov = h('<div class="du-pick"><h3>Quelle forme de Kaido invoquer ?</h3><p class="bb-muted">Kaido attaque en même temps que Thuin et encaisse les coups à sa place.</p><div class="du-pick-row"></div><button class="bb-btn ghost du-cancel">Annuler</button></div>');
        $('.du-cancel', ov).onclick = () => ov.remove();
        js.forEach((m) => { const c = byId[INVOC[P.sups[i].id][m.j]];
          const b = h(`<button class="du-pick-c"><img src="${esc(c.img)}" alt=""><b>${esc(c.name)}</b><span>${c.pv} PV</span></button>`);
          b.onclick = () => { ov.remove(); ctl.send({ t: 'sup', i, j: m.j }); }; $('.du-pick-row', ov).appendChild(b); });
        box.appendChild(ov); return;
      }
      const ser = P.sups[i].id === 'serment_nnn';
      const ov = h(ser ? '<div class="du-pick"><h3>Serment de NNN : qui prête serment ?</h3><p class="bb-muted">+30 atk et +30 PV, mais il meurt s\'il coom.</p><div class="du-pick-row"></div><button class="bb-btn ghost du-cancel">Annuler</button></div>'
        : '<div class="du-pick"><h3>Tour de coom : quel coomer monte dans la tour ?</h3><p class="bb-muted">Ses attaques « coom » apparaîtront à côté des tiennes ce tour-ci (avant ou après ton attaque).</p><div class="du-pick-row"></div><button class="bb-btn ghost du-cancel">Annuler</button></div>');
      $('.du-cancel', ov).onclick = () => ov.remove();
      js.forEach((m) => { const F = P.team[m.j], c = byId[F.id];
        const b = h(`<button class="du-pick-c"><img src="${esc(c.img)}" alt=""><b>${esc(c.name)}</b><span>${F.hp}/${F.max} PV</span></button>`);
        b.onclick = () => { ov.remove(); ctl.send({ t: 'sup', i, j: m.j }); }; $('.du-pick-row', ov).appendChild(b); });
      box.appendChild(ov);
    }
    function pickSacrifice(i) {
      const P = st.P[me], opts = legal(st, me).filter((m) => m.t === 'atk' && m.i === i && m.j != null);
      $('.du-pick', box) && $('.du-pick', box).remove();
      const ov = h('<div class="du-pick"><h3>God Hand : qui sacrifier ?</h3><p class="bb-muted">Cet équipier sera éliminé pour le nectar divin.</p><div class="du-pick-row"></div><button class="bb-btn ghost du-cancel">Annuler</button></div>');
      $('.du-cancel', ov).onclick = () => ov.remove();
      opts.forEach((m) => {
        const F = P.team[m.j], c = byId[F.id];
        const b = h(`<button class="du-pick-c"><img src="${esc(c.img)}" alt=""><b>${esc(c.name)}</b><span>${F.hp}/${F.max} PV</span></button>`);
        b.onclick = () => { ov.remove(); ctl.send({ t: 'atk', i, j: m.j }); };
        $('.du-pick-row', ov).appendChild(b);
      });
      box.appendChild(ov);
    }
    function showPick(picks, swap) {
      const P = st.P[me];
      $('.du-pick', box) && $('.du-pick', box).remove();
      const ov = h(`<div class="du-pick"><h3>${swap ? 'Qui envoyer à la place ?' : st.phase === 'lead' ? 'Choisis ton forumeur de départ' : 'Ton forumeur est hors combat : envoie le suivant'}</h3><p class="bb-muted">Clique sur une carte. Survole-la pour voir ses attaques.</p><div class="du-pick-row"></div>${swap ? '<button class="bb-btn ghost du-cancel">Annuler</button>' : ''}</div>`);
      if (swap) $('.du-cancel', ov).onclick = () => ov.remove();
      const row = $('.du-pick-row', ov);
      P.team.forEach((F, i) => {
        if (swap && i === P.active) return;
        const ok = picks.some((m) => m.i === i), c = byId[F.id], t = typeOf(F.id);
        const why = F.ko || F.gone ? 'hors combat' : !ok && CB[F.id].req ? 'condition : ' + REQ_TXT[CB[F.id].req] : '';
        const b = h(`<button class="du-pick-c${ok ? '' : ' no'}" style="--tc:${TYPES[t] || '#888'}" title="${esc(cardTip(F.id))}"><img src="${esc(c.img)}" alt=""><b>${esc(c.name)}</b><span>${TYPE_ICON[t] || ''} ${F.hp}/${F.max} PV</span>${why ? `<em>${esc(why)}</em>` : ''}</button>`);
        b.disabled = !ok;
        b.onclick = () => { sfx.flip(); ov.remove(); ctl.send({ t: swap ? 'switch' : st.phase === 'lead' ? 'lead' : 'next', i }); };
        row.appendChild(b);
      });
      box.appendChild(ov);
    }
    function floatNum(el, txt, cls) {
      if (!el) return;
      const r = el.getBoundingClientRect(), br = box.getBoundingClientRect();
      const n = h(`<div class="du-num ${cls}">${txt}</div>`);
      n.style.transform = 'translateY(-50%)'; n.style.left = '0px'; n.style.top = (r.top - br.top + r.height * 0.35) + 'px';
      box.appendChild(n);
      const w = n.offsetWidth || 60, cx = r.left - br.left + r.width / 2;
      n.style.left = Math.max(4, Math.min(br.width - w - 4, cx - w / 2)) + 'px';
      setTimeout(() => n.remove(), 1300);
    }
    function callout(text, type) {
      const col = TYPES[type] || '#ffd25a';
      const c = h(`<div class="du-call" style="--tc:${col}">${TYPE_ICON[type] || ''} ${esc(text)}</div>`);
      box.appendChild(c); setTimeout(() => c.remove(), 1300);
    }
    function animate(prev, st) {
      if (!prev) return;
      const sel = (side, i) => $(`.du-card[data-side="${side}"][data-i="${i}"]`, box) || $(`.du-mini[data-side="${side}"][data-i="${i}"]`, box);
      let t = 0;
      (st.ev || []).forEach((e) => {
        const at = t;
        if (e.k === 'atk') t += reduceMotion() ? 200 : 560; else if (e.k === 'dmg' || e.k === 'heal') t += 160; else if (e.k === 'sup' && e.id === 'appel_dragon' && !reduceMotion()) t += 2900; else if (e.k === 'sup' && e.id === 'elu' && !reduceMotion()) t += 1600; else if (e.k === 'evolve' && e.id === 'cinossonic_prime' && !reduceMotion()) t += 4500; else t += 240;
        setTimeout(() => {
          if (!box.isConnected) return;
          if (e.k === 'atk') {
            const type = typeOf(e.id || ''), from = $(`.du-act.${e.side === me ? 'me' : 'opp'} .du-card`, box), to = $(`.du-act.${e.side === me ? 'opp' : 'me'} .du-card`, box);
            if (from) { from.classList.remove('lunge-r', 'lunge-l'); void from.offsetWidth; from.classList.add(e.side === me ? 'lunge-r' : 'lunge-l'); }
            callout(e.name, type);
            const atkDef = CB[e.id] && CB[e.id].atk.find((x) => x.n === e.name);
            attackFx(box, from, to, type, atkDef && atkDef.fx);
            sfx.whoosh();
          }
          if (e.k === 'dmg') { const c = sel(e.side, e.i); floatNum(c, e.v ? '−' + e.v : '0', 'dmg'); if (c && e.v) { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } if (e.v) sfx.hit(e.v); }
          if (e.k === 'heal') { floatNum(sel(e.side, e.i), '+' + e.v, 'heal'); sfx.chime(); }
          if (e.k === 'ko') { const c = sel(e.side, e.i); if (c) c.classList.add('ko', 'fall'); sfx.ko(); }
          if (e.k === 'enter') { const c = sel(e.side, e.i); if (c) c.classList.add('enter'); const F = st.P[e.side] && st.P[e.side].team[e.i]; if (F && byId[F.id] && byId[F.id].music) lockCardMusic(byId[F.id].music); else if (F && F.id === 'eternalglace') eventMusic('eternal'); }
          if (e.k === 'evolve' && byId[e.id] && byId[e.id].music) lockCardMusic(byId[e.id].music);
          else if (e.k === 'evolve') { const xk = Object.keys(XS.aud).find((k) => k !== 'bravo' && e.id.startsWith(k)); eventMusic(xk || 'evolution'); }
          if (e.k === 'sup' && e.id === 'kheyouken') playShot('kheyouken', 0.9);
          if (e.k === 'evolve' && e.id === 'cinossonic_prime') { playShot('cino_evo', 0.9); const c = sel(e.side, e.i); duelSaiyan(box, () => { if (c) { c.classList.add('enter', 'bb-jolt'); zap(c, { burst: 900 }); floatNum(c, 'ÉVOLUTION !', 'heal'); } }); return; }
          if (e.k === 'evolve') { const c = sel(e.side, e.i); if (c) { c.classList.add('enter', 'bb-jolt'); zap(c, { burst: 1200 }); floatNum(c, 'ÉVOLUTION !', 'heal'); } sfx.roar(); setTimeout(() => sfx.zap(), 300); }
          if (e.k === 'sup') {
            const lp = $('.du-loupe', box); if (lp) lp.classList.remove('on');   // la loupe ne doit pas cacher l'animation
            const big = h(`<div class="du-supfly"><img src="${esc(byId[e.id].img)}" alt=""><span>${esc(SUPS[e.id])}</span></div>`);
            box.appendChild(big); setTimeout(() => big.remove(), 2000); sfx.flip();
            if (e.id === 'appel_dragon' && !reduceMotion()) {   // le dragon doré surgit, rejoint Korochiku puis frappe l'adversaire
              const layer = $('.du-fx', box), ki = st.P[e.side].team.findIndex((f) => f.id === 'korochiku'), kel = sel(e.side, ki);
              const foe = $(`.du-act.${e.side === me ? 'opp' : 'me'} .du-card`, box);
              if (layer && kel) {
                const lr = layer.getBoundingClientRect(), kr = kel.getBoundingClientRect(), W = layer.clientWidth, H = layer.clientHeight;
                const kx = kr.left - lr.left + kr.width / 2, ky = kr.top - lr.top + kr.height * 0.4;
                setTimeout(() => {
                  sfx.roar();
                  dragonFlight(layer, [[W * 0.5, -120], [W * 0.82, H * 0.22], [W * 0.5, H * 0.5], [W * 0.15, H * 0.3], [kx + (kx < W / 2 ? 110 : -110), ky - 120], [kx, ky]],
                    { dur: 1500, size: Math.max(13, Math.min(24, W / 55)), onEnd: () => {
                      goldBurst(layer, kx, ky, 0.8); kel.classList.remove('bb-jolt'); void kel.offsetWidth; kel.classList.add('bb-jolt'); sfx.zap();
                      if (!foe) return;
                      // le dragon repart de Korochiku et fond sur l'adversaire
                      const fr = foe.getBoundingClientRect(), fx = fr.left - lr.left + fr.width / 2, fy = fr.top - lr.top + fr.height / 2;
                      setTimeout(() => { sfx.roar(); dragonFlight(layer, [[kx, ky], [kx + (fx - kx) * 0.35, Math.min(ky, fy) - H * 0.25], [fx - (fx - kx) * 0.15, fy - 60], [fx, fy]],
                        { dur: 800, size: Math.max(13, Math.min(24, W / 55)), onEnd: () => { goldBurst(layer, fx, fy, 1.3); flash(box, 'gold'); foe.classList.remove('bb-jolt'); void foe.offsetWidth; foe.classList.add('bb-jolt'); sfx.hit(90); } }); }, 100);
                    } });
                }, 350);
              }
            }
          }
          if (e.k === 'turn' && e.side === me && !st.winner) sfx.tick();
        }, at);
      });
    }
    function showEnd() {
      const spec = ctl.mode === 'spectate', won = st.winner === me;
      if (!spec) {   // déblocages de fin de duel
        const toks = [], ids = [...new Set(st.P[me].team.map((f) => f.id).concat(st.P[me].team.map((f) => (EVOS[f.id] ? EVOS[f.id].base : f.id))))].sort();
        ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => toks.push(`team:${a}+${b}`)));
        const opp = st.P[OTHER[me]].team, fem = opp.filter((f) => f.ko && (FEMMES.includes(f.id) || (EVOS[f.id] && FEMMES.includes(EVOS[f.id].base)))).length;
        updSave((s) => {
          s.pl = s.pl || {}; s.fk = s.fk || 0;
          [...new Set(st.P[me].team.map((f) => f.id))].forEach((id) => { s.pl[id] = (s.pl[id] || 0) + 1; if (s.pl[id] % 5 === 0) toks.push(`play:${id}:${s.pl[id]}`); });
          for (let x = s.fk + 1; x <= s.fk + fem; x++) if (x % 5 === 0) toks.push('fk:' + x);
          s.used = Array.isArray(s.used) ? s.used : [];   // forumeurs différents déjà utilisés en duel (Ginjo-Kugo)
          st.P[me].team.forEach((f) => { const b = EVOS[f.id] ? EVOS[f.id].base : f.id; if (!s.used.includes(b)) s.used.push(b); });
          if (s.used.length >= 30) toks.push('used:30');
          s.fk += fem;
        });
        updSave((s) => {
          st.P[me].team.forEach((f) => { if (!f.kills) return; const o = s.ko[f.id] || 0, n = o + f.kills; s.ko[f.id] = n; for (let x = o + 1; x <= n; x++) toks.push(`ko:${f.id}:${x}`); });
          if (ctl.mode === 'online') { s.kon = s.kon || {}; st.P[me].team.forEach((f) => { if (!f.kills) return; const o = s.kon[f.id] || 0, n = o + f.kills; s.kon[f.id] = n; for (let x = o + 1; x <= n; x++) toks.push(`kon:${f.id}:${x}`); }); }
          s.kd = s.kd || {};   // adversaires vaincus (forme de base)
          opp.forEach((f) => { if (!f.ko) return; const b = EVOS[f.id] ? EVOS[f.id].base : f.id; s.kd[b] = (s.kd[b] || 0) + 1; toks.push(`kd:${b}:${s.kd[b]}`); });
        });
        if (st.P[me].big500) toks.push('big500');
        VLT.tryTokens(toks);
        { const P0 = st.P[me], ids = [...new Set(P0.team.map((f) => (EVOS[f.id] ? EVOS[f.id].base : f.id)).concat(P0.team.map((f) => f.id)))];
          const msgs = duelRewards({ won, online: ctl.mode === 'online', bot: !!ctl.bot, kos: opp.filter((f) => f.ko || f.gone).length, sups: P0.sups.filter((x) => x.used).length, ids });
          if (msgs.length) setTimeout(() => toast(msgs.join(' · '), msgs.length > 1), 900);
          refreshFab(); }
      }
      (won || spec ? sfx.win : sfx.lose)();
      if (!spec && won) playMusic('victoire'); else if (scene && scene !== 'ambiance') playMusic('ambiance');
      const ov = h(`<div class="du-end ${won || spec ? 'w' : 'l'}"><h2>${spec ? esc(st.P[st.winner].name) + ' gagne !' : won ? 'Victoire !' : 'Défaite…'}</h2><p>${esc(st.log.length ? st.log[st.log.length - 1].t : '')}</p><div class="row"></div></div>`);
      if (ctl.rematch) { const r = h('<button class="bb-btn gold">Revanche</button>'); r.onclick = () => ctl.rematch(); $('.row', ov).appendChild(r); }
      const q = h('<button class="bb-btn ghost">Retour</button>'); q.onclick = exit; $('.row', ov).appendChild(q);
      box.appendChild(ov);
      if (won && !reduceMotion()) { const L2 = $('.du-fx', box); burst(L2, L2.clientWidth / 2, L2.clientHeight * 0.4, 40, () => SVG.spark(pick(['#ffd25a', '#fff', '#ff8fc8', '#6fd6ff'])), { dist: [120, 420], size: [12, 24], grav: 200 }); }
      if (ctl.onEnd) ctl.onEnd(won);
    }
    box.addEventListener('error', (e) => { if (e.target.classList && e.target.classList.contains('bb-av')) e.target.remove(); }, true);
    return { update, close: exit, alive: () => box.isConnected, box, setAv(u) { if (ctl.avOp !== u) { ctl.avOp = u; if (st) $('.du-title', box).innerHTML = `${avHtml(ctl.avMe, ctl.mode === 'online' ? st.P[me].name : '')}${esc(st.P[me].name)} contre ${avHtml(ctl.avOp, ctl.mode === 'online' ? st.P[op].name : '')}${esc(st.P[op].name)}`; } } };
  }

  /* ======================================================================
   *  DUELS EN LIGNE — Firebase Realtime Database (API REST, connexion anonyme)
   *  Colle ici la configuration de ton projet Firebase :
   * ==================================================================== */
  const FIREBASE = {
    apiKey: 'AIzaSyBNGl8Ust8f4qBvic6fOsSRyswakz8wzZY',
    databaseURL: 'https://cartes-nnn-2026-default-rtdb.europe-west1.firebasedatabase.app',
  };
  // Trophées façon Clash Royale : on gagne des trophées en battant d'autres joueurs en duel en ligne, on en perd en perdant.
  // Plus l'adversaire a de trophées par rapport à toi, plus la victoire rapporte. Les arènes se débloquent par paliers.
  const ARENAS = [
    { t: 0,    icon: '🛏️', name: 'Chambre d\'ado' },
    { t: 200,  icon: '🍜', name: 'Cuisine de maman' },
    { t: 500,  icon: '🚽', name: 'Toilettes du lycée' },
    { t: 900,  icon: '🖥️', name: 'Cave du forum' },
    { t: 1400, icon: '🧘', name: 'Temple de la Chasteté' },
    { t: 2000, icon: '🏔️', name: 'Montagne de l\'Abstinence' },
    { t: 2800, icon: '🔥', name: 'Sanctuaire du NNN' },
    { t: 4000, icon: '👑', name: 'Ligue des kheys légendaires' },
  ];
  const arenaIdx = (t) => { let k = 0; ARENAS.forEach((a, i) => { if (t >= a.t) k = i; }); return k; };
  function trophyDelta(mine, theirs, won) {
    const E = 1 / (1 + Math.pow(10, (theirs - mine) / 300));   // chance de gagner selon l'écart de trophées
    const d = Math.max(10, Math.round(60 * (won ? 1 - E : E)));
    return won ? d : -d;
  }
  // Trophées d'un joueur : si son dossier n'en a pas encore (anciennes parties), on les déduit de ses victoires et défaites (≈30 par match)
  const trOf = (v) => (v && v.t != null ? v.t : Math.max(0, ((v && v.w) || 0) - ((v && v.l) || 0)) * 30);
  // Cartes de récompense (jamais dans les boosters)
  function grantCard(id, msg) {
    if (!byId[id]) return;
    msg = msg || XS.msg[id] || VMSG[id] || `🎁 Carte secrète débloquée : « ${cname(id)} » !`;
    const got = update((s) => { if (s.cards[id] && s.cards[id].n) return false; s.cards[id] = { n: 1, holo: 1, first: Date.now(), last: Date.now() }; return true; });
    if (got) {
      toast(msg, true); sfx.win();
      const m = byId[id].music;   // 1re obtention : sa musique se joue
      if (m && (VAUD[m] || XS.aud[m]) && SND.music) { const a = track(m); a.loop = false; a.currentTime = 0; playMusic(m, true); }
    }
  }
  // Cartes secrètes : chiffrées, la clé se retrouve seulement en remplissant la condition
  const VMSG = XS.msg || {}, VAUD = XS.aud;
  const VLT = {
    tryTokens(toks) {
      toks.forEach((t) => { const id = XS.unlock[t]; if (id && byId[id]) grantCard(id, byId[id].rarity === 'secret' ? `🌈 Collection complète ! Tu débloques la carte secrète « ${byId[id].name} » !` : undefined); });
      return Promise.resolve();
    },
    restore() {}, keysFor() { return {}; }, async adopt() {},
  };
  const GAME_V = 'V5';   // nom officiel de la version (affiché dans le jeu)
  const RULES_V = '2.22';   // version des règles : deux joueurs doivent avoir la même pour s'affronter en ligne
  const NET = (() => {
    const enabled = () => /^AIza/.test(FIREBASE.apiKey) && /^https:\/\/.+(firebaseio\.com|firebasedatabase\.app)\/?$/.test(FIREBASE.databaseURL);
    const DB = () => FIREBASE.databaseURL.replace(/\/$/, '');
    const ONLINE_MS = 75000, INVITE_MS = 60000, IDLE_MS = 120000, TOUR_MAX = 8;
    let mine = null, auth = null, authP = null, presT = null, invT = null, tourT = null, started = false, lastErr = '', current = null, currentOpp = '', players = [], board = [], panelEl = null, panelTeam = null;
    let outgoing = null;            // invitation envoyée en attente : { to, id, cancel() }
    let tours = [], myTour = GM_getValue('bb_mytour', '') || null;
    const setMy = (v) => { myTour = v || null; GM_setValue('bb_mytour', myTour || ''); };   // tournois visibles et celui auquel je participe
    const seenInv = new Set(), pendingInv = {}, invBox = {};
    function http(method, url, body, form) {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method, url, timeout: 15000,
          headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
          data: body == null ? undefined : form ? body : JSON.stringify(body),
          onload: (r) => {
            let j = null; try { j = r.responseText ? JSON.parse(r.responseText) : null; } catch (e) { j = null; }
            if (r.status >= 200 && r.status < 300) resolve(j);
            else reject(new Error((j && j.error && (j.error.message || j.error)) || ('HTTP ' + r.status)));
          },
          onerror: () => reject(new Error('réseau')), ontimeout: () => reject(new Error('délai dépassé')),
        });
      });
    }
    // Connexion : une seule demande à la fois (sinon plusieurs comptes anonymes pouvaient être créés en parallèle)
    function token() {
      if (auth && Date.now() < auth.exp - 60000) return Promise.resolve(auth);
      if (authP) return authP;
      authP = (async () => {
        const saved = (() => { try { return JSON.parse(GM_getValue('bb_fb_auth', 'null')); } catch (e) { return null; } })();
        let a = null;
        for (let k = 0; k < 2 && !a && saved && saved.refresh; k++) {
          try {
            const r = await http('POST', `https://securetoken.googleapis.com/v1/token?key=${FIREBASE.apiKey}`, `grant_type=refresh_token&refresh_token=${encodeURIComponent(saved.refresh)}`, true);
            a = { uid: r.user_id, idToken: r.id_token, exp: Date.now() + (+r.expires_in) * 1000, refresh: r.refresh_token };
          } catch (e) { if (k === 0) await new Promise((res) => setTimeout(res, 1500)); }
        }
        if (!a) {
          const r = await http('POST', `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE.apiKey}`, { returnSecureToken: true });
          a = { uid: r.localId, idToken: r.idToken, exp: Date.now() + (+r.expiresIn) * 1000, refresh: r.refreshToken };
        }
        auth = a;
        GM_setValue('bb_fb_auth', JSON.stringify({ refresh: a.refresh, uid: a.uid }));
        return a;
      })().finally(() => { authP = null; });
      return authP;
    }
    async function db(method, path, body) {
      const a = await token();
      return http(method, `${DB()}/${path}.json?auth=${encodeURIComponent(a.idToken)}`, body);
    }
    const TS = { '.sv': 'timestamp' };
    const myName = () => displayPseudo();
    const ownedCount = () => { const s = load(); return CARDS.filter((c) => owns(s, c)).length; };
    const champCount = () => +GM_getValue('bb_champ', 0) || 0;
    const champTag = (n) => (n > 0 ? `<span class="tr-champ" title="A remporté ${n} tournoi${n > 1 ? 's' : ''}">👑 Champion${n > 1 ? ' ×' + n : ''}</span>` : '');
    const hash = (s) => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };

    // récompense de victoires en ligne
    function grantWins(w) {
      const t = []; for (let n = 10; n <= w; n += 10) t.push('wins:' + n);
      if (t.length) VLT.tryTokens(t);
    }
    async function beat() {
      try {
        const uidP = (await token()).uid;
        await db('PUT', `presence/${uidP}`, { pseudo: myName(), ts: TS, busy: !!current, duel: current || null, opp: current ? currentOpp : null, cards: ownedCount(), av: myAvatar(), v: RULES_V, champ: champCount(), tour: myTour || null });
        lastErr = '';
      } catch (e) { lastErr = e.message; }
      refreshPanel();
    }
    async function pollInvites() {
      if (!auth) return;
      let inv = null;
      try { inv = await db('GET', `invites/${auth.uid}`); } catch (e) { return; }
      inv = inv || {};
      const now = Date.now();
      Object.keys(invBox).forEach((from) => { if (!inv[from] || inv[from].duel !== invBox[from].duel) invBox[from].close(true); });   // invitation retirée par l'autre joueur
      Object.entries(inv).forEach(async ([from, v]) => {
        if (!v || !v.duel || seenInv.has(v.duel)) return;
        seenInv.add(v.duel);
        let d = null; try { d = await db('GET', `duels/${v.duel}`); } catch (e) { seenInv.delete(v.duel); return; }
        if (!d || d.status !== 'pending') { db('DELETE', `invites/${auth.uid}/${from}`).catch(() => {}); return; }   // déjà annulée ou expirée : on ne l'affiche pas
        if (v.ts && now - v.ts > INVITE_MS * 3) { db('DELETE', `invites/${auth.uid}/${from}`).catch(() => {}); return; }
        // Défis croisés : les deux joueurs se sont défiés en même temps. Le plus petit identifiant accepte le défi de l'autre.
        if (outgoing && outgoing.to === from) {
          if (auth.uid < from) { outgoing.cancel(true); acceptInvite(from, v); }
          return;   // sinon : c'est l'autre qui accepte notre défi
        }
        pendingInv[from] = v;
        showInvite(from, v);
      });
    }
    function start() {
      if (started || !enabled() || !myPseudo()) return;
      started = true;
      token().then(() => { beat(); pollInvites(); }).catch((e) => { lastErr = e.message; refreshPanel(); });
      presT = setInterval(beat, 25000);
      invT = setInterval(pollInvites, 4000);
      tourT = setInterval(tourTick, 4000);
    }
    async function loadLobby() {
      try {
        const [pr, st, to] = await Promise.all([db('GET', 'presence'), db('GET', 'stats'), db('GET', 'tournaments').catch(() => null)]);
        const now = Date.now();
        players = Object.entries(pr || {}).filter(([uid, v]) => uid !== (auth && auth.uid) && v && v.ts && now - v.ts < ONLINE_MS).map(([uid, v]) => ({ uid, ...v }));
        const all = Object.entries(st || {}).filter(([, v]) => v && v.pseudo).map(([uid, v]) => ({ uid, ...v, t: trOf(v), best: Math.max(v.best || 0, trOf(v)) }))
          .sort((a, b) => (b.t || 0) - (a.t || 0) || (b.w || 0) - (a.w || 0) || (a.l || 0) - (b.l || 0));
        board = all.slice(0, 10);
        const mi = auth ? all.findIndex((x) => x.uid === auth.uid) : -1;
        if (mi >= 0) {
          mine = { ...all[mi], rank: mi + 1 };
          grantWins(mine.w || 0);
          GM_setValue('bb_tr', JSON.stringify({ t: mine.t || 0, best: mine.best || 0, w: mine.w || 0, l: mine.l || 0 }));
          if ((mine.champ || 0) > champCount()) GM_setValue('bb_champ', mine.champ);
        }
        setTours(to);
        lastErr = '';
      } catch (e) { lastErr = e.message; }
    }
    function refreshPanel() { if (panelEl && panelEl.isConnected) renderPanel(panelEl, panelTeam, true); }
    function renderPanel(el, team, noFetch) {
      panelEl = el; panelTeam = team;
      if (!enabled()) {
        el.innerHTML = '<p class="bb-muted">Le mode en ligne n\'est pas encore configuré : l\'auteur du script doit renseigner la configuration Firebase en haut de la partie « DUELS EN LIGNE ».</p>';
        return;
      }
      if (!myPseudo()) { el.innerHTML = '<p class="bb-muted">Connecte-toi sur jeuxvideo.com pour jouer en ligne.</p>'; return; }
      start();
      const ok = teamOk(team);
      const loc = (() => { try { return JSON.parse(GM_getValue('bb_tr', 'null')) || {}; } catch (e) { return {}; } })();
      const my = mine || loc, mt = my.t || 0, ai = arenaIdx(mt), A0 = ARENAS[ai], A1 = ARENAS[ai + 1];
      const pct = A1 ? Math.max(0, Math.min(100, ((mt - A0.t) / (A1.t - A0.t)) * 100)) : 100;
      const live = [], seen = new Set();
      players.forEach((p) => { if (p.busy && p.duel && !seen.has(p.duel)) { seen.add(p.duel); live.push(p); } });
      el.innerHTML = `<div class="tr-banner"><div class="tr-top">${avHtml(myAvatar(), myName())}<b>${esc(myName())}</b>${champTag(champCount())}<span class="tr-cup">🏆 ${mt}</span></div>
        <div class="tr-arena">${A0.icon} <b>Arène ${ai + 1} : ${esc(A0.name)}</b></div>
        <div class="tr-bar"><i style="width:${pct}%"></i></div>
        <small class="bb-muted">${A1 ? `Prochaine arène : ${A1.icon} ${esc(A1.name)} à ${A1.t} 🏆 (encore ${A1.t - mt})` : 'Arène maximale atteinte !'} · ${my.w || 0} V · ${my.l || 0} D${my.best ? ` · record ${my.best} 🏆` : ''}${mine && mine.rank ? ` · rang n°${mine.rank}` : ''}</small></div>
        <p class="bb-muted">Joueurs du script connectés sur le topic en ce moment :</p><div class="dh-players">${players.length ? '' : '<p class="bb-muted">Personne pour l\'instant. Reste sur le topic : tu seras visible et on pourra te défier.</p>'}</div>
        <h4>👁 Duels en cours</h4><div class="dh-live">${live.length ? '' : '<p class="bb-muted">Aucun duel en cours.</p>'}</div>
        <h4>🏆 Tournois</h4><div class="dh-tours"></div>
        ${lastErr ? `<p class="dh-err">Connexion impossible : ${esc(lastErr)}</p>` : ''}
        ${!ok ? '<p class="dh-err">Ton équipe n\'est pas prête.</p>' : ''}
        <button class="bb-btn ghost dh-refresh">Actualiser</button>
        ${board.length ? `<h4>Classement des trophées</h4><ol class="dh-board">${board.map((b) => `<li class="${auth && b.uid === auth.uid ? 'me' : ''}">${avHtml(b.av, b.pseudo)}<b>${esc(b.pseudo)}</b>${champTag(b.champ || 0)}<em>${ARENAS[arenaIdx(b.t || 0)].icon} 🏆 ${b.t || 0}</em><span>${b.w || 0} V · ${b.l || 0} D</span></li>`).join('')}</ol>` : ''}
        <small class="bb-muted">Les trophées ne bougent que pour les duels en ligne contre un autre joueur (pas contre l'ordi ni en tournoi) : victoire = gagne, défaite ou abandon = perd. Battre un joueur plus haut que toi rapporte plus.</small>`;
      el.addEventListener('error', (e) => { if (e.target.classList && e.target.classList.contains('bb-av')) e.target.remove(); }, true);
      const list = $('.dh-players', el);
      players.forEach((p) => {
        const oldV = p.v !== RULES_V;
        const row = h(`<div class="pl"><i class="dot${p.busy ? ' busy' : ''}"></i>${avHtml(p.av, p.pseudo)}<b>${esc(p.pseudo)}</b>${champTag(p.champ || 0)}<small class="bb-muted">${p.cards || 0} cartes${p.busy ? ' · en duel' : ''}${oldV ? ' · autre version du script' : ''}</small></div>`);
        const b = h(`<button class="bb-btn"${oldV ? ' title="Ce joueur n\'a pas la même version du script : il doit le mettre à jour"' : ''}>${pendingInv[p.uid] ? 'Accepter son défi' : 'Défier'}</button>`);
        b.disabled = !ok || p.busy || !!current || oldV || (outgoing && outgoing.to !== p.uid);
        b.onclick = () => challenge(p);
        row.appendChild(b); list.appendChild(row);
      });
      const lv = $('.dh-live', el);
      live.forEach((p) => {
        const row = h(`<div class="pl"><i class="dot busy"></i><b>${esc(p.pseudo)}</b><small class="bb-muted">contre ${esc(p.opp || '?')}</small></div>`);
        const b = h('<button class="bb-btn ghost">👁 Regarder</button>');
        b.onclick = () => spectate(p.duel, `${p.pseudo} contre ${p.opp || '?'}`);
        row.appendChild(b); lv.appendChild(row);
      });
      renderTours($('.dh-tours', el), ok);
      $('.dh-refresh', el).onclick = async () => { sfx.tick(); await loadLobby(); refreshPanel(); };
      if (!noFetch) loadLobby().then(refreshPanel);
    }

    /* ---- invitations ---- */
    async function challenge(p) {
      if (pendingInv[p.uid]) { const v = pendingInv[p.uid]; delete pendingInv[p.uid]; $$('.bb-invite').forEach((x) => x.remove()); return acceptInvite(p.uid, v); }
      const team = loadTeam();
      if (!teamOk(team) || current || outgoing) return;
      sfx.tick();
      const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      const seed = (Math.random() * 1e9) | 0;
      try {
        await db('PUT', `duels/${id}`, { a: auth.uid, b: p.uid, na: myName(), nb: p.pseudo, aa: myAvatar(), ab: p.av || '', seed, status: 'pending', mode: DUEL_MODE, ts: TS });
        await db('PUT', `invites/${p.uid}/${auth.uid}`, { pseudo: myName(), av: myAvatar(), duel: id, mode: DUEL_MODE, ts: TS });
      } catch (e) { toast('Invitation impossible : ' + e.message); return; }
      const wait = h(`<div class="bb-zoom du-wait"><div><h3>Invitation envoyée à ${esc(p.pseudo)}</h3><p class="bb-muted">En attente de sa réponse…</p><button class="bb-btn ghost">Annuler</button></div></div>`);
      $('.bb-win', win).appendChild(wait);
      let stop = false;
      const cancel = (silent) => {
        if (stop) return; stop = true; outgoing = null; wait.remove(); refreshPanel();
        db('PATCH', `duels/${id}`, { status: 'cancelled' }).catch(() => {}); db('DELETE', `invites/${p.uid}/${auth.uid}`).catch(() => {});
        if (!silent) toast('Invitation annulée.');
      };
      outgoing = { to: p.uid, id, cancel };
      $('button', wait).onclick = () => cancel();
      const t0 = Date.now();
      (async function poll() {
        if (stop) return;
        if (!wait.isConnected && win && $('.bb-win', win) && !$('.bb-duel', win)) $('.bb-win', win).appendChild(wait);   // fenêtre refaite : l'attente continue
        if (Date.now() - t0 > INVITE_MS + 20000) { cancel(true); toast(`${p.pseudo} n'a pas répondu.`); return; }
        let d = null; try { d = await db('GET', `duels/${id}`); } catch (e) { /* on réessaie */ }
        if (stop) return;
        if (d && d.status === 'refused') { stop = true; outgoing = null; wait.remove(); toast(`${p.pseudo} a refusé le duel.`); refreshPanel(); return; }
        if (d && d.status === 'play') { stop = true; outgoing = null; wait.remove(); playOnline(id, 'a', d); return; }
        setTimeout(poll, 1500);
      })();
      refreshPanel();
    }
    function showInvite(from, v) {
      ensureAll();   // on prépare les cartes et les musiques pendant qu'il lit l'invitation
      sfx.pop();
      const box = h(`<div class="bb-invite"><b>⚔️ ${avHtml(v.av, v.pseudo)}${esc(v.pseudo || 'Un joueur')} te défie en ${v.mode === 'maxi' ? 'MAXI DUEL (6 forumeurs + 3 Dresseurs)' : 'duel'} !</b><div class="row"><button class="bb-btn gold">Accepter</button><button class="bb-btn ghost">Refuser</button></div></div>`);
      document.body.appendChild(box);
      const [yes, no] = $$('button', box);
      const close = (gone) => { clearTimeout(t); box.remove(); if (invBox[from] && invBox[from].box === box) delete invBox[from]; delete pendingInv[from]; refreshPanel(); if (gone === true) toast(`${v.pseudo || 'Le joueur'} a annulé son défi.`); };
      const t = setTimeout(close, INVITE_MS);
      invBox[from] = { box, duel: v.duel, close };
      no.onclick = () => { clearTimeout(t); close(); db('PATCH', `duels/${v.duel}`, { status: 'refused' }).catch(() => {}); db('DELETE', `invites/${auth.uid}/${from}`).catch(() => {}); };
      yes.onclick = () => { clearTimeout(t); close(); acceptInvite(from, v); };
      refreshPanel();
    }
    async function acceptInvite(from, v) {
      delete pendingInv[from];
      if (current) { toast('Tu es déjà en duel.'); return; }
      if (outgoing) outgoing.cancel(true);
      let d = null;
      try { d = await db('GET', `duels/${v.duel}`); } catch (e) { toast('Duel introuvable.'); return; }
      if (!d || d.status !== 'pending') { toast(d && d.status === 'cancelled' ? `${v.pseudo || 'Ton adversaire'} a annulé son défi (ou il a expiré). Défie-le à ton tour !` : 'Cette invitation n\'est plus valable.'); return; }
      const want = d.mode === 'maxi' ? 'maxi' : 'classic';
      if (loadTeam().mode !== want) {   // on prend automatiquement un de ses decks du bon mode s'il est prêt
        const X = loadDecks(), cur = X.cur;
        const k = X.list.findIndex((dk, j) => { if ((dk.mode === 'maxi' ? 'maxi' : 'classic') !== want) return false; X.cur = j; saveDecks(X); return teamOk(loadTeam()); });
        if (k < 0) { X.cur = cur; saveDecks(X); loadTeam(); }
        else { X.cur = k; saveDecks(X); toast(`Deck « ${X.list[k].name} » sélectionné pour ce ${want === 'maxi' ? 'Maxi Duel' : 'duel classique'}.`); }
      }
      if (!teamOk(loadTeam())) { openWin('duel'); toast('Ton équipe n\'est pas prête : choisis-la dans l\'onglet Duels.'); db('PATCH', `duels/${v.duel}`, { status: 'refused' }).catch(() => {}); return; }
      if ((d.mode || 'classic') !== loadTeam().mode) { toast(d.mode === 'maxi' ? 'Ce défi est un Maxi Duel : choisis un deck en mode Maxi Duel puis demande-lui de te redéfier.' : 'Ce défi est un duel classique : choisis un deck en mode classique.'); db('PATCH', `duels/${v.duel}`, { status: 'refused' }).catch(() => {}); return; }
      try { await db('PATCH', `duels/${v.duel}`, { status: 'play', ab: myAvatar() }); } catch (e) { toast('Impossible de rejoindre : ' + e.message); return; }
      db('DELETE', `invites/${auth.uid}/${from}`).catch(() => {});
      if (!(await ensureAll())) return;
      openWin('duel');
      playOnline(v.duel, 'b', d);
    }

    /* ---- partie en ligne (duel classique ou match de tournoi) ---- */
    function playOnline(id, me, info, tourCtx) {
      if (current === id) return;
      const op = OTHER[me], bt = battleTeam(loadTeam()), team = { f: bt.f, s: bt.s, e: bt.e };
      if (bt.loan.length) toast('Cartes prêtées pour ce duel : ' + bt.loan.map(cname).join(', '));
      let base = null, st = null, moves = [], lastN = -1, timer = null, over = false, sentFF = false, lastChange = Date.now(), t0 = Date.now(), errShown = false;
      const opName = me === 'a' ? info.nb : info.na;
      current = id; currentOpp = opName; beat();
      const putTeam = () => db('PUT', `duels/${id}/teams/${me}`, { ...team, v: RULES_V, x: VLT.keysFor(team) }).catch(() => {});
      putTeam();
      const arena = openArena({
        me, vsName: opName, mode: 'online', avMe: myAvatar(), avOp: '',
        send(mv) {
          if (!st) return;
          const n = applyMove(st, me, mv);
          if (!n) return;
          st = n; arena.update(st); lastChange = Date.now();
          if (mv.t === 'ff') sentFF = true;
          const post = (k) => db('POST', `duels/${id}/moves`, { s: me, m: mv, ts: TS }).catch((e) => { if (k < 2) setTimeout(() => post(k + 1), 1500); else toast('Coup non envoyé : ' + e.message); });
          post(0);
        },
        onExit() { stopAll(); },
        onEnd(won) { finish(won); },
      });
      if (tourCtx) $('.du-title', arena.box) && arena.box.classList.add('du-tour');
      // ---- chat du duel ----
      const chat = h(`<div class="du-chat"><button class="du-chat-btn" title="Chat">💬<i></i></button><div class="du-chat-box"><div class="du-chat-h">Chat avec ${esc(opName)}<button class="du-chat-x" title="Fermer">✕</button></div><div class="du-chat-log"></div>
        <div class="du-chat-quick">${['GG', 'Bien joué', '😂', '🤡', 'Tu vas perdre', 'Chanceux…'].map((q) => `<button>${esc(q)}</button>`).join('')}</div>
        <form class="du-chat-f"><input maxlength="200" placeholder="Écris un message…" autocomplete="off"><button class="bb-btn gold">➤</button></form></div></div>`);
      arena.box.appendChild(chat);
      let chatN = 0, chatSeen = 0, chatLast = 0;
      const chatLog = $('.du-chat-log', chat), chatIn = $('input', chat), badge = $('.du-chat-btn i', chat);
      const chatOpen = (on) => { chat.classList.toggle('on', on); if (on) { chatSeen = chatN; badge.textContent = ''; setTimeout(() => chatIn.focus(), 50); chatLog.scrollTop = chatLog.scrollHeight; } };
      $('.du-chat-btn', chat).onclick = () => chatOpen(!chat.classList.contains('on'));
      $('.du-chat-x', chat).onclick = () => chatOpen(false);
      const sendChat = (t) => {
        t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        if (!t || Date.now() - chatLast < 1200) return;
        chatLast = Date.now();
        chatLog.appendChild(h(`<p class="me pend"><b>${esc(myName())}</b> ${esc(t)}</p>`)); chatLog.scrollTop = chatLog.scrollHeight;
        db('POST', `duels/${id}/chat`, { u: auth.uid, p: myName().slice(0, 40), t, ts: TS }).catch(() => toast('Message non envoyé.'));
      };
      $('.du-chat-f', chat).onsubmit = (e) => { e.preventDefault(); sendChat(chatIn.value); chatIn.value = ''; };
      $$('.du-chat-quick button', chat).forEach((b) => (b.onclick = () => sendChat(b.textContent)));
      chatIn.addEventListener('keydown', (e) => e.stopPropagation());
      const showChat = (d) => {
        const msgs = Object.keys(d.chat || {}).sort().map((k) => d.chat[k]).filter((m) => m && typeof m.t === 'string');
        if (msgs.length === chatN) return;
        chatN = msgs.length;
        chatLog.innerHTML = msgs.slice(-60).map((m) => `<p class="${m.u === auth.uid ? 'me' : ''}"><b>${esc(String(m.p || '?').slice(0, 40))}</b> ${esc(m.t.slice(0, 200))}</p>`).join('');
        chatLog.scrollTop = chatLog.scrollHeight;
        const last = msgs[msgs.length - 1];
        if (chat.classList.contains('on')) chatSeen = chatN;
        else if (chatN > chatSeen) { badge.textContent = chatN - chatSeen; if (last && last.u !== auth.uid) { sfx.tick(); toast(`💬 ${String(last.p || '?').slice(0, 40)} : ${last.t.slice(0, 80)}`); } }
      };
      const setOpAv = (d) => { const u = me === 'a' ? d.ab : d.aa; if (u && avOk(u) && arena.setAv) arena.setAv(u); };
      setOpAv(info);
      if (!tourCtx) db('GET', `stats/${auth.uid}`).then((c) => db('PUT', `duels/${id}/tr/${me}`, trOf(c))).catch(() => {});
      const waitEl = h(`<div class="du-pick du-waitteam"><h3>En attente de ${esc(opName)}…</h3><p class="bb-muted">Le duel commence dès que vos deux équipes sont prêtes.</p><div class="row"></div></div>`);
      $('.du-main', arena.box).appendChild(waitEl);
      let staleSince = 0;
      const claimBtn = (txt, fn) => {
        if ($('.du-claim', arena.box)) return;
        const b = h(`<button class="bb-btn gold du-claim">${esc(txt)}</button>`);
        b.onclick = fn;
        ($('.du-actions', arena.box) || arena.box).appendChild(b);
      };
      const claim = () => db('POST', `duels/${id}/moves`, { s: op, m: { t: 'ff' }, claim: me, ts: TS }).catch(() => {});
      async function tick() {
        try {
          if (!arena.alive() && !arena.box.dataset.quit) {   // l'arène a été retirée par la page : on la remet
            if (!win || !win.isConnected) { if (!win) openWin('duel'); else document.body.appendChild(win); }
            if (win && !arena.box.isConnected) win.appendChild(arena.box);
          }
          if (!arena.alive()) {
            if (base && st && !st.winner && !sentFF) { db('POST', `duels/${id}/moves`, { s: me, m: { t: 'ff' }, ts: TS }).catch(() => {}); finish(false); }   // quitter en plein duel = défaite
            return stopAll();
          }
          let d = null;
          try { d = await db('GET', `duels/${id}`); } catch (e) { timer = setTimeout(tick, 2500); return; }
          if (!d) { timer = setTimeout(tick, 2500); return; }
          setOpAv(d); showChat(d);
          if (!base) {
            if (!d.teams || !d.teams[me]) putTeam();   // notre équipe n'est pas arrivée : on la renvoie
            if (d.teams && d.teams.a && d.teams.b && (d.teams.a.v !== RULES_V || d.teams.b.v !== RULES_V)) {
              $('h3', waitEl).textContent = 'Versions différentes';
              $('p', waitEl).textContent = 'Vous n\'avez pas la même version du script : le duel ne peut pas commencer. Mettez-le à jour tous les deux.';
              return;
            }
            if (d.teams && d.teams.a && d.teams.b) {
              await VLT.adopt(d.teams.a.x); await VLT.adopt(d.teams.b.x);
              base = newDuel(d.teams.a, d.teams.b, d.na, d.nb, d.seed);
              st = base; waitEl.remove(); lastChange = Date.now();
            } else if (Date.now() - t0 > 90000 && !$('button', $('.row', waitEl))) {
              const r = $('.row', waitEl);
              if (tourCtx) { const b = h(`<button class="bb-btn gold">${esc(opName)} ne vient pas : gagner par forfait</button>`); b.onclick = () => { tourReport(tourCtx, auth.uid); arena.close(); }; r.appendChild(b); }
              const c = h('<button class="bb-btn ghost">Annuler le duel</button>'); c.onclick = () => { db('PATCH', `duels/${id}`, { status: 'cancelled' }).catch(() => {}); arena.close(); }; r.appendChild(c);
            }
          }
          if (base) {
            moves = Object.keys(d.moves || {}).sort().map((k) => d.moves[k]);
            if (moves.length !== lastN) {
              lastN = moves.length; lastChange = Date.now();
              const ns = replay(base, moves);
              // si notre coup local n'est pas encore sur le serveur, on garde l'affichage local
              if (!st || ns.log.length >= st.log.length || ns.winner) { st = ns; arena.update(st); }
            }
          }
          if (base && !st.winner) {
            // l'adversaire est-il toujours là, et joue-t-il ?
            let gone = false;
            try { const pr = await db('GET', `presence/${me === 'a' ? d.b : d.a}`); gone = !pr || !pr.ts || Date.now() - pr.ts > ONLINE_MS + 30000; } catch (e) { gone = false; }
            if (gone && !staleSince) staleSince = Date.now();
            if (!gone) staleSince = 0;
            const idle = toMove(st).includes(op) && !toMove(st).includes(me) && Date.now() - lastChange > IDLE_MS;
            if (staleSince) claimBtn(`${opName} semble parti : réclamer la victoire`, claim);
            else if (idle) claimBtn(`${opName} ne joue plus depuis 2 minutes : réclamer la victoire`, claim);
            else { const btn = $('.du-claim', arena.box); if (btn) btn.remove(); }
          }
          errShown = false;
        } catch (e) {
          if (!errShown) { errShown = true; toast('Petit souci de connexion au duel, on réessaie… (' + e.message + ')'); }
        }
        timer = setTimeout(tick, st && toMove(st).includes(me) ? 2000 : 1200);
      }
      function stopAll() { clearTimeout(timer); if (current === id) { current = null; currentOpp = ''; } beat(); }
      async function finish(won) {
        if (over) return; over = true;
        if (won) {
          const dw = updSave((s) => { const k = todayKey(); s.dw = s.dw && s.dw.d === k ? s.dw : { d: k, n: 0 }; s.dw.n++; return s.dw.n; });
          const tk = team.f.map((x) => 'onlinewin:' + x).concat(['daywins:' + dw]);
          const tids = [...new Set(team.f.concat(team.f.map((x) => (EVOS[x] ? EVOS[x].base : x))))].sort();
          tids.forEach((a, i) => tids.slice(i + 1).forEach((b) => tk.push(`onlinewinteam:${a}+${b}`)));
          if (st && !st.P[me].sups.some((x) => x.used)) tk.push('chad');
          const oppUid = me === 'a' ? info.b : info.a;
          const nd = updSave((s) => { s.beaten = s.beaten || []; if (oppUid && !s.beaten.includes(oppUid)) s.beaten.push(oppUid); return s.beaten.length; });
          tk.push('distinct:' + nd);
          VLT.tryTokens(tk);
        }
        if (tourCtx) {   // match de tournoi : pas de trophées, on inscrit le vainqueur dans le tableau
          const wUid = won ? auth.uid : (me === 'a' ? info.b : info.a);
          tourReport(tourCtx, wUid);
          const ov = $('.du-end', arena.box);
          if (ov) ov.insertBefore(h(`<div class="du-trophy ${won ? 'up' : 'dn'}">${won ? '🏆 Tu passes au tour suivant du tournoi !' : 'Éliminé du tournoi…'}</div>`), $('.row', ov));
          if (me === 'a') db('PATCH', `duels/${id}`, { status: 'done' }).catch(() => {});
          return;
        }
        try {
          const cur = (await db('GET', `stats/${auth.uid}`)) || {};
          // les trophées de départ des deux joueurs sont notés au début du duel : les deux côtés calculent donc la même chose
          let t0r = null; const mt = trOf(cur);
          for (let k = 0; k < 4 && !t0r; k++) { const d = await db('GET', `duels/${id}`).catch(() => null); if (d && d.tr && d.tr[op] != null) t0r = d.tr; else await new Promise((r) => setTimeout(r, 900)); }
          const mine0 = t0r && t0r[me] != null ? t0r[me] : mt, theirs0 = t0r && t0r[op] != null ? t0r[op] : mt;
          const delta = trophyDelta(mine0, theirs0, won), nt = Math.max(0, mt + delta);
          const rec = { pseudo: myName().slice(0, 40), av: myAvatar(), w: (cur.w || 0) + (won ? 1 : 0), l: (cur.l || 0) + (won ? 0 : 1), t: nt, best: Math.max(cur.best || 0, nt), champ: Math.max(cur.champ || 0, champCount()), d: id };
          await db('PUT', `seen/${auth.uid}/${id}`, rec.w + rec.l);   // chaque duel ne compte qu'une fois (vérifié par le serveur)
          await db('PUT', `stats/${auth.uid}`, rec);
          GM_setValue('bb_tr', JSON.stringify({ t: rec.t, best: rec.best, w: rec.w, l: rec.l }));
          grantWins(rec.w);
          if (me === 'a') db('PATCH', `duels/${id}`, { status: 'done' }).catch(() => {});
          const ov = $('.du-end', arena.box);
          if (ov) {
            const was = arenaIdx(mt), now = arenaIdx(nt);
            const tag = h(`<div class="du-trophy ${delta >= 0 ? 'up' : 'dn'}">${delta >= 0 ? '+' : '−'}${Math.abs(nt - mt) || Math.abs(delta)} 🏆 <small>(total ${nt})</small></div>`);
            ov.insertBefore(tag, $('.row', ov));
            if (now !== was) ov.insertBefore(h(`<div class="du-trophy-ar">${now > was ? '⬆️ Nouvelle arène :' : '⬇️ Retour à :'} ${ARENAS[now].icon} ${esc(ARENAS[now].name)}</div>`), $('.row', ov));
          }
          refreshPanel();
        } catch (e) { /* stats non enregistrées */ }
      }
      tick();
    }

    /* ---- mode spectateur ---- */
    async function spectate(id, title) {
      sfx.tick();
      let d = null;
      try { d = await db('GET', `duels/${id}`); } catch (e) { toast('Duel introuvable.'); return; }
      if (!d) { toast('Ce duel est terminé.'); return; }
      let base = null, st = null, lastN = -1, timer = null;
      const arena = openArena({ me: 'a', vsName: d.nb, mode: 'spectate', avMe: d.aa || '', avOp: d.ab || '', send() {}, onExit() { clearTimeout(timer); } });
      arena.box.classList.add('du-spec');
      $('.du-ff', arena.box) && ($('.du-ff', arena.box).style.display = 'none');
      const waitEl = h(`<div class="du-pick du-waitteam"><h3>👁 ${esc(title || 'Duel en cours')}</h3><p class="bb-muted">Les joueurs préparent leurs équipes…</p></div>`);
      $('.du-main', arena.box).appendChild(waitEl);
      async function tick() {
        if (!arena.alive()) return;
        try {
          const dd = await db('GET', `duels/${id}`);
          if (dd && !base && dd.teams && dd.teams.a && dd.teams.b && dd.teams.a.v === RULES_V && dd.teams.b.v === RULES_V) { await VLT.adopt(dd.teams.a.x); await VLT.adopt(dd.teams.b.x); base = newDuel(dd.teams.a, dd.teams.b, dd.na, dd.nb, dd.seed); waitEl.remove(); }
          if (dd && base) {
            const mv = Object.keys(dd.moves || {}).sort().map((k) => dd.moves[k]);
            if (mv.length !== lastN) { lastN = mv.length; st = replay(base, mv); arena.update(st); }
          }
          if (!dd || dd.status === 'cancelled') { $('p', waitEl) && ($('p', waitEl).textContent = 'Ce duel a été annulé.'); return; }
          if (st && st.winner) return;
        } catch (e) { /* on réessaie */ }
        timer = setTimeout(tick, 2000);
      }
      tick();
    }

    /* ---- tournois (jusqu'à 8 joueurs, élimination directe) ---- */
    function setTours(to) {
      const now = Date.now();
      tours = Object.entries(to || {}).map(([id, t]) => ({ id, ...t })).filter((t) => t && t.ts && (t.status === 'open' || t.status === 'run' || (t.status === 'done' && now - (t.end || t.ts) < 3 * 3600e3)) && now - t.ts < 12 * 3600e3)
        .sort((a, b) => b.ts - a.ts);
      const meIn = auth && tours.find((t) => t.status !== 'done' && t.players && t.players[auth.uid]);
      if (meIn) setMy(meIn.id); else if (to && myTour && !tours.some((t) => t.id === myTour && t.status !== 'done')) setMy(null);
    }
    const tPlayers = (t) => Object.entries(t.players || {}).map(([uid, p]) => ({ uid, ...p })).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const tName = (t, uid) => (uid && t.players && t.players[uid] ? t.players[uid].pseudo : uid ? '?' : '—');
    function renderTours(el, ok) {
      if (!el) return;
      const mineT = tours.find((t) => t.id === myTour);
      el.innerHTML = `<p class="bb-muted">Jusqu'à ${TOUR_MAX} joueurs en élimination directe. Le vainqueur devient 👑 Champion${TOUR_CARD && byId[TOUR_CARD] ? ` et gagne la carte exclusive « ${byId[TOUR_CARD].name} »` : ''}.</p><div class="dh-tl"></div>`;
      const tl = $('.dh-tl', el);
      if (!mineT) { const c = h('<button class="bb-btn gold">＋ Créer un tournoi</button>'); c.disabled = !ok || !!current; c.onclick = createTour; tl.appendChild(c); }
      if (!tours.length) tl.appendChild(h('<p class="bb-muted">Aucun tournoi pour l\'instant.</p>'));
      tours.forEach((t) => {
        const ps = tPlayers(t), meIn = auth && t.players && t.players[auth.uid], host = auth && t.host === auth.uid;
        const st = t.status === 'open' ? `inscriptions ${ps.length}/${TOUR_MAX}` : t.status === 'run' ? `en cours · tour ${(t.rounds || []).length}/${Math.log2(t.size || 2)}` : `terminé · 👑 ${esc((t.champ && t.champ.pseudo) || '?')}`;
        const row = h(`<div class="pl"><i class="dot${t.status === 'run' ? ' busy' : ''}"></i><b>${esc(t.name || 'Tournoi')}</b><small class="bb-muted">${st} · ${ps.map((p) => esc(p.pseudo)).join(', ')}</small></div>`);
        const btn = (txt, fn, cls = 'bb-btn ghost', dis) => { const b = h(`<button class="${cls}">${txt}</button>`); b.disabled = !!dis; b.onclick = fn; row.appendChild(b); };
        if (t.status === 'open') {
          if (!meIn) btn('Rejoindre', () => joinTour(t), 'bb-btn', !ok || !!myTour || ps.length >= TOUR_MAX || !!current);
          else if (!host) btn('Quitter', () => leaveTour(t));
          if (host) { btn('▶ Lancer', () => launchTour(t), 'bb-btn gold', ps.length < 2); btn('Annuler', () => db('PATCH', `tournaments/${t.id}`, { status: 'cancelled' }).then(() => loadLobby()).then(refreshPanel).catch((e) => toast(e.message))); }
        }
        if (t.rounds) btn('📋 Tableau', () => showBracket(t.id));
        tl.appendChild(row);
      });
    }
    async function createTour() {
      if (myTour) return;
      if (loadTeam().mode !== 'classic') return toast('Les tournois se jouent en duel classique : choisis un deck classique.');
      sfx.tick();
      const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      try {
        await db('PUT', `tournaments/${id}`, { host: auth.uid, name: `Tournoi de ${myName()}`, status: 'open', ts: TS, v: RULES_V, players: { [auth.uid]: { pseudo: myName(), av: myAvatar(), ts: Date.now() } } });
        setMy(id); toast('Tournoi créé : attends que d\'autres kheys le rejoignent, puis lance-le.');
      } catch (e) { toast('Création impossible : ' + e.message); }
      await loadLobby(); beat();
    }
    async function joinTour(t) {
      if (loadTeam().mode !== 'classic') return toast('Les tournois se jouent en duel classique : choisis un deck classique.');
      const fresh = await db('GET', `tournaments/${t.id}`).catch(() => null);
      if (!fresh || fresh.status !== 'open') return toast('Les inscriptions sont fermées.');
      if (fresh.v !== RULES_V) return toast('Ce tournoi utilise une autre version du script.');
      if (Object.keys(fresh.players || {}).length >= TOUR_MAX) return toast('Le tournoi est complet.');
      try { await db('PUT', `tournaments/${t.id}/players/${auth.uid}`, { pseudo: myName(), av: myAvatar(), ts: Date.now() }); setMy(t.id); toast('Inscrit ! Le tournoi commencera quand l\'organisateur le lancera. Garde ton équipe prête.'); } catch (e) { toast('Inscription impossible : ' + e.message); }
      await loadLobby(); beat(); refreshPanel();
    }
    async function leaveTour(t) { await db('DELETE', `tournaments/${t.id}/players/${auth.uid}`).catch(() => {}); setMy(null); await loadLobby(); beat(); refreshPanel(); }
    // Tableau : les joueurs sont mélangés, les places vides deviennent des exemptions (qualifié d'office)
    async function launchTour(t) {
      const fresh = await db('GET', `tournaments/${t.id}`).catch(() => null);
      if (!fresh || fresh.status !== 'open') return;
      const ps = Object.keys(fresh.players || {}).sort(() => Math.random() - 0.5);
      if (ps.length < 2) return toast('Il faut au moins 2 joueurs.');
      const size = ps.length <= 2 ? 2 : ps.length <= 4 ? 4 : 8;
      const slots = []; for (let k = 0; k < size / 2; k++) slots.push([ps[k] || null, ps[k + size / 2] || null]);   // les exemptions tombent face aux premiers
      const r0 = slots.map(([a, b]) => ({ a: a || b, b: a ? b : null, w: a && b ? null : (a || b) }));
      try { await db('PATCH', `tournaments/${t.id}`, { status: 'run', size, rounds: [r0], start: TS }); sfx.tick(); toast('Le tournoi commence !'); } catch (e) { toast('Impossible de lancer : ' + e.message); }
      await loadLobby(); refreshPanel(); tourTick();
    }
    async function tourReport(ctx, wUid) {
      try {
        const cur = await db('GET', `tournaments/${ctx.tid}/rounds/${ctx.r}/${ctx.k}/w`);
        if (!cur) await db('PUT', `tournaments/${ctx.tid}/rounds/${ctx.r}/${ctx.k}/w`, wUid);
      } catch (e) { /* réessayé au prochain passage */ }
      tourTick();
    }
    let tourBusy = false;
    async function tourTick() {
      if (!auth || tourBusy) return;
      tourBusy = true;
      try {
        if (!myTour) {   // on regarde de temps en temps si un tournoi auquel on est inscrit a démarré
          if (tours.some((t) => t.players && t.players[auth.uid] && t.status !== 'done')) setMy(tours.find((t) => t.players && t.players[auth.uid] && t.status !== 'done').id);
          if (!myTour) return;
        }
        const t = await db('GET', `tournaments/${myTour}`);
        if (!t || t.status === 'cancelled' || !t.players || !t.players[auth.uid]) { setMy(null); return; }
        const i = tours.findIndex((x) => x.id === myTour); if (i >= 0) tours[i] = { id: myTour, ...t }; else tours.unshift({ id: myTour, ...t });
        if (t.status === 'done') { claimChampion(myTour, t); setMy(null); refreshPanel(); return; }
        if (t.status !== 'run' || !t.rounds) return;
        const R = t.rounds.length - 1, round = t.rounds[R];
        // tour terminé : on prépare le suivant (ou on couronne le champion)
        if (round.every((m) => m && m.w)) {
          if (round.length === 1) {
            const w = round[0].w;
            await db('PATCH', `tournaments/${myTour}`, { status: 'done', end: TS, champ: { uid: w, pseudo: tName(t, w) } });
            return;
          }
          const next = []; for (let k = 0; k < round.length; k += 2) next.push({ a: round[k].w, b: round[k + 1].w, w: null });
          const already = await db('GET', `tournaments/${myTour}/rounds/${R + 1}`);
          if (!already) await db('PUT', `tournaments/${myTour}/rounds/${R + 1}`, next);
          refreshPanel(); return;
        }
        // mon match de ce tour
        const k = round.findIndex((m) => m && !m.w && (m.a === auth.uid || m.b === auth.uid));
        if (k < 0) return;
        const m = round[k], me = m.a === auth.uid ? 'a' : 'b', did = `${myTour}_r${R}m${k}`;
        if (current === did) return;
        let d = await db('GET', `duels/${did}`);
        if (!d && me === 'a') {   // le joueur « a » crée le duel du match
          d = { a: m.a, b: m.b, na: tName(t, m.a), nb: tName(t, m.b), aa: (t.players[m.a] || {}).av || '', ab: (t.players[m.b] || {}).av || '', seed: hash(did) % 1e9, status: 'play', tour: myTour, ts: Date.now() };
          await db('PUT', `duels/${did}`, d);
        }
        if (!d || current) return;
        toast(`🏆 Tournoi : ton match contre ${me === 'a' ? d.nb : d.na} commence !`, true);
        if (!(await ensureAll())) return;
        openWin('duel');
        playOnline(did, me, d, { tid: myTour, r: R, k });
      } catch (e) { /* on réessaie */ } finally { tourBusy = false; }
    }
    function claimChampion(tid, t) {
      if (!t.champ || t.champ.uid !== auth.uid) return;
      const done = (() => { try { return JSON.parse(GM_getValue('bb_champ_tours', '[]')); } catch (e) { return []; } })();
      if (done.includes(tid)) return;
      done.push(tid); GM_setValue('bb_champ_tours', JSON.stringify(done));
      const n = champCount() + 1; GM_setValue('bb_champ', n);
      const card = TOUR_CARD && byId[TOUR_CARD];
      const had = !card || update((s) => { const h0 = !!(s.cards[card.id] && s.cards[card.id].n); if (!h0) s.cards[card.id] = { n: 1, holo: 1, first: Date.now(), last: Date.now() }; return h0; });
      db('GET', `stats/${auth.uid}`).then((c) => db('PUT', `stats/${auth.uid}`, { pseudo: myName(), av: myAvatar(), w: 0, l: 0, t: 0, best: 0, ...(c || {}), champ: n })).catch(() => {});   // les règles exigent pseudo, w et l
      toast(`👑 Tu remportes le tournoi ! Te voilà Champion${n > 1 ? ' ×' + n : ''}${had ? ' !' : ` et tu gagnes la carte « ${card.name} » !`}`, true);
      sfx.win(); beat();
    }
    function showBracket(tid) {
      const t = tours.find((x) => x.id === tid);
      if (!t || !t.rounds) return;
      const z = h('<div class="bb-zoom"><div class="tb-wrap"><h3></h3><div class="tb"></div><button class="bb-btn ghost tb-close">Fermer</button></div><button class="bb-x">✕</button></div>');
      $('.bb-win', win).appendChild(z);
      const close = () => z.remove();
      $('.bb-x', z).onclick = close; $('.tb-close', z).onclick = close;
      z.addEventListener('mousedown', (e) => { if (e.target === z) close(); });
      $('h3', z).textContent = `${t.name || 'Tournoi'}${t.champ ? ' — 👑 ' + t.champ.pseudo : ''}`;
      // tableau en miroir : moitié gauche → finale au centre ← moitié droite
      const nR = Math.log2(t.size || 2), rounds = [];
      for (let r = 0; r < nR; r++) { const cnt = (t.size || 2) / 2 ** (r + 1); rounds.push(Array.from({ length: cnt }, (_, k) => (t.rounds[r] && t.rounds[r][k]) || { a: null, b: null, w: null })); }
      const box = (m, r, k) => {
        const line = (uid) => `<div class="tb-p${m.w && uid && m.w === uid ? ' w' : m.w && uid ? ' l' : ''}">${uid ? esc(tName(t, uid)) : (r === 0 ? '<i>exempt</i>' : '…')}</div>`;
        return `<div class="tb-m" data-k="${r}-${k}">${line(m.a)}${line(m.b)}</div>`;
      };
      const col = (r, ms, side) => `<div class="tb-col ${side}">${ms.map((m) => box(m.m, r, m.k)).join('')}</div>`;
      let left = '', right = '';
      for (let r = 0; r < nR - 1; r++) {
        const ms = rounds[r].map((m, k) => ({ m, k })), half = ms.length / 2;
        left += col(r, ms.slice(0, half), 'l');
        right = col(r, ms.slice(half), 'r') + right;
      }
      const fin = rounds[nR - 1][0];
      $('.tb', z).innerHTML = `${left}<div class="tb-col c"><div class="tb-cup">🏆</div>${box(fin, nR - 1, 0)}${fin.w ? `<div class="tb-champ">👑 ${esc(tName(t, fin.w))}</div>` : ''}</div>${right}`;
    }
    return { enabled, start, renderPanel };
  })();

  /* ======================================================================
   *  FENÊTRE
   * ==================================================================== */
  let win = null, tab = 'shop', page = 0, sortBy = GM_getValue('bb_sort', 'num') === 'count' ? 'num' : GM_getValue('bb_sort', 'num'), filter = 'all', sortMode = false, search = '';

  function openWin(t) {
    if (!MEDIA.img || !MEDIA.aud) { ensureAll().then((ok) => { if (ok) openWinNow(t); }); return; }
    return openWinNow(t);
  }
  function openWinNow(t) {
    tab = t || tab;
    if (win && !win.isConnected) { if ($('.bb-duel', win)) document.body.appendChild(win); else win = null; }   // la page a retiré la fenêtre : on la recrée
    if (win) { if (win.nextSibling) document.body.appendChild(win); render(); return; }
    win = h(`<div class="bb-ov"><div class="bb-win">
      <div class="bb-head"><div><h2>🎴 Cartes NNN 2026 <span class="bb-ver" title="Version du jeu">${GAME_V}</span></h2><small>Illustrations de <a href="https://www.jeuxvideo.com/profil/balade92?mode=page_perso" target="_blank" rel="noopener">Balade92</a></small></div>
        <div class="bb-tabs"></div><button class="bb-x bb-mus" title="Musique">🎵</button><button class="bb-x bb-sfx" title="Bruitages">🔊</button><button class="bb-x bb-close" title="Fermer (Échap)">✕</button></div>
      <div class="bb-body"></div></div></div>`);
    win.addEventListener('mousedown', (e) => { if (e.target === win) closeWin(); });
    $('.bb-close', win).onclick = closeWin;
    const mb = $('.bb-mus', win), sb = $('.bb-sfx', win);
    const paint = () => { mb.classList.toggle('off', !SND.music); sb.classList.toggle('off', !SND.sfx); sb.textContent = SND.sfx ? '🔊' : '🔈'; };
    mb.onclick = () => { SND.music = !SND.music; GM_setValue('bb_music', SND.music); if (SND.music) playMusic(scene || 'ambiance', true); else stopMusic(true); paint(); };
    sb.onclick = () => { SND.sfx = !SND.sfx; GM_setValue('bb_sfx', SND.sfx); paint(); sfx.tick(); };
    paint();
    playMusic('ambiance');
    document.body.appendChild(win);
    document.documentElement.style.overflow = 'hidden';
    render();
  }
  function closeWin() {
    if (!win) return;
    if ($('.bb-duel', win)) return;   // pendant un duel, on quitte seulement avec le ✕ de l'arène
    win.remove(); win = null; document.documentElement.style.overflow = '';
    stopMusic();
  }
  document.addEventListener('keydown', (e) => {
    if (!win) return;
    if (e.key === 'Escape') { const z = $('.bb-zoom', win), st = $('.bb-stage.done', win); if (z) z.remove(); else if (st) closeStage(st); else if (!$('.bb-stage', win)) closeWin(); }
    if (!win) return;
    const z = $('.bb-zoom', win);
    if (z && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) z.dispatchEvent(new CustomEvent('nav', { detail: e.key === 'ArrowLeft' ? -1 : 1 }));
  });

  function renderTabs() {
    const s = load();
    const owned = CARDS.filter((c) => s.cards[c.id] && s.cards[c.id].n).length;
    $('.bb-tabs', win).innerHTML = `<button class="bb-tab${tab === 'shop' ? ' on' : ''}" data-t="shop">Boosters<i>${totalPacks(s)}</i></button>
      <button class="bb-tab${tab === 'binder' ? ' on' : ''}" data-t="binder">Classeur<i>${owned}/${visibleCards(s).length}</i></button>
      <button class="bb-tab${tab === 'duel' ? ' on' : ''}" data-t="duel">Duels</button>`;
    $$('.bb-tab', win).forEach((b) => (b.onclick = () => { sfx.tick(); tab = b.dataset.t; render(); }));
  }
  function checkSecretComplete() {
    const s = load(), r = remaining(s);
    if (r.length && r.every((c) => c.rarity === 'secret')) VLT.tryTokens(['complete']);
  }
  // Contrôle de cohérence : boosters, messages et cartes doivent correspondre à ce qu'on peut gagner normalement
  function render() {
    checkSecretComplete();
    if (!win) return;
    renderTabs();
    const body = $('.bb-body', win);
    const keep = body.dataset.tab === tab ? body.scrollTop : 0;   // ne pas remonter en haut au changement de page
    body.dataset.tab = tab;
    body.innerHTML = '';
    if (tab === 'shop') renderShop(body); else if (tab === 'duel') renderDuelTab(body); else renderBinder(body);
    if (keep) { body.scrollTop = keep; requestAnimationFrame(() => { body.scrollTop = keep; }); }
  }

  /* ---------------- onglet BOOSTERS ---------------- */
  function renderShop(body) {
    const s = load();
    if (collectionFull(s)) body.appendChild(h(`<div class="bb-clown" style="background:rgba(255,210,90,.1);border-color:rgba(255,210,90,.35);color:#ffe7a8">🏆 Tu as toutes les cartes des boosters : tu ne peux garder qu'un booster de chaque type.</div>`));
    const prog = (s.xp || 0) % XP_PER_LEVEL, lvl = levelOf(s);
    const owned = CARDS.filter((c) => s.cards[c.id] && s.cards[c.id].n).length;
    const total = Object.values(s.cards).reduce((a, c) => a + c.n, 0);
    const holos = Object.values(s.cards).reduce((a, c) => a + c.holo, 0);
    const me = myPseudo();
    const complete = remaining(s).length === 0;
    const kindBox = (k, line) => `<div class="bb-kind" data-k="${k}"><img src="${KINDS[k].img}" alt=""><div class="kb"><b>${KINDS[k].name}</b><small>${KINDS[k].n} cartes · ${line}</small>
        <div class="kc">${k === 'daily' ? (dailyReady(s) ? 'Disponible !' : 'Déjà ouvert aujourd\'hui') : `${countOf(s, k)} à ouvrir`}</div>
        <div class="kbtn"><button class="bb-btn gold bb-open" data-k="${k}" ${countOf(s, k) && !complete ? '' : 'disabled'}>Ouvrir</button><button class="bb-btn ghost bb-demo" data-k="${k}" title="Ouverture complète avec une carte ex, sans rien ajouter au classeur">▶ Démo</button></div></div></div>`;
    const el = h(`<div class="bb-shop">
      <div class="bb-pile"></div>
      <div>
        <div class="bb-count">${totalPacks(s)}<span>booster${totalPacks(s) > 1 ? 's' : ''} à ouvrir</span></div>
        <div class="bb-muted"><b style="color:#fff">Niveau ${lvl}</b> · ${prog}/${XP_PER_LEVEL} XP avant le niveau ${lvl + 1} (${(lvl + 1) % 5 === 0 ? '1 GIGA booster' : '1 booster'})</div>
        <div class="bb-prog"><i style="width:${(prog / XP_PER_LEVEL) * 100}%"></i></div>
        ${IN_APP ? '' : `<div class="bb-muted">✍️ Messages postés sur JVC : <b style="color:#fff">${(s.posts || 0) % POSTS_PER_BOOSTER}/${POSTS_PER_BOOSTER}</b> avant le prochain booster${me ? '' : ' · <b style="color:#ff8a7a">connecte-toi à JVC pour qu\'ils comptent</b>'}</div>`}
        <div class="bb-quests"><b>🎯 Défis du jour</b> <small class="bb-muted">(1 booster chacun, nouveaux défis à minuit)</small>
          ${(s.quests ? s.quests.list : []).map((q) => `<div class="bb-q${q.done ? ' done' : ''}"><span>${q.done ? '✅' : '⬜'} ${esc(questText(q))}</span><b>${q.n}/${q.goal}</b></div>`).join('')}</div>
        <div class="bb-muted">
          ${complete ? '<br><b style="color:#ffd25a">🏆 Collection complète ! Tes boosters sont gardés pour les prochaines cartes.</b>' : ''}</div>
        <div class="bb-kinds">
          ${kindBox('normal', IN_APP ? 'à chaque niveau et à chaque défi du jour' : `à chaque niveau, défi du jour ou ${POSTS_PER_BOOSTER} messages`)}
          ${kindBox('daily', 'offert chaque jour')}
          ${kindBox('giga', 'tous les 5 niveaux')}
        </div>
        <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
          <button class="bb-btn ghost bb-go">Voir le classeur</button>
        </div>
        <div class="bb-stats">
          <div class="bb-stat"><b>${owned}/${visibleCards(s).length}</b><span>cartes différentes</span></div>
          <div class="bb-stat"><b>${total}</b><span>cartes au total</span></div>
          <div class="bb-stat"><b>${holos}</b><span>brillantes</span></div>
          <div class="bb-stat"><b>${CARDS.filter((c) => c.rarity === 'ex').reduce((a, c) => a + ((s.cards[c.id] || {}).n || 0), 0)}</b><span>cartes ex ⚡</span></div>
          <div class="bb-stat"><b>${s.opened}</b><span>boosters ouverts</span></div>
          <div class="bb-stat"><b>${lvl}</b><span>niveau (${s.xp || 0} XP)</span></div>
        </div>
        <div class="bb-muted">Tu gagnes des boosters en jouant aux duels : chaque duel rapporte de l'expérience (en ligne : ${XP_GAIN.onlineWin} XP si tu gagnes, ${XP_GAIN.onlineLoss} si tu perds ; contre l'ordi ou un bot : ${XP_GAIN.aiWin} XP si tu gagnes, ${XP_GAIN.aiLoss} si tu perds). Chaque niveau (${XP_PER_LEVEL} XP) donne un booster de ${CARDS_PER_BOOSTER} cartes, et tous les 5 niveaux c'est un GIGA booster. Chaque défi du jour réussi rapporte aussi un booster, et le booster quotidien est offert tous les jours.${IN_APP ? '' : ` Avec le script, chaque tranche de ${POSTS_PER_BOOSTER} messages que tu postes n'importe où sur jeuxvideo.com (18-25, 25-35, tous les forums) te donne aussi un booster, et tous les ${POSTS_PER_GIGA} messages un GIGA booster en plus : ils sont comptés quand ils s'affichent sur ta page.`}
          Chaque carte a ${Math.round(HOLO_RATE * 100)} % de chances de sortir en version brillante, et les cartes ex ⚡ ont ${Math.round(1 / EX_WEIGHT)} fois moins de chances de sortir que les autres.</div>
        ${s.history.length ? `<div class="bb-hist"><div style="color:#fff;font-weight:700;border:0">Derniers boosters</div>${s.history.slice(0, 5).map((x) => `<div>${fmtDate(x.t)} :
          ${x.pulls.map((p) => { const c = byId[p.replace('*', '')]; return c ? `<img src="${esc(c.img)}" class="${p.endsWith('*') ? 'holo' : ''}${c.rarity === 'ex' ? ' ex' : ''}" title="${esc(c.name)}${p.endsWith('*') ? ' (brillante)' : ''}">` : ''; }).join('')}</div>`).join('')}</div>` : ''}
        <div class="bb-saverow"><button class="bb-btn gold bb-dl">💾 Télécharger ma sauvegarde</button><button class="bb-btn ghost bb-ul">📂 Restaurer un fichier de sauvegarde</button><input type="file" accept=".json,application/json" class="bb-file" hidden></div>
        <details class="bb-io"><summary>Sauvegarder / transférer ma collection (code)</summary>
          <p class="bb-muted">Ta collection est enregistrée dans ce navigateur, avec plusieurs copies de secours. Copie ce code (ou télécharge le fichier ci-dessus) pour la garder ou la transférer. Restaurer ne fait jamais perdre de cartes : les deux collections sont fusionnées.</p>
          <textarea class="bb-exp" readonly placeholder="Clique sur « Copier » pour générer le code"></textarea>
          <div style="display:flex;gap:8px;margin-top:8px"><button class="bb-btn ghost bb-copy">Copier</button><button class="bb-btn ghost bb-imp">Importer le code collé</button></div>
        </details>
      </div></div>`);
    body.appendChild(el);
    const pile = $('.bb-pile', el);
    const stack = [];   // la pile montre les boosters disponibles, le premier à ouvrir devant
    KIND_ORDER.forEach((k) => { for (let i = 0; i < countOf(s, k); i++) stack.push(k); });
    const n = Math.min(stack.length, 4);
    if (!n) pile.appendChild(h('<div class="bb-muted" style="text-align:center">Aucun booster pour l\'instant.<br>Poste sur le topic pour en gagner !</div>'));
    for (let i = n - 1; i >= 0; i--) {
      const p = packEl(196, stack[i]);
      p.style.transform = `translate(${i * 14}px,${i * -10}px) rotate(${i * 4}deg)`;
      if (i === 0) p.onclick = () => startOpening(false, stack[0]); else p.classList.remove('idle');
      p.style.zIndex = 10 - i;
      pile.appendChild(p);
    }
    $$('.bb-open', el).forEach((b) => { b.onclick = () => startOpening(false, b.dataset.k); });
    $$('.bb-demo', el).forEach((b) => { b.onclick = () => startOpening(true, b.dataset.k); });
    $('.bb-go', el).onclick = () => { tab = 'binder'; render(); };
    const exp = $('.bb-exp', el);
    const code = () => btoa(unescape(encodeURIComponent(JSON.stringify(load()))));
    exp.addEventListener('focus', () => { if (exp.dataset.mode !== 'imp' && !exp.value) exp.value = code(); });
    $('.bb-copy', el).onclick = () => { exp.dataset.mode = ''; exp.readOnly = true; exp.value = code(); exp.select(); navigator.clipboard && navigator.clipboard.writeText(exp.value); toast('Code copié.'); };
    $('.bb-dl', el).onclick = () => {
      const d = new Date(), name = `cartes-nnn-sauvegarde-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`;
      const a = h(`<a download="${name}"></a>`); a.href = URL.createObjectURL(new Blob([JSON.stringify(load())], { type: 'application/json' }));
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      toast('💾 Sauvegarde téléchargée : garde ce fichier précieusement.');
    };
    const fileIn = $('.bb-file', el);
    $('.bb-ul', el).onclick = () => fileIn.click();
    fileIn.onchange = () => { const f = fileIn.files && fileIn.files[0]; if (!f) return; f.text().then((t) => { try { importSave(JSON.parse(t)); } catch (e) { toast('Fichier invalide.'); } }); fileIn.value = ''; };
    $('.bb-imp', el).onclick = () => {
      exp.readOnly = false;
      if (exp.dataset.mode !== 'imp') { exp.dataset.mode = 'imp'; exp.value = ''; exp.placeholder = 'Colle ton code ici puis clique à nouveau sur « Importer »'; exp.focus(); return; }
      try {
        importSave(JSON.parse(decodeURIComponent(escape(atob(exp.value.trim())))));
      } catch (e) { toast('Code invalide.'); }
    };
  }

  // restauration : on FUSIONNE (aucune carte ni aucun booster ne peut être perdu)
  function importSave(d) {
    if (!d || !d.cards || !d.install) { toast('Sauvegarde invalide.'); return; }
    let added = 0;
    update((s) => {
      for (const id in d.cards) { const c = d.cards[id]; if (c && c.n && !(s.cards[id] && s.cards[id].n)) { s.cards[id] = { n: 1, holo: c.holo ? 1 : 0, first: c.first || Date.now(), last: c.last || Date.now() }; added++; } else if (c && c.holo && s.cards[id]) s.cards[id].holo = 1; }
      ['boosters', 'giga', 'opened', 'posts', 'earned', 'gigaEarned'].forEach((k) => { if ((d[k] || 0) > (s[k] || 0)) s[k] = d[k]; });
      s.counted = Object.assign({}, d.counted || {}, s.counted);
      s.install = Math.min(s.install || Date.now(), d.install || Date.now());
      s.botsWon = [...new Set([...(s.botsWon || []), ...(d.botsWon || [])])];
      ['ko', 'pl', 'kon', 'kd'].forEach((k) => { s[k] = s[k] || {}; for (const x in d[k] || {}) s[k][x] = Math.max(s[k][x] || 0, d[k][x]); });
      s.used = [...new Set([...(s.used || []), ...(d.used || [])])];
      s.fk = Math.max(s.fk || 0, d.fk || 0);
    });
    flushBackups();
    toast(`📂 Sauvegarde restaurée : ${added} carte${added > 1 ? 's' : ''} ajoutée${added > 1 ? 's' : ''} (rien n'a été perdu).`, true); refreshFab(); if (win) render();
  }

  /* ---------------- OUVERTURE ---------------- */
  function closeStage(stage) { stage.remove(); playMusic('ambiance'); }
  // Démo : une vraie ouverture (musique, découpe, sons) avec une carte ex, sans rien enregistrer
  let demoForce = null;   // pour la démo de « L'appel du dragon chibrax »
  function demoPulls(n = CARDS_PER_BOOSTER) {
    const ex = CARDS.filter((c) => c.rarity === 'ex'), normal = CARDS.filter((c) => !c.rarity);
    const pick = (arr) => arr.splice(Math.floor(Math.random() * arr.length), 1)[0];
    const list = [pick(normal.slice()), ex.length ? ex[Math.floor(Math.random() * ex.length)] : pick(normal.slice())];
    if (demoForce) { list[1] = byId[demoForce]; demoForce = null; }
    const rest = normal.filter((c) => c !== list[0] && c !== list[1]).sort(() => Math.random() - 0.5);
    while (list.length < n && rest.length) list.splice(Math.floor(Math.random() * (list.length + 1)), 0, rest.pop());
    return list.slice(0, n).map((c) => ({ id: c.id, holo: Math.random() < HOLO_RATE, isNew: true, ex: c.rarity === 'ex' }));
  }
  function startOpening(demo = false, kind = 'normal') {
    if (!win || $('.bb-stage', win)) return;
    if (!demo && (countOf(load(), kind) <= 0 || !remaining(load()).length)) return;
    sfx.pop();
    playMusic('ouverture');
    const stage = h(`<div class="bb-stage"><div class="hint">Glisse le long du haut du booster pour l'ouvrir</div>
      <div class="slot bb-tearwrap"></div><div class="bb-muted" style="font-size:12px">ou clique dessus${demo ? ' · <b style="color:#ffd25a">DÉMO : rien n\'est enregistré</b>' : ''}</div></div>`);
    $('.bb-win', win).appendChild(stage);
    const wrap = $('.slot', stage);
    const pack = packEl(Math.min(250, Math.round(window.innerHeight * 0.3)), kind);
    pack.classList.remove('idle'); pack.classList.add('bb-enter');
    const guide = h('<div class="bb-guide"></div>'), trail = h('<div class="bb-trail"></div>'), zone = h('<div class="bb-cutzone"></div>');
    pack.append(guide, trail, zone);
    wrap.appendChild(pack);

    let x0 = null, minX = 0, maxX = 0, lastX = 0, lastT = 0, sc = null, cutDone = false, auto = false;
    const W = () => pack.getBoundingClientRect().width;
    const showTrail = () => { trail.style.left = minX + 'px'; trail.style.width = Math.max(0, maxX - minX) + 'px'; };
    stage.addEventListener('pointerdown', () => { if (scene === 'ouverture' && SND.music && tracks[ouvPick] && tracks[ouvPick].paused) playMusic('ouverture', true); }, true);
    zone.addEventListener('pointerdown', (e) => {
      if (cutDone || auto) return;
      e.preventDefault();
      try { zone.setPointerCapture(e.pointerId); } catch (err) {}
      const r = pack.getBoundingClientRect();
      x0 = minX = maxX = Math.max(0, Math.min(r.width, e.clientX - r.left));
      lastX = e.clientX; lastT = performance.now();
      trail.style.transition = ''; trail.style.opacity = 1; showTrail();
      guide.style.opacity = 0;
      sc = sfx.scratch();
    });
    zone.addEventListener('pointermove', (e) => {
      if (x0 == null || cutDone) return;
      const r = pack.getBoundingClientRect();
      const x = Math.max(0, Math.min(r.width, e.clientX - r.left));
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); showTrail();
      const now = performance.now();
      const speed = Math.abs(e.clientX - lastX) / Math.max(8, now - lastT);
      lastX = e.clientX; lastT = now;
      if (sc) sc.set(speed);
      pack.style.transform = `rotate(${((Math.random() - 0.5) * Math.min(2, speed)).toFixed(2)}deg)`;
      if ((maxX - minX) / r.width > 0.82) cut();
    });
    const release = () => {
      if (x0 == null || cutDone) return;
      if (sc) { sc.stop(); sc = null; }
      const moved = maxX - minX;
      x0 = null; pack.style.transform = '';
      if (moved < 8) { autoCut(); return; }
      trail.style.transition = 'opacity .3s'; trail.style.opacity = 0;
      guide.style.opacity = '';
    };
    zone.addEventListener('pointerup', release);
    zone.addEventListener('pointercancel', release);
    pack.addEventListener('click', (e) => { if (e.target !== zone && !cutDone && !auto && x0 == null) autoCut(); });

    function autoCut() {
      if (auto || cutDone) return;
      auto = true; guide.style.opacity = 0;
      const w = W(), t0 = performance.now(), dur = 520;
      minX = w * 0.04; maxX = minX; trail.style.transition = ''; trail.style.opacity = 1;
      sc = sfx.scratch();
      (function step() {
        const k = Math.min(1, (performance.now() - t0) / dur);
        maxX = minX + (w * 0.92) * (1 - Math.pow(1 - k, 2)); showTrail();
        if (sc) sc.set(1.6 * (1 - k) + 0.4);
        if (k < 1) requestAnimationFrame(step); else cut();
      })();
    }
    function cut() {
      if (cutDone) return;
      cutDone = true;
      if (sc) { sc.stop(); sc = null; }
      const pulls = demo ? demoPulls(KINDS[kind].n) : openBooster(kind);
      if (!pulls) { closeStage(stage); return; }
      if (!demo) refreshFab();
      pack.style.transform = '';
      sfx.tear();
      pack.appendChild(h('<div class="bb-slash"></div>'));
      $('.hint', stage).textContent = ' '; const sub = $('.bb-muted', stage); if (sub) sub.textContent = ' ';
      setTimeout(() => {
        [guide, trail, zone, $('.bb-slash', pack)].forEach((x) => x && x.remove());
        const top = pack.cloneNode(true);
        top.className = 'bb-pack cut-top'; top.style.cssText = pack.style.cssText;
        pack.classList.add('cut-body');
        wrap.appendChild(top);
        const em = h('<div class="bb-emerge"></div>');
        for (let i = 0; i < Math.min(3, pulls.length); i++) em.appendChild(backEl());
        const exk = pulls.map((p) => fxOf(byId[p.id])).find(Boolean);
        if (exk) em.firstChild.style.boxShadow = `0 0 22px 6px ${FX[exk].color}`;
        wrap.insertBefore(em, pack);
        setTimeout(() => { em.classList.add('out'); sfx.whoosh(); }, 280);
        setTimeout(() => { pack.classList.add('sink'); em.classList.add('up2'); }, 1050);
        setTimeout(() => showPulls(stage, pulls, demo, kind), 1500);
      }, 140);
    }
  }
  function showPulls(stage, pulls, demo = false, kind = 'normal') {
    stage.innerHTML = `<div class="hint">Clique sur les cartes pour les retourner</div><div class="bb-row${pulls.length > 3 ? ' many' : ''}"></div><div class="act" style="display:flex;gap:10px"></div>`;
    const row = $('.bb-row', stage);
    let left = pulls.length;
    pulls.forEach((p, i) => {
      const c = byId[p.id];
      const kind = fxOf(c);
      const f = h(`<div class="bb-flip${p.isNew ? ' isnew' : ''}${kind ? ' charged isex' : ''}" ${kind ? `data-fx="${kind}"` : ''} style="animation-delay:${i * 0.12}s${kind ? ';--fxc:' + FX[kind].color : ''}"></div>`);
      f.appendChild(backEl());
      const front = h('<div class="face front"></div>');
      front.appendChild(cardEl(c, p.holo));
      f.appendChild(front);
      let tagTxt = p.holo ? '✨ NOUVELLE BRILLANTE' : '★ NOUVELLE';
      if (kind) tagTxt = FX[kind].icon + ' ' + fxLabel(kind) + (p.holo ? ' BRILLANTE' : '');
      f.appendChild(h(`<div class="bb-tag ${kind ? 'ex' : p.holo ? 'holo' : p.isNew ? 'new' : 'dup'}" style="opacity:0">${tagTxt}</div>`));
      let busy = false;
      f.onclick = () => {
        if (f.classList.contains('up')) { bigCard(c.id); return; }   // carte retournée : on la voit en grand
        if (busy) return;
        busy = true;
        const go = () => {
          f.classList.add('up');
          sfx.flip();
          if (p.holo) setTimeout(() => sfx.chime(), 380);
          setTimeout(() => { $('.bb-tag', f).style.opacity = 1; }, 450);
          if (--left === 0) setTimeout(done, kind === 'horror' ? 400 : 0);
        };
        if (kind) { f.classList.remove('charged'); exReveal(kind, f, front, stage, go); }
        else go();
      };
      row.appendChild(f);
    });
    const act = $('.act', stage);
    const all = h('<button class="bb-btn ghost">Tout retourner</button>');
    all.onclick = () => $$('.bb-flip:not(.up)', row).forEach((f, i) => setTimeout(() => f.click(), i * 180));
    act.appendChild(all);
    // enchaîner : la musique d'ouverture continue sans s'arrêter
    // booster suivant : le même type s'il en reste, sinon le prochain disponible
    const nextKind = () => (demo || countOf(load(), kind) > 0 ? kind : KIND_ORDER.find((k) => countOf(load(), k) > 0));
    const canNext = () => demo || (!!nextKind() && remaining(load()).length > 0);
    const goNext = () => { if (!stage.isConnected || !canNext()) return; document.removeEventListener('keydown', onKey); stage.remove(); startOpening(demo, nextKind()); };
    const nextLabel = () => (demo ? '▶ Rejouer la démo' : `▶ ${nextKind() && nextKind() !== 'normal' ? KINDS[nextKind()].name : 'Booster'} suivant (${totalPacks(load())})`);
    const onKey = (e) => { if (!stage.isConnected) { document.removeEventListener('keydown', onKey); return; } if ((e.key === 'Enter' || e.key === ' ') && $('.bb-row', stage) && canNext() && !$('.bb-dark, .bb-static', stage)) { e.preventDefault(); goNext(); } };
    document.addEventListener('keydown', onKey);
    if (canNext()) { const early = h(`<button class="bb-btn gold">${nextLabel()}</button>`); early.onclick = goNext; act.appendChild(early); }
    function done() {
      stage.classList.add('done');
      const exp = pulls.find((p) => fxOf(byId[p.id]));
      $('.hint', stage).textContent = exp ? FX[fxOf(byId[exp.id])].hint : remaining(load()).length === 0 ? '🏆 Collection complète !' : `${pulls.length} nouvelle${pulls.length > 1 ? 's' : ''} carte${pulls.length > 1 ? 's' : ''} pour ta collection !`;
      act.innerHTML = '';
      const s = load();
      const next = h(`<button class="bb-btn gold bb-next">${nextLabel()}<small> Entrée</small></button>`);
      next.disabled = !canNext();
      next.onclick = goNext;
      if (demo) $('.hint', stage).textContent += ' (démo, rien n\'a été enregistré)';
      const bind = h('<button class="bb-btn">Voir le classeur</button>');
      bind.onclick = () => { sfx.tick(); closeStage(stage); tab = 'binder'; render(); };
      const back = h('<button class="bb-btn ghost">Fermer</button>');
      back.onclick = () => { sfx.tick(); closeStage(stage); render(); };
      const shareB = h('<button class="bb-btn ghost">📸 Partager</button>');
      shareB.onclick = () => openShare('opening', pulls);
      act.append(next, shareB, bind, back);
    }
  }

  /* ---------------- CLASSEUR ---------------- */
  function orderedCards(s) {
    let list = visibleCards(s);
    const bestAtk = (c) => (CB[c.id] ? Math.max(0, ...CB[c.id].atk.map((a) => a.d || 0)) : -1);
    if (sortBy === 'atk') list.sort((a, b) => bestAtk(b) - bestAtk(a) || a.num - b.num);
    else if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
    else if (sortBy === 'type') list.sort((a, b) => a.type.localeCompare(b.type, 'fr') || a.num - b.num);
    else if (sortBy === 'pv') list.sort((a, b) => (b.pv || 0) - (a.pv || 0) || a.num - b.num);
    else if (sortBy === 'recent') list.sort((a, b) => ((s.cards[b.id] || {}).first || 0) - ((s.cards[a.id] || {}).first || 0) || a.num - b.num);
    else if (sortBy === 'rarity') { const rk = (c) => (c.rarity === 'secret' ? 2 : c.rarity === 'ex' ? 1 : 0); list.sort((a, b) => rk(b) - rk(a) || a.num - b.num); }
    else if (sortBy === 'custom') {
      const ord = s.order.filter((id) => byId[id]);
      visibleCards(s).forEach((c) => { if (!ord.includes(c.id)) ord.push(c.id); });
      list = ord.map((id) => byId[id]).filter(Boolean);
    } else list.sort((a, b) => a.num - b.num);
    if (sortBy !== 'custom' && sortBy !== 'num') list = list.filter((c) => !isLocked(s, c)).concat(list.filter((c) => isLocked(s, c)).sort((a, b) => a.num - b.num));   // les « ? » restent à la fin
    if (filter !== 'all' && filter !== 'miss') list = list.filter((c) => !isLocked(s, c));
    const has = (c) => s.cards[c.id] && s.cards[c.id].n;
    if (filter === 'own') list = list.filter(has);
    else if (filter === 'miss') list = list.filter((c) => !has(c));
    else if (filter === 'holo') list = list.filter((c) => s.cards[c.id] && s.cards[c.id].holo);
    else if (filter === 'ex') list = list.filter((c) => c.rarity === 'ex');
    else if (filter === 'fighters') list = list.filter((c) => isFighter(c.id));
    else if (filter === 'sups') list = list.filter((c) => isSup(c.id) || (c.type === 'Dresseur' && !isFighter(c.id)));
    else if (filter.startsWith('cat:')) list = list.filter((c) => catsOf(c.id).includes(filter.slice(4)));
    if (search) { const q = strip(search); list = list.filter((c) => !isLocked(s, c) && (strip(c.name).includes(q) || strip(c.type).includes(q))); }
    return list;
  }

  function renderBinder(body) {
    const s = load();
    const owned = CARDS.filter((c) => s.cards[c.id] && s.cards[c.id].n).length;
    const tools = h(`<div class="bb-tools">
      <label>Trier par <select class="bb-sort">
        <option value="num">Numéro</option><option value="name">Nom</option><option value="type">Type</option>
        <option value="pv">PV</option><option value="atk">Attaque la plus puissante</option><option value="rarity">Rareté (ex d'abord)</option><option value="recent">Obtenues récemment</option><option value="custom">Mon rangement</option>
      </select></label>
      <label>Afficher <select class="bb-filter">
        <option value="all">Toutes</option><option value="own">Possédées</option><option value="miss">Manquantes</option>
        <option value="holo">Brillantes</option><option value="ex">Cartes ex</option><option value="fighters">Combattants</option><option value="sups">Soutiens (Dresseur)</option>
        <optgroup label="Catégorie">${Object.keys(CATS).map((k) => `<option value="cat:${k}">${CATS[k].i} ${esc(CATS[k].l)}</option>`).join('')}</optgroup>
      </select></label>
      <input class="bb-search" type="search" placeholder="🔍 Rechercher une carte…" value="${esc(search)}" style="padding:7px 10px;border-radius:9px;border:1px solid #4a4466;background:#141020;color:#fff;font:600 14px system-ui;min-width:170px">
      <button class="bb-btn ghost bb-arr">${sortMode ? '✔ Terminer le rangement' : '✋ Ranger à la main'}</button>
      <button class="bb-btn ghost bb-shr">📸 Image du classeur</button>
      <span class="sp"></span>
      <span class="bb-chip">${owned}/${visibleCards(s).length} · ${Math.round((owned / visibleCards(s).length) * 100)} %</span>
    </div>`);
    body.appendChild(tools);
    $('.bb-shr', tools).onclick = () => openShare('binder');
    $('.bb-sort', tools).value = sortBy;
    $('.bb-filter', tools).value = filter;
    $('.bb-sort', tools).onchange = (e) => { sortBy = e.target.value; GM_setValue('bb_sort', sortBy); page = 0; if (sortBy !== 'custom') sortMode = false; render(); };
    $('.bb-filter', tools).onchange = (e) => { filter = e.target.value; page = 0; render(); };
    { const si = $('.bb-search', tools); let t = null;
      si.oninput = () => { clearTimeout(t); t = setTimeout(() => { search = si.value.trim(); page = 0; const pos = si.selectionStart; render(); const n = $('.bb-search', win); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }, 250); }; }
    $('.bb-arr', tools).onclick = () => {
      sortMode = !sortMode;
      if (sortMode) {
        // on part de l'ordre affiché actuellement
        filter = 'all';
        update((st) => { st.order = orderedCards(st).map((c) => c.id); });
        sortBy = 'custom'; GM_setValue('bb_sort', sortBy);
      }
      render();
    };

    const list = orderedCards(s);
    if (!list.length) { body.appendChild(h('<div class="bb-empty">Aucune carte ne correspond à ce filtre.</div>')); return; }
    const per = 9;
    const spread = window.innerWidth > 760 ? 2 : 1;
    const pages = Math.max(1, Math.ceil(list.length / per));
    const spreads = Math.ceil(pages / spread);
    page = Math.min(page, spreads - 1);
    const side = (p) => (spread === 1 ? 'single' : p % 2 === 0 ? 'left' : 'right');
    const buildPage = (p) => {
      const pg = h(`<div class="bb-page ${side(p)}"><span class="bb-pnum">${p < pages ? p + 1 : ''}</span></div>`);
      for (let i = 0; i < per; i++) pg.appendChild(slotEl(p < pages ? list[p * per + i] : null, s, list));
      return pg;
    };
    const binder = h(`<div class="bb-binder ${spread === 2 ? 'two' : 'one'}${sortMode ? ' bb-sort-mode' : ''}"><div class="bb-rings"><i></i><i></i><i></i></div></div>`);
    for (let p = page * spread; p < page * spread + spread; p++) binder.appendChild(buildPage(p));
    body.appendChild(binder);
    let turning = false;
    function turn(dir) {
      const np = page + dir;
      if (turning || np < 0 || np >= spreads) return;
      turning = true;
      sfx.pageTurn();
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) { page = np; render(); return; }
      const pagesEls = $$(':scope > .bb-page', binder);
      const src = spread === 2 ? (dir > 0 ? pagesEls[1] : pagesEls[0]) : pagesEls[0];
      const br = binder.getBoundingClientRect(), r = src.getBoundingClientRect();
      const leaf = h(`<div class="bb-leaf ${dir > 0 ? 'next' : 'prev'}"><div class="lf front"></div><div class="lf back"></div></div>`);
      Object.assign(leaf.style, { left: (r.left - br.left) + 'px', top: (r.top - br.top) + 'px', width: r.width + 'px', height: r.height + 'px' });
      $('.front', leaf).appendChild(src.cloneNode(true));
      if (spread === 2) {
        $('.back', leaf).appendChild(buildPage(dir > 0 ? np * 2 : np * 2 + 1));   // verso de la feuille
        src.replaceWith(buildPage(dir > 0 ? np * 2 + 1 : np * 2));              // page révélée dessous
      } else {
        $('.back', leaf).appendChild(buildPage(np));
        src.replaceWith(buildPage(np));
        leaf.classList.add('solo');
      }
      binder.appendChild(leaf);
      let fin = false;
      const end = () => { if (fin) return; fin = true; page = np; render(); };
      leaf.addEventListener('animationend', (e) => { if (e.target === leaf) end(); });
      setTimeout(end, 950);
    }
    if (spreads > 1) {
      const pager = h(`<div class="bb-pager"><button class="bb-btn ghost" aria-label="Page précédente">‹</button><span>${spread === 2 && page * spread + 2 <= pages ? 'Pages ' + (page * spread + 1) + '–' + (page * spread + 2) : 'Page ' + (page * spread + 1)} / ${pages}</span><button class="bb-btn ghost" aria-label="Page suivante">›</button></div>`);
      const [prev, next] = $$('button', pager);
      prev.disabled = page === 0; next.disabled = page >= spreads - 1;
      prev.onclick = () => turn(-1); next.onclick = () => turn(1);
      body.appendChild(pager);
      let sw0 = null;
      binder.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !sortMode) sw0 = { x: e.clientX, y: e.clientY, t: Date.now() }; });
      binder.addEventListener('pointerup', (e) => { if (!sw0) return; const dx = e.clientX - sw0.x, dy = e.clientY - sw0.y; const ok = Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - sw0.t < 800; sw0 = null; if (ok) turn(dx < 0 ? 1 : -1); });
      binder.addEventListener('pointercancel', () => { sw0 = null; });
      binder.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > 30) { e.preventDefault(); turn(e.deltaX > 0 ? 1 : -1); } }, { passive: false });
      body.tabIndex = -1;
      body.onkeydown = (e) => { if ($('.bb-zoom', win)) return; if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); };
    }
    if (sortMode) body.appendChild(h('<p class="bb-muted" style="text-align:center">Glisse une carte sur une autre pour échanger leur place. Le rangement est enregistré automatiquement.</p>'));
  }

  function slotEl(c, s, list) {
    if (!c) return h('<div class="bb-slot void"></div>');
    const own = s.cards[c.id];
    let el;
    if (own && own.n) {
      el = h('<div class="bb-slot own"></div>');
      el.appendChild(cardEl(c, own.holo > 0));
      if (own.holo) el.appendChild(h(`<span class="hs" title="${own.holo} brillante(s)">✦</span>`));
      const kind = fxOf(c);
      if (kind) { el.classList.add('isex'); el.style.setProperty('--fxc', FX[kind].color); el.appendChild(h(`<span class="exb">${FX[kind].icon} ${fxShort(kind)}</span>`)); exIdle(el, kind, 0.8); }
      el.onclick = () => { if (!sortMode) { sfx.flip(); zoom(c.id, list); } };
    } else {
      el = c.hidden ? h(`<div class="bb-slot miss isex secret" style="--fxc:#b48cff"><b>?</b>🔒 Carte secrète<small>Elle se débloque en jouant…</small></div>`) : c.exclusive ? h(`<div class="bb-slot miss isex" style="--fxc:#ffd25a"><b>🏆</b>N° ${c.num} · récompense<small>${esc(c.how || 'Gagne un tournoi en ligne…')}</small></div>`) : c.rarity === 'secret' ? h(`<div class="bb-slot miss isex secret" style="--fxc:${FX.rainbow.color}"><b>🌈</b>N° ${c.num} · secrète<small>Obtiens toutes les autres cartes…</small></div>`)
        : h(`<div class="bb-slot miss${c.rarity === 'ex' ? ' isex' : ''}" ${c.rarity === 'ex' ? `style="--fxc:${FX[fxOf(c)].color}"` : ''}><b>?</b>N° ${c.num}${c.rarity === 'ex' ? ' · ex' : ''}</div>`);
    }
    if (sortMode) {
      el.draggable = true; el.dataset.id = c.id;
      el.addEventListener('dragstart', (e) => { el.classList.add('drag'); e.dataTransfer.setData('text/plain', c.id); e.dataTransfer.effectAllowed = 'move'; });
      el.addEventListener('dragend', () => el.classList.remove('drag'));
      el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('over'); });
      el.addEventListener('dragleave', () => el.classList.remove('over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        const from = e.dataTransfer.getData('text/plain'), to = c.id;
        if (!from || from === to) return;
        update((st) => {
          const o = orderedCards(st).map((x) => x.id);
          const a = o.indexOf(from), b = o.indexOf(to);
          if (a < 0 || b < 0) return;
          [o[a], o[b]] = [o[b], o[a]];
          st.order = o;
        });
        render();
      });
    }
    return el;
  }

  /* ---------------- ZOOM ---------------- */
  function zoom(id, list) {
    const s = load();
    const ownedList = list.filter((c) => s.cards[c.id] && s.cards[c.id].n);
    let idx = Math.max(0, ownedList.findIndex((c) => c.id === id));
    let showHolo = null;
    const z = h('<div class="bb-zoom"><button class="nav l">‹</button><div class="zc"></div><div class="zi"></div><button class="nav r">›</button><button class="bb-x">✕</button></div>');
    $('.bb-win', win).appendChild(z);
    const zc = $('.zc', z), zi = $('.zi', z);
    function draw() {
      const c = ownedList[idx], o = load().cards[c.id];
      const holo = showHolo == null ? o.holo > 0 : showHolo;
      zc.innerHTML = ''; zc.appendChild(cardEl(c, holo));
      const kind = fxOf(c);
      if (kind === 'zap') zap(zc, { burst: 700, idle: true, rate: 1.2 }); else if (kind) exIdle(zc, kind, 1.6);
      zi.innerHTML = `<div class="bb-muted">N° ${c.num} / ${visibleCards(load()).length}${kind ? ` · <b style="color:${FX[kind].color}">${FX[kind].icon} Carte ${fxShort(kind)}</b>` : ''}${c.rarity === 'secret' || c.collection || (c.exclusive && !isSup(c.id) && !isFighter(c.id)) ? ' · carte de collection (pas utilisée en duel)' : ''}</div><h3>${esc(c.name)}</h3>
        <span class="ty" style="background:${TYPES[c.type.split(' · ')[0]] || '#666'}">${esc(c.type)}${c.pv ? ' · ' + c.pv + ' PV' : ''}</span>
        ${catsOf(c.id).length ? `<div class="bb-cats">${catChips(c.id)}</div>` : ''}${c.exclusive ? `<p>🏆 <b>Carte de récompense</b> : ${esc(c.how || 'on ne l\'obtient qu\'en gagnant un tournoi en ligne.')}</p>` : ''}
        ${o.holo ? '<p>✨ <b>Version brillante</b></p>' : ''}
        <p class="bb-muted">Obtenue pour la première fois le ${fmtDate(o.first)}</p>
        <p class="bb-muted">Illustration : Balade92</p>
        <div class="row"></div>`;
      $('.nav.l', z).style.visibility = ownedList.length > 1 ? '' : 'hidden';
      $('.nav.r', z).style.visibility = ownedList.length > 1 ? '' : 'hidden';
    }
    const go = (d) => { idx = (idx + d + ownedList.length) % ownedList.length; showHolo = null; draw(); };
    $('.nav.l', z).onclick = () => go(-1);
    $('.nav.r', z).onclick = () => go(1);
    $('.bb-x', z).onclick = () => z.remove();
    z.addEventListener('mousedown', (e) => { if (e.target === z) z.remove(); });
    z.addEventListener('nav', (e) => go(e.detail));
    zc.addEventListener('pointermove', (e) => {
      const r = zc.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      zc.style.transform = `perspective(900px) rotateY(${x * 18}deg) rotateX(${-y * 18}deg)`;
    });
    zc.addEventListener('pointerleave', () => { zc.style.transform = ''; });
    draw();
  }


  /* ======================================================================
   *  SON : musiques (fichiers intégrés) et bruitages (générés)
   * ==================================================================== */
  const SND = { music: GM_getValue('bb_music', true), sfx: GM_getValue('bb_sfx', true) };
  const MUSIC_VOL = { ambiance: 0.3, ambiance2: 0.3, lancement: 0.32, lancement2: 0.32, ouverture: 0.42, victoire: 0.45, dernier: 0.4, dernier2: 0.4, evolution: 0.42, eternal: 0.42,
    lance1: 1, lance2: 0.89, lance3: 0.69, lance4: 0.76, base1: 0.46, base2: 0.44, boosters: 0.38, dernier3: 0.5, dernier4: 0.4, entlapaz: 0.4, anubis: 0.42, infinite: 0.42 };
  const VOL = (n) => (typeof MUSIC_VOL[n] === 'number' ? MUSIC_VOL[n] : 0.42);   // musique sans volume réglé : volume par défaut (sinon elle restait muette)   // volume des musiques (0 à 1)
  // Menu principal : quatre musiques tirées au hasard, sans répétition tant que les quatre n'ont pas été jouées
  // « victoire » après un duel gagné ; « dernier » (2 versions au hasard) quand il ne reste qu'un forumeur : elle reste jusqu'à la fin du match
  const MENU_TRACKS = ['ambiance', 'ambiance2', 'lancement', 'lancement2', 'lance1', 'lance2', 'lance3', 'lance4', 'base1', 'base2'];
  const LAST_TRACKS = ['dernier', 'dernier2', 'dernier3', 'dernier4'];
  function nextMenu() {
    let bag = GM_getValue('bb_menu_bag', []); if (!Array.isArray(bag)) bag = [];
    bag = bag.filter((n) => MENU_TRACKS.includes(n));
    if (!bag.length) {
      bag = MENU_TRACKS.slice().sort(() => Math.random() - 0.5);
      const last = GM_getValue('bb_menu_track', '');
      if (bag[0] === last) bag.push(bag.shift());
    }
    const n = bag.shift(); GM_setValue('bb_menu_bag', bag); GM_setValue('bb_menu_track', n); return n;
  }
  let menuTrack = nextMenu(), lastPick = 'dernier', ouvPick = GM_getValue('bb_ouv', 'ouverture') === 'boosters' ? 'boosters' : 'ouverture';
  const realTrack = (name) => (name === 'ambiance' ? menuTrack : name === 'dernier' ? lastPick : name === 'ouverture' ? ouvPick : name);
  const EVENT_TRACKS = ['evolution', 'eternal'];
  const SFX_VOL = 0.7;                                     // volume des bruitages
  let scene = null;
  const tracks = {};
  function blobUrl(data) {
    const i = data.indexOf(','), mime = data.slice(5, data.indexOf(';'));
    const bin = atob(data.slice(i + 1)), u = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    return URL.createObjectURL(new Blob([u], { type: mime }));
  }
  function track(name) {
    if (!tracks[name]) {
      const a = new Audio(blobUrl(AUD()[name] || XS.aud[name] || VAUD[name]));
      const ev = EVENT_TRACKS.includes(name) || !!XS.aud[name] || !!VAUD[name];
      a.loop = !MENU_TRACKS.includes(name) && name !== 'victoire' && !ev; a.volume = 0; a._fade = null;
      if (MENU_TRACKS.includes(name)) a.addEventListener('ended', () => {   // la musique du menu passe à une autre (tirage sans remise)
        menuTrack = nextMenu();
        if (scene === 'ambiance') { const n = track(menuTrack); n.currentTime = 0; playMusic('ambiance', true); }
      });
      if (ev) a.addEventListener('ended', () => { if (scene === name) playMusic('ambiance', true); });
      if (name === 'victoire') a.addEventListener('ended', () => { if (scene === 'victoire') playMusic('ambiance', true); });
      tracks[name] = a;
    }
    return tracks[name];
  }
  function fade(a, to, ms, then) {
    clearInterval(a._fade);
    const from = a.volume, t0 = performance.now();
    a._fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      const v = from + (to - from) * k; a.volume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.42;
      if (k >= 1) { clearInterval(a._fade); if (then) then(); }
    }, 40);
  }
  function playMusic(name, force) {
    if (!MEDIA_OK && name !== 'ambiance') return;
    const prev = scene;
    if (name === 'dernier' && prev !== 'dernier') { const p = LAST_TRACKS.filter((n) => n !== lastPick); lastPick = p[Math.floor(Math.random() * p.length)]; }
    if (name === 'ouverture' && prev !== 'ouverture') { ouvPick = ouvPick === 'ouverture' ? 'boosters' : 'ouverture'; GM_setValue('bb_ouv', ouvPick); }   // ouverture des boosters : les 2 musiques en alternance
    scene = name;
    if (!SND.music) return;
    const real = realTrack(name);
    console.info('[Cartes NNN] musique :', name, '→', real, '| son activé :', SND.music, '| musiques chargées :', !!MEDIA.aud);
    if (!(AUD()[real] || XS.aud[real])) { loadSounds(); return; }   // son pas encore téléchargé
    Object.keys(tracks).forEach((n) => { if (n !== real) fade(tracks[n], 0, 700, () => tracks[n].pause()); });
    const a = track(real);
    if ((name === 'ouverture' || name === 'victoire' || name === 'dernier' || name !== 'ambiance') && (prev !== name || a.paused)) a.currentTime = 0;
    if (a.paused || force) a.play().then(() => console.info('[Cartes NNN] lecture OK :', real, 'volume', a.volume)).catch((e) => console.warn('[Cartes NNN] musique bloquée :', real, e && e.message));
    setTimeout(() => console.info('[Cartes NNN] après 2 s :', real, '| en pause :', a.paused, '| position :', a.currentTime.toFixed(1), '| volume :', a.volume.toFixed(2), '| état :', a.readyState, '| erreur :', a.error && a.error.code, '| muet :', a.muted, '| src :', String(a.src).slice(0, 30)), 2000);
    fade(a, VOL(real), name === 'ouverture' || name === 'victoire' ? 400 : 1200);
  }
  const shotUrls = {};
  function playShot(name, vol) {   // petit bruitage enregistré (Kheyouken, évolution de Cinossonic…)
    if (!SND.sfx) return;
    try { const d = AUD()[name] || XS.aud[name]; if (!d) return; shotUrls[name] = shotUrls[name] || blobUrl(d); const a = new Audio(shotUrls[name]); a.volume = vol || 0.8; a.play().catch(() => {}); } catch (e) {}
  }
  // musique bloquée par le navigateur (Safari, iPhone…) : elle démarre au prochain toucher
  document.addEventListener('pointerdown', () => {
    if (!SND.music || !scene || !win) return;
    const a = tracks[realTrack(scene)];
    if (a && a.paused && !a.ended) { a.play().then(() => fade(a, VOL(realTrack(scene)), 800)).catch(() => {}); }
  }, true);
  function stopMusic(keepScene) {
    if (!keepScene) scene = null;
    Object.values(tracks).forEach((a) => fade(a, 0, 500, () => a.pause()));
  }

  let actx = null, noiseBuf = null, master = null;
  function ac() {
    if (!SND.sfx) return null;
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      master = actx.createGain(); master.gain.value = SFX_VOL; master.connect(actx.destination);
      const n = actx.sampleRate * 2; noiseBuf = actx.createBuffer(1, n, actx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function noiseHit(t, dur, { type = 'bandpass', f0 = 2000, f1 = f0, q = 1, gain = 0.4, attack = 0.004 } = {}) {
    const c = actx, src = c.createBufferSource(); src.buffer = noiseBuf;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain(); env(g, t, attack, gain, dur);
    src.connect(fl).connect(g).connect(master);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }
  function toneHit(t, dur, { type = 'sine', f0 = 440, f1 = f0, gain = 0.3, attack = 0.005 } = {}) {
    const c = actx, o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); env(g, t, attack, gain, dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  const sfx = {
    tick() { if (!ac()) return; const t = actx.currentTime; toneHit(t, 0.035, { type: 'triangle', f0: 1600, f1: 1300, gain: 0.07 }); },
    pop() {   // clic sur un booster
      if (!ac()) return; const t = actx.currentTime;
      toneHit(t, 0.12, { f0: 520, f1: 150, gain: 0.35 });
      noiseHit(t, 0.03, { type: 'highpass', f0: 3000, gain: 0.12 });
      toneHit(t + 0.05, 0.18, { type: 'triangle', f0: 880, f1: 1320, gain: 0.06 });
    },
    flip() {  // retourner une carte
      if (!ac()) return; const t = actx.currentTime;
      noiseHit(t, 0.11, { type: 'bandpass', f0: 1200, f1: 5200, q: 0.8, gain: 0.28, attack: 0.01 });
      toneHit(t + 0.07, 0.05, { type: 'triangle', f0: 1250, f1: 800, gain: 0.12 });
    },
    powerup(d = 2.5) {   // Cinossonic Prime : montée en puissance façon Super Saiyan (note qui grimpe, grondement, crépitements)
      if (!ac()) return; const t = actx.currentTime;
      const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(560, t + d);
      const o2 = actx.createOscillator(); o2.type = 'square'; o2.frequency.setValueAtTime(35, t); o2.frequency.exponentialRampToValueAtTime(280, t + d);
      const fl = actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(5200, t + d);
      const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.17, t + d * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.08);
      o.connect(fl); o2.connect(fl); fl.connect(g).connect(master); o.start(t); o2.start(t); o.stop(t + d + 0.1); o2.stop(t + d + 0.1);
      noiseHit(t, d, { type: 'bandpass', f0: 300, f1: 3200, q: 0.7, gain: 0.14, attack: d * 0.8 });
      for (let i = 0; i < 18; i++) noiseHit(t + d * 0.25 + Math.random() * d * 0.75, 0.03, { type: 'highpass', f0: 3000 + Math.random() * 3000, gain: 0.1 });
    },
    rumble() {  // Dark Dextro : grondement qui monte
      if (!ac()) return; const t = actx.currentTime;
      const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(40, t); o.frequency.exponentialRampToValueAtTime(90, t + 1.7);
      const fl = actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(150, t); fl.frequency.exponentialRampToValueAtTime(1400, t + 1.7);
      const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.75);
      o.connect(fl).connect(g).connect(master); o.start(t); o.stop(t + 1.8);
      noiseHit(t + 0.2, 1.5, { type: 'bandpass', f0: 200, f1: 1600, q: 0.8, gain: 0.12, attack: 1.2 });
    },
    roar() {    // Dark Dextro : souffle de flammes
      if (!ac()) return; const t = actx.currentTime;
      noiseHit(t, 1.5, { type: 'lowpass', f0: 2600, f1: 300, q: 0.5, gain: 0.55, attack: 0.04 });
      noiseHit(t, 1.2, { type: 'bandpass', f0: 900, f1: 250, q: 0.7, gain: 0.35, attack: 0.02 });
      toneHit(t, 0.5, { f0: 110, f1: 40, gain: 0.4 });
      for (let i = 0; i < 18; i++) noiseHit(t + 0.1 + Math.random() * 1.2, 0.02, { type: 'highpass', f0: 2500 + Math.random() * 3000, gain: 0.12 });
    },
    drone() {   // Ent_La_Paz : la lumière s'éteint, ça gronde
      if (!ac()) return; const t = actx.currentTime;
      const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, t); o.frequency.linearRampToValueAtTime(62, t + 1.2);
      const o2 = actx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(49.5, t); o2.frequency.linearRampToValueAtTime(64, t + 1.2);
      const fl = actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(180, t); fl.frequency.exponentialRampToValueAtTime(900, t + 1.2);
      const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      o.connect(fl); o2.connect(fl); fl.connect(g).connect(master); o.start(t); o2.start(t); o.stop(t + 1.4); o2.stop(t + 1.4);
      [0.25, 0.48, 0.8, 1.03].forEach((d) => toneHit(t + d, 0.16, { f0: 70, f1: 42, gain: 0.32 }));
    },
    scream() {  // Ent_La_Paz : le cri du jumpscare
      if (!ac()) return; const t = actx.currentTime, D = 0.62;
      const shaper = actx.createWaveShaper(); const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 6); } shaper.curve = cv;
      const out = actx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.42, t + 0.03); out.gain.setValueAtTime(0.42, t + D - 0.08); out.gain.exponentialRampToValueAtTime(0.0001, t + D);
      shaper.connect(out).connect(master);
      const vib = actx.createOscillator(); vib.frequency.value = 34; const vg = actx.createGain(); vg.gain.value = 90; vib.connect(vg);
      [620, 790, 1180, 1530].forEach((f) => { const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + D); vg.connect(o.frequency); const g = actx.createGain(); g.gain.value = 0.25; o.connect(g).connect(shaper); o.start(t); o.stop(t + D + 0.05); });
      const n = actx.createBufferSource(); n.buffer = noiseBuf; const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.8; const ng = actx.createGain(); ng.gain.value = 0.9;
      n.connect(bp).connect(ng).connect(shaper); n.start(t); n.stop(t + D + 0.05); vib.start(t); vib.stop(t + D + 0.05);
    },
    static(d = 1.5) {  // neige de télé
      if (!ac()) return; const t = actx.currentTime;
      const n = actx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
      const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400; const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
      const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.03); g.gain.setValueAtTime(0.2, t + d - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      n.connect(hp).connect(lp).connect(g).connect(master); n.start(t); n.stop(t + d + 0.05);
      for (let i = 0; i < 10; i++) noiseHit(t + Math.random() * d, 0.02, { type: 'highpass', f0: 2000, gain: 0.12 });
    },
    sting() {   // Ent_La_Paz : apparition
      if (!ac()) return; const t = actx.currentTime;
      noiseHit(t, 0.55, { type: 'bandpass', f0: 2600, f1: 500, q: 0.6, gain: 0.38, attack: 0.004 });
      [311, 330, 466, 622].forEach((f) => toneHit(t, 0.75, { type: 'sawtooth', f0: f, f1: f * 0.78, gain: 0.05 }));
      for (let i = 0; i < 7; i++) toneHit(t + 0.05 + Math.random() * 0.5, 0.03, { type: 'square', f0: 200 + Math.random() * 1800, gain: 0.05 });
    },
    berries() { // Nougatine : petits « pop » qui montent + carillon
      if (!ac()) return; const t = actx.currentTime;
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { toneHit(t + i * 0.07, 0.12, { f0: f * 0.7, f1: f, gain: 0.16 }); noiseHit(t + i * 0.07, 0.02, { type: 'highpass', f0: 4000, gain: 0.06 }); });
      [2093, 2637, 3136].forEach((f, i) => toneHit(t + 0.5 + i * 0.06, 0.5, { f0: f, gain: 0.06 }));
    },
    wind() {    // Olr666 : rafale de vent + oiseaux
      if (!ac()) return; const t = actx.currentTime;
      noiseHit(t, 0.9, { type: 'bandpass', f0: 280, f1: 1300, q: 0.7, gain: 0.26, attack: 0.35 });
      noiseHit(t + 0.7, 1.0, { type: 'bandpass', f0: 1300, f1: 350, q: 0.7, gain: 0.2, attack: 0.15 });
      for (let i = 0; i < 4; i++) { const d = 0.3 + Math.random() * 1.1; toneHit(t + d, 0.07, { f0: 2600, f1: 3900, gain: 0.06 }); toneHit(t + d + 0.09, 0.06, { f0: 3400, f1: 2800, gain: 0.05 }); }
    },
    hit(v = 40) {  // coup porté
      if (!ac()) return; const t = actx.currentTime, k = Math.min(1, v / 90);
      toneHit(t, 0.16, { f0: 180, f1: 60, gain: 0.25 + 0.25 * k });
      noiseHit(t, 0.12, { type: 'lowpass', f0: 2500, f1: 400, gain: 0.25 + 0.2 * k });
    },
    ko() { if (!ac()) return; const t = actx.currentTime; toneHit(t, 0.6, { type: 'triangle', f0: 520, f1: 90, gain: 0.18 }); noiseHit(t + 0.05, 0.4, { type: 'lowpass', f0: 1200, f1: 200, gain: 0.15 }); },
    win() { if (!ac()) return; const t = actx.currentTime; [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => toneHit(t + i * 0.11, 0.35, { type: 'triangle', f0: f, gain: 0.12 })); },
    lose() { if (!ac()) return; const t = actx.currentTime; [392, 370, 349, 262].forEach((f, i) => toneHit(t + i * 0.22, 0.5, { type: 'triangle', f0: f, f1: f * 0.98, gain: 0.12 })); },
    pageTurn() {  // feuille plastique qui tourne
      if (!ac()) return; const t = actx.currentTime;
      noiseHit(t, 0.42, { type: 'bandpass', f0: 700, f1: 3200, q: 0.6, gain: 0.22, attack: 0.1 });
      for (let i = 0; i < 5; i++) noiseHit(t + 0.08 + i * 0.05 + Math.random() * 0.03, 0.02, { type: 'highpass', f0: 3500 + Math.random() * 2500, gain: 0.07 + Math.random() * 0.05 });
      noiseHit(t + 0.38, 0.08, { type: 'lowpass', f0: 900, f1: 300, gain: 0.18 });
    },
    whoosh() { if (!ac()) return; const t = actx.currentTime; noiseHit(t, 0.45, { type: 'bandpass', f0: 400, f1: 2200, q: 0.7, gain: 0.18, attack: 0.12 }); },
    chime() {
      if (!ac()) return; const t = actx.currentTime;
      [1319, 1760, 2349, 3136].forEach((f, i) => toneHit(t + i * 0.06, 0.5, { f0: f, gain: 0.07 }));
    },
    blade() {  // Lunske : coup d'épée (souffle + « shing » métallique)
      if (!ac()) return; const t = actx.currentTime;
      noiseHit(t, 0.22, { type: 'bandpass', f0: 900, f1: 5200, q: 0.8, gain: 0.32, attack: 0.05 });
      noiseHit(t + 0.17, 0.05, { type: 'highpass', f0: 3000, gain: 0.35 });
      [2490, 3730, 5210].forEach((f, i) => toneHit(t + 0.17, 0.7 - i * 0.15, { f0: f, f1: f * 0.995, gain: 0.07 - i * 0.015 }));
      toneHit(t + 0.17, 0.18, { f0: 160, f1: 55, gain: 0.4 });
    },
    tear() {  // déchirure du booster
      if (!ac()) return; const t = actx.currentTime;
      noiseHit(t, 0.42, { type: 'bandpass', f0: 6500, f1: 700, q: 0.9, gain: 0.55, attack: 0.003 });
      for (let i = 0; i < 9; i++) noiseHit(t + i * 0.018 + Math.random() * 0.01, 0.025, { type: 'highpass', f0: 2500 + Math.random() * 3000, gain: 0.25 + Math.random() * 0.2 });
      toneHit(t, 0.2, { f0: 150, f1: 50, gain: 0.45 });
      [1568, 2093, 2637].forEach((f, i) => toneHit(t + 0.12 + i * 0.05, 0.45, { f0: f, gain: 0.08 }));
    },
    zap() {   // carte ex
      if (!ac()) return; const t = actx.currentTime;
      for (let i = 0; i < 16; i++) noiseHit(t + Math.random() * 0.8, 0.015 + Math.random() * 0.03, { type: 'highpass', f0: 2200 + Math.random() * 3000, gain: 0.18 + Math.random() * 0.2 });
      const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 95;
      const lfo = actx.createOscillator(); lfo.frequency.value = 18; const lg = actx.createGain(); lg.gain.value = 40; lfo.connect(lg).connect(o.frequency);
      const fl = actx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 900; fl.Q.value = 1.5;
      const g = actx.createGain(); env(g, t, 0.02, 0.12, 0.9);
      o.connect(fl).connect(g).connect(master); o.start(t); lfo.start(t); o.stop(t + 1); lfo.stop(t + 1);
      toneHit(t, 0.25, { f0: 2400, f1: 300, gain: 0.12, type: 'square' });
    },
    scratch() {  // grattement continu pendant le geste ; set(vitesse) / stop()
      if (!ac()) return { set() {}, stop() {} };
      const c = actx, t = c.currentTime;
      const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2500; bp.Q.value = 1.1;
      const grain = c.createGain(); grain.gain.value = 0.6;
      const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 30;
      const lg = c.createGain(); lg.gain.value = 0.4; lfo.connect(lg).connect(grain.gain);
      const g = c.createGain(); g.gain.value = 0.0001;
      src.connect(hp).connect(bp).connect(grain).connect(g).connect(master);
      src.start(t); lfo.start(t);
      return {
        set(v) {
          const n = c.currentTime, k = Math.min(1, v / 1.5);
          g.gain.setTargetAtTime(0.02 + 0.5 * k, n, 0.03);
          bp.frequency.setTargetAtTime(1800 + 4200 * k, n, 0.04);
          lfo.frequency.setTargetAtTime(22 + 60 * k, n, 0.05);
        },
        stop() { const n = c.currentTime; g.gain.setTargetAtTime(0.0001, n, 0.04); src.stop(n + 0.3); lfo.stop(n + 0.3); },
      };
    },
  };

  /* ======================================================================
   *  DÉMARRAGE
   * ==================================================================== */
  // Démarrage protégé : une étape qui plante (page modifiée par un autre script, sauvegarde bizarre…) n'empêche jamais le bouton d'apparaître
  const safe = (fn, name) => { try { fn(); } catch (e) { console.warn('[Cartes NNN] ' + name, e); } };
  safe(refreshFab, 'bouton'); safe(scan, 'scan'); safe(recoverCards, 'récupération');
  // Cohabitation avec d'autres scripts (Super Smash Kheys…) : si le bouton disparaît ou se retrouve caché sous un autre bouton, on le remet
  let fabMoved = false;
  setInterval(() => safe(() => {
    let f = $('.bb-fab');
    if (!f || !f.isConnected) { refreshFab(); f = $('.bb-fab'); }
    else if (f.parentNode !== document.documentElement && f.parentNode !== document.body) document.body.appendChild(f);
    if (!f || win || fabMoved || GM_getValue('bb_fab_pos', null)) return;
    const r = f.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    let cov = null;
    if (top && !f.contains(top) && !(top.closest && top.closest('.bb-toast, .bb-invite, .bb-ov'))) for (let e = top; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') { cov = e; break; }
    if (cov) {   // un autre bouton flottant (Super Smash Kheys…) est par-dessus : on remonte le nôtre au-dessus de lui
      const o = cov.getBoundingClientRect(); fabMoved = true;
      f.style.bottom = 'auto'; f.style.top = Math.max(8, o.top - r.height - 16) + 'px';
    }
  }, 'surveillance du bouton'), 2000);
  let scanT;
  new MutationObserver((muts) => {
    if (muts.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && !n.closest('.bb-ov, .bb-fab, .bb-toast')))) {
      clearTimeout(scanT); scanT = setTimeout(scan, 400);
    }
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('focus', refreshFab);   // synchro entre onglets

  if (NET.enabled()) NET.start();   // visible dans le salon des duels et prêt à recevoir des défis
  GM_registerMenuCommand('Ouvrir mes boosters', () => openWin('shop'));
  GM_registerMenuCommand('Ouvrir mon classeur', () => openWin('binder'));
  // rappel une fois par jour : le booster quotidien t'attend
  setTimeout(() => { const s = load(); if (dailyReady(s) && GM_getValue('bb_daily_toast', '') !== todayKey()) { GM_setValue('bb_daily_toast', todayKey()); toast(`🎁 Ton booster quotidien (${KINDS.daily.n} cartes) t'attend !`, true); } }, 1500);

  /* ======================================================================
   *  IMAGES DES CARTES (intégrées). Pour alléger le script, tu peux remplacer
   *  img: I.xxx par un lien noelshack dans la liste CARDS en haut.
   * ==================================================================== */
  function IMAGES0() {
    return {
      booster: 'data:image/webp;base64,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',
      booster_daily: 'data:image/webp;base64,UklGRpLfAABXRUJQVlA4IIbfAACwuAKdASq4ASQDPlUkj0WjoiqnKXXbuVAKiU3OdLuF5JiOLqL14Hog/rPJjyXUc9SrwaY+Th3hqj+GVE4Ri/l4LXYD0PeFqOTzOfQso/f7/ljFb1E/KIXl1PTf8H/S/uh+ZXze8g93ftn8L/l/9l/hf/f/ufug/ueBnwf/U+oD4TueP+F/jf87/yv7p////T9x/+R/3v9j7zP6X/qv+p7h36r/6j/Ef5n/e/5P///+jw+fu96lv6V/jP+l/gf3z+WH/jf+D/We9n+x/6z/qf5f/S/IJ/Pv6999Pzj/+X2ef8N/1f/N7kH8v/x3/j9eD/3/7L4aP6t/vf/Z/q/+B/9fog/on94/535+fIB/7/bC/gHTD9uv8X6WPkH8n/l/8d/iv+L/gPTP8e+o/yH94/z/+5/xf/0+CH/X/xHn/9b/q/+n/tPUv+W/fL9L/ff3a/yf7v/N//M/0X5U+ovyX/z/83+W/yC/k/9A/0n90/dT/H/FF9v/6O8a4H/kf+z1CPbn7H/xv8R+9X+i/dj20/8//Oeqf6x/jP+J/n/3u/4/2A/zH+rf7X/B/ur/mf///4fvv/eeHp92/3X7O/AF/N/7l/zP8l/s/3B+mr+0/93+o/4H7k+5v9H/1v/q/0/+5+Q3+df3L/o/4r99f9r////H99X//94P7x///3Xf28//5w9feL9tHIQb08NL601jKwukWW9jXT5HfGuunWZ1ZQPO6QeMXAW5ziNwDbqx7QX1qzqaj8LBEPTP8/9OoA1F4fqwUhZM0++qToun3DMohgXdklx9Mo+OAxn7ujQVcKZ1YfxJKJ/cdYjwpKJ94kgS+2N5AxSU/9XbWacfRtHLIFbgakKIIowl+sOIIFGY/N6VufZLyF2sfjuYbLWa6X66ynX0Lw2Xnffsolh0R8ABQphNW+4c5Rs7RnoODsWGV5a3WoraDKJ4kad0aWuwKp8lI4h3KWLuU55PTTg9hpTxQVlNY91IruEK/N5d73ysItekoV9m8ZtATmlUpqi7rpnWSt9czRCk0x8Gw7YgeYB9pl0ic9qMwlzcL0soFUvrkoCFSlRfyaQGpONLsDVFQcsuGZFXLL46Tb0r4vpBfk21/o8XO5//K+F6E7XmOmBEx5Ze70+tuVvubkPn6h8PoyD4CYcdb69vgj2SqHd/cIT6inh0WDO9stw8LjNbfHQI6MQHn4X0Y5L4XFYvYbP9NM7KoLg2tLm2WORXTKMrZRU0CJLFR7sn6j9dCzT6BgSXJGdxxk7M0ErSm5MOoPr69ErTCpWx7dJ9lO50ncvbCfmOwebhwO8gIRcPPfAdjqQdp4I38XbY1pQ4b2UDaA61gXO/ChGqC34cz/8rD8Mw5ZxPwX9khwcC+24bvaw6rKvj+mYCvXMOsHATeduB3cEEOUp07kOyz/usMc+GvhvlxBZU5ULf3UPlKX3sgiKQdA1dBlN4tp6TFDDPVCka4CZVO8Bx9dB0I60FEjb8e7j5jUn17ZYDXekHW9qW6u1SzKTXTi+FmhgFiudChJ+enZrKo81wxfczT9nG0SN/M/pf8p+D1CeKBmWR1fIjm6tNcFlGyOEPYfPKaJomQE4nfauICAZRVRFwc4J29kjj/ZlXJk2NzO6RJ/DtWgfIRaDjjkNhZosOLoZEB5hoaIA9r3fsHwdSpgoCmluNa9C8/nOUN5zOO0kO2fcNz+SlG22eAshaJotC7p2Jyfjmk03vDw2/yY/bmF+Pa3fyCYYV4GdtFRSrctKnfnwxEX3bWiNPz4LwN5hn060OzzCT+o7nIp/1a4kz/IfBKX7taqKbXwL4Dow0LHVqqCu9lH69n8KkQzH9zjjWmVRHg6GKF6r8avpatFFFD7scBIf3uLWMQBfdz+EhGT6C8q9TxT/XnAerLRaLuWw7A5xMSt3SCqcjNgMcxamss8Akw6MiBktb8Ht3ThRYfxovDrieVfQSUaGkPEgfYdy+9IFijMOLCnRvMlnRInwVX0LmXVWDzQhwWFuEQFx14g8gXpPzqDXqbfY85xFachYEMBvis2zYUYyYz2vr9BFiPphpLHATZsBkDCtYuFK1Q5EeLZa6GEo7Dhpkss6vk88bUrN4Mm3UgIUToWKBBtl8XsWO3wmgiOJ6xVs/dAIhQ7DEw/vCg32H/BuvSWesmT5yOada77V0ENH+FkV4f2zsRJPR0KHJgiodAuteOsgDPhW4SlkOHSOG3iz/+5zcFr1nKMSfN+n6sQZERlKqZdJTJsn/8fLXF0bYcpLk62FgcZAYKs5bkB9kKakOLxfcnkrXGhNwbG6Ksc8iKOe4GAQJAwCquSLNmLjk4vkGuWEBcfoST2Al3KmMQLuiXakNcBI0z42qo+Ls3v2h/fNvX9AiWrMveFVJeIRsE8dEtuUSkjZmveY353VfH+C1R5qbs6eNsbtDy3mypumroL0+/AzpRwBcrmB7y/Pui/doIjl2Thiryu6sk3OVs2rz4YtZmLNuEWf46rIYu/qsd8Q/7BpYDCYYUo9BXFoaY8pZBDktVM+/rwg0p9RdRAYEX6qwyIp2E1XWs2wNt4j+Z0MZnpuKyRukk4xNNPW0rySqPGswSPNLw3lB/Ok2/ZX5Hdu9+70SqOsLuf6juIm576ikTEI35qm8/5XlhUCRPybyd21WeCOYX/N1L/YnkVtZ5shyMBOIdga8J6Rge9kV2jpoGOpPp7J62gj55RH6M2WyMwpSTL7t1iXu3/d91PvAtHZrVRoEQZlbwSejU199BJ1qa9hbEe0f+v14ZFtyv89jkcyTdlgxnOLZNcan1jkcezbbkgLPBcySbKyD7PrUjgIsjAOeiVU/maeL3pg7DoqJ+Kg+XVmT1jfKrOGyhSWNxUXTJ0yr3Ksjl8p4aXWHuZplfkEjypwleGoRYGpdf6JYUu4NL3s9XMvHVdeZta5Uy9REFR98TbcBSD5dYe68rlmWmwHVL8dLHfGGgRh2bkou+5TPQfC1xCkWctYre4CulQUZZr5u+69usMFb2vx2pjG0WBcOfZbUH34JDZxG7DBlW4aNm9mdcFRdENDKjipvQtnYQVLd3CZceaaCdkSdUgRr+Gx/PA8ENi6MeJnbQeDuC8X3gooJQZUoWRnxgOu+sHG8Qh7y4LmLA2zBf+5/YFSHm9KWQXx4l/l2KcOqf1vPQlkO5lvvhyhMFZT72ZZiy8QlE4tJUX7VotmJT6xeiVNoVN/uA96YtGEeDdjjP5plvzTMXX5awazgI8AOEf+PdxAEznApNb74M8zoGxOJU7RzV+afwCkW4ygWXgFZc+1z6eP6qk70BdoH2gHCosorveFw/xxRsYDj2kDsyAtH+odtEykP6ONrBL497Irw04FRZHwTGtoMD6FNJevFP7/cwlwzSZrtJ6yzgY+jgLn1ra8OXf5q194zNJq8TPSyJ2oGrXsetMT6g97IsOb2RXeukUTy5y5Y01EV+zyoTxrvH/eCAVSp8rmLTjFqT7JZOT5kF3+DcNh+RK//hTeHb+VY1iN41AXG1gl8e9kOzpVCIwkHNyusN11jT+0YPt0uAiw5T4l+Zmdw3uw0DdKO9dZ0peMmBXHxdvOgvvPm7dVK/LBL497IsOZPtaPQcR1wR1DFubSztvNkPjq6qUpRKsmCcWCRXVPD1A2L/2+MAgmOpFTX/BWRMwvxD3G0Uj9lMNXdzeyLDm9kWHMy1GiCAm01dcH0pzXn661T5S3w2UQ13bx1r8Eoo8YQXMsAqPhp2A/ls6a1NCjoB/0trEM0MuqWVoSZ8zZEAl8e9kWHMhFrROYIfD7Oo5ZgBdu/go/5kf58ba/TIgRz56/WmPl55g+tOtOmnokZPMGrAs/QgrnTTdI6WpUn8lZ89re0sW9h1B+hsEUjgLe1TnZdsKczLyG8v2NV26vqX+Un7BCzI0PN/lZdgdbbYdtmkYL45dz8dAuXos8/uUgV9ubEEaz08+8yGZszihSt6aqcEurInbQ1VWWXS+PewQbkLXRz6IoiB5BETTWLHoNTrATqJ+vSkz1yhGpdPGiCcEb87/7TQWIwPrtSpZn8vkYBe2066F2Tl8ZDhooKOgg7cgVUEBy1gYA4NKnAXG03ryYxdjdbNCCkxQKLtjbdpNalvdvFswPINz9FWp/k/1BWAJw7v+sGstbiaGn6dP3svfMhqiOAMpu8Qi9z65kF9Lun5K7iWkOJcbzcupuyU03sFv13bn7DFlOksbL38G0Y9+Yq8IraHzXwEGV/Hu2/zl9gZDXh6rWfbe46goBO8oAUruuT58gx59hG3mfAQbySZS7bOqoJUlA0NYrtYiAVZPauP1r8Sdr34MwzCG3iIoTUyxRK1lzQIbY3B1ADlkOrXnsuXPzd2obBFIx+ebGlcuQECn9IdmBuOVpppckcR2jGefgS594MlAlsXcoRCJctC/SfAvOrqOfxPqRYbiepzjQttxwwQZJ/FpERfoJfHvYXQHau5M/r4pymnE/5ZkjBxIeDOaPhawS+5AMjNTueL6bnfn+LplJnJtcgoxzxm2/yMOCUM7iaWIVOabSukuTynpS/85fHvZC3Jv46h+61zlKhRRjsXm0vfwJjgXG1RFSFLckqEWj4YGP/4jgIdn/LkRaTy7uTzG5OqBLp+r9df6d+TaevTliDK+fj69I+nV1fP/AcJ58dNaMn1vF5ZN1+BL497DJ2o97KwCQQeXqrZ5SGc+RnRswWtxj+8W1lGky/uqIuXaO+kJLsCCYar5Rl4SZSn/2Dn77Vy0JUdJzaFOLmS0noXSVyZnsIGBLoTa9ZH8yJyHDEltVh6zd3rug3pZCva8wWgpzIbGD4A5AaUwAGA0KzDkYCGIHftSaz8ZcJn84/9+l/7ZWhej6nBBnBICasxpLm9xab8Z0bcWSgb+XT6ipsViVpRy/343ZZAMOEtAE86eDPEvkF6Po2wHEDUleeiojWUrfCotZAUXOcufrD/hJWXbQjX/I4baotXGZ6EiIQEsS7iwXoSYKrjH6eom1bkFtC560BwtoZ5yJGNYIz3/IaCtudUT6hVENGj/iqLAG9lOBvpWzwo6MzjitMFGxMoG2FuQ0luZ8agI+N0Xkpk+6VIlbkuKXtipi7BwqaV+CI+XSYpTbTnGvxI5NsRNv0NbzP9DZXIGK653Bhce2Z8Ady0SxRk6i1/TG6NKhk8JwPxhHevMk7pF9XQtw3g7OKtWLMxAATNbk4CIg+/Eva+zpaKyJ8DX0dEOFDJOMmJid3bnnAYVJmEaKxxfQF/HfzOxUrDK5lkcJOJYBUaBONA0XncDx5uDm0mrr9Tn4J31mkFtjoTpIxnG1Weyp55RXeHY4fbmU+WoYXVWLX9SCpSS/yNrino5b/7sBy0/cLM4YBMe6yQXeBvhsAJ6JMMeLofQJwZpkejiAx3P+K+LHl4KbpUlexe5HvTBCuubVOYTrQnLP/l/CCcI5xc7c8Kf7addbAn5CEKEpWDfSjdv8D8369JKKWb3i/1F+PPwfVDjc1XxQ+MvwJ42cmqSRuIiYj1Cb5sVnka/7hkGUBSbYNgHhF5UWkBehQcd3ZpquTBi2wf0oFqR0jG5xTbN0N//CMs2Q4fHEbRIJlPWBzasbYH2qfitlOqcccFSWC7khigHWWzmYYtrP5jn7Urhy7g6y4s03BVmdZ7cgaJiHsmQXdhra+3bjr594Yu7Swz3qhOQuQbdGrresHHRaIieqPgH2fBMcZo9YfnSPMbJVY5x2x6yTeT1uLglb2zRljP25tTi3XVdZeAPuDMAMi7TnCH31/Pb/Y6RXfL7dcaU3QOu5gvPFXPJbaZF9FoIowzm/N69XbyWGDs6Nn1LBx5R7owwRIiRbPc/CSdNMzuWpPLHyDdNKA4Tx/ABLivEInB+PdCqH5KYRtWaKFEThBTF+JFqwDarINpf7qNvVQlVbpqIdkD4IaOKGIGjDBMBZ4vHkb0idCWTZ7TRKA31YjFjh6ujRxGBnAZQcHfdk33Anz5NR/fUL+he5Lfp7H8dI757CZOa97T6/El/iJGDb7yQEOzrXkXIr3EM5tn4gQD1NVB7PdbfLof1lIpuffdg8hboVJcS6DJZAghxo71Vo0NBEZyHYTPfqYg5/2LIAfDlK32tQFfBwI3zE0FgYpeDZ0ZFeRhUg6TdxiGtci1PYTB0nfMPuh5IMz+yyhfgcwn5Wi24blHBvuazvMXKJ3cjSwlP2zvGuWiH7A/t7AIqthrOqJy8F9pd7ewczERscvLP6EWxrQlHdf9vbcOyyMXxsMtnrXXgUSoGf1Z41ioRNiseWpImLkhbnhDDvtQTppT6IyYZ6Wg5z081iBRYVyPJXs0qz+6Jyh0kJQAMsM+nqTikHQH/60rpPy+mCYXvnKZEgRpHoxwB+75m29iQhq/wcxngxI+qfzaOFWNS7sdO0fOGGd+lCwD2ufJCDZAG8LJbSqsLwHGCQmgC2DvL11KhDsKvOBzTTwIr42UMB0QYZjfIkbji7Qeky+w2T0O4H6B7vHSO+qR/snlmu5Q5/uIPdJDdZQgKissh/84GrLx8T3/D9jaLI1aHa7ZvEOTJ84kLIctNZa6NEhBvuGgOfUVgitDLW5o5bB9rBtzcR7AGbuDsFhDqAQNxHY22ipF30pdcHBwVpWL/i1rALDz0B94TMsGOx31AzcgURtmhUEy/QiBz1fdzaMHwgFuJTVo+X+Bdn/wjJ3ewTr9PERUDfZlIY8PXzpK+3SCklObO5TYb773I3KkWBz37xZsH891iOxtvRZj25Je0+IB7EN55R6NkNWic6+6CzdKyXmmhf9Qq/HgrPsCqO77dmsPai2e3AQTffIessXnFdfdIBMniljJ9+eMpTPPgPmmZqifB73dBdHgECK5oUai4W1NEnqe0geaTD1EabGXPvzWGTPEPGdJms9TA6arRs05SI55IKIlC1gvMYAxXPBGXfYYY/EkZw5Miw1nDPXX+m5iZlfcSRdxE7+KtLoUpCM7sxgmIkQO50uaQQA6miJcKrEDNrC6Zc2ItUXiHtowG+4HJbXTt3viCNlJzmdvU2PFjdN0Fk1rXuYTp8rpsVgN/2xVZwFl8qHw3KckMfvAN1KCIAmHAuuoBSiI2HlVrgxfyUGJyw4t8mJ3j860FUic9rHVdvE1fukrigI+dF2HOJp+tSpHS9ubIcxhrqLSBszDLrKLaWXWGT12R18mW4/dI9x9qljXdY2pIVUZqShF3nwUOVfPQcymqOZaYOTPHUBS97+h4+WbMqJwf5dxxVWQ88zOp08t/JJEK5j4Eu4yG88kfteOq22HemjizQ0n+PXIAbTnpxt+N4h852kt7DsDkIDGlrp5SpbZthNLq6fSwsYl6vy7JX51GciXNqk7ufcReB1kBRrYs1MV6iCEQbR5hZFThkZqUovvc/lz81Pq4tEL44IsLYgCtBN2VI6ysStVbSanAlKkQRd7GigIaGSX43Ik9AiZkmvSU2zom5VxosV3EFS99eM7THIAAD+27VGOcqXp7OBSEjdSfihPP/7JV9Bn2NJFn4dQEvh1Q2t6SySfYsZL2u8Yt+tWmvz8unNE+3FHzWm2dwZCCEt8B+IslZd1W40qwAiK2uOpHzaqJUdz+Q0fn6e9cgjfwnj/L1qp1mPhjMikTmcYcOq6D3xq0WGxM6EZaFyCdCXjDHRoZNcDeAcsNORi51L9TM170wDfW28SISmEjbzSfL4bQ9uRMSITzASKnLT8D9sCok0+bNRRJPJrYmai1Kyist1EGB/UdDGDikSPncJPmMLVSWucwmsk6FCYtHw0Ke16NLniG8+VersA51aS+7hrvm6+jD0cICCCyWeEGjY4bql56xchW+N/2YQseftBTLo7OYsa+g4upy/aAP14ezzZEeMmAY1fT5OyghOcicFYSrLev9Gm/MglEGDP5hSEyrfih57D6GvWWS7njqssfUR6kYpdOcV96j24nHwZpqUT/3r/h2md7AfPn0xH9ytbtYn1htPIvQ6vEQqUiCEjFTFYRMX2uKl5rSqV3SpiakASjaf6AxQAYH4Vwuy1VMDiEY99c1tZ+euehvfyjWaX4JpSHtgt0ymMHhZHYt6UY0RktGAw9o8bWK3DOCcbRD/BfyTCKgC32QN8CKhY1O7VuC7nfUVDOIaDu0Yk6KAwtR2auMl0qRjOSgACC6D3j9dEwxdYHD6Gx9437gsVoBg710A6VAqCO/5ma1OL8+N5HQKj3pT2Ri2luGAEcBfpmliDl1atvY8OPQ8CI03aYiN8R2zVOHHP9/lyPVXRMjwAtxb72mbn6cgD0xSG4IRbdNNvZ6MQwM/urDV63Am/Z0xjXO+11v4/OfRJXLC5tcqUq3QTIykLMVUGEgcowPvOdFDCXWLjSjvfPX5pFwznH10dm8h9uA4QXYwSlampKvZO49mOw6cXN+a7EJBpydBHXLw2LMq0prFo4aBzKMYuYct8Ck1HB8rSIG00Yopt18jHb0UIDcLJ/93DbRfHNhiXx/xEHcNsK1IlTTF8l6NgjpOKDmXwpxDQg97AhBZexhhDrfUZjr81wStpdXriYIrHqBof9U3JLy69CgxX3UC5nYz0Ek3tzRsdFXPylSrF0rhwyBU7UrwRHEbKycCAxE45TKoVgoLmjgQb0ir8Hlgr0uQt9dEE7Zz+wIZWVMOpetCl0yrSCJVZChTA7/KDCFq6ytwd3x6ysoOpeR+t0FzAXJnCwwUJW2FRXhUII5Q3m6f4JlZzFBBkvcKgCD88gCEdtkjUTkOyXaCmRmI1ELYM/EUJOAp1Vh20cCle2UWNkzaDdCRSZQAbENFTz/gFcMoQvEoyIpzBihRyyZCqvdtbcDDicob5xnS6Rk1Ei2Di08HIviokG5Gi+UZ6Br0iMs4D/HWY0mYU2M2FrstL4U6CLu4JB/wcSjhAQHQ4LFcD3BdjaPIOwlGa2MTjuYumJuQ9Nn3oFCklpyKRXdqutWKiBt3/nvgWxXUMKF49OyF+s0YXx/3ExT9JBvDTclWS+SrQkME29abYnGh0betuWpRzBz9yjAkyF2lgIFU8asf4qwl+YCXOUbdBenUUsP0QrtAn/dxv+5Dfo1jPb+AHKO2kgCAMKKrtpQpVSpio16EAh+0ADSdJ18xV7YQTHxnJYdQQJUFNOqJxr29UXANPS65YafeciOFYWyo+8y9MBl5pnsE2Bs+RHfHljoJe0rIL6rLuw4hta0TiUNmzM26ULFtZG7sMNT226oxJEp509vBKod6gLq9lUXhNIgeq0pj1VJ6xe8POl/bDue/3OaPpQ2wtui7F9ogKbrmIecwO6U/nUbxUIVci+DTrXiJCMWlf2x7Q4s9wFsmvNwqRhY7kiWSvYI5gAPaEq/5K/URfHmgPYRK/QJ5MY0+OCIXNWrZd5us/p8fG767BDbPyjYuBQrHjg57JzFLIkcdnVbR8+N9lPbfoVGO5++Uof7OsUL3LTXElVDDIuTeyB6z8kNYpc9XMSPPDqsfiFKH+hKlcihN9DIYOs+w8VSln/7YqRfsUaN2M1khDs56AoYUV+Tak9jwKlB3iGo8vQTBS69EKyXcPcyu9mvf3rP3R2zWuJjYKpQmYaj2jtqhRfAPWxJ5j61+9pa+lKkFN53x1OaxGAHsIkQkrTRY3VvXpMw+zdOp18LnOYBhkztZwt19IQPFYwdXc1a76tcFD2EyYINegeOUwt+KcEPzqmhL5Hfh8YjkIGLkNUPpQSHZQX+KL95p1/02Ya5gBaODC6TGHUFJSxjVp5AEvjD6N59SRHKfCW3PQyzAMNi6+KRmrEuhEFqmCN8YP782E6z7rc/rty2LCx2S5aTeDDyfDAZT8EcETSMVloVsqUG7hupkO0nQNO2vYINqAZNWaHzk4Yr1yLtAwyye+cEaKd3em94YkbvsYfWvLwi4RoMrtxOhQq/w1nPkBIzw0hzVIIR90HDkgjeVVY/Ljv45el2qWfr0lvVTGrK8kuxPsk2oumxyvhywJjjginP5KEWRIm7dDi+8zegnpjOEtHmuGms07rK0K/MdbcN4WqvItqrviExAFKbaC12XNVTHQdkVOEMYncQ3Z8WcXnUWJgpPUDgy63RcwtuM/GUskjqD8pae6SzczGJ4UcEcVR1PbNVxGQPIoDj445rsI2fkOJ/e1hoZWJYIXqzPL2wGu8JpMPWYTZO+M2CXaV8j9Pi27v4C2je0lc1i9u9ReIICtMfEE2sbzVou3lXMQFhppQj+qJRtUUbwZchm4arlnc2pwd5hNUEkC9oiA4mAqKm/39T+tyJDmtp2VoAj71+fqGX6YDkYDnse9huOthScexXOGUCWk24lBKCRvG/CUFO75zgyH8w9IVsjds6K1JfdPPk7sghuQC4xENJ97OsOb8YCJ6pu9cjsh388qIxbzsOuy9MagcjgntyJhohTE1Wls7KsL/TzsKUUaQcxPKeMGU7yluJCMKTNwK9Xu+IXWQRMV4kGMw7+P1YQISCY1J2zkfoQAjtXbBfzbv5pvGNr2yGHNI/qDttmn958ODm1FNQYJtQ2E77S4W2/Ul/ndM+G18yZ3G8dJCMUMsbpDyKKN6wDy1foqRy02xcvIPtLIg0xvxemoy20rQ4hA72+3ifHKNnY+xz3dunYgxAe0MUGjKXwC0fg+9/8R7Nx37j46q7fVDJbEbZQDHrvnqOoGfn/DkgTYulr5zh1aiQkNKpuDnrlmSpPthfFYh6kHHpd4s9qCgADVov6DVteq51ZM+5bRa5pQ+4O4QcU4EtvEtL1znGm9UQNZ88f6D52v+5oTewv8eXzYVBkHbdksa1fjoWsHBriyS+Iy5BAyq/IhlC0F7ifPCIN8d2/BFBawXmLLko4XJgrHh0DPYDDD7rhzX8HEWX4NGPWQG+08Sz82LxbPfb3ymNHsK7UFHW6IKpXH0uyx6rjQJLQ/Ab9d4DeNrBNYXyvNFRAX8X8J3hgRwqYoyUGvbXbbmHhnDGQvKI9BU+on5M4ObVps2I0tSxoYqLcjV9bnD0Ch1nhUwyeicXEmOTXbrc6PAZQHAL3FucHD1dIRrLuott6dmOymI61iCiQksCxwIaBF1jb6TJX1yRut25jGult/DhzO8IhBfV8wnvzmHHWbRpfH6CrAs9jlmNSrAkbTDHW4KqKN10In4yUVZW+A490ubRA0nw8AKuYcx2igM4aFkobzHnMsVOxCAQbvcJIR1OYha4rf9Y0f09L47UFQIkZOPNdIVy9GSrv69gdmqoHH7j+zxoFsMscuNMY2/aXc0MojK9hp7touPsjLIvWIp7iARoEgTq0eE6sHWzAoJGrGx0o0iBdKjU1tkKkOREzdbtDuaBTZvVj7kT+3CeFQWOh3XmL5cokt7hoDEvYU4BLAC3Gf/OzMkpXlSkaFLHzg3uElSmsW4PH8TbQSxL03s0Rg163Jm4KGoafyOFGyEIWiizphL80CbJUKX/rgbYhPHBEEruL5V/emzqiQcoD0imrW9NWf+XulYVgoKzmdtXb+EH78JULejSyENv39cfEGq+Zcziz7K7//TbwNglrC+zDInyqMgNf+KPgtIIjPLskKpoh6+7N/iYRuJhD53prAJAD2jU26NPaLbbKRT6G9MTTOENr7Tr5IUfWunfebfvEkOlGFZQ7C/PF8y34uaGQb5ufayDr0tAP7JYg6DqtIhOUlmvMXCTcDP7Y7UiU/peNqMxLBjg6YKDBvNUjIR+jFcSg9NYfL43BTJfENHDVLVBMFVNQCTY1WiZ8omSRRGSSm1IFC/8XlLFxkWqG5wZZnWaLoqNG7pxt6Vhmzm+af6bBJtzR2c96yJSBc0ntzr4L6AR3JhLN2H9EEIzX2bNlr5UMD78HFTFGay+i8rI+sdYYyfam7GNcSAz2KQJWCq08Dce+eWkSIHPB9yFfTkmmLU9XBaXgLBlJZfJjmVtNn3+CYMkILOcDwjdY0kT2NkqO7uHuT+71EHZA48GmOM/6iFyXnVMEcoyXz971/pbc1QHDzwEenJJFpF09zyOn40PytL++/lj2Yhkwlc1mYJgBaPwPYeP/q1RPRFy+0kCh2ImgKvur8JPAK6SY9ocM7IvMQ6VfUu1WT7LPFA03dTxocpw8gBmcs+Q+426DBvvKQtCJ93ir7B95oi3WJnu9KeJiOBbZdP24+HxRclCdCKBfT121t82ozEhg1eEPDJyryyJDV1TDve4UT9r154H1G1rzxa5/g8wS87DGVpHPWzNH7x8fe08hizfGC/0W4sf/YE00kMBSk45pEumYjwVRzR2+IKsFKeOCrKlSZruEVa8tl7bEk/a4R8P9Ez09OvHPuCGO87Uz0j5b7Bai5LvvAe628rSrMwQA+3D/8K3Vsdyv8U2BvE+nzr2zh4RR3+u/ip5Wabvt1Hit62vjci5/32XuRrUWaZWPpRRqeXMPln/zvgUPEGNKRkI/gM3n2bDaZfKX+MoXNscFBlj127EUXzojyfh3/e855IX9URvtkQw3afkN29+27e2fHatJurWtIRXVVyj1r7AyD6ATIbN5pDMGHIHYG4s/v/u1lnU6ma4AJvfs8Bv19bMuxO7OhzrlEw4uE1hW/3994FfUTkQYMUa25TukIeBXHHPcQrNd9MRySVxrDjabv0WkvWtU1Sml+27/+hus1KbILvq/z/cRtBn0falMslhOvIPW4Cd7DNv7u/EyjBf9ucau52siP7El7RjS7yXYDFp2NS1IZS0vacLFiZDV8Yn+EX5H+QuAp4ATjorIv6j5yL9zszH6rLhncvfpXiVhTYWwxm0hYve9RswSMzMzNXCE/pnJYxUEfRc7vg+n30+ekvCjbjQ1fGqR6MLpSXFymaJnjVAowNZCtjdljaX9QfpnusZ47XRw5NeVGnEYE1889ceAJroj/rPWuwXeiElIPjMZromcVzWYb6wTjLmB+entLUfSHNWY2tAdTEBWL3XNZTWxOdaCYPA9uBdDZT3ZIfI+tdY5SJBqZCCByhCJL1EJmkbgoJla0ujIxZUn8sFtvE+wwfNnmvbi0RHbcNhIZjKohY/imTogl3rgbCy27xpoutARuUMV5UahpuwLGcyu4W3zVmNDUgTwH5aJ1fK6cTx85R4kN/ZMcntKzKn78gmW+x9Gz9PIjWQZX1JhfcxmF6J4ZH9JCVPSBmKwuB6M3ALU+cYiivEejUOg33GgizkfIFK9eKx4i4uD4R5WZKIoiWN5Cg55TxopJ5SawwcUrXqW9Ph8uHDT6pn2liS2a4rBuQwgLTlZ9n3ZoCiTCVsNq8d41nBLn2pNY/ap5zNDKPQgro4yTLnwr5DkRcQxg+vKSBuS+kRaiS2LvOQTtP9mhgAmD/S42uyeBmFzEVu2x1O9pUjiSDSVcEM6xn5OkLNtDIELYijpoiSQcuraHte+d8Q+Rxfy/ztOXsb/dk7UuD3nlQlyw5ZOuOUbV1xa+n+MxbLN2fYwzGeERLkzGwxLI6iWeB3YBHSKUD+WLTSq+6lMzGdyobhwXtqe8YTdtazpAwPI+A7dzklnuEPZkHo0hDk2WJKe0J2oFJiCGmONnabrQh6ISTGlORRDqD6teejQFNFSiMOJjbjxLKphijJS8sn0rZlH2TrEhMVQk1CbSQaXTkrn8ftQ3791DvPYrmPoRXIFaNFHmKDbKyrfnZ7QFeh1hcWifI5W3ki9TowR9aWNVPN9cbEkjYLT62sB3ZQGhzc/DGHxDuv20P83Cun1dfRG6WjBCu0+JBJQRS5QnHNWM6SqCer3F9XfkFjWfQMOIOFL6fGE/j3A7B/46rOVuFuLqjg7ffB6nfjo9POF+LEtafo7bDoC0uJ4CPbVQUPpxIL3LbvIhfZcHHxg724s/2afXlb9FEI03xFVAtvo85ccnSIA00roh6kMt1KD6ICPHPeqpROMX18yCpt7sIZEB2JLEO6000wFa5VDSVhHKG+Up0ej2K31Z4fWPlsE16P04+QDHjFOpnFSOC5mxtlQk9EJ7om4Ozvqd32qzmLoe/o3xWRqPkVT5q2/n1vxZNXiN5EvAP/j4dwG0aaa1rbVDX9NVDOTOEuBPmhGisLQvgW+piWzg8A5HddrMm7ib+OcoSmxTTxEdIlV77+jnUfy4+U6Irn4DN85RhrueXJhElp66K76LQKymayqWWgfheHg3ZkjD2mdLapmXBE9jEfgy48BjQ0uYGI5buutTLkU5BbQ+tI7XkokfKxBYEVDAmU78MEF2qAg/nf88T49ieMZXp40g+vIZ0T9rNb8kflLv46Sen27jYxdPD73R9yXo7XRQ8n4vrStoWrQXmEFSmvAEWc8rBa2RWlWBIcfHy3yARpI8l5fdIGjjwhVvBnz/FvSufBgHgrhCSFggVBHK3/zrbkB6cv4viHSx1lanCcjxMPFVOBhzob3BvDCvIqa8IS+/tuTWg5s0a1E/qxA/bIbpSpWn2ilQCFBXGybnTAjrl+IcPkIxY+N7nk/UnqCrhI1+mP/eYbcOFnnlNYLs+TwrVNTAKd9/NTOGikoCLSiQnq4C4qVOqD6fcBjUpRcv2qqavUID9e+isr9P7TnJPVXNZLkeShladvssd/LfFpFWGHOvxs72e+zGrpXMLTtbqA+IiWvaqDTr1jq60WPoLzVlNm9J3ll7EZjDMSz6gzZAoGWThT5H/UwzhebhXO6G4OITtGbni342C5qsQQUy3tpz2gYsuWxkmaktiwGPHfaWMn60+w7sDuyMkkVBj21yNuG5AIzRmv6pLB2DsAe7QHEfQ1udYeIqzL7ZJUqwMSmWITaUIMPslCUqInY+fAoxXKNauMQSAUo2oPR1WIqyqb7CBXgoO8HP6NEsR2VkFSTsfenk3q3fj+Kq530A5/5OZGQ7C2vIiQudzNJyP/LNpw8lZo3zngH2ZzDONbB2j3oKMG1Z35tnHCRvGtJ2djjdly5C82Gs2q7ShjWoGT1lvkYk/6TnkzMikm+ld+so0nuSibWoTzIrNWDci1LJJSx5gTdP1hO2BN2LRZ62kObAKGxmm7Or+L4ObfeOrvFX/baW9N/AZ0WvqItYGPy3GPP5KINspwdGa3B6GveS74jJbdRM1WYpy+qxXWz6E3X/L1jHerZdPO3GbZqpMbita40PlY0SYcDsu88CcmjeHKZQ4VkyPObFBzIH0Ly3mwJifxrzGXKN0RbXFc9/87qvW+KPbgTTuU2CpcJ16RsfUZpp1zqe/oO51aZYGNojSteHfCqi0UuUnQ9CcISuqnPzrNNMRJN/EBgO5pqFwXy+ICLSLQbH+TcYOp5BxlKfsjAYK/PGtapN9PZR4LbC+5r9XZc4mhdgXf52LrwT81WF+EJ0q/jgyR2s6fTWn5/xoMvz80zmPy/pK1q+2jfspIbPbrrB3em7gEkDlZc27qPYtSyu/oSlWHIAXqaEQ/l6U7vJvtnDSSx4susuZSs5E0NGYG4XloOJVLCx7dm74kxlg++VHyyBtodh7IQjPyex6+6kNl+Wnd6u/lsNPsi6bjdwMWmH4jTZ5u0o94zzOzn+4DwamlsaWQS1etnDnfpoqD4J064xbx/qxfL0KKlefl2P96wxQRg44jori00uZyrANBnelAZUrhW74dWJ1rlzvW2GocUvaHeirs1cOg957FXu+wDbd42FKAjho3OpEirplTjERyCzE0iicNfoqRSe7pPc35B7kHtLkVm3ktFxmaeKciEy6omvafiZrKEABfzbHDGHjs75YDbvPDRysL0hWVS23LV9GHU2eAYneCtOJgTpi5tagTOdFubkJBmQ3xwVo945mr71fElqPJ7KDuOvOqLinh1jU0A/Kco9Bir5n90e0EDF4i81PFDyKrhIyRx04g5aCsta3tDQfom9uw/WIGP4hKRqW/8FziLbO7ku5abfoS402ER2I5kl8e9pP87BjBh+wupU4y+M/UbFVROI1gzFhhufPO2yi4HIDqGabF9fXyQ+L4r9kuGeirIXOYVbvPqoxGIQnDDLenx39WotM6SwsG+j3n7pciFiyxxTUP8aBrItERn4RuMuHRDcUb3VRWkNwOa3RDdwfQSJTXh1oP7RH17O8ulXzmGq04b72BkmTD6Gsc9BOpDe7/gc/T91QSnWbgPZ2OEje37VGoCBaZcF/ZnvRrvcpZaVDQtrq4exrr7vCV/ASeScbOv8rHa0VDn3JE8n3mjHmT2aBeNo6ZzzqC+yRGkr/Yexddz/0qN7CStvAAppGTld/BSJ4fSwlhyUD4DwyhS747D4dSSE16wUKwhORkDimN1EBYitzA5rUFVy8ONg7FZUIXKIPzZVWZ8egibzlFI2vUHOApGhn3/jHPi6aYwe9iXPa3qz+88tN1paW/rflVUQc2i4Ac1t90R11DienlZNfzwIqVzAjZXztzr7cqngrBr/LNqw+0XuaODDipMOkJDtArr3pJUphak45amdaWztKlmpb7D96IQv9v8u2ZH1DEDe/WtiPfTsyKP3vWAz4gJ1pS6Ole2PEl4FW2cIbqzeutzlPu1IoMR9MLP0En2rstw0f6xGBS1uPoFuRXToFrDgHzb4TJzA7C9RAdlXsVa6I8e5zGt+2OIB2pzjki0TQlbthFtdzP7P4MrdWofEoMcPNKpnOkvdocDCPhVkFwUopVacge/vWNYKs7vSdge+lKWdjhsucNqwLnd+QtZb4sgphN9DZf+Z9I+RSTkv9eaT7RKOgcoB00fFtrVoNmL44APJAIWOt+7SQllXgCtOe/h56UuI0/5veEPKSsScHIet+RXFIdzYRgyrt83sFTh0fpMPpaRjyJHTSvMpsFpv6Bprju2ApueSXvuuwIeHOTHaicIhuDBM2CxZGv5m5A3dR7qv8F+/enca+WvNQEEBEGNIs/pNZZ6y66S8/1BdDxgjCDTEjQvSwUG/uXN19TLwL4knTX6zE0uTdn25mdJBgwGkBJX9WbEN/3TVWzTnQ7DSpvjvAxFj4qHhVLlm6PA8sfOPIeMCm0pb2JLbai332UlDrUPULGvC2Y8tFsgng4GWpjqBC8BpJJpYIeeB6XVsXeTTGLyIpfKis8TcXBGj2t+X0d1zt/8vmoLix2Qu0Bq9hKR9qs39jMMTPg0/qTTbh9soLrj+SZGp46aoxoXxPrEh5EqFLuMsaHgsCbpxnw4xBOA5mNgGwRD5RT99QldTzMmGEUzDMpmUN4u9RlCOncyiysWmFTMu6bWsO+jQ5Tvjnb0OTaUJvsdQVDQauqe0jE5mvPcCmJIKdoEgjOux+Pg0IUfAOvqDZuY+coGlv72bQ2wb5WLE7Sa2m/Yc6kLzeKjf5eCMMzsuo4kG3gfwY7+cXhB06cW57DUJ4Doa7Lm67HwDWGvPUZowzsBkZg7/1/xo4W02RcD+OBWmQ0hxWmey09IfKED9RNBwuxsVfO0G4ms4RwgajPpAs+GKTWTnW873xQn2Tl4KctPQI+sTxxunWHzK23uSVpD2Qny3LJRo+QD7LrvxAaaNQeEgVzCWOWolE0BzeJ/lFwbOQYh9j+y1P+xABiV/iVZmllVbx1lFlXTl2T3GpOCrp6lTgbCVB38jaRQNdQPiqy1fAWgt9XF1vuunpiIoRo/bnyzsEoWHVn2YG/r7AUGpkV0vAFEn5L+Dp6skCPt4r4C26KOEMOmIRTohX1afXyEOYbJwZNeXnU/+GPsyZLYbXHbzqjSqrUzV7jzAJkRGIyotuXsyMSU7seYLtrWw+qYzwIysmN0ns25JNnPVGMB+gcFYCnfPZnRR52KQoBSI5FIZKkFRfogZuuQskyeHOM1c/zHyyTGuu/Cn2IOzFUe4GKdg/weCl1ABnd59K+fqFjRk+KNYj3XCTYRRLVab3AKAb5uAAO9gx3ffL7i2xmSxrMcmUj1vVnPHXuSCpCLlf43G0w9/2dwD9EY67lzSHmfX41bX7Kk1IX+VfZ6U1De1P+bj7xeFjKMcTJq2igC73A+nKO+h4OiSw3JnZKIX565sGK7ACh7iZKdOGw3VY0KUD6sw6Vt4QXnnewwBbTdRacJvpTzz8Lh55KPSiilk9/x8Ipkbkq0apKFLkpAUlykKUoSp3Ww2cxtGQE7kc9go13QaiT5JqH8DYtQnhgeqRKdkoPstRO6n88N0gsLzHlp8Q6oNeEJWP7kmKSwIq+KcLpOR74zN2IwPun24vJbFGLNh5TiD1cit17gg/gWbSEoCU1GJC3ZQiKhZe1lRCfPbwp5XEPqxj6BJ37gMMEXi/czvWKG1wy45TzxxiNU/pIPX1WSn24DLynMCmVajUetgDdRERJM3o8qEmbVqJ86xj1Hp46oWo9tfvKPIceqVIRTJrOQFmCTnDLZsNAzxPg4fFprnuHGBeawzZ7k39SI8kLHg5xdaeASFuZFLGZmZkqANzDNowX2S8rOcZk0ILWndxLCZ9rmWCKdWBbpLJWPXtSwiE7uFZQlbHrw4TYJfNJs8oDugQfweHcoOSpFmB1X4Lo0Em1GIjhxfLvYt2jbGtU/Q5yYMkjDWzrtmX3Zi8yx9en5yUT3iqJJIB305ySL8HjNb3eSMmyA6EPwAiVNQsuYD2Wp+IFxXyLqe0tW0xK27Xg3fHqFYrli0a0myCXjifU3/7De07GRsNDXpDbn2deFHgvqK4PtVC2zeNOsXtSEIVeDKdOwBxYUEHOBVV5l/aNIAroLZuOMQCtXSNpLF5aFC+Omrpy/J1qn0j39MQJ+cv9VVMaVLfZjW46YYYbzizLv5R2Dq3dWBlIofG6SD71ZENJWADN0cN7V3g2u2wGZgGdmt4kAC1olzIuHvnPmG0Wdu8zW/reQPBm1uyamamsZUvhOwpqO59L06DGYEakHZmLswViqyQvXodiuObY82qoPs9yUeBeSfsGb7kdk5osGAjph9qtJOt9vl4oMnOVYIo1OEvnqd42ecqFDSLzh8bmRivytwLH9CNZbw1ffrQWYvgyCpwSt91SmAovOAsUW/XPHHPSbj6za1Uy0K2MBLMvLai02b9bN68o/m2yZcifEdQkW9M2Gg7YlI7U6LalLL7BkVcpklcg3lp0kGIE8ybmTbcUoF4UdLPUjhYr2dFUZq0cRMkL+YiNhyEd2g4UunPq7v6/dEwGzhpmayPSoEmr24F7iEnD7S69JRlKEeNOyd/6Ov26dTgs97Lpe4gwFs/Rcc3wYUncUDpAsHM4DzcCJPdxN7A1ypFcjH+kAX2VK4nQX4KHms4lf/17WEBKA+cYTq2Pn2PbhvMkYzm+h6DrgtXM66ExdEiAIHnbj9M0mIcXc/V4sBcrSbaaXwHK5KL2pnqLFyLaSuJhRYrIUxIilWZRo/ljbZpEafFTYnbYTmXf2bU/PzDd+A8jeAgxaaxfNs7FgdqZD8M0gcDk6wUvF0H/HKmUIThZgSxRN6SihsYxJcuuO+kT1H5yt6nkUZtK1PiiSdntAvJDZLNo2c2VNP6+UlXUJG92TQ6hB3UvHDgZeolwlu7j9Az1vcny9PEg8NGFINZIK9FWrX5GOX4WcGmuCY6hx7S70f+m8qBUwqoxl0vRckR+IyVOs2DCui/m1kYWnNwRFvnELy7rgYY1C/lLR74IWco16N+ereXLiOP584ZmP02KaMV7xh1uo2nlH/2CYsXBdgMTCXurUoLeXOgerQ1fVzuy4zCriloVvzKe9D+prmFkgwnfet41mh5BMmGMpPe93tifou+Vvv7vQVRNNmtRjeEmH13cErOeFG6ROYPvfNop88RD2dqAvQpkAB63gBZGs/2Ga4BfW2h15GK/8yS4ou961JHwj90ub8IfE8w3lhTQYbfrPVMAN9/O9LKXINUzImlkz3vZav/MMzcs+BcnmizZ02oHMPV0eTzUSKZ+USpm7vAx1ElQ9c5qgdI8OzFspt098cj3C1YGm7GuRJ9Vx/ZSXnozub9TGHAgIEy22kI8rgsSDa21ZXH77Bdw91f6zzC3+OuSuxFtAmjyyC2a1HVRwCtO4NP5RXWxOyH46yJOsf5vvZ0ubLjMvcRbRGkYZqNlMzI3cq6GjVEtCb9a5zTeZu+TuoDHCFPKGGg+ExHScrmr9XBRFWNHUB/pzlWDuneyMcwbFms/YXDq3nwWxTGehzWwmDdxay98MaTKDC8tmzfvcqHjxp1zvuUxSL7MMVl7risbnMklsbqaNPdxzBW8nRqXe4E2AkT0Wkv6Y9qIqM7wlA5ZzX/8aHEExpfy7TvSWgfv0mTWrcLlQPZ/5mxVvg/IIoJaCBK05uJaaHFkeCtQQRGdy2l79V9TnS1xTeveolHIyII7MkeWpzo3QUq6TyxzyNBAuwYO4RVTP3kfi25ZREneazk6C8YKyGlUsKUhrEg7Euk7ZosC8KAdMUIeOxi39LTXeTdpEOf84jwtxJwRmxV/oelDTKKaP/d2OjKBtIXf8TVXvciG+ToYWeXxZLOvJA2DDgFdJ//zsUdgDY09BVDGXk+PGL9g9dfGwsAKjnBJB3F5DmFQ475vDk3V4z2LUcwdgj/yT4bU/QF8iVVJ3rSX7/8aOCH65CPJpUjlYAu3Zzt9POA0tDCNM0kn6l3esCwMW7xLBSLPAiLpuK/6VCjRuVq0q+gwAXOE3dsnt5pFy9R2ysi+Dm535VeWT0pYrMSbNYfuzpok/JRRfCFRhQxZ1XY7VkgNsHHEtPbQjAX3lYAlI4ht7jWEneswxDKmDQiCy4lng/xKDqa1AUKTCEW6afvPYWJZaS7rgqS5dkv2+F9rXKThT9cvb/f3eHzRzBSLm+6BiqNqMOuM4yxk1EtaEYWP/HWPBWrSLBsanZ6HTy6mO4Mmu/0P569FWl13hW3bB78NtEMuF9mf3mZOxvW+nnpV9VdqRxlcqF4S+MXf7wu7tnvKOTf6+seigTqcU+rDZzKJVFujPaJLeBByKGxMBK2eSDCTB1N8SEA5i4HyZtNyKlhmHvuwm8KoLL81O3NH5Udk4NXabJ0zZAYqUlezqTQiYtQYpT2M9/b+d0ucXfgY7t91ffmo2F2jAAsdTNQOtK5r2gWFxFQ2dEeivxNcj/oJ2dk9FDfYrGlmojAGnSH45qek6Wdr8E37EFnuzBxZwVHzcA40mr/THDmlwdJFAIC0LBcdsvZ08jRtUXVMdJzARpQ/9fhrLPnI7ilrlP0x0ewepZpy6gr5re8i0VygRYUnHuMNTjZx/tyPaDcVwheIusgMDki+VVrBOsYIRuoYnxR0o716bM+Ph8E755P36t2ZibmyijpHT05fl0bIEaZ34ufvG/vJ56efjLYegsFnHRUxqmQgZpTK7oSsI4m2AKXrNmLn311hzvOH4MLPSugYJ8FNCqSVgS9BZGrI1O3hhYA9bwP2OHDez5uIz+Jo+q7FF9CA52e2dpSfSgwl8W2IRz/BUVoGvOxKcNQev8v/kGzkUJ0VAaaFJvEeBOizfPYvq5GcPj1edeEw2lSXormCSoR5sv71aJnSdMNoge/csM0HCxghCtDejHS7K0HwRftKIEBM1bvwv6okDpOByo/2oBkPFNOSCsA93+BzwLbRUSbVuHK+m1pjza2ws7QoaXNC+55lJE6Cbv+DC42sPYNxTE4Z1OzQv3zrI7m5wpy9Y8K+sDNI+e3FwRG+B3EfW47S6paJwsXmpJ8UXTYlrnNNR93vaEgDAyXu3KUTdgAU4HKGMXMfAAOmUyJ9XGJ8SrHy10ib4y4QpQxGaoaGExZtrMiSCY56o3inTfZEQ5PxdnUR36qj3nWe0Zxu8Zmpp/kxSUECPFRHWQj8q5C3CgDVsi/VPIS8nBOX9dG7rDMsqtW5NAln7aQCSFdEmFkw9CuJZ7NSqKuvz0o5xamr6ipr5T9Ng9AykBCsKvfIExJez23fX+WwL0rP8VnA5zb1dAXrv/V4Am6IKH3K+P2zDDf/XzGS2RbLo+q62s+5QJBw1XqyIB7P7Gap4wY2Tti4mZW5aeLqAljGVLAhkMP7x0F8QU0C5pNjEXA6wFNu58++oWairVydD1iDBY0FrxtA0GBRK02m46duX1dwJFHhwV6AWKHk9ZC0uJ+8s6kYW9A1IGPSdgGkX1UO7xKgIf+bN9Fbze8vGoq8Ef52stLz0cmgwRnCvFOxOTuWB4jE8T+hQXMJsogdnS/bo0GBj0/Y+HOg4QjYwiUvounOHyG0u2A1wLyh3EgB1kL1dIV26QrCnfIk+AzPEnKqYtYUSHLwsR9VGRfBWDkU+bEYB6p6Xg8b+uZr0scGpM5iP2Ar5lf4j8weXnw5HwTX6hDIzsAAAnN0rc0kBOzhX2+IEXgIzK01Go9+KFbzuw6DPcvRD7W/Y8qJY3s2vC3qhUQuc+CxzUmSvdwrSv3236z+YKsHuiA8swEZhEtCmmcerPYsm9VIqfvQ9ZViRTz0g/lwi4M5kb8KHd6kx1CqEloMwVS3sLMaQLx7pFFfXQ+JuAJcZVhsMw154ptYkFRcGtOgs1QN2E13/Z4XfKj5eDyInv9fOqb2lsFOXdeX48xaVZMKaOOJ6hqxw52iU2sszAqERfk/4Cp1nWRGqdF+y4fxZx4cDUAz9nFvyQOG+wLG4GIvmOrKd8Eq5TzX3sULmIA7iENzRdFAowzlpPGE18bu4UaTtqoCnaE6z324gnGmZm0rY7KUokLDFm0HYT+hsrYs066ae7IHLjTUTNOfhaWktnUVzgFqvkBmIyBUxxRKRbUJVyd7N9A5a93FATug5/B2JA7s2sl3+cHTlRGEDKA+PZ3nj+3mxvzFOqb/zQSQxmbgjsiQpBXUwNJ4mvUs+BnUBOWDEb2cIEOGpzTFkOndjHB5H7MR+Hv4zwOONWRLuLnOlLAeOvqKHdIBik57kQcBZeOOkutNY0Xgz03SxOZtlQ8f6NYpUHB94ep33qDs0dbMJ+00/B+tnV35vU4lqjrsK2/6iTUcW9AKxSjBdjUBjfmGRYiWAO4rmq7R9G84dlVGyDkFZ6EIEf4Oymfizsdh6wSJ/AmdakwaNG59X8zXfoRjZkruK1cyvqQLIKVkWYWDtb9HEeyntTLg3nDz5vRdQkR28aSE1QSaQl1r6XErgFPiWl7M7TXzLEqVSIv3rIw/F1uP4R6XM0vBLJ6i0vIDigUwDFaRPx+Z6RHrvQKDJ8KgmIlYbETzgKCWl8r0F4kEyRIz3j3556NU0vQmE8Gg9s4TESdU6LEDClsmrOpnMvtDDsAmQCCd3TkNx+vMesLyCex8wl+X9vuGCnPgbue+RDQhBQBw0jsSd6mdCXeMJz+1pvVwEDFFav8W4AAK6+2APTHVsSNAUhiWhgs+BovVHYwXPs1Zllf0Gd4DSXwDs5YAMeF8q4XebgT5rEd4i0IZbqZhuJR18be3lpQ0EKPxKvuzmIVJC0eyyqzTQPWLo8nAjIUhavl43KVZwg4CfxyijxIN1iVD5F70iHGEfYWnACHEKplUwXzB9KZEsPrJhixyAilWTo48qHRInVNmKwkzqCoMFCW4aGgVQ95Gx3/QM8NW87klUpW7d5CjnavR5VLDRKaCCOrv1DQFrPsfu4q3XTTOWBTiYkSjS2jNMU0+Q7UgI99iRlfuSlzvGth22SaOLYcY5An+Eg+kYPa05mK9ILslRyy6K9ueYqG/MSdiJTPIRNzwS/+4HAf24Dr7Yw/GWTEP+ZE5MA2agcyJfy9HwOexQdL9TX5nnhWWSAjv+5X4W3/JSKjBoIW5/LV2uJKiueGRuHSiU4ESkjPlZJxn42mYH67zB7HYACL4H6ECUNKhos/X4diei0+Z+Myw6EDzcxQA+NkyI8yXqgD6Qb898aui0qECV+wIb8/AFiCFIUzKfdRqOY1NxZNrma9ErR/l5fftSPeX4JqK8PPBjP/ZDQi5GENdrGrUbMLTDFg1v/mGAfWdvii3FQXjS0nTC83AntI8Cf3B2bHOVnDt8bJIctnn2Y3t8SSsyFYEuohDozd3HGLhJsa3tCvyuez45ZmcL0DIHvTTvUjJ+d3omptTCa34Ng+++9DfxooIl4zp1f1drOTZoRf70G51qTw4pvdYgCUw3LyO+o+v6IP7VuCjpFLlVsIzoED8+A3MPGGkNoa6cGiLIsr4akH9offuGNl3wBxoV0V28luvmQOMIaQ90aAV9ApGGZbpuQk0WChNaXmD3emTh5suHeA2uc8URihrIzkB2Py/mE8Ve3Ck83a0/RzHfTy8NwaKRFKLBUYWpLnNLW5gsTv0TW0LdwKtai6bqVWVD/YlVlaJnQi9DTYIpspnW0a7zoxytk3cxKxhFd+I1/bamkgMJiQMq59CnYPgsv24gEgu/MdSBBc+gPglyY/4sJPfP/6jqxAQ9wtEqm1eYVNxpgbxV4zSGFeSp3YbJjuNnX4D6BbKDROHZO+HGgTbI67GPUKovQcAmiVlwqm8Q4uYG4RVDgSMYKGJYAACouHKQRJRtdCAVtoIVOlsDy79bcSWS//dP6w7Ch2O2VPglnwtVFgplZBwBQyXmOa8ZGTQHAi1pWlCCG4wHWEFOBZk2Yc0boTI8Td4gpyuIY9ErbIx8x0xQIaORN3qJRzvLv576J1bq7jiK3ftb3oMnYpp7y95dWaCt29AVT/VwuKcJA+hF+DdhUiTxusL4vE2ZmNO65KJwlEZs5aM2P8DeURr94U0PAdvDIYlp3xjjaBQ/JSjiRZpPUtxq2kvn0ZBhUeqpgHR84EY9dhjfImglV6iJtQsxjHjBpkrv4Aqk3qT3vAm2H/S1Ht02flkfRMFdoIkHk2gWN/AlDCR1prFExYt/xHpCKJguIc7OnWRkTcwX57eOUsJE+UL/xld0BN5LGNdMcqdNh4PK+bQyT3X/rX1fBfZeB9GSU94wn3hrTGCzdhaK6OPHR90mIut6SsLv5A4ccR6JH2ckXtmkAhnwctIkE2worY9V/GJD2cmWLHq6sYppfDy3svUJ5FOmJNCbWkOMjSdyl04zOr6TE2u9/L8sQi06k2IJcJqQamXvrUWcjQQ65lFPEWtNdD2I8K8gyjxla3z2Qanwh1xU7Vhs8xHeHDbLc2Rc/SWvVejvegX58cUy3BSIM/GxDF/7iQjyHk1J0d0f9fkIBMd2twoqstTVf/As2L6XC4oQgP+xKb8UhhOMI6lVO+x9JWYDqTtstmF6eKsRK6egKcX3oWqeZTAURE/GRcg1nlypVbYCqurwGWHHB738a2B7wnX5gfPtbMd/EuQ+FBlnRP5lwCJnAP4ME+C30GEbpE/6xRFsP3pYHNQV69W+NSu0/FseOFH5bYZgYgAV4pVoQ6to/XCpwDjRXdkSwIzmmr0hBIkstX7Vd3LrKOCFYGGVjyovCZMSVQ9yIS22AMbkvJQCXUEbrBD5nGzfTmInECyPLc6rSrR6TMMafNZJ4AKu9QAg221l937QojAqbIAAAInzCWu4yWX3i6jEM4TmvOZwlCsOUhjZFFFmt7okUQcqU5N0ecUxXTWVamjeZ/TAGc3GwhKwpR34oBA6prhB4krG/V2MdIlzYfw7NwVRMl+hQDQ6bE9B2ftqhAAACf/vrQUviZl9cHMgIl3DTCmrMALH9A8FVx6S08twipNnDjfQ1Q9GCoAKSYnB3yxRg8IiE85P2lbPKNen1rR+4V/IINwYU/eioOE197ONzjrggtsivlL+rtkYPbtYmzRuT82nkNEPkm8FG4Uv33rdxBmnZljq6cV5ZJ/9zhbCLm0z4x+dGyn2Ri40YU+XDfMqL4xUcGggRJJCLfu6UsPD3mAcdQjIpQrYiaodmMJX/xarQ8pcpnxddtPVIoYzW+l92+WBol+LWrG+1AhD0Rldz07qbZjUEBBhNGDM5ybEZCKNVTewAETyCzV5KdHkjlFy+CVu18E8bCY41HTGouePyw/JSdFS1XZnMvtuBwpQldPpsht4kyLkrDnYIhcRD9mv/Pp/n+cdZJH43/fMaS7IqSmc0j9Kes+Y1v0ilNVzM0P1jKW+v1ZlcUHcrMc+ps14m46kgJDiuCTCsuxLadLjx3KOjqdupjY0aB7+FKAz+SDVvxxcQdobCnfjo16LnMkpfXoAQKDaJNh/uVn5/1CSdalzxO+nLZg+pt6bpHF1VUhvE6kwHVXsfVv5XLaXEVAcRStBYqOuE9zHx1+WkuhbK9BgyoC0rGVpB3KWwpecBh0xDMx5qCXaXVA7+4AIZ/3Ylrbp2DTB3odmecJQzBm4QbmBixHQ3nYlt8Q4JtuFce1hufOGZNiX7OTR17lVDADwWffSohBtgsQmGoRpBZXrhn1Q5dwHhqh4wp+3PnPJ68KXntpj9nwXDWQRkwS4KujSb1PJryLJwZgN31voWb5Gb8IryuANUSbNHgZzJ7+kpup6TkS3cJAcJMsZiuURsJTQXKA98t9yr6dGZ/w2v/3CqoIZexLQ9DLRZgnCMPDUWK0nT5Ihr+dscdngfRKLMTyV0UdH+/9hN1RCgYEIBYSUDvpjBfMauJCa/wAAABr5m6n5ibqowGtTeuA6F5b0OcRKm8vsj3LvLAum6c26NHI9TBvlV9B2PSSwklJZ+R2a59yGUUa1acmaa2qKbjtewKUTiUuI1UUvtFuKE5ynLchy5rIYYrTPhmqOe1A3lHB0878o0Pn8Qhb6oV8WBJulaK1j8S4c+djP7qxCZQI5FbNXptCQSD9JaCqqV2zYs8v/oXRsEdkmjDQCGhflTy/yzuRWQ/sdMKTedtUF0aa91JKWOAaonrtajOMY7p8IVZHq8LgZH1qXuUAzfgqMcjuknx4JgV9EEfUL941vkia+xYkdqrKGk7Ck85cJ/tvLNz6K9temT/qixI2oXw4VVLo24EDCVWUi6/miiKhd2waIyBpG4bvIYInPIaKDEPQQPuKgEDoE7JfnrjZBhc13/2Y3RU64zAW7/CAKlDiJ0b6J3wmmwB0UnC2NfIe1P7gezH+d1kDYEisz2uMDKwwQ715RueOA1j0xTe3cpGFPfKQYh7fxhHlysJjCsTMyxwdwAw3S2KWuSeCxr8q/E+kG8PR2gzQiXu2fxXuO0X3GhP5lLy0kWKRdlDYkr1ghiyc1K0ELMd/Y3wOu20cWEpoayeA8U7JM5At1rOdu1/jx7aq5gZ/D1oSWvlyBPaba7mF7sBV/DYPRmcVdGQelstcOGbqNLaCwMMPTYpiUauhmjoFMsU4IoQ1rM6qLjjahAKHIewNzVIylX7DCjl6TU5gliOQSLyDw712UGp7gH00hmYHVxUe/Y6/krxIXI1OnXaG5HYDL80QSp+lmptiaFih8A0RNdWQP7pL+eEW5dVMCGzBs1l+M7mvp95rqywEIkVZQLGy/R7TOBBvJNVWoywVcRV8QzZDUzxn6GiIAcNEQ6lSvUZodKYIL2mYQF3MwVi+AplZQnc3md67oM7uyvWYZdy40qjmNi/6U6LOVOzhKRzR/P6rt86PNXA5uVa3r7UhGoc3nBRFdMdABVFnztTEyhEqK5U3Ocjy7bspAUucJlFouiRvtbypGi5XGTR7T5r32Zecmo1XZ7K0oDYLBMutQ5ATKtpJUMcVSMLUYrbaSd4sY6q99z4uc69t7yUeFbiA8se7RGLAZGVzz5ISmOVB9sC1mJR9u7iucUyhe3RtpKmtNoBZbjsDb39iyZUndFGTRgYuiOObqslq8AuSbaHgemmEPULzkeb6YWUQBn7KvQ7qxortfOyDNUFptj8KogbV3rKBAAMRAtt3ukJZ5+GXEKW6neeVk1aEFqQQyl5FNTvhrVy3mLYnPLYGB5EUBW44ifPaAchSU3VgJPatzYsVdPaHZL5t+TVTA6ANdNWZWaY+ViFrgF64xrkgqB1gxiirEtb/INiYtW7Vodb8qK9lfjG6QKRJrBt3xxuQBLXuPkgi9O4MEJ7AutMit9RbkN/rEfjyJnKl3gG/ncHY4/3EZ1s+tLO1odi+1VTCDlWZacMyjtwaAwvb0pwMPyhHHOSei95WG10SifRBaqDOo3NHdqvGY0OJJjNGtGxByBph7GG0b1eLIYqnjNfh5k2jQYgLMLsg0s3trOO0ULGS4Y1oWOUYoqTrnKK9ot8Vrf/d0I5V5XmZ1x7nXv0SYQiQWV7F1OG+VbrrGU0AeZLsfrplKSZClNIDVyj4aFk0YwhZq3mvv+J99/jkpFgsGqk6/ZK5AHhWVnl4ThlaAxq0VuXvqMlxNzyZ8bTVhIn6InDCgXTwNDixs0QZiyJvp//RP2AJfd34yy84i5w8ye//tb42rqcYGZeAKJ3Mv0SN9QUvwxlR3bUVvhcWVPHOVNOP3Mt5bh1ja6TntlJJviKHufkxbUYduRUjE/w8eUbQaqnonuNOKgBokvIgwlN+Y9qv2j8bOdKdmksr4WbpRpLWUcsVyNEnLyjrfwJpnS+FOwoO6AwNZM0sGjbl7fdIIQqv6/RFPyJE6neZtvBuL9X4JMXbMDqhICndwVq1oM9iRk9OjxEkZ/b/df+eVPgW6XoPgqKrwbMZNVol3+x0TXlQu4VrAERlXxcYbt6jlECgRwQUBBAfpN7fAYbs11QGEguc76laz+7OgS6L5vi5nmY78YSR9/d3HWCWaxieRC2n97/hYFocmUyofoqqWCHhA8rQihI8AzwWPcbh0EGjfnt9JCR4ukZz3HuXC9dwCKG952pNsfsEuYTXgjfSGxcKDwtMlR7jXXbZfU8cnGE7G0YuDFzMrZXqe57jZOXySLGr/s6ZpBTNvRI3+T68jd9WQET7yHx/FrEhCKL3Btv20mxOiAqB81a6WhOTKRKPOEhEP4G6/3Gn62WE8qe7em8RFKhdSZG+QZan8dYFk3B7G/utJWoEEJy+G5/ZNM9jNOqZa+f9AF2LClidtCGw7G0hkF7jnq8ZWCHwQ7P0C2kMe6BKZcU47gsiIXH8fYsMxxsrPQhfHQHXUK1wMdYsGDal6yXQY04e8VvO+hDUn6BO8zIlixTWgRU6gadWMc3OPb4pHdGXqhV+H60IxdMawB+zzO5LSlKxw+GUv5KMrX7MXmY0fFs2BjxgziP5OT9ClRDAad747TON1c9TOCY3njkbRt/fGrFbFHqcdUtJSRjIKn9X+nAmTD7pKMQW0S76DrPPpyebNYZFM0gg3bF779zTqIDZC2goKgqd4vs8iTDmd8l1qKo5FT95IiZoYLWzalI54Wf2FLPy02djojNplfLZkgljCJhiYBlQbigemGiQscL9v6QRNyCVLPrfxivxY/Zf/3B9BCXuxnLJgdZ50NrH52Tbrhzha4/FlyAKJ8EX+9YWIq4w6dfDZmzVrFjK7dtYWcZnDxXqhfAyW47swSOAC5FQwQS2Sy83Apx2YMnCLxl5zdy3v/Ql87xJlrDdsvz2brhDkOx7yiIGLMmYLYN+JRYMES4G6aN2SxAmhJwLd9QBUCwt2QR/CD3l725VFIEyIg2owAwBC8F6sFNSKEuAmG76oC1V4XrJgXa7/1apnTM9wauFczaWPwgL35ljuwJ3LVIqa8vk62zW3MNrvo9zEK93c+9Gx+9FiUGjngDF36qQZsYSplVBXBILADD7X4RmaiFf+ifAOyVtpFGBDCP09HnNxwyloxd5VMyxzZ11mzih8yazfBw/29d7zf18yCXHnuz9OnarAlCsApgShSUV0Ky2Jv8jB2k+SIBxf3QJAhyxt44IMKlky5Q7TyvUF6mFnbNLizlABM4Qnat/hEo9C8YCNsR9qfkRQzXGj3SM8Fgp6GIOv+6Vi0AfA7tl9mmFK3xYVaPGIBvdPU/Af9wBLTCzTHFkH1pRcR1wNVwCgCDLss7p6uFN/ITjeAq0hDCFgvfy9khDtOTiJgARZHcoVDjKiVO2ShatR6YDrsJdBRhV2EmsjEakFG+0w2YN8kGqKvPYI6Klk2ijhHnaDlxs4RuVGGe7fk9Hm3jVqGuoVJEaAQJ4N2cSkyzwmP/Hg3MN+ExWYfPxjvIXRqgCuGg4mVpK90+w71mee0fh4bHtALCkaFok/X2DHW0q1XZwLd05Aie/7ig7tr34pCc/vcpMFiLYBzbFf0RgZo40kcKHN6yqrhyzHcQ66pSuAMXrZoIvdcF3DgNiaOUq4g1LgE1eLM4ON0sAhJtJ8mZRrnW9AF/sMpZi1T0eOCRQtwg80xBfITpwyOtJ/n6w0hy4szE7ugGvxWaQZukNvgqw47SXb9nXM1gKpUKixL+dqhMktwVIsik9gCksiC4eT4UHK9FYu7X08j/aADdTjJrOB8Fdq+CpM5LveV3PXojNv250apXenaja9uggWlKo9ZbZZHPX9t7BugdiFTuD7h/dp/YuE65yU9fj27VnU15I0xv9l3E4ZvrtFWHGQ1j4g42FKwd99qUndTU8rZryNPZWrDcv31tZc3oSDYeM8H4OR7uupGx11NM5mXqDb0nRJpqI2yHWe97Oed5gUsWbJjWj0xA7Va6s5RLYnbKVmPA3oCnNRudTQhLvEcbPajuk+yCrpabLqPw7Q9r/QISL0SeO3n3BRgDw8m5jdrpByJWNYBx4EPKwFs5+bGjuKJiOvq3FXkOnduWE9DaCCz2EeCAxoZDt3exhYIAchuS9fgcBZQ39fEyFaMDYH8RWwuTryY3Mr8HUPrtn3oXSDY6tQUswhjNdNdlaPklFINcGTJJIlPH+hXYGTulmjKJDMDkd0tZ5mVV/5PIr/vOkutExieVXQpKXgiHD48bKXgpGl6Sue1cxzwHeP0vgZ2zPQelyOKdPEAfBNdHTQ2wKGKmnjL9GGHZY7BStivx4TcSsBxW684NQFksb/xELrDFpG6gVJTDhpRG1c6BQEZBG32CZ3nL/kwruqkWOGvyisC48M7esB5H7PheVkVtV0bAzNt/PStHjbENQmvqo/V9qj9Pp4A43XdIhYzf6Lif0wA1QfdvnKpg2L3AtJmoxXYUovM39w8sz5U4UZoybXhQsf5n0ZdDjoSOrBwnkCf9Q5meGgdnqyFTQGn1jDXl/hE+IoXnSxL19C0oVq6qv6YyqYh9hAETOhrPfULNw5PW8lO1GzCxpQ+IL8aMF+zAUBzrTHd4Px4T1SCNUaw8vnXt9KQKJgbBHo1l1J24lm1+jQyOeZTgZV4CsCY3C70g4odjsT52pecQURuGhOjqCI9OT+k5bVJ/O16jAk3Nu11ME1HgoG8vljbFLEl/ObLouy4BlLmvEjtoMoUwx5FpvgXAvkKP5A3/ALCyEEZXdco9cI96r50d5Nug4oAbvsbBU6x6m0xleFTJ/L63JbpGXXkKleSJf47NMKNiYwffHXeZtU3fYFUZzOKTVhUrKmp8qODGWW9Q0EYDIGut27wE2UAlwBIR7Aes+8mIvSa21mg7Ja7rYUpBrAAATa/yiwPuhwYIyawIvZLq3vUegHZ1jPLhjYO9IoUnvD/DuzID/bd/wyIkhtQ3Mom6QV8SN3gk43kk4qCBBnmtkiLGA/aejfGqKyTh6zXzvB6Cv/Vwf6a3eeKJ8n1iIjtPzAwuKkIItmO+ahfFCWkfk7SnUXVg1a/GCOdqVKqvPoQaPpyk/daj/gcl4RWSwN6LkJ0Na8qLlIsg11Ww5DXcoE0nrBebfG6eEU9bMxvR946Jqb1F7WB+pBs2aKg8sNeCS4MnmAJJmGBNjtcu+lgluvD+hi93KwKe9NXIxkIbL9UnsSm+Zvv6s5Jo5Wlz4DcPqESjTuToUd3tMAjm0r7xV68AT/MQM0XpbXlQafab52Zanj1dCXUqVn0wbenGWDONj0BFZWJYVjjoAmw8bnRGzrmeF562+/90WSoUOgSuB5pipe4v0MKTlNG48UKbbZ7uA3u99G4N3rkXu8SU1eFU+HMq1CQo4QoztoJlER11rONFTzmVIH/K0i01QqpKK8H3j0fNf34AxG6OhToNc1/vwMXCLSMkKf3RcBuYMg7/Kn314CnjLFnbt13tOcHou5jA5XBnYKupWjmElNS1jztnuP+4mOrg6jeRutuUWaH6wHygSEPry6IcOpsfHo2UJ/DVzQtxEd3rsh59EnafFjoI+4hkJV9/gKGKOB2EnfR4nlfrclHLxtLEgNgYnrVqbu2Jmu1LErCQ39FUmhbVUWdNc2rhnEBxvy692sdnweq0Tb2LtzDLrmQsk9kVp6dDmUrDxBwoG14OA4hGSu045bfaJ21XEIHKv13ieEKr9dL9czG8qrutXN68A/0DoBJCNXivLtPcKg1bruPqWewpZ4MkBAazv1wI3GO1XwkE4WUfijikVPHEk827mtkNGdC8bunQRW9tGMffdjEOMuImXciRfRYZHHKpyGL2NDDdTngBuw8NmwMAjvfipOGZpYo0EP1AG57qaJClEneuiRzoE1hrYI+NwqxzMIS3fBIILXPEPpg6/eJ14fKAdng/kzf7kVdgpmeuonD9fEX/K7zyZTwnpCq0smmevf+iS35nTQAEkQAAB27TcKgtBL3tsC7ZR5BQX/PsX2Lf0fgX0yrDlq4JuTf9EVudbKV0Ru9xrK0BnPrkxKF86p+GLgNmwHhwi3Zyg/nYWj7uNQogf+EtkeqawUV5GKYOkz5vWA34b89ToLPzupw/H1K4wwJCqU/e67A6x4aTqIsmsxUfM0XUB+ngj1hm/XNvazDitQLA72emSSPTozCUqJPTCtsTnUc9XUvdrMOuWVjCiQPhvIMq0TbrwVsZ+eD0BT5htnxMN3oIkz5h7ALeQEWIQdM78e7bP3/6ri5ZsJSQEZh6gx3U5tCuhYw6nUtMNdkQuY6CW7+GcsTZof+mG7lvrQViT522vNz0aFnBGTANM4I1VoJ5TK/dCovWp69/qWUn5Xl66TkSupoPCz0xpPuCJ1rHJDsrEAwyzUh8znPKjzq8bhHnFenqgy9EncslGK8hLiVr0yiKILxYF0Shuau6ssynx2mF7VzUawKJFewI/Nrx1IDk7uDfjOPOC7mz9J+ogv8hzbioXGx1yskvTqKiSvhHPTT1t4zDZXjERs/4+7Bzu1QIATtY0+zKyd9M2/wc7qhrxgdSrTuizWCgPSCguybT2174TKfKHcmc1+s7WO9O3FUVah87zN3XZma0Ydrit2LSp+89IR80okTBI7Fp2bY8HGX7WDPadUDXrrkaz2xUu08roZ/tYkktghJE4I0u2Y0uBknxOl0nFWMKztqz+PK+Y0BZEaxzjIiDTKylisUmjLGBMigG5Vw/eQ9bXyq136gpSVvXC4xdSM0nzKFkFGo4TQPU2tbmMV1eEaSlqjQHQ8PEeLUN0ljMYq89qmksXF+YqkGBNjruoxwMTh0XFBpcZwoAAAACRHP9jo3MSeIOA9ED4JmsinpbddBEE4k22dmbs2ZgbYEK2N1u6CcCqpmSI4FuFdbCANqIrtj49uUjNeUu/ZxSPpRYX8uSIAIKYKzlWEf9hQ6my1oLPAbgvGsb1b021e08J/AOukyzvSh/mTybIAgMMHff+NenNUP/ORQvxSdS6s345Q1FJJjS1cxMs7UIbVkKfJoeQfk+LvbgFuqi1zjMM0vxbP8DmVElphkkVCh+b6ad1eA+pYVpUmHXLStM3WlwHh5TS0g4keY8LJ3u29Z6wi3ol4VgUXwcIDVFnsHFeZw+lYxNvZ0vS/2LKfWPFMkrHOAF5d03P709Z2i7HDm/QQTM5skFaETt1qsw5NH5AmSzZQ3cs1p+e1zBIQQ8kf2DTel3lbOwuxYU8cGXPeddTCb3mUlpWDFHQH380xKCZWgxvmWaJxnxTnC9YQrEQGG0/mt75M6M2ItQJjAIazFQxcsQMrpQNjKMGJtCSeYBG9vEi9ijMPsdDYN27LcpURhUarp9Z4E0/3GWrMZXGEWRXP2pKEpyG4w0JCrh5+Z1jieITIbyAQrLNOofkfkpE2LUMGmCvTOXPvas4e1cwRspxbe73HUygTAB1dMKNVDumILI3wk4dJSyvasMs8c5kyP6xpwxbNi82ucSRG2l+axdobOXiflMJhHRXB64obSciw8RBdQNo+T0+G/nZcAAAOuTzVWfxXuzzSfmpulavt6eVknOptbvsLTQLhzjH8HVM2xoMs4QWH1ylVEeMC5GCxEEywul35jDS8/PlAd1xigxf/2WcO2yLvaajZAQPkZucpqo5zTLpPx9gELVQJ7A6P+2SmrH2ImBNl1Sc5U8niibD3NrZ2KmJPmpF+Npw/fPQpQ8Tz5s+mW8LsJYeH8vwsnupF8j/XJxrm9cAaVW6dkcIjdgaWoQN7TIedC3zHGDlRAjdUVfu5bd34PiI4YzEZFly7hqAhTJZUZyM+L87PPPdMqjJyaCr8oG1fJsw+S+A+AQ91WeW5wRrNLhsqA6lLoH6P8Vd3Y1PDLCqK7tdaj3TDCmOwwKKtiKWzDSLiKzlbt3CNKc3UzzfvfdwHEhG4UsfkeXvlCUqQcgrPFlXlgwEp49lA2I5dUKZltSnK1kiNI5gjBslGfClXEHygYmHgBrd3fBYhpbRqR8VE+FOrCxPmXwpHZ8l2kYtzWxC7ir/zAAXix8s8AJ42JiH6xE6DRFclmdgeuFdkJ6+Mpnlcvm6Hy87ADRLQHaT4z98IBKmz2nZuKxSNNvmp5q8SUj12+G3pRaW/8Ujz9VwYlGmBTDGjQsIkHAYLxvQpPrJr1Z+ECu2aZKINzcTk5jCgHVjRG0wswMCUvmgxFZ4J46Oxi4/EP0JHLywFXFB/sVPEZcrafvU882SE720DN3RiRqllMxHKg/fLX+504ENTdxYNQAAAAqCmag/Tlcvsn/vwz67E5CVsyzJeJfvLO2FQKp09jpEUsweIGNdt9n7O7gPiTylTC25Gh7kM2gIpOmQu0MNqfNqjfGl3wY5C3fjLVTqVc9p7EQuEYUDB89qjwGsc1Gm3Yp1gcUQHmaTJYIorMMim0MAhrrvimo75MJH2JSn/uz4Q1SRCLuguwdp7WXTSB9aM/eTLXUyEOxK3xfwmr1q8CDEl748WkqNB/gneeR9S/ZUiYMuIzd/ylI9XRAfZUtcRLZE25sQs3d2wqclDhWF0ngg2Cbgh8ts7eZXfFX+2ziFN70HhwOhMRhv2+ir2HBa9RriP+3wo75Hf+HQgvJSorSD1YHia6UfykkxDAD07pjIrFapbiK2vIzk6JAQMf1p7uiduW7slhlPXNkBJx/UhyHqTflVWk164EkVdMbBYDB6w0CUBFvo7aKf3vz8Xgoi3i+r9Hc6MGKoSfUILS310+7FGv0tO2jr0VxSSKNVmJUhQw1IxCb6XcQ1H79qso0WqDuMpJrAU4XBp2LfvE5f4RTy8NMpq3TSyhj4AytvOkRAGtKF69V1JiK8owBKc57s8flkC4/uM20icjLawtjfwdWIL5PVy0Rn6JFk+ZttuEvxmAt5XCwbtiKePfk64202JZ6iW4pCJ1zkDcmmumLk/xQDDm3Sp9Lv3bUAZ3a0WO9cuHbeJIe4TKef30T9Qpq1LUXqojFgGXOtuQCFKltVBx2uoIX102NtopF8HYAAAAS8Aijx5Bx8Z9InWCV6h9woiFqjqt4UzStGnoSXTnA2cLfVaoAPlB9pcuaOBzFRsJffoAID/BhBhyd96ro7DKzKDzgBsDHOb90TkFeFdWIWL9NS4pOK+5UdgXHXjxL5Cwr7npZF20+gR0Nm8SzNoymH9S0Oen8X6TMf4yR1pBwO45xTUgYNf7vSiYqG+fBnSFDALSmBqEHFrvHqXlKwBZTgNVLFp5hxu4IpQ0BY7d8nv4vfdhp9IPcbBzGcLsZhPfE2PqP+CKOU8rnX1QaXw5iKgGfz6HPYPix4YCa0HqeWUoMixvABzJ3F49ol60/nnzMPo3EvTRmbBQduT9/M5jRe4pTWjaLfOyO/pseUfEIDMTEgVJ/NOPIlyEdQ89wJN9NGyuJuygCRfFynlTinXSfl3h0tofV+luj9o0xdUiJfePfpTv/qbXh/lRRd2pqWukTdC1XULNDHPddd5yxALqLVE2+Wrm//7gceZAA9aCZVb1sMfpFTBkm/dy9zM8zeRKiTtQOTJTeDPjtMR7Nx0gyalPLHTNoWoGditljkMydrMJasEdLRV2wVKurMkPHkU991GRGWxBoGUU6M1mzLfZaxo4WE/CA+eO+bYBwOCJuF7TP+NyDRJzWoWFd4ZNLsx5npqHxpo6cyq/5ssOaxuBm3a0G2ZMgx/JZd2IRmjTKOxoo/4wrJmDeyWku989Ke2YU5/FHj1QzCNUmxdl7szNlnjEXIV/dOldsJaYvUhq5XRVpmtLjk3wlAt4c5rJYk8zgHjeeEFhWZyzOJ+5gvjbEljWd1oDb5wwS/x/H0UDa8D6Pp1wljhLWHqKDvY/AAAABJQuXTaUJ3QWNIf/v41d4A+XTeyiakSHdK0npNVWMfhvdjfO/w6fv0t1ixWlX/wwq+DEnT5ewwNKFyzUViqVxGNACNjz5INl3n/BLenbUvsbghYNF4etR/nw7CNDOS2fvxRvmqAINNnvnPj3pR5hF/rCg1y9aEvPjyLcwnnASsjc11bbWbbZc5Y4Vho+H8XAGw2u1+aHYk3rqOLBADrg0ZQkefW+ITDNSrjTgQjCzzM/9VHlUwB8in++tg0ViosoWwgQQbekPaP+kzuFclCa4ZEUxUWwPlqPmPArcXBxPe6++WuDs1Qlg1G6MoAczD9+Lk/z2ENaaSAtjDdVieZ1D7h4/nU3P9uWJwpdiuTofud/ogmg/QWJ0DhNCv4E5a2tTx6I9zA4kne0GPlwS3ARiU0Hvz25sSIWAZSEfR5y43iq18in2fvoEgMs2NWJ9UYNlAR4sb2IudVZ6u5piLrV+OFU4Nrz9ClhD917/3atYKyLd2CixAKRfUfCnTomEDgcswCWNHF4yS6NfOUmL8UCyz/iTa1mcf3tDt1TbdtCoqsxXYBsICEhYZI7qmk8Ok1VS3dY+BMrbHZnLuOrkropZTnahctAI9YPfbK3bu4PLDixTGuB+5hfV6afwyGjqgOrpIWQCLmoudsj6Tdjryh8s5JeP/ROvyRYjCv5SuH0eYgzuAouZsQJXTuTMZU6JszaLlW1r77oKf8SfpbFeSS26S+ZxgIap4jsMKHOTozWugjv2NtH3DVfLlVjyGrczarvVd+84YpEINA6++DalA9hhyOAl+qfZHlOPhViABm0yCUPTpWyIJPI2sB5jAmqxl+ssaIlntOy7fKd0UffklUq2ok+2LqqUFeSzMGUO6R5eDT64wlBaTXuVSbxJbpcBYv4lHgRUAheY8CA9R5yBFSIZ8Ir9SOPZIMEHp7DwsbentiBwhf9ySxCd3BeipVcdJXpqN+7WybqCGKJ50q5JkDBJW6sghpVqIvep3K8CS1qZc1u+uJiD4WNg4txjPw/sjT8CoGgAAE7808ryJgckuGM5uekEkPUYyq1lsvv/gzmKyDPtMm3ADz5qIYQsBUjFJ1nE1HiQM65utVdQagFtPBvLeqZrwgVQNhC//67AADSDrNM/dJrbcsOZm7q/0W1IWeyVWt3M9ltlIQTXj+UwXnWeK4HslJiElaLfp7/rH2Ir3fnYMNaBuXUN1xM0K2/w46uw9QSn+0/9ZfN9yf594x1w+cl+IY+pUjyMHUzWba/swuecJo4kpAqPm/NgakaW7D9DF7In1RLARN4V4AOFfnjG1SjIwM4sE1rKUiWgm7eBra6Wxgfa7ZOP+UXUemaWifo/0UFQ6gyscVE+HYqnr33vr9K1+GheLWweHEMrmnU+u/G+e+JnXB74dYtxP+EQMEyge/oHgDO6gg/EYdQWYRi5/wY6vNoo3jfotxHns76FVTIce/jLv668fYoSE5LylIEwwTObOKJGatJOv060JMbqXvUQLpGHPpMFUG8LoHhsFnMq/4EgT7CC+na98qqE3bjLf1ZmfrPesGidaAimSe0IT3ReuujLkHSxr6iAehjP67Xfg3yFQctkRaLGDFsMBj1tJHebmbqbAj6KUbuj8xfz0YsnlcjNYOYurAxZ7y+mLXj52pxsTG2ElrKohHDeomrWtQFpHa2NBPg7nGGPANt2ffpdiGeP88PoP3tv9cW5g4xE9iTVjKR0bOT/mH8EuSwFOSL422031M2Zo3mvQlAjlyPA2Kli0E+WAB/bNhZete43lBFmndrimrAnGd2UT2cqhRDpzhQkCqa9+ULP8TGMMRGnJzEUyibHMQTE234M0o0V7OdP1eLI6H6tgm2vrhwdI3fR9RM4rp+ct2j+9R3gf5NMUztmfbNbe5b9P/2U+WqrGS1rv70kSzmcxMItmq7OXJi9XPOU9mQyDjGbrRXagjP2HpP48vZTSojnCOF6lVjpkSBMloZyWirU6/ZRs6wJpdF0y+/gNHGXKsenEFUkhVyO2YUj3TPhGKw3Wsdf0mAemnOJRryjMu/6kmZWs0mETeYAuMLSFJJodp9zq8xYe13W8Ydzn46izuzrqeoElbgCqfhkuzDbsRDO/ZAjQLa+EttDaorPrFrnLvjuZVx578YUenUMAALoWA9gTDjHnoella2Okm+KndTIHOUqmHuOO0DPo+P35Xikq6rZ30lYVMRM1Oz+cHiiI1vdcAf2RNP77NSB2yNacTqKFMC1qOfpxulzZhnGn50Mep0pUdb70Hml+9ooOG3vJnhn/xOy2IXz9IbbcbxLZVeD8FXraAQAaKYz7VhvuJgFCwmCD0muxye/z/G3RRONfoYo81v9hvCuPTwiem8WijOtK3y4nwzZ/cnDlPCqEaBmiRx8w/IxhUljdvl1eEHoirrEANDJk/YCFQJ/rrA1KTatUGzhhYVcsfOcXtp89dXq84tuQcliDKVglyHVLPd7AhvkZPOlm+D+/skGTcUCWpkiPXXMEQZQV0PDtlkCOE5iNJlFH9LdJZc2Ovw2h2yqejoV+Av2ikqM/MGE5/lx0aXJY7mAOlqGZpK07mxJNsjw8dor2/copkqUyjxLyiAclF7XE75oBfZC4WkNQNi1NtU7E3weIaXSZ5BJub+k9fZjEAACzyyNeL7GhcHTvWdRragPbmltDGre3AVHBCGbNP/xo/A89Es4jdz8c8tvhvNXutLG5UaK447/TlkV5lQX7dM87aGdYZcBTC4KmEtyOTAYZt3thdZ3ryqpEF3APzT9YlbGQo2FXNaLIVN8xXQIKCMID0IJehilfdyvqBbTyh+30xhPheOBAY+9hMp2mtW4gIBqMYCtQil3XSfLFcKTyV/0H+uUiJnYFgsZppmJDxhbL1RXjgXG+5RGCWvzsG8svzzWbOH00JoF2tcDJUhcDYvK1YjMtmWSWf0INY6W/s1XC39CoJs8hd+ZgJnP3eCffTM5H3ywjLeb5S2VW3YmiPoSLRBdzAaDDd0UtULEBsQbqVbeaPdE8syu5Rt9e92UddeYgr0n9Vn0FmTlZc7g27lKiH+z+wLXWauFlNegBb7zmWGEUvaCZLAplGmn1yjqNAyNz1uie3uOdZrb3GT/TBbiMHMieABNfF220hMahtJYC2SdZyPBz7HK8Jv+kwHwBzi3sER1pqThxGU11MGu0V2eoFGh27V7n80cBOlY7qAeL3wRaDG3GqrcCKgAontWmO7/5Pn2PFR52/68mse5pXaIBtkLi1SRAnL0DMeB1VHegVlw8w+vfyDrn33Jijkkqfp/GqcM96a4mySd0VH7nZr3FEeV4sWVfhmxaSaK/DaC1Gd7PSM7oJN+ZSxfk1Lix96VDoOdu36zrS37/bL+0fRgwfPcI3QF2csmjoCt4TzIva8d9ZKM3+Qo7Y6xFx1gDFT4TpE1ssTcrVzVxojtAOEp8ixLBv87xPP5pvz92YOKimEighgDRxoC5TfTVbH0N4qzH1Fh5MEjfp1yBcNPzeFTFirsB8sgV1gZPN/ff1TbzoXG9eTEp85mfDKls95gX6CmXVrRBk/rB0Q4g5mpwBmafnvDUL/f462ep4MaHijI6AbXUB27/ytLZ6xeldZqv/PYePslsVctsJot8H9nV/qSR7RfT+G8vZ0PTeLe3xB6BS807ZqLr3ZpqGIEtc7zJHMk5vRuo6MwnhBUcx0cFyLjBSJ3PeaWzEvAJlgerVxKD7p7IRBi1L6tQW/GZ2hmK4nluLbCujaP9z/ELWx+6a5XGehWNMpfoVyoO+PTCivPd0qwxepPQ4giuhYHqMId2bSE9MIVk0gYRn/haEBE0gcRUb63iKLIo9N/FLjHPS10/79skoMFij7uMfXjYjlDQ+y0krULO2nje9w0nQ6Es9ccmOShQSn9R9LPNbAMOSuJid6zfYnhrmAmQVRU+wfqRIATwFJ/Wmo6O4mMc6CSgGZnpHmDuMrpiYsCvYLgvova6y94uH0h3HEZ9WoQyioqT8KwxqVDOngqH21TiSB48yWTCrvxa9UmhcsrGg+H64aFgSI3NxMpVl9SOeaEA/6TcAW1vOhSJztmr0Omp+FojFEpPbxyiQ12rFZ0JpcNtRx/RT5nNJBg1gSfP5rbeQamQ2zbyTPQ6ptMkSQE/DQUqFYZGoPCphy2NKCZixjS0pAE+eQrKZHcbYRwaGexRLUDOWgWN/+Vfbhjs6TiwMtbOIkRapChKReHo6cDRG+BB3c9h3Gz9muXges7PovGnozUZDV95z+vE0mjILuKgsrtWL/tWClymqQEpS+9dFgkwQZi7lwndQowwGcueDlyM9lfkbGyUuKKEcAAx9WbH0JpcOeNBfjjW1LWn2/JO4npgJuH/V/UfdsPaXZAmNbq+YQA9JqgkgrRzy3z/SRC+L3wyTeYAPKuU/TsTbGAwOq6hiF7wrWXjvHmc1LUrZVF/k/d+212G3kPzD+JupMmEZBNI9E9SXSNuKaeJLOajfT37GpgegMX5IDjkIvMRHcfwfvBYU1tnsYigyNSt4ZVCmk05KM2MKga6S4CdL3A6WO+u/xlC8/5cZ3UsUU0WLM53iSfQhfy86C3yrco+XhkCqFHD0NV7TrDyaxgnNgHLxobx+3Cm6bp0tgnzBxgJ0XmFdtYyP9EoP5ErPkV/OIZexRJbIjzep5IC5BpSdDXrLbtbaP7ivN4hz4wFh8v1HpvdjCt/b5362q+ltvV8ktzyQyJh6boLUXmLyOzju9MLu8Js/6DoJ1k8wnK3O+90U9z7qYXkUwmx3QosNNEi72XSywvveWPjiE2NwTq0UMjvKXcsiNNnbk7lXVAw59C6wIuTtkJtIZlJFsOwqcNi8hoX9CW6TNnp1Xz1JQTmiIuf8iR3K2Z2yM0qjgtCrXaLXChyeWTOsSAE7rEkR1xv3uDrpjUJoXOIFi+R93GHkXiBYPPysI3pD+d8UELE8KYoaH6RdXlN4C0pwS1KKok4bH0b2A8n9W9Me4VedMX+yI9oYDasr7L8NI8jiSSlbs25VtfjP5PVHme8+U6GtuJF8p6tmbmtv8Ush0/UaS2DpTXYtI6D3xADw4mtnDgUVdbEBlUhswR5XJ0lTpQTLCFguGzlnDTgo0EgfhHRkMcXocNGUqjhU3emcqWLcAuRpLT5AIHc3LtGTKWCLYnSm6tNqdwrOEZv6vHClcHMosPMDjZoa6tEO2CA76IJcjZ43spHy3gXbW0gRaZBk4v8PrRnYaWo1n/L7C/kejWUjRD/dZsjrHXQso36GIfoFH+KyMjZwXc++OuMjINxW8AtX3sL+vB4v9u3xdh3XJLesCGKJcvCjj0jAk5JH2ZBjZNygbPFy8OrD3N+opchIm6pqxvn9tOYIfK8j2Q6iBaeXyjznYCGWsbZQA4NLZCPKbC1ajqlUpIUPmaZNIzeD3OtxtbyWfqGm6NazMKVW6hT0DGsO7AFTltFxnbjAxV5uYE4qFdgiFxEk+xmOBmqAjk/q/V8l4K+hOndhwbeL2VFlp9J2+q4+XN2r3TUStL+D8pFvtf04h9x3sxq4IqRIZoKTfTI+mg8Gi3MBKS7S0bMOEb3l0xfwvAdlgXC/UiHxU/plHRibEzhYVJGP2JIjCYgDXrUXZFYSza4NrDiETSpOWrhpR/vgOC9n8X3lJcBOEl+slMeihrm174YM/UPfzGVSfxXVMjnPMHzTq5IJknup5s+nhBuR41EIMFNOI1s7p+bsjwIj504ap1zr8gdg6n5E8QBq4HPN9Vq2uERLw5EMPiWp/pvszC1aglx88iqDphJSJKowCMKyGU4HaJWoCxvVJ74jO8QyZZD9sZgTpILKu8EQllyi79XSgPJUZLmFZfXO2VZck5i4ePxOdchr5epej/qLw4twWv22b0DGekwB0QXVfptxIpM5P97FpPJl3LZoc29Blkki6MwRlLrTONF8Hg+1o0Ogdxl7Q+FvxHcjjIqOacoi1QCqb+JqK7+2rBMACPF2v8/FekrPfG1Lo4naPtDo5Lvyvd1gPzYKX/SROs9p1qsj8pibZuq1l2k7ZrS6iZhPt16SQuAnmC6gDqyUVatf1dV19VPM5NcUnaQvNNAd8JgB4khZ6t0qhCK8Dc5XaNhg2iLm+8S1YaEOEI5aI7bMOCKc3jatuDELuwaw/Dtj5cnFYINP6g4GbXGIAyVC4knYNiLZ9B/9S2/SLJBrti5KJVg1dtANgEDCUOYGvOVSMOCd1sQC7DwtwaYjP61tGN6ma/ekD+B9V3IpBCC1FMG1sOQFmrnCdhXH9D2SQx3wZBi4El0sUdLbddyq68nROA14FA7tNk/4AvxfFpjyyhx7sWvj/5JUPGndS5XLbZTR+/5hSDD/AdodngEBMtkvKnY1O8M9QHByyergC6a0DVku+QfLFHkNvDTPiSH2+a55u95gThbElYEOKnV7QpUBOqq9b7+wdgYV1E0yqakBZ1VAQCimVQjzRjeAMWK6eRbuEUr1EnL/zZXbk/VXp5c+EZpU74vPIB9aFd+KZpa5lvei0G5RBbbfJsaFfZmziN/RA3Jkp1WLH26cRIjShKL0gDNHS21dgB3Tfn+hBeovE7ef0fUIAMDOBSYsP7mFK4nupuPgD5jdRJuVmFqIdSPH8//pIOpmUtmVOJRqRg1H1ex88UTPPQ5DA+tt6n9tlQjwC74d4RUqrvCwGavvSJaR2YfLCpCTeKvmTIerkTH4H2cspE/it1ENNnHBYJFsgow7sGKwHh/LTn4oMmHY7wbZWdY0AJcBGbrydJANIl0ZFEbQztSmQSNHvD8sgAcZ0dH0hE9AHcIiJQvQtoZDD9vCSrX3AfiGFi30PLsQOe0s+sNpSxNkRrnH7tZI0J/UJ48i5tLksNoNrgjhcULx1/niu58L4YxQI6TxTu3XkBIu1doNhqKjh7KLJlRETosuS8Oqu2qzi8CaB9zmqBb607TVuhU/nGajyGitk9I7V0MfzEIRlcFRB8/4W2otZBPzTQAza8ICgjfSTxE2ct0AcT1IlPdQM/7Mfh5nF6x+nxEYsn8nhMQvXCF1JoA4jsZt/IxIQu9+BUUxP7QnMe0oLEdcK17RMp9jt+sexC7QOl8oJwqEoKBnAZVM0gXpjuc+yPXqMbAS2WdelNho6sq6it/2dTtTiz6kWPGMwFRW3lm6Z9yUABu5W09uK1z9PirQ+44cjSTCkhRfCHpoRyTVCJw3ZaSWyMRPPsXPDCQXbE4bWYs37wxWpQd1O0tYaVSp8kf5pqvHFvCs0SlvrMvKuiDc9hwJxgb90LN/pcyxnUUsfmI72VGE0BAyP06guxaL/KiPCHc1V6eK2QJdalFYYzvT6NqvWEb9uIuUpjLHhiF5C4Jt02XqrxpVyzrrqnjNw/RM8dgHvZnpSAMlqwC6wQPEh2Xh5IkL3VhjhEVUTjSL/DolQ48p/ruswo4kN5vMWNWZRag6h3nGTBHljte+y42iCpdwOvH5RvXoKfij+yjOzEhgAAAJSa0dZ/9EA3CYGWKc6NsVxLDcdtTulQ+dnrUJ/hx/mlXAqoNeyZSEmuM48ft+5cayu7zDSLdEVx9qIVeySoOd3AT7LaY1szyzu8kkToj2Ty+OAxRDzds5vJROhzq5kdNRZMXyTnRes+9CpZne0KmPlnuD2eNkFYe2Rj/XyOvfYne7PKNlxjSVMv30QF88J3ROzP4ey/7/07FajFA44cEUzFaZ5EJvD9zZ0QKMN1x1HQeUeLHpfntVsQCgEk0Aypuex8ZPrmLmpLVeoloARusYTvnlRA5DxiQ42hNwB/twjbx/l8Zdsg4cpTLCy80PNGgxYWP47eVBoUhc3zIys+t4OcBrEPo/MOL8x9xFzhbkFMHIabdXqJa0LTCk7kj/37/3XrGGmVMGN28vBBgR6MGr90OkVRavbnsL2wkyyIzCMGwB617w7K1TcnwRknxYwdR2iPeazx4GOx5mENERBChMvB7zwWAU2ROR0GS+VC8dLB0OQIZAL+DCfBxZIk+Ht1W1Nsi78mK4cqr1QK6Gg6KxqznU3JTxHtCzNQhjwD7GfIEAD5cGd/9FeOEAVamAxZIBUQWUktI1Uyw/ewwk7FmE+Bw8QbjxkuwyDWKd7FW+Yv7walAAKhwrOvrRyJisCN7armkwezIC4LL3Ql/SHL1feejQRoYfkR2hvKndJdJNkT0CYL6Ku2DusW/G4ibkPzEqupxbctu9/GXB36cPRMEySjA+ZsG7lBmRkxF3l79XhYJ0nFiOUoB3aqNhZfzaZUAWBNFZCvxkXOs7C0xpxbFvsxxW0HpQjWzWu2CVpSPAndGG/ElNdTEgVGiAATV1IbHQUFm5iik+f+NfcEABj4Yow43GbvU0fqjuzY2ILL5ZqtBsRliaXDWl5ebsk7yds04ikHLRcOIRABxSu96uHMDv92P7u4WRiCwNzUGiqjTxaHrM/6HF3DGyhEKI3HsQYx8KzyEAC/aNC9KjFO4E5/PYCgh9OqOZ/JsOyTpCq+PknRz+VD4h7uYlHlSuScg6LcFcq0iYR19wPLMuoBEQ3YeVKRw0A2GKv775g6InKO7Xi9iha3wG/9wpiAH1n3IcbsqDyiRgRy0nQ+DuIWMTSsQ0PrRIeX/OcwIFPi+ZllSlBpFDxdxVcIC71xuGM0o2/c8d1sDUsO015DBac7IXOoG2a8sPRiiWgCN/gYckAHOaEtAZqRkPUXybZIc4AxSuxJ4YYbNWtQboNY7ay8/f/UvMPebb1NlSaiDxCkXup5y2nzugJ+v1QASRa45T4DwMLTzj9hjGG5mZZqaKp6357hhPWA8FlZSYWMetOlfqjucduIcw1mYJtQ1J9rtzc8rvZtUdCZ8fczIkOdc6ys/JcyuLrq2w37imH0HzqT4M0LXqmKduroy2iow8N4NQsFdjEoh9a6p5fw3+PawA7hLIL0wFL95cCMk3SqXCGAM38qcAO/n0TwKwGiEnFSlnJfccI6a2tw2WY8t7RmfYH6HRw9Q4zhewaOu6ncXLw5eIJfCy2an+wNIjPSlE0+4HJpbDLex8teZz0LROKbnez7E9IG+NV3gADMDF19YRnSWaqE212i5z1G//pdAAxxum3Njz52BzMbe8a0IXwLqN1uQCjLSYMMiB7p9amn4u6wlZPXe6RF2qSMGYyMfcJ0yFnCQVMRG09ZKqGVn2g5PoQmKIEnCWqRa+VDWfJKWOtkk/uWCQTd8DHgtEIdWo7OQUsh7QMgnZB34vx198kOYzHq6CnExZJcQ/su6a+S3FH9qQ7Dqdiq2v4uDv85d5De4dmrzpc6cF56VOLWCL0Slzk8RSzqySYe1iAnNLWyPDFObohkI0eUc6JQpJmiO8RduVeUvPXd4WQqJwWpsiwJav0VIubDSLeHWxyFE9vokE6HcsYJujKEibhO8RWsG4ckcYNy5hE0Sie6fGdW961a2WxBFU6bNkY2YiOC+FtXH7FHTGhXRfZ+ZT0GNHO1KNrn5FvM265yUyr1Ip+vceojhrDGcWkZRx3jGOwiC28BlPioeDBBlFsD0vnRgREhQBkuVJsyWsuja1HQPAPyNDA01/qjDT/5MxsA0B10rvoHW3M/1qviZM3Ketih73xeDDuwgayGw0G2tap1Sc22iOMWfLQD1W28BNbbr5D8triYmiSEx7DaFWaE3ZNLwFJPjAVvMTL/HdLDHHUNRWTrQsibqbDjbE5F/yo0qBBDAm95d23J0vp0fOD8H6qWmhkPBuYNfUrYOrUShJlRSDArZ4GctT2rzZLA2G/aZWowWtbAwXa/xd1gCAEzhuBc7vYdw322OTPDR057CEYhaz4xMJoBavL+Odvgf7dM70QUGziGpGdUxJABWtxc5JxUiq9W/ULC9NIloKaZMtMrP7kUQAAMrhcn8Sx8nc+iVPacOA0XZVAQaGXiPCvuOR5eKr42ll6iAI8RGO69PkmbBFBI0PaNPHd6ueKm+FcS2/iVX9DiB1KqRMJFI3wIyIdFnw5FWgHc3g+zxWM4j444RUMZ5cCWymOaBxBvQocFaHt2qkHDeXHFUJIgT1/9qHSUSVo0veCo40Unel49di2S2WsqJenOYYuWIK3x7kwmPW8//tsoJG/VqktiM+h1wJiu3WH96wGg6p1QH5JUehQRaRbUlA4p/WVsNXnYo104jRIwVuJm6pMVWkyknIJHUMTLxt28vLZ9G8rWmRMyeqV9Ld8ooMUfuhnVRwaapR5jLPauB2NRX9g0iOh+BUTMmStVsI4tMvjWEQ/0c7IJagpIjM347QhtXmueCjq0QD6m7htecT6fC433R3dIujC7Lzi+4+MzTMcTQ3J6krKckPN8DY1yN3BSKzo32MyyNhsxHz4aI80HZpU2JK5LwlsEEgcrH6CcM5FwhDrPrhMafqlmKI4FqUGr1EAfByk22HyRlqaLd0x9DW2avk/ggQ32pGHlIaGZesIia8hHrhW0uhuABuZvqqZaR+b519+qsJ1laJ6QFXqY3FnpnHmNPtuPsKTWfIk41QhClla/fh4ws9aD1/VO+BoPrGK09XY8H7TOXBcMycDrnUJBMJs8WcZagYWF5aSIHZ84VOoQrRPXb4u4r1jIXwnzHcAUFztHlvQlz2l4n8g1Qd7llmOzms6b76/dmLIqllKHAPnXAhjZ1wJmvqDmh9YhTQpKSgXwQrF5pBGkUy9UoEzbQX3MzQ14EjNjBndO64ddSkhVWhM1/Ll1AzvDcJ+E0wxk8XlYyVv5VXqRH3DlGF0mzJnTIeKRZ2sEB88oT2BK1A22IR7P59EBZU8caf0ls/o2u8r4XN8IQDQCRlGblX3PKLFJENeD4cDBsU2PtJxz2vGT+i4vWVeo6Q/8QXYsei27Ov5aqe49A35Jp8u9QycBKZAt4j4oaIv2V1ZUfa8RIRLDV65in2H6HnemF9WTviQaOXz4ukawA2eJsei/nQSp2sfCL2vyuN9DBY8jCuHKEiIa4tUgeQTTSjunoBfuGPFuAW87egpe0ivuqqqe5+rV9R2PS9kdpLssqCdSa+lhMG/xKGAP0hoh0avk9baVtR7bu5nWyzjEgZEIc4EMTRiPR8Xx80Y5Ok/4DTk6u5EnaLHlvs1HJmnxdyoof5mnkjzDaBO+drmtuQGZsQ1LshJyRpsLcPbtS20LV6iip4Qdplz7EwtDcICMlX9nWkWSq7aO0k7vpiWyNDJCE2T7No9FUJ8IaJ5YObtcZOp1bDS8gCGeVRcnfEe+4U7s4g5pLOoMvZ0Xcvf0DkPXsJwDdbFWsRVnuX9Bsm6B6iy9iMl6TJTgTAYGFW6XWl92M55EdH62b6qnSPY3P1TR5wqiZiPIV2hL2HCNzJ9oNgtnuiV3e2tZVnuRWKwArJnqBD3f890rw9sUzHPAzvI9creX7fhJvteMoBnOYA70pXQJEHGFuSbTwCksEH4WwNwbREz26k9aFw8l/CQyeD/a4yOAn5aXg0bAXV2JtUV5e2L48WTddIFJB/ROKZl1sMj87bDkAPHoFMlp0LINQycOe3p5l2K9uqZhQHNkc3K2MhBXICgyax0k1qSxozIVnRJfYdw5KkS2NlyiVSRKxewdjAMqcA7GS1FJJxdz0P4N53yCwNui4isnpFbk3O3Mp1aM5li0hxqI0APy+j0Qxge4wiAhKQFk+KBGa1DfTIOnutXXQp2uEhScJkXJFMhHpnGaJAdaEB/7ACM+XZ4QYpGMfPk688Fk6jjk92nNt0jDAKx6lWkafGxjezmJs7KVKlqF72nZnbi7SLcnnJ2/OitAWiG/G7qBdSeyx1S+gxH0QsAtYeZxIMiFBJiX11j4NHjG7qY/ujAf1gEn4wdFXXZkeJ6hshBX66YUcwpYEEze+PaGt8JhkWKjUVANJTXljpcOI6DBQQNjIop5P2dWtiLTtScAZh/xM/1U8Cd87m5djyq0NilZnkZibcEnYH1kZtayofErqQN64iFF2jEko1E4xBkqssZNwU6Zr+mfsmmoJ7l8mU3HTb+FLxvVy+kGuohIiAvnf0zofBYiknZMrB/9alEtFGzTv2nd+dSbbkcHyDvrj574Cb01TquOeaul26z0BX2Ce786svmyzqWes6OC1WS2Jw60OKqmKliJdCeXwxj40/GzD7xtc5H61GVsfNW0nA/u24lAOjdAPk/Yj+cinp7RzwmouXaOvl04Y2eV2jvtgnwdyccHTIlMIG36GorDMloil4RkRxVpxErdqrkTojymAyrGbfw456fxkhC8I0POmpTPdnjwliuUh9sDUlSG43CrcNXdVs5NV+Bd1ZsVBAgyDlCrwDk/i4UF8c3D5FzLj8akMCVyzsYUrPL06vxYXxo4J+SlpK+3ju+ozcv3MdX+9GFOneyg691VTDAFJfiuxjRfVsoHOd9d1bzaNGpN5y5MjnGMZltesbSgKCzSz/QqygaQR6uC3aiKBzG9bMquWTwqNRTiym/3H9bRP8C4YCDVY9CdwlXUbPgp/fOtuKzIvxj9QRtjmSyQgrnsR4zv45NAVSBhw7kPCVnumMaKmmcX7fa9q2LnJuO3RBe/vNn6BP2PzZ6vCw2L6mnFSJMSjcLB/xarhqhn3QN6HcyE+ApGS6VSwfgKx10s4Eb1KZ/ls4W0O2eYUkeUpkuvUfhqduKlUXPVuiZ6blq8jNTi+IQaUt8GuzinSBalysl4FHwzyuI42+6hGir9rH7/W/1rQNzSF4jRxOlZ4hSXzH78yJfEz6yA/zpFqnN7xJHVKMp+F4QKvYvkP3GH+MMOONOwz91GrsezDHFTLoW1WA9bRN7zXK1/56X5/CYhI5JAUuA7jExggRsrC/eauxhZoRP3x0n/6umFRJ7gxNfj2r6hsHcaqxcf5OCY23P6N2L24ZpjlhM7tq8JL4mpNWrzk4IzGi1uGzRgPP6gB18roPSZaNntu9CHK/Nu2EC4Db81CU2NBrmWCB0DmdmjEwZOY+flHEL6eXsznBnydCk/tku+NA/OoFLJcWLuzt3389653zFnMNzIx04lTTr/Pk/FM/gN/K2K9zod2S+mnmd4weRdHpCVjVKOuCxrVcnY0LAQ9ZmK9Hje/LUNWkWd+V7p9rTslE26vP12TK4hAmULdpHYqhmDYpw4J2pEthXO9PGB+afSHu9NH5jud+dOZtdegWqSmjDvcNtuDe9C39xhGWM0EUJtYSwrcff3LTk3DxwPkt/EGLT3teLYEMDtR8nRkRzh8RT4u+OH2FOu7BGfwXipc5ky9sAkPCvuCSFivcQS0JBx8MjHnobeXFnTt3ldhyqyPm0J3K38R/Tr/6p7dPZZw3GMa1FYhcvK43TDZrzNeci3C/rCGNDAFKADgajLpqABxG766wzB79c7XI7Ltl9jRojc7Av/1vBSLQ2hNMdIbgYpZ8coal0HMhCO5nSWno9Wv+2717lYdlhGGUXUOIbZpzBljA8fwBWWWqLEbiu2s+l1ho6sK0G2kUapqZcov+UFSLEZVEJrCLsJiP4+69iYCp2Y5vFtQN7gRVBy2bfZlJynJMnqSXu0qhKpWFLt0wm/D1zRAMgI9zWZEDHoXQnP50vRC6ISvkjXYpG8OkNERsh7Ww5lEF3BcRgZZ/sOoHjn9zxr0U6GpA355K/LwJtrkkoIp6AmS2o1TlvpIbxG/XxhoiEdKdjs//GVdqwAT4tB1N4Rgu5iL2dMGMPjSwXx/tBlNvgJpykNqeNXoKc5Bgdw+I2feJVkLy3i1XviFceBC7t/j26wa5Oc3WKNXdqqQrsQV3czfIIUw0dphlqEJkRSTyMo9K7vbYxAF08FU/atIjDP3eQNmZ9w/7VfW3pj9FWqwzkMOaksQWVtwb2Dcg7xkWeajYGdjlOU1luzlXONI6Xjkm7Aph3RRx9ak/mM4580vNf4Czc5I57KGoZxP3h76mE+Pfsu3LdEWRhmBYSP7StN5prozZU2LWb+8PfUxitn7InIh0S7OEBQ+s5MvPHic1YGZ7oA6YS4sWSojMjpkzCuPJmvkcfZeAkHp0v75RqRED1wOkDoxB8KBLOAzx4SVmHPR2N8jw7sqIAy17K2GOGdg42dUqP4S38fYoU/7ZI7PD8CZXhMuZTjJcREisA7aJSA5KiBSjaBgrwkXIN6UTIoTv/ksDxjz363CCS349jxXyM+jJF/Gy6tuzbPMBEDaDo9SAOj9qVwzKYotrY7xIe339cVaStLvEfkgs1FVuvuW8IxEmIW7IAnBUuQShBCvCGuWKRfLLBqQ8U+MlmWNLGKgmuCQlEQ2iBlKWf23QiKjMeSYJWYiujTzY8J+TP7PDnkB3swr3udxIdib0qIdHYcxJ5X0wbs6mdDHgbIl1sPpRlVcYI3VznbZJ26328vLYbH5UXdFefvPLHKsNpL9x8CHUnHnigpvrDiv2aGQzLY3AO+wPaJ40cpqEjf5wVBOJdzAzM4VHDuTe5ry4R4sq3Nw/7Q8tr/9u99CVpcQcGgfnVFd/yLME/EASCMPddhKYkCNzWfmeJezpzI0s25y3wWPBlH/mRxZ0DpN3vYigir8yD3iFUCT3pbN6ane41ActZVDrTGSTQrksDYa5KhmmUcNbhWHG/HAFtnxa8IxXPnP0BdO6760EGz6CiKWs3dzvwM09NTrPRpuhadNL1OnQRjYt8sZ2nhTL9iyVHgQ+bR1pfzjX6EYIC+eM2+aL9chrG7/fA0O/EkqrVFNWMyNJIOEyWG3ZSa7nqNj28UG0KJPl/pwzKYHvx+N7oLwxpvEAmXktWUeSrqRFFZJ37Bkds1TWFuWHXvsNHnHQbB0jYRZYzVlTjsGuxlZlY3r3PFbWMYLmIKOEolwFkD17TDcaYkt6U+7H/GkE19v3BYP4vYt2iM5cUlMTU6CrfHkXJnFT9IemGrTsklBhqhQNluN1mHhPb8X4N12KINuAF+HRewA0wm9Xbp5CcosbYSy1XTgVRf9/Q/KbpRN0zo56xh7rJZdFlizA6AqBKZXFdtD7Xt70nDN3R0sNx7D5P49rmiVlSLhX/MtXYOhzb5Yo+9oMApCWrvXN2RoVYFYGwO0yIlp0l48xvP9mwHqJFApLg5Fymf0yAHVe24ZGOIXHD9Y3UIplKvI7I7cEZeLNyUOpSTBqnb5bgN7U74R8C/E7x9dfWYgAIWi1Mc1qtT4O+Z8hw5oYAOS5w41vl27nLdfkYYPqVkV7DVh+uS5Xi4LK4ZSwKSjZFySz5vstESNU7JosqG50cVh6IWCRdndZJtkr4DLVt2DJZ+bLlwR37pPnUStiPObP5YWd8X1TXXeJdNkDttpsKpe1hbj3rYXUvFWY9k6D50M+8Gp+/4NYw0vhKeoycjrTnBloYdovy9cq+dUSj0PP/zs/bNo0PrmqCurvQcI+/hW83EsBJGohRLndB1di9j25QCfE+egBW+WNwVzaUX/QAZd2aRiefQu2wwqOBmK3DpHp/6HCNCvmb+ji/JmVTtVbkM2cZhnzw9k2hs2316g3tPpjPhbET14r9/swNKV8keDFjVwmsvyelTKY0CgDj0JTy5IPftPZiosGcnpBFfhGTAd9AHMLwZyt0u2NefjVUOdinKUPR+HeDXu7AZtCvpdM3IKmefAvIyeEr9Wk3O2ukU/BQAtqux8uuUlt2lvVJnNU0q4uw8u7ZC/+yPDrn1l/7OyvySGJxMOI3ou9ifTkcFfocXqrWz102/NztkFaD7lzZ3xqbWI2drpmLZmCrCLeZdoHbX+kUuk/CIaupwNDMIMVq8rueqCxjZEPOPFFtxVlSS1AjVeVQQNTGjpY4K86eXt+Ljx35EPqADXQDnWZ0Cs4wn9b63S+1vSFTk00Xe6r0BhNxaw/OItcDqArK5A8zIP0+hrtXQtkYbX97fju032DtUT80/VrKvrKAQ6HZvAxy48lPG4/aHfqxPD+yQrkqbuVsfvCE3Xqphd++IV4Ij0wGsn8xYMVby481UWClz6nQWknTcKTx9Hy1+dvLZq39dO7gMbZNZwhyNX7upP8hFZQIpYtH3zsHcgsu/0KxkUyeWVqsC7WNJenvkGqzXMLD0RZj3ofzMVAGRiUN7TXhNpwhoZ2W85EowEPs8gwXYuGLYux6Iam7Ju38Rs/MY9pi8Jl4ZD4hOaj68H05jjfadXMgS0AUaQTxHLpcxGOIYnLLEIa/iUMTgh3Gf6IcjWU+8QjU3bYnJd5nCc8YG5tBBizYy8lDX4JYZJbWuM1sGF3ZMxTQGAxS/BFf9XHlC4a0xRxVt5y8dl0iMUXyMZYtAJ1vj7FElQ9BZMN3iGxm92VUvbgIcIiK9slb/jcVZfKxYdnncbKyGwAuB8IvmXKsVr79DFMvnZYZo2UZaT3/eKcK8XPI2LWZ6hiU8IcmRtuYG5AvsdNyHcvvOxRtBdjCQ7ahxqFyManhxpI3sct1CUgFLm5PK4Jvk3WoUAZy01X74aW0uocgCnaJP6ib+M83queHyVGzK3nO7MIjGJGZUhI2MqP6S7qnkgkxYw9kS/HUSqkz/AxzLzeyEgaan9o9GsTnWivCwHAUFnxrqX/TUWIxk0MYLbiGujg3G0S8pVpBJENfj0pVZktokGeHJHW7CzxlH2KJhUOPnNpF4Mcnwyh6xhYbH12n+WoFrdMBRDrKDQpJrf0gkRFBHxfEJwteWM8cOgJPsvpjLusTim1X7FZ2Z7NJfZaV+9FY+Ll7+Fh53J+qQI3vcHf+bVrh8kJHhZH9qedppqyJLo4oPmVIuM24QlEi99Hhzshjpe1mV+10C8B4906jFXvE/k9yjQ7jIBBbJypP7IV/bxhTeosb+iV9SvFcpHSv/uzr5+MFvNZOdRHeupUr6PmthQpUvogiBPp3ij6L5PkEElGb+nQSu2mUCGU3o/SAN5aHiyF12XZZ7+yxmA1ukXH9mMwyK6uQpKC1ncZGI34ueNC4dqKkoPQzCkdXAszI51TS5l1Ld6K0NtcwIVLRRnGbg1nSnvddQCD2HDgn4IdZx28XCw9h0KD5RWqe27pPnt9/A1jYW+kAEuvjFdjmdg2sFwcDi1xXAgXs1wU4ETgFHHPt/NUKWYV2cZFcENFtuNFE8Wm+7yHUEeyEP1NyCtt9+AqbubmjafAoq7VIULqAuZN4RbCM4byr2i0dhSr3EgYbQ4Ga3B5y0Rmqk39Z5RsVLJ2xAOeSSegp9pmPh1/rTuvN4WlgVlGqxHQOs6gX0z83v8LJfhE6xGBpxsojCDaSYSiwQ+v9utsq2RE25CWu2fLk4mqHWTjTKYLTGLSe3IxY9+F4UMyip/MJQYboRKqODvZEekwFtPLVxr3SvXJYx+YVoBBh6Cvkk9IzGBjr70B3uZ7n0L/9yec0zCoPDd1/6IFGxEnkJ8zADcwgQVv2AjVY7mmqzR5SO2bjgEtavLRsxe0MeATQn7E57uROSYzn8EqnuyFm5vn1c8EfIUxxqj0/SDFZPvfteVlAyXfgTLehmyDEvpZJ+s019NOAJLCzKgLw0s4TNzLSK7Bdjd06cjWcyZZAgbAb8iMHQP4yp6Gns4+JJOuC9N582jxDIVzR7VdnjYjfO9Qr6GTyJKbkU5VymSqJ9zwsQrboujR7qcZwm+6R0KdwS2d0kJ6TW4lRO5hBBoaIJlsCo/BjVGcrQ97gSr38q129FEMDJP0Qsj7pIotO+gxYew/NE4H1Gdd9KPmuHyXtt84o4AJ7ooNaqohjD/0LstX/fy3eRDPwya05hK4O21Ztx9V6FEsuXeFXdPk7mjagR/Z8dCchJTSRdO/dkZMw25/B8vNSEzP1NtQYhz0cHjMphhzu0kxH3qEtDXeYcS7DUgfXW2IRrzsT82x4GTBLO32ni1EIodfAhSYJugbfg+DhkTAYDXwjz1AXYwhAIR7Ckq63uf4Nynzbv7G3pRfDZWBL+Ab3E9QypiFjCJEBHgyCTJnjVPc+oawerS0n3xiwpHQBbOlSIm8poMocDliFzJYVv0NvyXP8USruvirJ8k2peaMIEOEWh8VbNDoZR9GmmfS8NnQIQ9OQw2dpurQcmNw+MWfthMFOu1SbH9H73i7UjFNYCxJoixekkbz8QNrKkfVW6G5xhZzvPIxWDrl8bECG7hRpOqlSK8z+I8h2dahcnpK/cq/hFN6gyq+N8np2Q3ERZ6qxmAs9VAFn6sMZOQkZX7Ao+Ei+PeA0pXj9XcpPk9r1LEp5Hjf9EtW+l2VGoe10d5oljWVKZsBmafVo8oCpIOhY9Hw1d03wtpMn21KWxyxpgLhs2g7U6IVjQIuzG/FSyNC8bwiriXcstsTrPB/JpKd+NkV7//UxFnMpommp3lsLb8bzvXi20zCoHdP+kmNGOEulv4SbquYS9TrbKfHvUZte39mwnoCLw1wEaOYFxQbW5QeXOAYPK1Uae53hnU4Ig5QTc4dhD3knSoNK0IR/t7XrAWRbAREk4hekICDe/1aDPo5wiE5OZlLWUVj7r//QxCwvxcfphC9O+rbcTriV7PefY52DMMKIonK1yc528WKGE5kJl/Wt8b3xXKXkzyisVdlg5Z4vY2IH8cRchnF8UxyqEmMSelSJKbE51fFYtAwj8F636z+cMs9g1B0EhL4rS4GAc8+WKNHApsPZl4QwfHJ7SopAM5ETtoFXpJG/bW04nbFsQY+m+41fP2QMJ5wREm0e+STACXanE2MdKZtQKpMJ5OF+o7kXrxVwxKPxJpbU7e9zM1TUGmPMyEMg+CTAj+fWYXQLiH8A6fACgbx3XW0zyL4FyJoITeKk8hsZS37Ox+jT+3tCfg8nAXgoLx/JmDxclIsv7z8DYSiLcb2CedEE83Mdxrya7idOfNn/GKKuify9aktGomzmVhrzEqYqNtOyBHNC0kG1IG5mdzKcO4/69v9VfncoRcIFUSptk4Ge3wlXo7qc3r1HCN7QPR3J6ey44XkAvZaHW4Re1/EfyVf5YBREMhlcQZO09zUH21WbxutF3+6lLfNXLclblcykbGUCKtd7o6qCMfyKekHW5sZjJVOrTh0TLzX6A3/EHLUABGgXynHovSGWyrHyHpeebO0Hsa8fJ8iGQWQLRDHISYaaqhTi8FZJV0d5fRK19tTfEIZ+vWbAaeNM7FwvJo+uPSYVwjnl1es1tCk6JPZBpxblhkzkbafllVSXnU/yuGw+FnCQlQya6TBuyqNNIJvvoQ3NncKvtIPPgKGD5vh13ZS3tgLiQn0EjIJCIwx9yzpFS7150/iqjcUoS2q2EOk/HHMgkKPOXDVFYzQUXth0y48RYU2QIiQjQKtochffhkrqE8hhbi06DFGVlbQ+pxwL7eL4jE3xvFJEX5sqKYsubgyWqMO+/5HuWhqFhDBtMehbucgqc650GUH+WkiBvnQ3KgPKC7eURWFOciuorGE1IxW/BhIBqKiaq4i2s6hfh8DZ4q/Dx6l1TAilDpsXjr7rsp4XEPAbIXYS6bFKzX6Hb4X2PvBuMUVBBGgt/m+mbRpTSYuAB6SFRKlk+Ldsk/5x3WiTPhPvqNIgIiivRAUx9O28tMzkq8cb+xDecYcIvdaW6bXa0lWAwxhtKbusrtrbPp+gvjrTBxW7V4E8l3xAfoxZW1YzZyorRCl0reGgPZoMdyxKVRB4doKUpRbPj5KjLU1Dk1/R/UMTjO9ehXNSOZKvKNacJfBP3nBzJpg1wWbOZx1x8n8C4ArA6GJPjQxZFXtl7jT9yASOf4onhibcsxQudjWr2DWkUQZeAfzc/cfrcvcdvTBXh9msyB1SJn+Do6xKEmikksc6cjHAonM6Af+6kYqP/kdm8qlqR0A+pwC+/NsBQiWFESIqv2yM5xAVX2apA+4tS59RW6igQyVWkZrFZbqTvxun/NFniW93kdqQKjASLfSC52oadHq59S1oU//spBHMnjxZ5hgZPmh4UxUA1bK/7XCZidJQiK50s43UmTqYY8tSf4lbwLApv5O33jGW3JxUXe4oNTYGvKzkMTNLc3hvsUHgrbwjUoOS+Dadqf8fP59+5uAMjDSWQaIAXWX+NQ796vBmrRUr18/9k2Hk5JXP0ZpuVZMhVw4E92d1wC5X3MCnzCvW/GEVHDivZyYFZ/XM0fAAcJnhH691EjXbiFuQyaSO6mrRxoa+HVXURBCTG9GA6/PhY07iAHiTxJrq4ADFCSCcIpYGl0mDOpJmB3FaiItJYHs8Y/0gfRXwM//nHB2ek7yFJg7m/IXDX5+CP+JpepPzimO8MrbEGBi09DlXcyCifAM7Gbbw1NvVtS+fBbjpXVbPm1BpwCw5W69obCAyGM38o86/wJEJMBoVsLHUEzDDSbkSimWc2IgD62T6zD5EA/KKCETa7bkqhHla5MwKK7MAHmviBLqPwnnqsEcYnwa3go66beByBOe3nsl+tUIu42io3WdigrbwjxIGlF3yUN6Ti+2077L/xuoj5R4q584NEEORugu/qtbsQqC+pZcD3oghKHIPhbN21jD4AFOUdeeG+ZgtqPg/xq61rb8yDQPGsdDUhsP/LdCuaBcoOhJBfFJcEMRKd3dyUprCqFc3iq3YpBw1OvL1lpH+z/74onYdpFCV3flmElD5mhkPR1ghnEGrTLICKNd7foEhALJ4xE7Kl7u4bMsZbP1Mwe5v4hlrio9ha0YRRqthVoZuIgaxtI0IO4VXtiLylzjQKDfHRFFw8UvtB+vobuLuY93hp/8saM6IslRETmGe0k+j66PXgZ9Nc5PZPHdzjmQo98IOXL63ozMQSZK0HeSgzdmtLuDclR1MYubFDKJ/Z678goL5WE2QE4rYAo+lKcMfaY+RU0LvCpJqCEHbKJMivqLB2TgYgH+t7WoJMpMyToVgCzef/HIk5KCSi7j1sAvMMFFnZx17RgNPCbw1/g11MH6TPr+YkLyZflYxPGdZzxCEdpAySmzoqq1/ebgc/uJ1l4nRI812aI3vCg+NqhH3gHKvuIp754II0X5+9/yq1dQW/7a8aoGr7Pfnknb6IRK7pchP0egKMIK9GCHQ1aBMhzTKFOOvfnr2DRUDuR9u7nV2vxtxgELC6/hxT1RyxiRThflska+BezN4iduzx+v9VKlttZaKnwV67rOlECGhYKjwmYqB5Q8R9aelmsCGwKUs1YRxDjDS1xQDohbJXTsiXd4FpyUBjjScouk33HS3O2EWB1P01tdvnHgK2k3O3q2Q8zSUkQfCHKAT/u8jVshzCJmwvejK01ztfTTU19INREavaYP8O65vEEVTY0BcnDS2Q0LWQw4/4iNf/tzxOYZEsb06uud9SfTkj3srdVgBvUGv/8h60O+ai/pAE1UHD/CJ5m02PGqJT9pgjPT6yuGe6CSFqTvF3RQg41GzPPLY1M09NdTujP4Rr9pzzYL0HCi+K61CuytK/dsujaGXaftHIQVWLml7ZBVMkpAY+2iLXRNjkwqKwDSetSSWBDZhaUZSiX2Vaa2c5O8AuDXnZ1qxurZSK39aWNyspK2a9+nBHTfrLt9697APw+9GLHEyE5lybRKOGgvl+sqy0hwuVPEn1HgWsw/5SYBncm63kiAJIPZWYQOM7towCIc4rktVJiJrdW7oUU3W72EtlgoyRbarDuiAYKiqNfrT/5kNWAKHgeicovc4MI92BrqW2rljgkwROt6oFpPJzOUdSDZ/5apv9a9lRCj2iJOmLsL3QrHPZQoFy6d+bftjrnv6H15TjSfTscgjCM8yDzvIKknwgXfnDRY7eKdfodEViz1nEzcS8p9g2//m83lHaVx+dR96sDjmZdifHF3gbi7hHMIWON2nVkRcBbwBz+nQ7weWEIsy9qMwu4y9wvHOuv643ceyDEuqHQpF4jrAakg2LkOOyUnMja5tU4b+D504voi7DysjcDru3RlVNU8Ldvj8WCaVe+iDcyb9x8dnS/HUkvSepyUg3zGQk0tt4tZirWwVXBVXGYgWxUOzfQ7LcrUkA/aeM3yP3r/cZ/ubBBZojeL8lAeSH8cPhuCraQx/rHSbBzjQkzq8l7wye4L25oag+a1hBKgx2Xuu5ISSwnkNFTiSD44RbKExRoG5VibWv469x/F2G+0Joj2JGfHqhtkQ0ORMmpGrK6pJdbmDFwH3HkOExLZ+/9j6W83c/BDHEUClBhEacUy/P7QSWwOoP5z4KF/ZyGQre0Jgu5S96Nh+hVZtOfs7DVZ4CSP0VVQwfif1YVjt+3AWjs89SgbqRg+mIet44IHt882NwIoYADas0iiuSSQvRhlea5levAzN9jsKk86U6EbuGT/uWAkCd8bzpO1LrkDXMzjNQf1KlKrqLe32hqYoR/6Thg72EiEoOpOzXN/2YwX3tKMXFPoU4pNBGgB+QRftwZjCkv7oUBFXUWWsWIAjOpNwcGXnkiU9mDH03xvWblFEo26Y9JCSWeYMj/euFCpWH+5oZAuDCiIsMPZGs+doXp9mpCIMSk0VloGhMoZyhVe5gOosXIO+GHz3++VSjVN8GxLxI03eRmskCRZayFsCnlZrYUeP99vGFRBWtv1pdSVCx1YTmI0rVFZEX817teolGtoBTiKaBTqanCxnD3Fdj9uYqWds1U0RRsFG7uy3ABcQVAKfvJABidPPKHJIoUIlX+DarUgedwFn5DVKvaQbel2+eusAQeTUKM+YAonxtyBA9PQrIU0ckUxrVCIriLHbErRJ1SJQsskqDaSxfXRDW5rMGWNCIOWFDB+jGqoDIgJPbB3M0p4UTaGWT6smLkzDLOhG7mJ+sJwJwye4RTOvx7pZxc4/OZh1t9VHJQ3OtYWahsKmJkc88z0o/Pb78N6k+kfXFbjyqwbGvrnc7w19AWqAn4RvkpRERD/5XWKB6axs0+Zu5bk1V5t/lb3xZky7Nd4qAtT3tXv0yy6XOo0xpsnwbhgTVwEv9/dutLgZr8QTmoIgieMMfprkPPj+yx5FOhDF+zQjd+cTgE0l8FqTYbA2KIr6bfKwrY8BaAp6sH22HYt68i7ACdcvab+Rd/xnpGPzgGhSjST6pcIyR+k+2/Bqhr+LfJdvq825yvPBRxmePhgY6zXoFN+iy2ifeJ6IPygZxnh6PFhXGE4GslQN+mqUDa3DIkw/chVI1Owzpu41s0rDJB7ZqT/xsp6T/ByMsZxdjIIsBJ7bheMY4PnVY6a1eAheflDBlH1n7qOv+VhSZsj+r5j4p+Dsv25hxNape2s9771dLU68SzNIProut+9BHRqpcjNFpD0TfEpbkevwSpnmMGanST/CtIlfKXu8omyjocUzuXqFDl2nRh3DXaBtimji3+HLQX4HfxrMLgkQ8GDGJ92pQSlvcpidYt4yWVEbDwoARkTEilVKVS3k/8Q7zfOOgIPfQPU7vqVlYAZ0EUiOKhuRJRTTtREsb3QSNyjatQ7RZ8Hq8dbNGv24A5HJwnZMX58KgOX0+Y75oxVW+4uR3MFLlUSIyp4lakQHIG1gVTgxNPSckABua+CRE80AD+IwsvPVE7kjmWvAYzZViR6boZK2SecpOp98OO8vJn55v6pCxSk7UaX+QNsXnVLiT1i6Hp+FjS3K5QFtdUkAYBTIOSBsfFGp9WcbI/NYrojWtKOO2/AsvXeMfu+PSgWq3L5RE7oIE8D+wSJ38Uq3VZjLAXsCrA0obrI7DHw3a+fUd2eouygaz+6zxndoGZi5ZJedypycJaP/La+BcJQW4jh7K5JkhIRs4vE9q84gc/cygpDoA0hHNbu3m23NhGqkBuvz2Oxl7DrH6nyx9XmyiTNUXeYBTg0PJCfuqS9guXCn8VtNxEZAhwZfQHWNWGWmiw6Hso3n54lKiRf9Sp1CYEwRwnPuzPGgOUYOJuNMO6g55KoLZ8wqCcU5uDiPqSDuHldiKkqGaifm6mC1yp0qVF//9vGL3Y3Pf9zN6HcPjvnFmUZEVwf0BTlXBqFBns8GfM2lPFQ0FoB7+I0OeurwRbxnN2qIRi+uFeo9ISNB0Ofl0xZ108rmhK69ju5vbHMRrmnwdoQ//Cxs10xq+DSKEdvagU7FnK0RHZ+rDJF6k87FXY78yAhvo+Yxbe2pXBybvjJpJtMevcMTEep9ASJP43BA70zyU3KRBuEBlaqkly2pi2oKsq8VvX4I3SClEaCjbT/eG66TcNZFnM3oyorIZ84klq24SkLOZExpKzhq2d9/zYwVvlWpfeVKP8+N/ioYu06v2Wa0WjvV0+3jRooaCvFoww+LTrTaoH4jjlNJ5KkWFj9lgVfccJjSQC5H80hAei865JrdkYXs6AGqr+xHI49gwNpifWpzznflMwBPAgATRt43Jey1GVjJ8fJ8rHJGJ/+kelPqyFSUg+6ni/5JxMi0ZYujuhVQ9OVnnQRBl6UIrYnlMPFp+FrscTjV/tMDQ6oT4JMIsnjhY3IhpxfaYba1z2upteCNkQnrkYRLO9p54HbZqiFd2sWW65FUogxOg1+3wdnq8pdfRRWKaRCZDxeg4R8gD8sUUKnWBivq3LQ+PAHzat59bpTtUSw2lBkzfqR6fITnkWPHUdXi4evoPWKcMHuYg9Fo93owQpxGsCow7dCQ7oBm8k4Yrcl2KMc3YG3/zvZZkB/95uN56KnV01ogML3YBE54UtnHkWL6lJRgrnrAQhUiWokEOWVioTv7hOpHK17SO+5M7I517eJzJVl4WagEPuwZnFZQUEo57fRGKsxDuFjGH6UjqVVr/mkgtpRdGBAVgmVzd5vnNvmH6BvpuZ0cINjHuSN90hc9Xtcf9IywkI34+T9UiROdeMl7+jOWQ4C8Rk1imnxH4IQQcxkEiZZuwQZLo0EtGjmqeLQBiiZtz4U2AdIdXFGPBrNOacpmj7+fuGK8OwXY8IEbkZVQvTyklGWQjApUi3H5q944hdKh3BHm9y6XpjTIZQhPHFLwtnPPlTuhfMY37aVl1jRGPu37TLpvjIs5W+7VgGQ9elvkb/llVQ0wrcxSXEJ2ckfwWmPQh4QbGLTTc73Q1LzT0/zWtBabr7rqx9pkcsWsrF01gNKqlYSX50gR2qn6JdQmWVEFaVNvRqhmPDXwGUSmvsCLo1lEFgC3LnoEd4W4wWkf3D5KGgBJS/xcOyaENLnmIWQ7RT3yYdzUV4l1zTcw0isH1pMoR6G3XlfrTtQRFsNxpW/UjJmIBS66S7e67dmfIJCrC79FJ7sG1UafIGj2iYDd+FB5sYESlzuZH3WGL0PMsL+fjSLYfzVW40c0JvKEVDGhzlKENsDp8BmQpeDU/K4nLWi4xTPUsL1/LSWaQUcBwOu7oqweGF0K8Ue3NcWYnocTZhpuauVS/sG2nSBE85foJGB/p+uOpXBJ5eyRsZXEcZboHa6jw3XfrObLH9458OUOkqmIPVwDY7UU+YGsnoPcmxhULQ42RzNdBjYdNdiIStGPQM62EVfnfRlh3q1ghSGJrZb2NxuUAKNAkHRJNNml4khaSkK6gruiMNe31QtRKMD+bO48SI2hftuoWLEfcqYf41Z2Sur+2U4DJhetExD9/p7kD+7XGcUYOIsFJ6steJpv8yBQXADX0UGaCLjQ3ws+wYTvHOEFD8Ci6z7UvSeWNq5wjC+yjcKyDEw/+/+yfLJQFF6gGPC9avrHGonzl/plvQtAtiN+FPPuKDKLL8N7j65CqmwijNT0ufTB6BivCAUWBPN9UAtMq1EGjItDavM9a/gIxnR9X5Nr+5N6j1Xt20hLDb/5IMaEKHYMUTUcNOyRloJE38NiCwSeSIK5B4jTKaJNGnc7Dfxbn7YEtLy6tjRBgbn3K1feVBejcgifnJRzudkt8uPI+l5tz1MueslykJqnUtoOjmobqTbzEp/4C8wG8PlIpPbhLH+/M+p3bVYqyXWxgeEo30fscdEuiHMv331+1V6ZZeMB6pCVbT1Bs0YNcW2OxR3sukavo2fCoM1yvRVsjmE5NiHKSOfbyR2BWbdJMS61KLXciGjps9pWxxwjY4Ge0arvThg9QuR0ucOpi9Y48mkbg81f624WzdCPMNPXqeYNCph0ekunl38Lq9CFaMXEnWVLoNXO+ggAdm4y457scNNC1gJRpsvsPMc9zl3V1AEHfNbRJBZKArl9qvoje0OXxlmT1NMfE+jo7rhWsuYet4vPh2v+iPM1EzV8UGKj+B2SK9sDjk1g0IMcQPPaI3WcRTj8j1Pjq+QsSeNDfq3nxeiIrlJnYZdigyU8o9uLgl1qKd1ZLk+NQnNGgyhPfulaoBpVZF2E7eQcwFZK9VeQIwzi9xNc45yVD+93FukoYleNdQJhFQo3KsIQZBfvLS2ktgBE/PMNsCps3BaAR6/r+xeY6j4eZlnFbpEzxtIdYu2Lg2AfQRIIIwma/EHoIgDy+sTgLMYKdjmO6/mjBAphjFz7NmwwHt/pn2YV+jJXQMcRDEPHEynqRj8WBZ4mX2GOQK+v1KIjLfnZBcrNNZLP6qkut9/S8H4XMp8fuJisSkuet464KmN02EDbZYTrgbNpqUUy8JqJmY3bCyHXDUnD6IoC+omJeWkASygGCiE4b2+fH6mslT2sz5nK7GdZF1gPOgDjbjfia69Mcy3XP8dfOnFnk3sVKwwfT4AeClpJVLmuH4MvOgSTZ2kC4mtnptYZzH+D4CfVLZMW0vMNyDCJUP0MkC+aKmJ8Eqpj8ONdMNfguMid5R10lMn0WZYPHD/fGrMlLs8CwSZRqcBg5pMv33NYg4WA1YKEiKCn2rX68zT0ym98/hLU++Z+sCqiOVVXExe/cYT8Z9ORCXWqC7+iK8LegQxw28yqc7D5y6cVx6UNTC47dDJC9Pxanj7GZql/BbHVoWD54xPIRWpfC9iqxgABzLjqgaTpSap6l5kiLGzZMI9AMqclVi8aN314vw52vBcPfMCh36itnBo4T2gmwKJktvVUvqrjsDKP8ZIJLp90TALOJRUUnnWnU5HaGaJSjpqV5rWM+U8GDP1+Y0WV2ta2PT0CP47eZNy+9HHIq3auNYxYhZ783d4rEFPfRsVPoOh+cQPlW6RXTSeJYIAhpiRirAYlDoXL1l/xvi/FVTpMQQ8b34MvVKhSajIvPC8WS/n4yT9AB+kY29kFiEJnoklmYIWH9COuN/l4kdzZVP/sTzFnzrKqye71YVbf1gUbqSFXqj7sBFmL7r0SNie2Ix6Adn3DFpn6p1P8tix/Pv3RIiJu7KLislUrQyTqtOBvAkCMDZmQThA0fMmkk9vo9vjuIAvahqyZSOaPieBGYIkCcsGaw4qk8BDliAeImkUO5JMInFgwnyBsxQDdkq4yA/9n6Alx9rAimT1b8xbxpEx7ATn0OeKsP5PZxaURsUpB1PD/CrJ+VErezAY+5o8h1pZGd7UiMh3OuOQZkZUU+AEhuMJoX75ysnXnCg7BqUCM9okoln6Fc4JCX4KVXqT3D7ExhUdQY0WnNPeuJbX0ilVUZh5hPUPwgW1sWzx1QH+tDju3xQvQutAASY3NMMMeWonixZ1BRooqN65yZG3azqgdEKEusrVIHL4ts2S3Tvrf2MecT62pDzfz9+rWEMIBVBHCMn6Gqs0yFVJuR4oEBATLYC6z70MgV2nbdt4CL++GOyckoMjm049MUGPgW48L9trhgGYrCcd+XbYQYWMYaBOOQW9+yzUKKSbePBFPf5rbCw08RV7VkcteqlPkpbhNq7s7/hWTIRFtYLCS8YLSLY8kViKdLCh9LgPLFHKs6c9KiOPZAHAJBLIUkLbM1uZcZLO7nDkErl9AvR0h/6AWdpCvYytd1MoFncnCV2ONTICECJrolQwlDqNcj71Ahyf21Urx94yssH658us6oQCuZksrM7bPuftOhVPXFKI5+PsBPfnU+zkwHVOmzs2zT7WeqgHVEN4wf4S4YmQix/T9kV8QhuV6Dm3VsswolIYyRTNKzm2cIrrieEIkXJ8grYuklBgu1+UI5ewOU/TRFw8uzrmotThqR1J/qM9en9758JaIVIF9aU+Bx9OTE3wZYHWsHRUG5gyVXU7K69Pdj5CTq09Q+2YnqWTr2mbzYQWN98jmOG8p6J+4KgJEUF8LGlbcJm6atxBqGPzW2Vz6DO7BViJ2fOuVN+CamESJmyg4z+hYT5zSRckt3NsE4/Qda1YZ9v3V+/RLTpdM34m3ANa7DWSZbRFsiGyvBbotn+22t307rYj5v78ZFq2OECmCBVWI0u8PqXp965YmWHifBTh7vqB0a6BKLscZHxGVXhox4LwD3TlPUDQ1gm8Knmv/9wDjuZL7wbLmuf0wfnaKUMiu8t/HWkD0ctXh6zNTs8DbtJe6uyRfn71cno9xrsC96ryD2Gl1A+L5V89WNuOl+QVq8iddMI19qBspxLnS4d3e97Ar2XWgtmMK6J3mDZ3V44lXJogwp0a1xtb7psr/xzMv5U49dzAuJthScjaUrdo3ApRij0Hq1Bi01ohxew3xac7jqC2PIUClhL4f/fXALM2tBPN+wrZMutipzvLFmT0RecuMmpLaZUWzNGu3h1RbxYjDB5DjiGwYIFV8rP3GOm7s+bYBW5j/W3q6fto3W8/pXcm1AG+8MCMvb129oKbbbLpj2iQSSLjaOxKTFSh0+98hq7K7BSjzoUeyEc+Y22VvXN+IrYEQAlB++O85wIQXDm30Jcnj00MpLLH7kjC19Wqj5shU/e6eqUr+h80A4PWPkdXkWlUK7NIy4Jdl01BGxV2C17hGsRye17lbqcOyQ1liZC721WVLK8EyDYTdScQytbnW0Ur59XXBFygT3Ftll/+zjDJ4mLEL6N5bpNvBu9SrEMBSCRz+FXV9z+5BYXPQVYeUN8h4assKyRL5cjsOYSOHeRyp+fGBG0A/yImGe7Ws6x2d6oip7JGR3KXHqHzgcN2K4UrDScbkELBUsoA4bimoFfk3Da7UkgzkLAQCq6FUa4b5kum/fwkocLF2ERtCe76OxHYcvuHsuOCxl7dP7kRenATY06epsvA1xL30nsEAeyVnQllms5V0RlXRYGxogTRTXgRWLSnBxNax749tv9M89ZtZIaW7LCUsNWBhxjEX1OIvfnF9H4b/dyl+++K+h0dCtFqXijXQ2L8VuTUFMyZ8j/6XWb5WN7MRfoDjGgG4vO0k2NHbxISydpfm1YUujKa7oIHGNOqc5g8SkM/bXuECT/P7+JjIodVxl8YU7pIbZDmoHK6hnZqxRRCjVB1IJh3ivffkipSDZ/Q1h8R1bmVbN1swV2vOXvp1P1gjNz1H9NKOuBlCQzCqdlmTKM3v9P11CPS/dPq7I+op8mDTqAUUCAB8J1Pi9kQYBh9/OODmIOm0FWVL5FNsoTDBHl5R1/sFRtmbkh2H1HZjHb7X3rx4LFZ6+y4x7f1O9dP1Io8eoO/xwchFjLRsj553EuTxRuzBC6JVXII7e8ivLa7jEo1RTvMka7/TJxSkBIYJzISTqfMJs2Dfx+I6zsobYMuTz//4Dkq3EWNDufUMPThC13LbvJYBnyIfC8GCXBJD/jigP+vp1PJpx47ucjG85bpO0RMTeOimY/FHhKQTpiCjPqNXlGvI5RixWtbOjJ6Ftbb9nf/f+nkY5QYyzqYRIKEzu/hAiDkEs5Vt+MxSyh8EnI/bmiBTjysHFtyMKSlT6mUMSlRo7cbX0AouHitLRbh2eX/+yOGfnRJ4Kb8lD7mpIrShljCeWw70W+8G9ZoA2bX8xI+ivCCvcfsfP98AV1KbCZAXwi01ihl/U8ysMLoAPcQwnFg8LyQwtSFHwoH3JECgnPP4KCr/ftL1+gk4U4nDxBJHeB76yDmt09VNcjFnBWDpeXItGnbJgY8n68cKm2aKmLYxkWDGn6KiKhaHPvR5OPQWRTLXJ6PDsswoLo9bl8E2tzMS9LDwFuuCY1kvGEPszdmsepfdtYk7kOgeMx2vABVdK2wXEw8kFaB2zWx8V1jC0PzRe1GdFe1HKpsbk7zadzewmhHs5+NAiKulDLF+UUhp9klXP7eLmAf8IfhJma2uxmmIuGmO1RerYHnr9urew7t/PnXftK1ZvWysVONdAe8UXvrvTqRlS5f5FzFxAUKe9W3yYaVpxrkka4QkLpyMtygA7vHWuTSCi3zojSAVR2PwW1ofsof2Dj7DsXMQdTZsY2lbNn27t3lG59+OIWlyfwYlZMB7zfICIALcQQgt3N6qH+rawNMluRfkwqPAIeFe9q1ryyq4btGpw/LppQRpLJOKZe3vcF5X5wGSngRDLV7J3SXmc6nJARUhD9sYZNLvA3fXWXTlosVIcA+ETHA9zjQnKaiZoQ6JQp0Bzn+YyXt9iIO+jiLz+Lyr0eK65B4iN2cGwOP/e57/7p6sE0Vdnt0nIETr6NOVK1C3vQvCPECjtSkKlgFfrtIZn5DB2lTNnaMzLrnnhpv24ASz0PKEWbR106vFyG7SRNKN4I+O+b5XTYX41RCsAXqgZFl8j9pL1MixdeChQ2ZRZT7m4qOq9Y1nvHrmrUO9CUpZXwUatN5jEXM+RMUZG/ryM1hpVXSs3MqIxioocnBbtMxlTfm3j5Ke/ktWvSU8bSjEQlLnf4MyK92qr+4pzTpG8sJSpZ7T60jyFQl0O59csh8LRg2+yW3v7jy1ozUsD9RdG8fZ+RRIfpXApw5/wwMIOKBzFJpbNFrhTCXLaCIzslHyjNUuTcZxM+RE5gBal3qCFQtI2S9KPL2dp4utOb7b4uUA6/H9K2VB2Q779tj0UhCtXuIBQFtL2FV2VPVwSbu7HzK+95lr+A8koHQ10TcfRnSUzEoJ/3YsoYV9OIiEuHyoGtifl68Dn6q1Y3d/VpSSe8gOQXPKhpU/xomw4V5p7EXMHDEQMd8DKPISQHY1sl49Rbf+dPMgnhGSzf6oQq4SCkkUJXB4Jw13yw78oqfKBdeWw5Lafc5zsfGzFqw+PPJ/Dp9p2GmF2mpeGpTEH9SJbHTqOXOr7NrR47v+y7zFrWQBNYG3vZ6godPaO12feAv04SjiVh3fZNaiRBR6u1iGedotOMhtUNFlp4XbCG50cjNQEgJHG80mtMQ0o3fBFqf8Kjpn6rNgHDs269ZNJia02kdMvvJE0W3v5LwS50ksTbRP6ReyrHHAUiCgkUFlxBSS5D7fVW9rQoQ2XD/gapfcoU33vap4LAHldYA93cqnmh9/o+U8+sP3Rt2ZIPDnmCR7io4Za1T0MW9TlajVmI7WgKddl1Ftzcyvl9P0sxLm5zpEbNamF59UHx2VOXyfB27oGgUvS95Eur/NasXn0bXcBunsWdKNCkvW3Pk2JB2Z513NAiq3u9bS3ba6H9O8iJzXVrHKfswjEjc/QUnnLGbaVG15f3iD2Y/kIeu1YLlRmfSEPK9luf5mM+RDSxYQpTQS182Ol26M8g0brPgiFc8PRmAb/34aHt45sjLSQxsDlrAgeohojjbYgP6rW19oWAKOa3z+7Va4CIOWOs/O/CyPu3vSB8yPUyGlfUmeJpyIHGyucX3Mla6lKQYK2G7ENYkrsiusnW/6R2pH4myt3h+p5ENamTAl4E1bTJCukKCcKA0PWpD4GtVuttkt+eAHdMUYDVxzy6Qsre3c8OnXtDFB7I0tc96Cf+hrsnrIaV1xyppAQSyWIksuoqrzhWFOcHs9FSMleo/BPAZ/P6rR3+8TFvn62P79ZkJUdSXD2VpzunFNQLhUH5NnILbfxLOfX7CebazoJXn+jChFVryh7rb5NblWfVtlCTAvjbT4f1+fg9tM1bACw5zcz9WebVv69aQSMCeWZFZs+kXSVtz6DD+p2FR8hP1iz7tWgnZlFe0jR/Bb6Bhva4mipWbobGjVzE4Zg0bnUEsR0qvk51RGiY6tStx/3lbt6z5qgXlintg+r5+K6BzKSWGCXxclJ/neBudP+1gzMMkX5KFmYRBqnG9pOFS4Wl+swpxpH8RHt2gqE4OkqGVB7iSRoKUqZ1ucVq81kG0BN+MpWXgGgxvntPU7Pv3SBU2gteMO8KNbQp0H7Z6kNvVcsYe1YvD0ysqvS/lz47Pz7eQGLF5FxkrkcgL6OV+9IKPXSJxp3xiuZqpRCjr8H5pxBrSWLCVCDXl1xdntabuZ2i9mhrAtFHZz7J+hJoLFwMerNfzND0SpuJ7g9g6T2i07XzDmkq+Qu9ElOHW4znsV+3PF/Ci8d8LhZQuwPfte+PsajWidiY7IzNu2WGsc4ev0pna6oCSZUjrLk7yeeGacZdksbQZUy1mqo6yrUeTYGD7y3zdghy7mfFGNSYUvUTE9n6BEiPtlMRKNPd4B/3tjf1mRpX8f+8Kr1Ff2adeSMcdrFzdaBOPKdvHDqSrSYbeuf3PTRjmAVzoay3WoQQk5rFbvK6Vj2XkbeBv1YWeHGzv+roPizXJysamI0AcyC82sRRq6IXieo5f6hzTb0v+utisY4p9sYT8NPoGDl9yJHe1NxLSXelVWVQhfF58x4vt+Yop+43dS3Zp0yI8VTEO3trALCAvocXizHMU+enSeKbeDtVZFL/r69O/khSWL/v19w0FshjuX8PNjhgaeN6nehWy88aLKQti11jxQuPxlST8DPRhnGHd00JfjeDhpnipE1cKV6DOXaK8fWoBPX0tOAAAT2BvARaATUw/OBtmYyxOHS+aepZRqvk/Gx4Q2rWAULYa4AKQU1fXZUg2GV9J+XLD660tYP2NoxBGYQgwkQROLMwEJjF4TuB5LiAFWAkqDZrrNp3zxd3vnkMV3nhXVdJ1zqdWy3ISEYNQ7aJKa3RK2pmK0iZHvLWfuosT75DYb5GgXyR0OBQmOhTX65fMFFau1WOLr6QSKiYjdkrsGQp+ex6dFV3K92sjh8V4dtNjWoK/Dbbu6T7j+F1zzvEDL0flzPskRungh97uNg/p9deZwvg4rnghRS4uZ7syFkU+s4OFyGRxG8T7OhPMSHKe3GN7FPwPeeofZXZBiSeM/p0JCbldzKnMORZbdghqoKDEjcQAjyJFoEyf7SFRNh/gDwv/wBezmbjj8Gw3U82/RZvmbrKHXBFD99rL0ao9n/Wh/dKm9koOC4jxH5YrfqLYEhUtuN+wKOiZJdAT7GkNv9Rfy3N4wP7U+cQOxRhmGUWgMOoQMUNQZ0w+empFwKW/IXsg6KDRfxxd8pBKURFtAeBlFM1O6SfNfR5Ho3hOJYH6VzQO5PUCfv14t8vxtIFTtZW+m/uMH4Ohn7/+UyJfLqD79wcnE0Izzs6cmbPo3rLsKBunQrm4mOcWVQPNghMyn2KJbXh5vUDZCzj8beRrJ/37jFhYJsoKlcSoZ+HHuaQOdEWQydrPBcqQjNRdyUUnQCNegnKOjBOpXxS5fdPbWmfr0WuPb1CBZy47d4fcDYsxXK5xG8ciAwJymHpWYOHNxZ+am66sbWsqlQls5RCVulQL1KkKpee4AvLxKX52JbdgTr8NlGn0nlttHMJ5ORXAV+u3ETteOvxk30fPcp4IK1tt9T0/q6Qd6RVPgwQHMFYsRcN1cEnccl7mlpwu7nJGgn7jCKfcdwmhJ9KcTQ90SqBUWXRXn+HgqRCkDGAvpMAhTLa4xYCMJV2aZMNoGyRQDSKzI7adv3W+M5I5dAIqT8fpja4eh/xBCcIaXkBqQ1VvUzzwPDEJU2pbkvp5ggdJ1RGxsqnLbpOorLa7Gog52/Xyo/gMJP+fn/Lo2qrvAIuHbwdbHeusP11TzxzDs6/suGC1wLCbdSMFpUnMwhqoKZQHxVsXQ3CrFOmzclRoX8dQ821SWwfrripkQxvtpmbU1DnKqvUK+zHkvh1jSBHG0TcxkPl6PIiqmDRtJmQ0IlqhCGABRmg9Pp3dIdtEfzFxwEH6YmvKGIsKu52wjPSl5m8qYktLxNNhcqEVo25EfMwyf7780xhstAH6WnYzX9iUsjoBhij7ht+h49wjdT6j/VV0JOg7Q9S/zzTf3yysB/GkCzDul1vQ0AfxEQ4nIQvVBAAA2QBo58ZXUGl5pWIGMdkFD5DkLqkkxUSxRTg+R09KHo8isK/idTTMOLXwY7XVYl72qauvq0+n7SBWlq3/0/RyQVpLAAI7CER8DtZK7tgz4HVFfBGtKhLh77cg1cWhLp+51xa8hJxughxUDjk7ou81dDPs79mWSjgoGnYd2eB/rrImvlOpW3zdoahi+zOzaqTfMZWeHn9vvi0nY69zJI3i60//FGxV+EOCx5dmHJ3QQT0L0JgQuvldlP1tPWBa92Yc694Kv/xWApS6VsZ5Fjdojs/By2w2ni6dRhSOpf0SrMHrKsGX885sHBp6vc2/DoKze02rI1hBTnRr3Vf8dPbZbAaqk2buwMfN5M6G5g0JeW//G4q3CQwtCNH0RLuhUPZszmGPgVZjuq2+66rp6+/f3r+TIkzdwa20xw2kEvujdNeg8uL0jJIyy8qu28o+sFHNw/msE7gdZFRj3w0gW6wFPzuwvUyv0Tyo+4MSVbx0W61iaO2f1WWJKCxOcqVBeNhpQrfSI2EZrex1qkROMnW1ONwpf4/aB/nIs19fYxlqxISDwDCP0G4/9mWErz+TteoL769JFhFP76xWVLKbvowNe26NybWu9JIcr0ZhPbDIRYcqiULUOdgrHnv5fz81vM2UvKpF36Y1gJRSJFbFpZJoHZo24kXMG1GWj4zLD/YBgNJE5jT92DV6hI/jk/7cYIUxOmnmG2z99VnuFja468W/pgPyzSXXD6hzSuf1LBYIugfcYvUmvVjNoSjy6ZKQin8OX7YaqxScSqOGxjtGyilmqcv4z7WVyN3pKdgWeuPF4uLEmF1EgowHLZgxxk/k+C/HM32xD79NlfmkyKJtmWGR3pWdwaMe7w0lvz/Hbiarw7bfst1NASMY1OnfkvuRUmA4ljWAoylSy8GIqKFx65kpzedC+eO0nxP5PFOuNsn7D734sd5qaa2W2DuXKfctHyFqSbHLECx7RCLSioNA4LTs0XlHZaZm5Tiww6tFrZJTOGwVdVAuybDxfbitbVTv418TZuOU8wp46qwWj3AL/dN29Xu3Y5wTqFbn0MwIL+C+/eh2EtvN57u3SFGchLj6XFcz+sa7+/EbxYgJ3lpChBZU7nL4X3pBj1zmsa4ttjFlSuADKnnGDWbb3TQPq+LXNYBdaiKwopq/mzb7rDv9mOYjTzFePK7FbLURaRqzFTcwacBLJ8Evz3P+W699Fvw1BiBPDbj1R94b8O2b3yufzmKMz78ao6SYCtq9kJv34rZju5+9vxXxomQeD0iMvEh10/6m4YkD8zjOcBVtEC2NRpj4d1A7JTNYL23PTCUroExUg39TMEHlXodKFt79GfoZjb32/ifMm9FaN2ak6pwUGf8aB2YC8h9G6+Pa9eEGP7MxDTmd7NKhy7Oh73NxXXwf9BJDGDig2meyD+VX3vsdnIK83szSOwKpIHR74KlvLD0plpwF57IT1cmCOTfdP+76QB6Y/m4dBlVkxI6gfp3FJ43Q07U7fS/HSr1LljTqIa4qX8Mxzc38+gQXIQIKMNaSRd0MU4xmgH31AevQLhnRAT/9UTCdDVmgCbSIBwPNUqOp68pH8uia2nwjACs1xx8eHDWRUuI9LCTbeNq95Tg8eutAISR8AnXW/4ur1ayXBkVjsj9Lcz252STVhqSfN/p4ej44j3k9akLECWi8e86nq0MuQXF+aIXAQF1SSAApZFmO615MXXDDHJDNNU+0KSh1X5ceZh1nm5K5LlEqNLonWS4VVifPHWRZvaGj+8ju+Ob88G5HKZb3wwEb/a4eubgizh4lo84zMYHqjeh2g65nnqYZix4r31duueq9jq3vJwjt3T0jF+zGS+j0oFX/4xfmkByDclo94o9SZYemTWUmHqhFsh6u3PuYaK3p/s2d5Ogmm1b+inizXd/Bt/Pu+92pNrecRuORm9JSGfcCrJtGuP+O8ZS6jF4nfk1MdDYqzratPAVT9AgHwBuNjyOTe/LclxD+JGGCXr+zSinaa6+w8Yn4mN6tUBh9CfuyaSeFrhJmQfGbVMy1qESw7gZC9UdN7B77kzJDszBiRdD6BPgQWKSH2iq9aQo2Bi+EuX4fEz/rtYrR1dGKBSmL94l8SnYJKWXdDc3I36gXNPuV0t1jRtgaQ7vapWWWTMcX105rgdQiFTkNUs+rBmlOPYudDQd8fDRSFULLb33nF/yYhzxWunwezen090VuBaF4wMJqRr/K0DAGHTOegjlhg8Gs4cePPC330CCiUDK2pDmFo/6TTH57UMRiA2L38bJu5/pVs05lKZ/oc5DuZfJQYwLeAwFsBvVHqUoaItLlkDz9aQ8gea/OTeEzrl1kNHSI133T+bltgWGbRFGC6/2o1f0PN7bq0KRuKwFyKIQnJ3xn/JCM64gvv/cn9Lwx8do8Se9XKb746Ya7vgGVz6cLLXmsxPKhIqphwwxaoGef8ADJE8MXPYns6mkAnzHmth2WX+PjZN+br2E3yTO2wxVSdbXdFt/8Jn9ORClXiVO2B8hTFS4QdeciAJBJAQ8O+FHWFTOnbHsr3yHTevkBwDuham8lvWzCgAABYQAgS4ITUlYeFybWE6bezOU3uZhG8kIhfsB/YgR3mrGtjlbE/LiPaCq7BsvEJVeSDddyuj/MJJVXY9VQmxO1+kKIFArBfdLZvRBtl6b5mAHAlje25ebkG3sSWcJ7Qq8OeklwoN0XexGdfH9Pfy+QnvjlEUgYbTfCJU5TgBF9Zg19aRJiVaid8evqerdvuOZtcDw7G7ZdwQCr+sq/ohtykAEmL6w9ox/NRK1Byvvr1Rf8F8UkSnERretT9tWKN43Jd4PvGWujhTVOVWPWw1OniFmEBoB15y9dauVH9yt/2Vq5SwseXlMZkSlta626rxg0lJYcOvafpbU6ndwLClGDt07mUuqoZMUqzUpaPS50ndjgwTC4qqz4uV1secF0Jp2AFgr2P3EIB79W9W2k+pltiaLXWqzsZPAbUMHYXq5z+qXquHjpQGvaxoYUDgw3E524usuKf77WctsUsi5vFV9syK7hak8v0lExrYSxobFit7OLUqhFqbXAbsZRyBE6HOgZHWLJLXok6g69Iwa6Kf40ZEB97slang7B6SkzPVjAyOaIVe8u3v+EZjGCC4Q7eM77Ol6jlOJfQycdXKTVmAZv0EbnuyPtq3Y3Rer9tOk36iPDSLZEtyx01F8gyFAGDcLwBHTwGyY7m9L2rctvkn4a7w8XNnn8vM5nQjegLm2m9QEnhSfbXFL05YmNJdWIlXNqD6fFQnLij5DYc1kjrtYEkYYaCi+A7LxY9vVS7kWQ3n1dKzcCgyGhL4VAhSDVLc21OLibMt7oOYqX0GB/j4Ae9LZlWT71VZGla9Y5HHF2esZdKndqrEaQaD7jabJCpQU0v9V0wA0DEV+LN07NHCDlDp3/1egvyBv9MR8facF+PRc3XL+lqoiR4vnQFUmDfSaqtiwBtkgvDjQtozb7YmNtfZqTmK/NuUitkDYh5+jxwCh9+7xS0X10lxK8NS+BuGaSbbJdqcIpQDmJxaPDTbIsDjvuU6zEz/943X2xabweeJnKFCAdS6GG8Yf+TRyBgatsGBjYQ9NRcGn8zupnyEiPbzFifB55xq7Culyq7UXwbG2swmNQBFIUJvqBRhsd2YS/4/yluEFGqT7p8CA1S4a7EOF/Zf8zlAkKfRjKaOV32OTf8S3hbY+RXXpBFHGQ4sLJA70vKr4qdVr8AAyDJ0WzTuuYTlE59s1kGEI/1W6p6NCjyJj8BfyGT+DyIJ6mAT8D+xtG6/UxisczuTb4kWB49YYC/8UujVzoKH1D6h9QvH+/0v+boNqb2luUggVaJfRGRM+U5ZjetWl71hUZdN4UAkyM6pzvHd08pc2Y2jeatppDaD9lZXV5I12bsKXXVt95TVQebTovPC8PP6QlnnPVDm+fo7X/XIAr4C8kyAYkqBBkgBg1z9GpqY0HuLqzpo8iksQDVEWD790JZArSxerg5L0DIP3lr/MRPVHmPUYUixg31StGSoYmfnjNQjP1AVO0A1CCC+7764fD9LWwlcS+98QcWZ+e2n/ccV5g5mJg4vf6mHDyMT3DfFWYk7oeHkiUSuJuSoLp//Nspw3P9WMlQ5nfyxlbNkI3VZeV4O8R49xOR+cTJvpltFNVQ8cw1YsWe5hXr9mpnhbX2ZKYLkEdZQEQOkougQibMwXTOLJi2RhjUvrWAacCZ+XT2UGx/TLWxV5j7w4ppNlCI5D4mctOT2oqct3Xf858RKVhQSCwAXGW6XugBOf5gmeLwDkQJfgKfiiyha2zbE/Tx60tomlOgRcm8AqwISK8yvATn8sjWlfgSNEKQEUiDEL+l6kVE7s/Btc2D7XSLkp3JZbjfxUhcGszwC1bjSeQnCg52WUQAjYoeG6dKSAkl96yHWSNsLzXegyYq09VE+JBby9Pl4W5KqtElF62QPes5HkiC4m8hpzpJjN0t0YEiYc3J56Nlgt65LNX+YP74OyXr2N3dvPP8iDAWTofTmPR6fLCdNI0oO8iv2OaMxrWVmuLP/+T9Nk5U496RTB9mvnVNMpF2XBHApjh8kxmekkKBfIG/6UbBZ2CJwe6HQFzOPOhsqBYCwyHDJy2Y6Wo1ATkPTf5HjUDmpH00V3uhFCNWvaMo+452ZW/XbiMElfkyyr43znXUlRqgb9NKJN/ku9J2WjIvgQAy1FgyQW6D6nYkbFzDphQfi3yqzyhlYUWEfT4drNmJn/aZZXxw40rebz8wa07/LRFz7IUi9kv0xYv5btyHGSXzGN1MJpb28oeKf349gNfKIP8BHV6WOsuXycTwjht55U4zOS3es7dXl29J7r4O2JxS5gBQGG1unAPOURQhk1zFquiE1CbMrE6M2EkE2JkQB3gT1N8zwVJGDj0RIrqsUNsGXPakmlsIeycGSu3uIIKg5jF5i2A//IUkE3koT4mb2IA/8/lk7CNs/ckAVX6GJVYR3ZyPbWrPyO6wHK1SA4GcP5jhbKGBPaGigLP21Z0Q6NqA2AvGTtZ8uVcblf5tm3zuJbe6DAf2fhcrzhMOhfvL20o8a2RSSvkETWqi+lEIR5+roJ+wJJy/YBXhCYhPk1F79urEbgGUu/SCaRU5HsdyOxl8ERzdSD9P5kh+93tIt1Q8oD5m8ymNO8EX7dkTt2wpeAGsQS1C8Nzh2Wrpl3qwt3ltCdhVjz5Vfxi3NAxxDYFb6cfO5cws46sGucSNHdpVW2tHi9x5l0Mg5C7ooE8+QODyT3PP7PyKKEr0bYJdpl8SLmNL8rMnXi07T47O/ioEDuTVXElUP9SeOiDYU27BCMIolfHki2WTQ8/akxlpjjDACoYT0hQ8DO0TsZaXnCD5KVGczpEI3xJucnFr8BDBceh8ceLqN4nTf5h4XLJTzokuGqkLhIRscx722Q1ustue+ZVrFIKe40iVZZH+KLvgd8WYJ7NJpuHY+077YAQBDBbbiT34krvusuInJWgIh679VQab2RqSHsi67uDRjwRXSjGmcQ4OZoRBmTitzJYmll5Rj8U+sQnrrVVD7m7sEifYMdlC48r/DZTRBvDZ9qAfgq7ulYEfeGaT3yfZNe2KNxYXN95gEWeqv+lndWzuLkXBX6lKtEBKtsFqCUp85/SJ8xGF1C4ox7fFZiAbE3MkadA66egBeog69sMHEIA/BWzcrZ9XcI/kSv/ErvP7R666qGNLYc1PxZs7zHnm8Ae3iOKzozz6RL2EVEgS6WUGulqfpzNyBCZ9UdamKA4jPDAG94xUbJ0PySzQG2ujpIKipWuY6xE647eI+XdBOLRDGgYXZoDlHBx1gjv1Ac3B9rfp/uoYtOUBKWJlza1VVZL8DhY0kWtDisNOjK6/oaHNSDx10EnKsOPUm+Mxpg1Q/KxvnWwepOWxiCYAvPfN2niPLt3w7HF1ykA4ACK7dfvzzKBQJootlQBznSZWSIWE49EvWnt7mCLShzBxFhbQAtJg3y8HANQQOa7zrFk2W00VmJj1VrwYX4xq71n75zKwp4p6WK3PXi6dZUoOw8ZbZZppbVDb9vaj7sP2RSUAIuMQGZ6zmBHMWmeAAtHmRotNAxgDSYdhW5nl+K4/m6/o3Q44ExL8dt6O6USdF5BoJy13Y5G0C3b9aqU1XBEZwsB067TAP5Foa6xoEFyY0bkx1Muxy5K06vMXQbAB07ghkkdcEQ1TQcrRa+TjuocJ8nWfKyBXPk94SgNHh27agidAcYq9GiID3AdbrM1aq3IlkBSPVjvzHkH9lE46BLzkfC0u7ICqbRodZbB0JY2EHmTsDHc50y3HBdo/mnh1y6Nf+Fjvmk+1jGKajxiUSWUc3qcrP9JA+5iOtjofw1W227QRh6MaAX8O5hTbR+A75AvE1zIFF2+a6QjqZesVMOGhmGP0RpfixeeIY170izFpbJabuAxwalxcKeSnC3haGGXQzJjrPDQW+3fwBgKUCnBAerd1foA0SRRJ9ekvKS2TKPi0osOg51BhcauZbXX4tDq+qFhaa5dYtlE8cH1GBGHfhuETLdqbRdhsfQQNYY37/IygUcQVNOVpkzaMjm/Z/0V78pIqGr12IBL8Re55FdtSfxjZKGVSM2Z1Wd1XSiUDJwt5Rt0QgAAAAA=',
      booster_giga: 'data:image/webp;base64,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',
      cardback: 'data:image/webp;base64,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',
    };
  }
  function IMAGES() { return MEDIA.img || {}; }

  /* ======================================================================
   *  MUSIQUES (intégrées) — composées par un ami de l'auteur
   * ==================================================================== */
  function AUDIO() { return MEDIA.aud || {}; }
  function SXB() { return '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'; }
})();

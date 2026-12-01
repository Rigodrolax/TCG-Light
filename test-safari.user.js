// ==UserScript==
// @name         NNN 2026 — TEST Safari (sans images)
// @namespace    nnn2026-cartes
// @version      2.23.1
// @description  Version de TEST pour mesurer la vitesse sur Safari (cartes sans images). Gagne des boosters de cartes illustrées par Balade92 en postant sur le topic No Nut November 2026, ouvre-les et range tes cartes dans un classeur.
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
// @run-at       document-idle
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
  const loadAllImages = () => { if (imgAll) return; imgAll = true; Object.assign(I0, IMAGES()); Object.entries(XS.img || {}).forEach(([id, k]) => { if (I0[k]) I0[id] = I0[k]; }); };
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
  let AUDM = null; const AUD = () => (AUDM = AUDM || AUDIO());
  Object.entries(XS_AUDK).forEach(([n, k]) => Object.defineProperty(XS.aud, n, { get: () => AUD()[k], enumerable: true }));
  const MEDIA_OK = true;
  function applyMedia() {   // l'image de chaque carte est lue au moment où on l'affiche
    CARDS.forEach((c) => { if (c.imgK && !Object.getOwnPropertyDescriptor(c, 'img').get) { const k = c.imgK; Object.defineProperty(c, 'img', { get: () => I[k], set: (v) => { Object.defineProperty(c, 'img', { value: v, writable: true, enumerable: true, configurable: true }); }, enumerable: true, configurable: true }); } });
  }
  const loadImages = () => Promise.resolve(), loadSounds = () => Promise.resolve();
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
    if (!(AUD()[real] || XS.aud[real])) { loadSounds(); return; }   // son pas encore téléchargé
    Object.keys(tracks).forEach((n) => { if (n !== real) fade(tracks[n], 0, 700, () => tracks[n].pause()); });
    const a = track(real);
    if ((name === 'ouverture' || name === 'victoire' || name === 'dernier' || name !== 'ambiance') && (prev !== name || a.paused)) a.currentTime = 0;
    if (a.paused || force) a.play().catch(() => {});
    fade(a, VOL(real), name === 'ouverture' || name === 'victoire' ? 400 : 1200);
  }
  const shotUrls = {};
  function playShot(name, vol) {   // petit bruitage enregistré (Kheyouken, évolution de Cinossonic…)
    if (!SND.sfx) return;
    try { const d = AUD()[name] || XS.aud[name]; if (!d) return; shotUrls[name] = shotUrls[name] || blobUrl(d); const a = new Audio(shotUrls[name]); a.volume = vol || 0.8; a.play().catch(() => {}); } catch (e) {}
  }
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
      booster: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      booster_daily: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      booster_giga: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cardback: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
    };
  }
  function IMAGES() {
    return {
      descolin38: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      jv_angel: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      castello_lukeba: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      pavepalu: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      le_roi: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      roi_chancla: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cum_royal: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      equipe_qui_gagne: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      guerrier_egyptien: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      surpasse_cinossonic: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      chad: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      puissance: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      fliver477: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      lord_is_back: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      purification_flammes: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      atomisation_foudre: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      pucellerie_salvatrice: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      degradation_poison: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      gele_couilles: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      levensoufl: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      ginjo_kugo: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      vaho: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      moine_combat: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      gaspacho: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      multiclonage: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      thuin: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kaido_agressif: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kaido_tank: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kaido_invoc: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      serment_nnn: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      allah: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      allah_invoc: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k536758: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k849678: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k3ed015: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k660df6: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k895ba0: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k04a87d: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k5b6867: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k5e6221: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      k58cf8d: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      ke9390f: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      ke78d5a: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      hipopotamerde: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      vingt_cm: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kadode: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cinossonic: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      chocorat: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      lunske: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      route_a_nuage: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      anti_coom: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      maghla_queen: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      caca_de_teen: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      shiho_miyano: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      thunder0301: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      riri_uchiwa: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      isssoufle_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      frushtuckkk: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      raratatouilele: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kaidoo_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      sword: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      slavic_doomix: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      glissade: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      souillure_broxo: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      bresilien_deter: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      leloupzeur: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      dark_dextro_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      tombe_moderna: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      korochiku: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      peau_de_kiwi: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      nirfar: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      olr666_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      fry_aurafarmer: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      jv_dragonite: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      avalanche_ddb: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      advent_force: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      nisara: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      gilbert: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      lemmancheur: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      nougatine_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      prolissou: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      la_purge: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      dextro: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      dextro_world: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      your_usual_goat: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      chatte_moustache: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      hardmoine: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      appel_dragon: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      dragon_head: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      sainte_chastete: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      rigodrolax: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      audd: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      haut_de_forme: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      broxo: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cheuns_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      usoconders: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      abondance_ddb: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cinossonic_prime: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      elu: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      smokey: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      toujours_en_course: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      moderna: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cadavre_roti: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      domesklufoc7: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      dicaprisun: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      balade: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kenshiroow: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      ent_la_paz_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      risipknot: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      elimine: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      eneruru: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      lunske_survivant: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      survivant_enfer: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      prolissou_time: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      arc_prophetique: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      agression_sexuelle: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      discours_motivation: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      pompes_funebres: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      gladosed: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      levodpa2: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      pingkungfu: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      antoine_foot: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      video_feets: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      nof4p3nt: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      purification: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      celestinoux: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kervizic: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      pasdidee_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      volee_porno: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      charlotte_chiasse: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      sake: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      elsa: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      advent_chad: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      legion_honneur: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      laooze: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      coomcktail: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      caprice_dieux: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      trente_cm: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      kheyouken: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cigarette_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      baguette_scato: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      m165: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      champi_magique: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      ghostfag: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      saint_split: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      flooder_paca: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      pc_gamer: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      socialisme: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      tour_coom: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      odoki: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      rouge_vif: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      err410: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      blackpill: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      oqtf: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      sequestration: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      spartivento: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      anorectal: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cuckcinellent_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      eggishfart: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      cacareacprout: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      brigadierriz: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      sperme_chinois: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      god_hand: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      basico: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      invocation_milfs: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      road_heaven: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      hallowiine: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      lactionnaire: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      itsuki: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      rasencoom: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      baladrolax_ex: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      fox_mccloud: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      eternalglace: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      jusdeaurange: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      soulking: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      peacelove: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      temp_422542: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      la_boucle: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      journee_smokey: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      ba_sors: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      potdechambre: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      inasbau: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      zunge: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      omnipotence: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      golden_dextro: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      promenade_tokyo: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      momoshicoom: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
    };
  }

  /* ======================================================================
   *  MUSIQUES (intégrées) — composées par un ami de l'auteur
   * ==================================================================== */
  function AUDIO() {
    return {
    };
  }
  function SXB() { return 'FVMzEWXMsNagAwEaMsn7yvhBYkovhvDerBF3djKG/Y29qFJ/EnSf68y/VjsYZb/sm79SKlZgh4Ca8kojFS/TvdHe5w0mTGTR8d6vGhkFbcahjqpA3Ywmy6WOpQorG3bUpffN8ldoRn6C45/8TTxVPd63ivxHalo9xuuC4FEzAWrAlqiV7xRqBnHb4ti9SSUae9Wrje1nZRE2iKzO6xU9GDY/w7XKpQk2AiqNq9a7Wy4JYIL4zbpMIEV896Tf/UMvUQpz3fzOvhgpQG+Fns/5TygZYtLs06YfPAJphrbD+QNheE0m2LSJtxZzRzvC9MzzGyBYctX9irQAMRh2i/6V9xoDfGk8g/rOvx4gHWec5YLzBGJaJ5qXgfJHOB4gw6iZv+QDNlM8ieKB7FI8Qi2Bvq2vBTBRI5Tok+ZEM1ghxKjNiLkfPhl30OLDvFU6H2SR5pqjTS16d8WugexNZAoilb+umqAMbxQ1166E+lZzSj2GpZytUDseJ8TI37cLYQJ5zImul6FHKg0229/MohlsVjGRuIX/BGMNJNPohvpcN0AiaZvk3+oNIEh7irqP9wM1US3B45HrGz5Rd4Ckx6MIdVwtf8G1mvBZN0Jk2bTcsh8hDGPN0MizAHoNOpcJDaxvI2lSPo2tmu1ecAI8w/+Gvx8AD3HSupvwTmFZaJ/h2q1UEjsbadr0zbZKPwF7kKCd9g5uSz6V4vS/A3dUOd25jqKxCzJeLMGumuEddFUyzeGH80JvQSLXsYjgEHNQJfb5nJ/iGjcEM4bh2OBYKAI0mL3UmBEnVjSH7szpSzANJpOxqMehBzlYeNOmxrURJQRl1vuWsUw3TWLX7oiwCTpUZNDZt9DnTjtTSduzk+9XI0cwm+iQoF99BTzJqem4Hi9iOmbIsJz2RnMUNdi6y7kbeRBhwrv4q14yVinKu5+qC3hcDXrdqJ27VXMMbIL4xLkALBouleDd6EInRHTJsMy/SD9mUXLdpIf+CSBPZZuzyb4SbxVszr3PsAs2UXyUqsPrchVjUTOQ/ZexXyUDb8i4naQCZxN81aea/V0nVGWassHv/FZ0VSKVloXoTTYeMM6hkqFCdF4olqaQ80hVUjXc65fE4lE9EGuQ45f4WW5CLdCl3aIKLwEjgPHI6Vg7GGHL4+PO7l51DDDCqtmtAH0Vetb0krELN1cbjvXNpQljWjDGgLPGoBQ5UnfGpY6KHnNLIYX0kqYZIABzxKjW0E8yGGM/juvT7gh1QmDLu8WwH3Egcd+6jKNGaQQlyKrfplk2AgVnxbTE9wJjVH/Zo5jjG3JYLIT2xqtXThhpmaeB/UY8MEEU3K+cqVcsXjuB/5b0RT8NZsyioe9aZh4zj++W7BAOJgR1jezNx3k3TGSYqtD/Xj0WI4jyxLgGN0R9k63a+r0weEp0wq2F814mWyvMs+30UzVdKIe/jv5XbVds0PrC3fVCdVIjwKiW/w1wQivJ7sTuFyMaedLH17MffweSDLn53/pSLBGJQbrYoFhhXyyd8pmjAS0Gc867y/NfOgQl0N3qn/4QIFgzyKrY8EgsEHnZ9ob+BCBRIJ7m2ekEeA0yes71xawHIxY3lPWNlV1KEnuj8sGiXTJSKcGhgv9dYwBcP43qheNHM0o4276S/1khW0bLrYu0VW9bKI/8iLsdeHFKYsmxmvRNYE1pib7arQdmRS2J8MCpCzwJJ8rviOVXOXJRPZXnzukALxw4nKiXuQZ3O3WdqN+2FCkvOYSqj6nxDTUEfNumzr8FOgljxv+K8kk+FyGJ9MqbEjRTeoL/0+z/Vi1ONoj46LYQaRppmf6QsAxnWmfFppbkRWJKb5rCo9/nVDMdZcCnwv1FJEE4ajTG9gxyUnrLqo/gWDdCdczS+NLjAHISO4HuxeAcblQy1/LfQcw1EWrEto30FzgUbSLQ8cC3CSpZPIepj/5Vf14rxqKctwIuSCOZ8+KsAXlND3+Mq8KzVTRYKJulkP9RZkI2iPuD8RdmC3vdv9KhDCx+XiWF9dvgCD9AOYP4mqpUIxxo1qaNoRMvCHDI7ca+FkB+UzCN/YjhGWZdfN+zmuEfYEA2xaSN+ciGyeVVQ86n7EV8Xy2T4Z7+Gy4lXK6LuKR+FSJBfUy5oRkoXyKEoNyGtxRlVHvMt4tRj3xIbN/8wK0PchB9y77DvRNlASmR4vGSuB5mV3bAo5gj6b6Q8C3h4vFANhYwZmXS/V8uk8wfjaTGslciSnXIu5Tu5P9CMde8wOMXc0d7nerEuKy/QHM2wq/w9Bh1VyHBusu6UiUWMdDz3L9EPEdl27qA7185EWQv0emI8BJ0QD2EL2cuyuT0Kvzzk64IZurrzuPVpoGU9Upt2raCuFYtSjeK9mh1UndDeYv5laRfaUtqyqAyMUhdblRoveiYoEE9GyCekIzvSyIQdNruuKRSdU9vzerS86cRc0g1zbKeqkNiGCfcvktD5ZUOHYfxzbBOPBN5zIGCwaoFZVAgkKzXpFZ+QXCe/o9GlDgDKH5tgvdfeR9w1e6lhrZLgd55wLST5EJtSy+f4cOhFWxWZJn2yaOjuBs9kjN7k5IffFA5kKJ7e1cgXmWd4sfnXjUIfvW3kOVCNRdvfIzxQgqn20tK3q+U7Ul1BjaX2szxO0hCC6/p3PcKdEofc8jvlfm0v1EgzFoYtwhtWzhCFV+kEzNKaXV0jOxaPX5fPZHuibcVOAlqwuqM9kcxuaHL49MZzWlsLZfkyaNCWHUIdd3kheq74xt42q2I/w9oQC6Au97xF7i0myHppPCxCGZZPZuqkKAEN1N60b/D91UqGyfyqI2lW2dLP8zoyoL0ECoAeI0fTapZb01536eEqQEhTZ1M/s+6WWgUf8+i85WtBGRMKNTw16VLychrm+EhLR8QFWrKpNJDjC5ac62U8J6wTTAAOtO7krBEcAYsImmDAsA5RCqQ5om8AjEBNiOUtpz0XSoDMpvs1aYRZyI11KbX61RgQT6JN28BoKrL/Wee4pX1UCUBfcu3juxAJ1w11ffL5xJ2DDSK7ML2Lnw+GD7WqdHvViAdMpi+1AbVeUYx0Oed9EYlCi7Uu533UVN5XCzEQEPiHHi6tICDk/9WIx5tmERQ+iogTjyG4pgPJgpwSjOJtoawHSlIN5zwi/hMO8LFenVdURR+Gi3Zo5DSvBZ6Uj3d7pTvSzNactn73bd0O19ifmWWp1NnWGmcrbiMpFI4HGHJ85a9TnP/t4rnhRzeJm8ogeHQv0xoUM1V37Pi6AdkGy6a7nJvRG5Dao6pwKYaf0Qo1KWV31FhDTB4g/HLsAuw6oUY+bTlTnUafZaqwbIOc0Mvl7HNuUZ+BAEilvLRthx4DjeWoNWpAHEMlBanhb4EBBt7iIeZ+1ctf1Mh1vXH8hUupqXPtI/xSC5dJcG51uIMZUQ4ia7UugILOQIw0fvS4ws7H2XGv5GpCmlGON/9nqRTaErtKVsDOkRSPBgu0u2H/At7HHbPrZDkXzJYedjtn7YdLlmsaTSZsf1bJAo+2fCNtrjySTraQR3jInFUMYrihLoXiJYsyAglxbwRfkOOVeHb5HU8UnvPrZPxASdZYM+31bhcYgxsgdyhi+tCPUQ6gf7G+1lvSmiE7c+tAVhGPZn/zqNaflE0MdJgKEf3+4LM2tPZs1Z4CW+Pt8HqViWmrJL4wKdXYxAeMMnylfBYNR800r2E5OG1AjnDAA7nMXRLPYL+xqQWM3ZAOpywlJkSdkI3gvPb5banQzB9bMbrSj0A3wCk1qwWBiFQZ8C50LQAfR0v176D9VUjCiTt+sbqCG9LdcCvgb+mGW9YY5upmrlae1A1m/DX+Vg5CjOfpMO/X3NLJJH6idiyBXpQFsfgiO0IP1wjguuJv1wkTz+Pp9L0SShfLpz85Mm/CjxYK5v+ifFYcRx+k/ParQ94QwKP/I6pWD4ONY3W5pzoTGxUfNGp2O9GKVps0Kyb5wRyXSbY8sKoAidLLD2T9Jz6FWFMOcnkhegTNQkjzKCFqwtbRzKZ+oLqDzoZBHXFo4L4QjkVYJ7v055dZwhiirHEuxpzATGJq5G+Vi8qTDGfvIT9TDcVcoLlxrdIZ05s2/XC5k80HTuJ4tiwCkVhFxGYtcW4E3FYPNO8neYAeFdt3fHGpFdhVj/PtZGu8Vp1UyvGsd/3UioCKIXzxuJfcB100KOEpUgqTSKa+s3JqAl6CWCXvYuhTjsUYcr8w68DcVx7nrHX6V55WjGFv7DB5VAtSyTZ4YfwWGdfYYGihu5VfRxs1+ubskEjQzmMzbOZ8EoJCGSGoczkHjNKLYj4lu1JPFE5gvjSuVQ0W3w93uvLoidhVRyC54OVRSccO4Pkm/dfPw5k7bKWo05gSxM8kPWH7VgzDX/WuY7lRGdXb4fxwetSPwVwi+LGp0M7IRAxmfmLqQl/QS+L2NO6BydMIdjlxepUMwZm16qp5ltXcgFh1/jUsVMmFmWd69W2BiNWOZCh1bcFcE5rzbaPt/RAYAksgLKU4F0kXibSqZz5Dn8YJdGp1bMYbE06jaSb15UYYQMhwqWbtBh9BmCG59m4GWoVLsP1zvEFbAp92K+thvBRZRs90uzI8BRxTXjYso7jQD1dNdDokeUDPxxV3ofh0qcDelhpx6PHuA09CHjU9dquRGQOdJax3K1PIk4gcY/+0btsNAV0y/mJpF5zHmCR58WjSicEcbHziqjz51pUcdqvgKcNLgFin/KSpw9+A3LBtZHnXWhJKpOzlaxKdyUSP5Hyj/gXb0I70raIsktyVyGf+9w='; }
})();

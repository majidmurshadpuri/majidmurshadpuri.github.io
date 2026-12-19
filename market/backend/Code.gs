/**
 * OPEN MARKET — backend (Google Apps Script), owned by Majid.
 * Keeps the catalogue + category list in a Google Sheet in YOUR Drive.
 * Sellers' own copies (photo + listing file) live in THEIR Google Drive (saved by the seller's browser).
 * See SETUP.md for the 10-minute setup.
 */
var OWNER_EMAIL = 'sendmailtomajid@gmail.com';          // only this Google account can approve
var CLIENT_ID   = '649212085073-hc5ihl2poi8h4l6q6r854352jk4l2oip.apps.googleusercontent.com';
var SITE_URL    = 'https://majidmurshadpuri.github.io';
var MAX_PENDING_PER_SELLER = 5;
var OWNER_WA    = '919536379468';   // YOUR WhatsApp number with country code, digits only (sellers send their verification code here)
var TERMS_VERSION = '2026-12-19';  // bump this when you change terms.html / privacy.html; it is saved with every listing as proof of acceptance

var COLS = ['id','status','createdAt','updatedAt','name','price','description','category','newCategory','phone','photoId','sellerEmail','sellerName','listingFileId','note','sellerPhoto','termsVersion','city','phoneVerified','photoIds','videoId'];
var SEED_CATEGORIES = ['Books & Study Material','Mobiles & Electronics','Furniture & Home','Clothing & Fashion','Vehicles','Tools & Hardware','Services','Other'];

/* ---------- one-time setup: run this once from the editor ---------- */
function setup() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SS_ID')) { Logger.log('Already set up: ' + SpreadsheetApp.openById(props.getProperty('SS_ID')).getUrl()); return; }
  var ss = SpreadsheetApp.create('Majid Open Market — Data');
  var p = ss.getSheets()[0]; p.setName('Products'); p.appendRow(COLS); p.setFrozenRows(1);
  var c = ss.insertSheet('Categories'); c.appendRow(['category']);
  SEED_CATEGORIES.forEach(function (x) { c.appendRow([x]); });
  props.setProperty('SS_ID', ss.getId());
  Logger.log('Created: ' + ss.getUrl());
}
function ss_() { var id = PropertiesService.getScriptProperties().getProperty('SS_ID'); if (!id) throw new Error('Run setup() first'); return SpreadsheetApp.openById(id); }

/* ---------- helpers ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n); }
function safeCell_(s) { s = String(s); return /^[=+\-@]/.test(s) ? "'" + s : s; }          // blocks spreadsheet-formula injection
function phone_(s) { var d = String(s || '').replace(/\D/g, ''); if (d.length === 10) d = '91' + d; return (d.length >= 11 && d.length <= 15) ? d : ''; }
function categories_() { var v = ss_().getSheetByName('Categories').getDataRange().getValues(); var o = []; for (var i = 1; i < v.length; i++) if (v[i][0]) o.push(String(v[i][0])); return o; }
function rows_() {
  var ss = ss_(), v = ss.getSheetByName('Products').getDataRange().getValues(), o = [];
  for (var i = 1; i < v.length; i++) { var r = {}; for (var j = 0; j < COLS.length; j++) r[COLS[j]] = v[i][j]; r._row = i + 1;
    o.push(r); }
  return o;
}
function setCells_(row, obj) { var sh = ss_().getSheetByName('Products'); for (var k in obj) { var c = COLS.indexOf(k); if (c > -1) sh.getRange(row, c + 1).setValue(obj[k]); } }
function findCat_(name) { var l = categories_(); for (var i = 0; i < l.length; i++) if (l[i].toLowerCase() === name.toLowerCase()) return l[i]; return ''; }
function ensureHeaders_() { var sh = ss_().getSheetByName('Products'), h = sh.getRange(1, 1, 1, COLS.length).getValues()[0]; if (h.join('|') !== COLS.join('|')) sh.getRange(1, 1, 1, COLS.length).setValues([COLS]); }
function photos_(r) { var l = [String(r.photoId)]; String(r.photoIds || '').split(',').forEach(function (x) { x = x.trim(); if (x) l.push(x); }); return l; }
function pub_(r) {
  var o = { id: r.id, name: r.name, price: r.price, description: r.description, category: r.category, phone: r.phone, photoId: r.photoId, sellerName: r.sellerName, createdAt: r.createdAt, photos: photos_(r), videoId: r.videoId || '', sellerPhoto: r.sellerPhoto || '', city: r.city || '', phoneVerified: r.phoneVerified === true || r.phoneVerified === 'TRUE' };
  return o;
}
function own_(r) { return { id: r.id, status: r.status, name: r.name, price: r.price, category: r.category, newCategory: r.newCategory === true || r.newCategory === 'TRUE', photoId: r.photoId, listingFileId: r.listingFileId, createdAt: r.createdAt, note: r.note, photos: photos_(r), videoId: r.videoId || '', phone: r.phone, phoneVerified: r.phoneVerified === true || r.phoneVerified === 'TRUE' }; }

/* ---- signed login sessions: sign in once, stay signed in (30 days for sellers, 7 for the owner) ---- */
function skey_() { var p = PropertiesService.getScriptProperties(), k = p.getProperty('SESSION_KEY'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SESSION_KEY', k); } return k; }
function sign_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, skey_())); }
function isOwner_(email) { return String(email).toLowerCase() === String(OWNER_EMAIL).trim().toLowerCase(); }
function mkSession_(me) {
  var body = Utilities.base64EncodeWebSafe(JSON.stringify({ e: me.email, n: me.name, p: me.picture, x: Date.now() + (isOwner_(me.email) ? 7 : 30) * 86400000 }));
  return 'S.' + body + '.' + sign_(body);
}
function fromSession_(t) {
  var p = String(t).split('.'); if (p.length !== 3 || p[0] !== 'S' || sign_(p[1]) !== p[2]) return null;
  var o; try { o = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[1])).getDataAsString()); } catch (e) { return null; }
  if (!o.x || o.x < Date.now()) return null;
  return { email: o.e, name: o.n, picture: o.p || '' };
}
function user_(token) {
  if (!token) throw new Error('Please sign in with Google.');
  if (/^S\./.test(token)) { var ses = fromSession_(token); if (!ses) throw new Error('Session expired. Please sign in again.'); return ses; }
  var key = 'tok' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  var cache = CacheService.getScriptCache(), hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var t = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (t.getResponseCode() !== 200) throw new Error('Sign-in expired. Please sign in again.');
  var ti = JSON.parse(t.getContentText());
  var want = String(CLIENT_ID).trim(), got = String(ti.aud || ti.azp || '');
  if (got !== want) {
    if (/PUT-YOUR/.test(want)) throw new Error('Backend not configured: CLIENT_ID in Code.gs is still the placeholder. Set it, then Deploy > Manage deployments > Edit > New version.');
    throw new Error('Client ID mismatch. Code.gs has "' + want.slice(0, 14) + '…' + want.slice(-30) + '" but the website signed in with "' + got.slice(0, 14) + '…' + got.slice(-30) + '". Make both identical, then redeploy a New version.');
  }
  var u = UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (u.getResponseCode() !== 200) throw new Error('Could not read your Google profile.');
  var ui = JSON.parse(u.getContentText());
  if (!ui.email || ui.email_verified === false) throw new Error('Your Google email is not verified.');
  var me = { email: String(ui.email).toLowerCase(), name: clean_(ui.name || ui.email, 60), picture: /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//.test(ui.picture || '') ? ui.picture : '' };
  cache.put(key, JSON.stringify(me), 600);
  return me;
}
function owner_(token) { var u = user_(token); if (!isOwner_(u.email)) throw new Error('Not authorised: signed in as ' + u.email + ', which is not OWNER_EMAIL in Code.gs.'); return u; }
function bust_() { CacheService.getScriptCache().remove('publicList2'); }
function mail_(to, subject, body) { try { MailApp.sendEmail(to, subject, body); } catch (e) {} }

/* ---------- public read ---------- */
function doGet(e) {
  try {
    var cache = CacheService.getScriptCache(), hit = cache.get('publicList2');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    var items = rows_().filter(function (r) { return r.status === 'approved'; }).map(pub_)
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    var out = JSON.stringify({ ok: true, ownerWa: String(OWNER_WA).replace(/\D/g, ''), categories: categories_(), products: items });
    if (out.length < 90000) cache.put('publicList2', out, 120);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) { return json_({ ok: false, error: String(err.message || err) }); }
}

/* ---------- writes (sellers + owner) ---------- */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var d = JSON.parse(e.postData.contents), a = d.action;
    lock.waitLock(20000);
    var now = new Date().toISOString();

    if (a === 'submit') {
      var me = user_(d.token), all = rows_();
      var id = clean_(d.id, 40);
      if (!/^[a-z0-9-]{8,40}$/.test(id)) throw new Error('Bad listing id.');
      if (all.some(function (r) { return r.id === id; })) throw new Error('This listing was already submitted.');
      if (all.filter(function (r) { return r.sellerEmail === me.email && r.status === 'pending'; }).length >= MAX_PENDING_PER_SELLER) throw new Error('You already have ' + MAX_PENDING_PER_SELLER + ' listings waiting for approval. Please wait for them to be reviewed.');
      var name = clean_(d.name, 90), desc = clean_(d.description, 1500), ph = phone_(d.phone), price = Number(d.price);
      var photo = clean_(d.photoId, 80), lf = clean_(d.listingFileId, 80), cat = clean_(d.category, 40);
      if (!name || !desc || !cat) throw new Error('Name, description and category are required.');
      if (!isFinite(price) || price < 0 || price > 1e9) throw new Error('Enter a valid price.');
      if (!ph) throw new Error('Enter a valid WhatsApp / phone number.');
      if (!/^[A-Za-z0-9_-]{10,80}$/.test(photo)) throw new Error('Photo is missing.');
      var okId = /^[A-Za-z0-9_-]{10,80}$/, extra = (Array.isArray(d.photoIds) ? d.photoIds : []).slice(0, 4).map(function (x) { return clean_(x, 80); }), vid = clean_(d.videoId, 80);
      extra.forEach(function (x) { if (!okId.test(x)) throw new Error('A photo is missing.'); });
      if (vid && !okId.test(vid)) throw new Error('The video is missing.');
      var city = clean_(d.city, 60);
      if (city.length < 2) throw new Error('Enter your city or locality.');
      if (d.consent !== true) throw new Error('Please tick the box to accept the Terms and Privacy Policy and confirm you are 18 or older.');
      ensureHeaders_();
      var existing = findCat_(cat);
      var row = { id: id, status: 'pending', createdAt: now, updatedAt: now, name: safeCell_(name), price: price, description: safeCell_(desc), category: safeCell_(existing || cat), newCategory: !existing, phone: ph, photoId: photo, sellerEmail: me.email, sellerName: safeCell_(me.name), listingFileId: lf, note: '', sellerPhoto: me.picture, termsVersion: TERMS_VERSION, city: safeCell_(city), phoneVerified: false, photoIds: extra.join(','), videoId: vid };
      ss_().getSheetByName('Products').appendRow(COLS.map(function (c) { return row[c]; }));
      mail_(String(OWNER_EMAIL).trim(), 'New Open Market listing: ' + name, 'Waiting for your approval:\n' + SITE_URL + '/market/admin.html');
      return json_({ ok: true, id: id });
    }

    if (a === 'session') {                      // exchange a fresh Google sign-in for a long-lived session
      var me0 = user_(d.token);
      return json_({ ok: true, session: mkSession_(me0), name: me0.name, picture: me0.picture, email: me0.email, owner: isOwner_(me0.email) });
    }

    if (a === 'mine') {
      var me2 = user_(d.token);
      return json_({ ok: true, items: rows_().filter(function (r) { return r.sellerEmail === me2.email; }).map(own_).reverse() });
    }

    if (a === 'close') {                       // seller marks own listing sold / removed
      var me3 = user_(d.token), st = d.status === 'sold' ? 'sold' : 'removed';
      var r3 = rows_().filter(function (r) { return r.id === d.id && r.sellerEmail === me3.email; })[0];
      if (!r3) throw new Error('Listing not found.');
      setCells_(r3._row, { status: st, updatedAt: now }); bust_();
      return json_({ ok: true });
    }

    /* ----- owner only ----- */
    if (a === 'admin_list') {
      owner_(d.token);
      var rs = rows_().map(function (r) { var o = own_(r); o.description = r.description; o.phone = r.phone; o.sellerEmail = r.sellerEmail; o.sellerName = r.sellerName; o.city = r.city; o.sellerPhoto = r.sellerPhoto; o.photos = photos_(r); o.videoId = r.videoId || ''; return o; });
      return json_({ ok: true, items: rs.reverse(), categories: categories_() });
    }
    if (a === 'admin_approve') {
      owner_(d.token);
      var r4 = rows_().filter(function (r) { return r.id === d.id; })[0]; if (!r4) throw new Error('Listing not found.');
      if (d.phoneVerified !== true) throw new Error("Tick the box to confirm the WhatsApp code arrived from the seller's number before approving.");
      var cat4 = clean_(d.category || r4.category, 40); if (!cat4) throw new Error('Category required.');
      var ex = findCat_(cat4);
      if (!ex) { ss_().getSheetByName('Categories').appendRow([safeCell_(cat4)]); ex = cat4; }
      setCells_(r4._row, { phoneVerified: true, status: 'approved', category: safeCell_(ex), newCategory: false, updatedAt: now, note: '' }); bust_();
      mail_(r4.sellerEmail, 'Your listing is live: ' + r4.name, 'Good news — your listing "' + r4.name + '" was approved and is now in the Open Market:\n' + SITE_URL + '/market/market.html\n\nTip: when it is sold, open "My listings" on the Sell page and tap "Mark sold".');
      return json_({ ok: true });
    }
    if (a === 'admin_reject' || a === 'admin_takedown') {
      owner_(d.token);
      var r5 = rows_().filter(function (r) { return r.id === d.id; })[0]; if (!r5) throw new Error('Listing not found.');
      var note = clean_(d.note, 200);
      setCells_(r5._row, { status: a === 'admin_reject' ? 'rejected' : 'removed', updatedAt: now, note: safeCell_(note) }); bust_();
      if (a === 'admin_reject') mail_(r5.sellerEmail, 'About your listing: ' + r5.name, 'Sorry, your listing "' + r5.name + '" was not approved.' + (note ? '\nReason: ' + note : '') + '\nYou are welcome to post it again after changes.');
      return json_({ ok: true });
    }
    if (a === 'admin_addcat') {
      owner_(d.token); var c = clean_(d.category, 40);
      if (c && !findCat_(c)) { ss_().getSheetByName('Categories').appendRow([safeCell_(c)]); bust_(); }
      return json_({ ok: true });
    }
    throw new Error('Unknown action.');
  } catch (err) {
    var em = String(err.message || err);
    return json_({ ok: false, error: em, auth: /sign.?in|session/i.test(em) });
  } finally { try { lock.releaseLock(); } catch (x) {} }
}

/* Open Market — shared helpers (Google sign-in, Apps Script calls, Drive upload) */
(function () {
  'use strict';
  var C = window.MM_CONFIG || {}, MM = window.MM = {};
  var SCOPE_SELL = 'https://www.googleapis.com/auth/drive.file openid email profile';
  var SCOPE_ADMIN = 'openid email profile';
  MM.SCOPE_SELL = SCOPE_SELL; MM.SCOPE_ADMIN = SCOPE_ADMIN;
  MM.ready = !!(C.API && C.CLIENT_ID);
  MM.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  MM.money = function (n) { n = Number(n) || 0; return n === 0 ? 'Free' : '₹' + n.toLocaleString('en-IN'); };
  MM.img = function (id, w) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (w || 640); };
  MM.phone = function (s) { var d = String(s || '').replace(/\D/g, ''); if (d.length === 10) d = '91' + d; return (d.length >= 11 && d.length <= 15) ? d : ''; };
  MM.ago = function (iso) { var s = (Date.now() - new Date(iso)) / 1000; if (!(s >= 0)) return ''; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; if (s < 2592000) return Math.round(s / 86400) + ' d ago'; return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };

  MM.list = function () {
    return fetch(C.API + '?action=list').then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) throw new Error(d.error || 'Could not load the market.');
      MM.ownerWa = d.ownerWa || ''; try { localStorage.setItem('mm-market-cache', JSON.stringify(d)); } catch (e) {}
      return d;
    });
  };
  /* WhatsApp verification: the seller sends this code to the owner from the number they listed */
  MM.code = function (id) { return String(id).slice(0, 6).toUpperCase(); };
  MM.waLink = function (id, name, phone) {
    if (!MM.ownerWa) return '';
    return 'https://wa.me/' + MM.ownerWa + '?text=' + encodeURIComponent('Verify my Open Market listing "' + name + '". Code: ' + MM.code(id) + '. My number: +' + phone);
  };
  MM.profile = function (token) { return fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + token } }).then(function (r) { return r.json(); }); };
  MM.GRIEVANCE = 'sendmailtomajid@gmail.com';
  MM.reportLink = function (p) { return 'mailto:' + MM.GRIEVANCE + '?subject=' + encodeURIComponent('Report listing ' + p.id) + '&body=' + encodeURIComponent('Listing: ' + p.name + ' (ID ' + p.id + ')\nWhat is wrong with it:\n'); };
  MM.cached = function () { try { return JSON.parse(localStorage.getItem('mm-market-cache')); } catch (e) { return null; } };

  var SKEY = 'mm-session', GKEY = 'mm-gtoken';
  function jget(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  MM.sess = function () { var s = jget(SKEY); return s && s.exp > Date.now() ? s : null; };
  MM.logout = function () { try { localStorage.removeItem(SKEY); localStorage.removeItem(GKEY); } catch (e) {} };

  /* token omitted = use the saved login session */
  MM.api = function (action, data, token) {
    var s = MM.sess(); token = token || (s && s.t);
    return fetch(C.API, { method: 'POST', body: JSON.stringify(Object.assign({ action: action, token: token }, data || {})) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (!d.ok) { var e = new Error(d.error || 'Something went wrong.'); if (d.auth) { MM.logout(); e.auth = true; } throw e; } return d; });
  };

  /* ---- Google sign-in ---- */
  var gsi = null;
  function loadGsi() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gsi) return gsi;
    gsi = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = ok; s.onerror = function () { gsi = null; no(new Error('Could not reach Google. Check your internet connection.')); };
      document.head.appendChild(s);
    });
    return gsi;
  }
  MM.cachedToken = function (scope) { var t = (jget(GKEY) || {})[scope]; return t && t.exp > Date.now() + 60000 ? t.v : null; };
  MM.token = function (scope) {
    var c = MM.cachedToken(scope); if (c) return Promise.resolve(c);
    return loadGsi().then(function () {
      return new Promise(function (ok, no) {
        var s = MM.sess(), cl = google.accounts.oauth2.initTokenClient({
          client_id: C.CLIENT_ID, scope: scope, hint: s && s.email || undefined,
          callback: function (r) {
            if (r.error) return no(new Error(r.error_description || r.error));
            if (scope.indexOf('drive.file') > -1 && (r.scope || '').indexOf('drive.file') < 0) return no(new Error('Please tick the box allowing the app to save files to your Google Drive.'));
            try { var m = jget(GKEY) || {}; m[scope] = { v: r.access_token, exp: Date.now() + (r.expires_in || 3000) * 1000 }; localStorage.setItem(GKEY, JSON.stringify(m)); } catch (e) {}
            ok(r.access_token);
          },
          error_callback: function (e) { no(new Error(e && e.type === 'popup_closed' ? 'Sign-in window was closed.' : 'Sign-in could not open. Allow pop-ups and try again.')); }
        });
        cl.requestAccessToken({ prompt: '' });
      });
    });
  };
  /* sign in once with Google, then keep a signed session so no repeat sign-in is needed */
  MM.signIn = function (scope) {
    return MM.token(scope).then(function (gt) { return MM.api('session', {}, gt); }).then(function (d) {
      var s = { t: d.session, name: d.name, picture: d.picture, email: d.email, owner: d.owner, exp: Date.now() + (d.owner ? 7 : 30) * 86400000 - 3600000 };
      try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {}
      return s;
    });
  };

  /* ---- Google Drive (the SELLER's own Drive, drive.file scope = only files this app made) ---- */
  var D = 'https://www.googleapis.com/drive/v3/', U = 'https://www.googleapis.com/upload/drive/v3/';
  function dj(token, url, opt) {
    opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + token }, opt.headers || {});
    return fetch(url, opt).then(function (r) { return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} if (!r.ok) throw new Error((j.error && j.error.message) || 'Google Drive error ' + r.status); return j; }); });
  }
  MM.driveFolder = function (token) {
    var q = encodeURIComponent("name='Majid Open Market' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    return dj(token, D + 'files?q=' + q + '&fields=files(id)&spaces=drive').then(function (r) {
      if (r.files && r.files[0]) return r.files[0].id;
      return dj(token, D + 'files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Majid Open Market', mimeType: 'application/vnd.google-apps.folder' }) }).then(function (f) { return f.id; });
    });
  };
  MM.driveUpload = function (token, meta, blob) {
    var b = 'mm' + Math.random().toString(36).slice(2);
    var body = new Blob(['--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + b + '\r\nContent-Type: ' + blob.type + '\r\n\r\n', blob, '\r\n--' + b + '--']);
    return dj(token, U + 'files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: body }).then(function (f) { return f.id; });
  };
  MM.driveSub = function (token, parent, name) { return dj(token, D + 'files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: String(name).replace(/[\/\\]/g, ' '), mimeType: 'application/vnd.google-apps.folder', parents: [parent] }) }).then(function (f) { return f.id; }); };
  /* big files (video): resumable upload with progress; falls back to a normal upload if Google hides the session address */
  MM.driveUploadBig = function (token, meta, blob, onP) {
    return fetch(U + 'files?uploadType=resumable&fields=id', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': blob.type, 'X-Upload-Content-Length': String(blob.size) }, body: JSON.stringify(meta) })
      .then(function (r) {
        if (!r.ok) throw new Error('Google Drive error ' + r.status);
        var loc = r.headers.get('Location'); if (!loc) return MM.driveUpload(token, meta, blob);
        return new Promise(function (ok, no) {
          var x = new XMLHttpRequest(); x.open('PUT', loc);
          x.upload.onprogress = function (e) { if (e.lengthComputable && onP) onP(Math.round(e.loaded / e.total * 100)); };
          x.onload = function () { if (x.status >= 200 && x.status < 300) { try { ok(JSON.parse(x.responseText).id); } catch (e) { no(new Error('The video upload could not be confirmed.')); } } else no(new Error('Video upload failed (' + x.status + '). Try a shorter clip.')); };
          x.onerror = function () { no(new Error('The video upload was interrupted. Check your connection and try again.')); };
          x.send(blob);
        });
      });
  };
  MM.driveShare = function (token, id) { return dj(token, D + 'files/' + id + '/permissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) }); };
  MM.driveUnshare = function (token, id) { return fetch(D + 'files/' + id + '/permissions/anyoneWithLink', { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } }).catch(function () {}); };
  MM.driveUpdateJson = function (token, id, obj) { return dj(token, U + 'files/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj, null, 2) }); };

  /* shrink a phone photo to ≤1200px JPEG so uploads are fast */
  MM.shrink = function (file) {
    function out(src, w, h) {
      var m = 1200, s = Math.min(1, m / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error('Could not process the photo.')); }, 'image/jpeg', 0.85); });
    }
    function viaImg() {
      return new Promise(function (ok, no) {
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () { out(im, im.naturalWidth || im.width, im.naturalHeight || im.height).then(ok, no); URL.revokeObjectURL(url); };
        im.onerror = function () { URL.revokeObjectURL(url); no(new Error('This photo could not be read. Try a JPG or PNG.')); };
        im.src = url;
      });
    }
    /* read the file into memory first, so it cannot go stale later */
    return file.arrayBuffer().then(function (buf) {
      file = new Blob([buf], { type: file.type || 'image/jpeg' });
      if (window.createImageBitmap) {
        return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bm) { return out(bm, bm.width, bm.height); }).catch(viaImg);
      }
      return viaImg();
    }, function () { throw new Error('This photo could not be read. Please choose it again.'); });
  };
  MM.uuid = function () { var a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); };
})();

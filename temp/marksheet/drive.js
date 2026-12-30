/* Google Drive backup. Stays connected until the user presses Disconnect. */
(function () {
  const CLIENT_ID = "649212085073-hc5ihl2poi8h4l6q6r854352jk4l2oip.apps.googleusercontent.com";
  const SCOPE = "https://www.googleapis.com/auth/drive.file";
  const NAME = "Sample Marksheet Backup.json";
  const META = "marksheet_drive_v1";
  const KEYS = [CONFIG_KEY, ALL_CLASSES_KEY, ACTIVE_CLASS_KEY, STORAGE_KEY];

  let meta = {};
  try { meta = JSON.parse(localStorage.getItem(META)) || {}; } catch (e) {}
  const keep = () => localStorage.setItem(META, JSON.stringify(meta));
  const valid = () => meta.token && Date.now() < meta.exp - 60000;
  let client, busy = false, again = false, changes = 0, timer, asked = false;

  /* menu section */
  const box = document.createElement("div");
  box.style.cssText = "margin-bottom:10px;font-size:13px";
  box.innerHTML = '<button type="button" class="btn-save" style="width:100%;margin:4px 0"></button><div></div>';
  document.querySelector("#drawer .drawer-body").prepend(box);
  const btn = box.firstChild, note = box.lastChild;
  function paint(text) {
    btn.textContent = meta.on ? "Disconnect Drive" : "Connect with Drive";
    note.textContent = text || (!meta.on ? "Data is saved only on this device." :
      !valid() ? "Connected. Tap anywhere to refresh Google sign-in." :
      meta.dirty ? "Connected. Waiting to back up." : "Connected. Backed up to Drive.");
  }

  /* watch for data changes */
  const set = window.storageSet, remove = window.storageRemove;
  function changed(key) {
    if (!KEYS.includes(key)) return;
    changes++; meta.dirty = true; keep(); asked = false;
    clearTimeout(timer); timer = setTimeout(sync, 1500); paint();
  }
  window.storageSet = (k, v) => { const old = storageGet(k); set(k, v); if (old !== String(v)) changed(k); };
  window.storageRemove = k => { const had = storageGet(k) !== null; remove(k); if (had) changed(k); };

  /* Google sign-in */
  function loadGoogle() {
    if (client || document.getElementById("gsi")) return;
    const s = document.createElement("script");
    s.id = "gsi"; s.src = "https://accounts.google.com/gsi/client";
    s.onload = () => {
      client = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID, scope: SCOPE,
        callback: r => {
          if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return paint("Drive permission was not given.");
          meta.on = true; meta.token = r.access_token; meta.exp = Date.now() + r.expires_in * 1000;
          keep(); paint(); sync();
        },
        error_callback: () => paint("Google sign-in was closed. Reopen the app to try again.")
      });
    };
    s.onerror = () => s.remove();
    document.head.appendChild(s);
  }

  async function api(url, options = {}) {
    const res = await fetch("https://www.googleapis.com/" + url, {
      ...options, cache: "no-store",
      headers: { Authorization: "Bearer " + meta.token, ...options.headers }
    });
    if (res.status === 401) { meta.exp = 0; keep(); }
    if (!res.ok) throw new Error("Drive " + res.status);
    return res.json();
  }

  const snapshot = () => Object.fromEntries(KEYS.map(k => [k, storageGet(k)]).filter(x => x[1] !== null));

  /* keeps both sides; this device wins when the same record differs */
  function merge(remote, local) {
    const out = { ...remote, ...local };
    [ALL_CLASSES_KEY, STORAGE_KEY].forEach(k => {
      if (remote[k] && local[k]) out[k] = JSON.stringify({ ...JSON.parse(remote[k]), ...JSON.parse(local[k]) });
    });
    return out;
  }

  function apply(data) {
    let diff = false;
    KEYS.forEach(k => {
      const now = storageGet(k), next = data[k] ?? null;
      if (now === next) return;
      diff = true;
      next === null ? remove(k) : set(k, next);
    });
    return diff;
  }

  async function sync() {
    if (!meta.on || !valid() || !navigator.onLine) return paint();
    if (busy) { again = true; return; }
    busy = true; paint("Syncing with Drive…");
    let reload = false, failed = false;
    try {
      const q = encodeURIComponent("name='" + NAME + "' and trashed=false");
      let file = (await api("drive/v3/files?q=" + q + "&orderBy=modifiedTime desc&fields=files(id,modifiedTime)")).files[0];
      let upload = meta.dirty || !file;
      if (file && file.modifiedTime !== meta.stamp) {
        const remote = await api("drive/v3/files/" + file.id + "?alt=media");
        const both = meta.dirty || !meta.stamp;
        reload = apply(both ? merge(remote, snapshot()) : remote);
        upload = both;
      }
      if (!file) file = await api("drive/v3/files", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: NAME, mimeType: "application/json" })
      });
      const seen = changes;
      if (upload) file.modifiedTime = (await api("upload/drive/v3/files/" + file.id + "?uploadType=media&fields=modifiedTime", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(snapshot())
      })).modifiedTime;
      meta.stamp = file.modifiedTime;
      meta.dirty = seen !== changes;
      keep();
    } catch (e) { failed = true; }
    busy = false;
    if (reload) return location.reload();
    paint(failed ? "Could not sync. Your data is still on this device." : "");
    if (again || (!failed && meta.dirty)) { again = false; timer = setTimeout(sync, 1500); }
  }

  btn.onclick = e => {
    e.stopPropagation();
    if (meta.on) {
      if (!confirm("Disconnect Google Drive? Data stays on this device and in your Drive.")) return;
      if (valid() && window.google) google.accounts.oauth2.revoke(meta.token);
      meta = {}; keep(); paint();
    } else if (client) client.requestAccessToken();
    else { loadGoogle(); paint("Loading Google sign-in. Check your internet, then tap again."); }
  };

  /* Google tokens last about an hour; renewing needs a tap */
  document.addEventListener("click", () => {
    if (meta.on && !valid() && client && !asked && navigator.onLine) {
      asked = true; client.requestAccessToken({ prompt: "" });
    }
  }, true);

  window.addEventListener("online", () => { loadGoogle(); sync(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { asked = false; sync(); } });
  paint(); loadGoogle(); sync();
})();

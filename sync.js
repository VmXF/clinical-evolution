// Sincronização opcional entre aparelhos via Google Apps Script + Drive do próprio usuário.
// Isolado: usa apenas window.AppBridge. Sem configuração (URL + senha) não faz nada.
(() => {
  "use strict";
  const CONFIG_KEY = "me-sync-config";
  const TOMBSTONE_DAYS = 180;
  const bridge = () => window.AppBridge;
  const $ = selector => document.querySelector(selector);

  let config = loadConfig();
  let busy = false;
  let suppress = false;
  let pendingTimer = null;
  let lastAttempt = 0;
  let status = { kind: "idle", text: "" };

  // ---------- utilidades ----------
  function loadConfig() {
    try { return JSON.parse(localStorage.getItem(CONFIG_KEY) || "null"); } catch (_) { return null; }
  }
  function saveConfig(next) {
    config = next;
    try {
      if (next) localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
      else localStorage.removeItem(CONFIG_KEY);
    } catch (_) { /* sem armazenamento */ }
  }
  const enabled = () => Boolean(config && config.url && config.secret);

  function stable(value) {
    if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
    if (value && typeof value === "object") {
      return "{" + Object.keys(value).sort().filter(k => value[k] !== undefined).map(k => JSON.stringify(k) + ":" + stable(value[k])).join(",") + "}";
    }
    return JSON.stringify(value);
  }
  function hash(text) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  const EPOCH = "1970-01-01T00:00:00.000Z";
  const nowISO = () => new Date().toISOString();

  // ---------- registros (uma "linha" sincronizável por item) ----------
  const CHILD = { e: "evolutions", n: "pendings", c: "condutas", a: "antibiotics", r: "prescriptions" };
  const BASE_EXCLUDE = new Set(Object.values(CHILD));

  const up = v => String(v || "").trim().toUpperCase();
  const libKey = item => "l:" + hash([item.block, item.name, item.dose, item.via, item.interval].map(up).join("|"));

  function localRecords(state) {
    const out = new Map();
    (state.beds || []).forEach(bed => out.set("b:" + bed, String(bed)));
    (state.rxLibrary || []).forEach(item => { if (item && item.name) out.set(libKey(item), item); });
    if (state.emailClinics) out.set("cfg:emailClinics", state.emailClinics);
    (state.patients || []).forEach(patient => {
      const base = {};
      Object.keys(patient).forEach(k => { if (!BASE_EXCLUDE.has(k)) base[k] = patient[k]; });
      out.set("p:" + patient.id, base);
      Object.entries(CHILD).forEach(([letter, field]) => {
        (patient[field] || []).forEach(item => { if (item && item.id) out.set(`${letter}:${patient.id}:${item.id}`, item); });
      });
    });
    return out;
  }

  // Detecta mudanças locais por conteúdo (hash) e carimba data/hora; apagados viram "tombstones".
  function scan(state) {
    const meta = state.syncMeta || (state.syncMeta = {});
    const now = nowISO();
    const current = localRecords(state);
    current.forEach((value, key) => {
      const h = hash(stable(value));
      const old = meta[key];
      if (!old) {
        meta[key] = { h, ts: (value && (value.updatedAt || value.createdAt)) || EPOCH };
      } else if (old.d || old.h !== h) {
        meta[key] = { h, ts: now };
      }
    });
    const limit = Date.now() - TOMBSTONE_DAYS * 86400000;
    Object.keys(meta).forEach(key => {
      if (current.has(key)) return;
      if (!meta[key].d) meta[key] = { d: true, ts: now };
      else if (Date.parse(meta[key].ts) < limit) delete meta[key];
    });
    return current;
  }

  function buildDoc(state, current) {
    const records = {};
    Object.entries(state.syncMeta).forEach(([key, m]) => {
      records[key] = m.d ? { d: true, ts: m.ts } : { ts: m.ts, h: m.h, v: current.get(key) };
    });
    return { v: 1, records };
  }

  function merge(localDoc, remoteDoc) {
    const merged = {};
    const keys = new Set([...Object.keys(localDoc.records), ...Object.keys((remoteDoc && remoteDoc.records) || {})]);
    const remote = (remoteDoc && remoteDoc.records) || {};
    keys.forEach(key => {
      const l = localDoc.records[key], r = remote[key];
      if (!l) merged[key] = r;
      else if (!r) merged[key] = l;
      else merged[key] = Date.parse(l.ts) > Date.parse(r.ts) ? l : r; // empate: vale o remoto
    });
    return merged;
  }

  function replaceContents(target, source) {
    Object.keys(target).forEach(k => { if (!(k in source)) delete target[k]; });
    Object.assign(target, source);
  }

  // Aplica ao estado local só o que veio do remoto e é diferente. Retorna true se mudou algo.
  function apply(state, merged, localDoc) {
    let changed = false;
    const differs = key => {
      const m = merged[key], l = localDoc.records[key];
      return !l || (m !== l && (Boolean(m.d) !== Boolean(l.d) || m.ts !== l.ts || m.h !== l.h));
    };
    const live = key => merged[key] && !merged[key].d;

    // leitos
    const beds = (state.beds || []).filter(bed => !(merged["b:" + bed] && merged["b:" + bed].d));
    Object.keys(merged).filter(k => k.startsWith("b:") && live(k)).forEach(k => {
      const bed = k.slice(2);
      if (!beds.includes(bed)) beds.push(bed);
    });
    if (beds.length !== (state.beds || []).length || beds.some((b, i) => b !== state.beds[i])) { state.beds = beds; changed = true; }

    // biblioteca de prescrição
    const lib = Array.isArray(state.rxLibrary) ? state.rxLibrary : [];
    const libKeys = Object.keys(merged).filter(k => k.startsWith("l:"));
    if (libKeys.some(differs)) {
      const next = lib.filter(item => !(merged[libKey(item)] && merged[libKey(item)].d));
      libKeys.filter(live).forEach(k => {
        const value = merged[k].v;
        if (!next.some(item => libKey(item) === k)) next.push(value);
      });
      state.rxLibrary = next;
      changed = true;
    }
    if (merged["cfg:emailClinics"] && live("cfg:emailClinics") && differs("cfg:emailClinics")) {
      state.emailClinics = merged["cfg:emailClinics"].v; changed = true;
    }

    // pacientes e filhos
    const livePids = new Set(Object.keys(merged).filter(k => k.startsWith("p:") && live(k)).map(k => k.slice(2)));
    const before = state.patients.length;
    state.patients = state.patients.filter(p => livePids.has(p.id));
    if (state.patients.length !== before) changed = true;
    livePids.forEach(pid => {
      let patient = state.patients.find(p => p.id === pid);
      if (!patient) {
        patient = { evolutions: [], pendings: [], condutas: [], antibiotics: [], prescriptions: [] };
        Object.assign(patient, merged["p:" + pid].v);
        state.patients.push(patient);
        changed = true;
      } else if (differs("p:" + pid)) {
        const keep = {};
        Object.values(CHILD).forEach(f => { keep[f] = patient[f]; });
        replaceContents(patient, { ...merged["p:" + pid].v, ...keep });
        changed = true;
      }
      Object.entries(CHILD).forEach(([letter, field]) => {
        const prefix = `${letter}:${pid}:`;
        const keys = Object.keys(merged).filter(k => k.startsWith(prefix));
        if (!keys.some(differs) && !(patient[field] || []).some(item => merged[prefix + item.id] && merged[prefix + item.id].d)) return;
        const arr = Array.isArray(patient[field]) ? patient[field] : (patient[field] = []);
        for (let i = arr.length - 1; i >= 0; i--) {
          const m = merged[prefix + arr[i].id];
          if (m && m.d) { arr.splice(i, 1); changed = true; }
        }
        keys.filter(live).forEach(k => {
          const value = merged[k].v;
          const idx = arr.findIndex(item => item.id === value.id);
          if (idx >= 0) { if (differs(k)) { replaceContents(arr[idx], value); changed = true; } }
          else { arr.push(value); changed = true; }
        });
      });
    });

    // meta = o que foi mesclado (recalcula hash do valor real local)
    const now = localRecords(state);
    state.syncMeta = {};
    Object.entries(merged).forEach(([k, m]) => {
      if (m.d) state.syncMeta[k] = { d: true, ts: m.ts };
      else if (now.has(k)) state.syncMeta[k] = { h: hash(stable(now.get(k))), ts: m.ts };
    });
    scan(state);
    return changed;
  }

  // ---------- rede ----------
  async function call(payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 40000);
    try {
      const response = await fetch(config.url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret: config.secret, ...payload }),
        redirect: "follow",
        signal: controller.signal
      });
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch (_) { throw new Error("O endereço não respondeu como o script de sincronização. Confira se a implantação está como \"Qualquer pessoa\"."); }
      return data;
    } finally { clearTimeout(timer); }
  }

  function setStatus(kind, text) {
    status = { kind, text };
    const line = $("#syncStatus");
    if (line) {
      line.hidden = !enabled();
      line.textContent = enabled() ? ({ ok: "☁ ", busy: "☁ ", error: "⚠ ", idle: "☁ " }[kind] || "") + text : "";
      line.dataset.kind = kind;
    }
    const panel = $("#syncPanelStatus");
    if (panel) panel.textContent = enabled() ? text : "Desativada neste aparelho (nada sai daqui até você conectar).";
  }

  const hhmm = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  function userIsBusy() {
    const gen = $("#generatorScreen"), rx = $("#prescriptionScreen");
    if ((gen && !gen.hidden) || (rx && !rx.hidden)) return true;
    if (document.querySelector(".manager-modal-backdrop")) return true;
    const el = document.activeElement;
    return Boolean(el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && !el.closest("#syncPanel"));
  }

  async function syncNow({ manual = false } = {}) {
    const app = bridge();
    if (!enabled() || !app || !app.ready || busy) return;
    if (!manual && userIsBusy()) { schedule(15000); return; }
    busy = true; lastAttempt = Date.now();
    setStatus("busy", "Sincronizando…");
    try {
      const state = app.state;
      for (let attempt = 0; attempt < 4; attempt++) {
        const current = scan(state);
        const localDoc = buildDoc(state, current);
        const got = await call({ action: "get" });
        if (!got.ok) throw new Error(got.error === "unauthorized" ? "Senha incorreta." : (got.error || "Erro no script."));
        const merged = merge(localDoc, got.doc);
        const canApply = !userIsBusy();
        let changed = false;
        if (canApply) {
          suppress = true;
          try {
            changed = apply(state, merged, localDoc);
            if (changed) { await app.persist(); app.refreshView(); }
          } finally { suppress = false; }
        }
        const remote = (got.doc && got.doc.records) || {};
        const needPush = Object.keys(merged).some(k => !remote[k] || remote[k].ts !== merged[k].ts || Boolean(remote[k].d) !== Boolean(merged[k].d));
        if (!needPush) break;
        const put = await call({ action: "put", baseRev: got.rev, doc: { v: 1, records: merged } });
        if (put.ok) break;
        if (put.error !== "conflict" && put.error !== "busy") throw new Error(put.error || "Erro ao enviar.");
        if (attempt === 3) throw new Error("Outro aparelho está sincronizando. Tente novamente.");
      }
      config.last = nowISO(); saveConfig(config);
      setStatus("ok", `Sincronizado às ${hhmm()}`);
      if (manual) app.showToast("Sincronizado.");
    } catch (error) {
      const offline = !navigator.onLine || /fetch|network|abort/i.test(String(error.message));
      setStatus("error", offline ? "Sem conexão. Tenta de novo quando voltar." : error.message);
      if (manual) app.showToast(offline ? "Sem conexão." : error.message);
    } finally { busy = false; }
  }

  function schedule(ms = 6000) {
    if (!enabled()) return;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => syncNow(), ms);
  }

  // ---------- configuração / interface ----------
  function randomSecret() {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(32);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
    return Array.from(bytes, b => chars[b % chars.length]).join("");
  }
  function pairingCode() { return "ME1." + btoa(unescape(encodeURIComponent(JSON.stringify({ u: config.url, s: config.secret })))); }
  function parsePairing(text) {
    if (!text.startsWith("ME1.")) return null;
    try { const o = JSON.parse(decodeURIComponent(escape(atob(text.slice(4))))); return o.u && o.s ? { url: o.u, secret: o.s } : null; } catch (_) { return null; }
  }
  async function scriptFor(secret) {
    const response = await fetch("apps-script/Code.gs", { cache: "no-cache" });
    return (await response.text()).replace("__SECRET__", secret);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {
      const area = document.createElement("textarea"); area.value = text; document.body.append(area); area.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (_) { ok = false; } area.remove(); return ok;
    }
  }

  function renderPanel() {
    const urlInput = $("#syncUrl"), secretInput = $("#syncSecret");
    if (!urlInput) return;
    if (enabled() && !urlInput.value) { urlInput.value = config.url; secretInput.value = config.secret; }
    $("#syncOffActions").hidden = enabled();
    $("#syncOnActions").hidden = !enabled();
    if (!enabled()) setStatus("idle", "");
  }

  function bind() {
    const app = bridge();
    const $$ = id => document.getElementById(id);
    if (!$$("syncPanel")) return;
    $$("syncGenSecret").addEventListener("click", () => { $$("syncSecret").value = randomSecret(); $$("syncSecret").type = "text"; app.showToast("Senha gerada. Agora copie o script."); });
    $$("syncCopyScript").addEventListener("click", async () => {
      const secret = $$("syncSecret").value.trim();
      if (secret.length < 16) { app.showToast("Gere ou digite uma senha com 16+ caracteres."); return; }
      let text;
      try { text = await scriptFor(secret); } catch (_) { app.showToast("Não consegui carregar o script. Abra o app online uma vez."); return; }
      app.showToast((await copy(text)) ? "Script copiado com a sua senha." : "Não consegui copiar.");
    });
    $$("syncSave").addEventListener("click", async () => {
      let url = $$("syncUrl").value.trim(), secret = $$("syncSecret").value.trim();
      const pair = parsePairing(url);
      if (pair) { url = pair.url; secret = pair.secret; $$("syncUrl").value = url; $$("syncSecret").value = secret; }
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url)) { app.showToast("O endereço deve terminar em /exec e começar com https://script.google.com/macros/s/"); return; }
      if (secret.length < 16) { app.showToast("A senha precisa ter 16+ caracteres."); return; }
      saveConfig({ url, secret });
      try {
        const res = await call({ action: "ping" });
        if (!res.ok) throw new Error(res.error === "unauthorized" ? "Senha diferente da que está no script." : (res.error || "Falha."));
      } catch (error) {
        saveConfig(null); setStatus("error", error.message); app.showToast(error.message); renderPanel(); return;
      }
      renderPanel(); app.showToast("Conectado. Sincronizando…");
      syncNow({ manual: true });
    });
    $$("syncNow").addEventListener("click", () => syncNow({ manual: true }));
    $$("syncCopyPair").addEventListener("click", async () => app.showToast((await copy(pairingCode())) ? "Código copiado. Cole no campo do endereço no outro aparelho." : "Não consegui copiar."));
    $$("syncOff").addEventListener("click", () => {
      if (!confirm("Desativar a sincronização neste aparelho? Os dados daqui e do Drive permanecem.")) return;
      saveConfig(null); app.state.syncMeta = {}; $$("syncUrl").value = ""; $$("syncSecret").value = ""; renderPanel(); setStatus("idle", ""); app.persist();
    });
    renderPanel();
  }

  window.addEventListener("app:persisted", () => {
    if (!enabled() || suppress) return;
    try { scan(bridge().state); } catch (_) { /* ignora */ }
    schedule(6000);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && enabled() && Date.now() - lastAttempt > 20000) schedule(800);
  });
  window.addEventListener("online", () => schedule(1500));
  setInterval(() => { if (document.visibilityState === "visible" && enabled() && Date.now() - lastAttempt > 90000) syncNow(); }, 30000);

  function start() {
    bind();
    if (enabled()) { setStatus("idle", config.last ? "Última sincronização " + new Date(config.last).toLocaleString("pt-BR", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "Aguardando…"); schedule(1500); }
  }
  if (bridge() && bridge().ready) start(); else window.addEventListener("app:ready", start, { once: true });

  window.Sync = { syncNow, scan, merge, apply, buildDoc, localRecords, stable, hash, enabled, _config: () => config };
})();

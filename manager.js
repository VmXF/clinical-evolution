(() => {
  "use strict";

  const DB_NAME = "minha-enfermaria-local";
  const DB_VERSION = 1;
  const STORE_NAME = "app";
  const STATE_KEY = "state";
  const BACKUP_HANDLE_KEY = "external-backup-file-handle";
  const EXPORT_DIR_KEY = "export-folder-handle";
  const DEFAULT_BEDS = ["101", "102", "103"];
  const WARDS = [
    { id: "cmm", label: "CMM", title: "Clínica Médica Masculina", from: 401, to: 431 },
    { id: "cmf", label: "CMF", title: "Clínica Médica Feminina", from: 601, to: 631 }
  ];
  const wardOfBed = bed => {
    if (!/^\d+$/.test(String(bed))) return "outros";
    const number = Number(bed);
    return WARDS.find(ward => number >= ward.from && number <= ward.to)?.id || "outros";
  };
  const seedBeds = () => WARDS.flatMap(ward => Array.from({ length: ward.to - ward.from + 1 }, (_, index) => String(ward.from + index)));
  const ANTIBIOTICS = [
    "Amicacina", "Amoxicilina/Clavulanato", "Ampicilina", "Ampicilina/Sulbactam",
    "Azitromicina", "Bactrim", "Cefalotina", "Cefazolina", "Cefepime", "Ceftriaxona",
    "Cefuroxima", "Ciprofloxacina", "Claritromicina", "Clindamicina", "Daptomicina",
    "Gentamicina", "Imipenem", "Levofloxacina", "Linezolida", "Meropenem", "Metronidazol",
    "Moxifloxacina", "Oxacilina", "Penicilina cristalina", "Piperacilina/Tazobactam",
    "Polimixina B", "Rifampicina", "Teicoplanina", "Tigeciclina", "Vancomicina"
  ];

  const $ = selector => document.querySelector(selector);
  let db;
  let state = { beds: seedBeds(), patients: [], wardsSeeded: true };
  let currentPatientId = null;
  let modalCleanup = null;
  let externalBackupHandle = null;
  let externalBackupWriting = false;
  let externalBackupPending = false;
  let externalBackupLastSavedAt = null;
  let externalBackupStatus = "unconfigured";
  let storageIsPersistent = null;

  function uid() {
    return window.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function localISO(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseISO(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return null;
    const [y, m, d] = iso.split("-").map(Number);
    const result = new Date(Date.UTC(y, m - 1, d));
    return Number.isNaN(result.getTime()) ? null : result;
  }

  function dayNumber(admissionDate, referenceDate = localISO()) {
    const start = parseISO(admissionDate);
    const end = parseISO(referenceDate);
    if (!start || !end) return null;
    return Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
  }

  function fmtDate(iso) {
    const date = parseISO(iso);
    if (!date) return "Data não informada";
    return `${String(date.getUTCDate()).padStart(2, "0")}/${String(date.getUTCMonth() + 1).padStart(2, "0")}/${date.getUTCFullYear()}`;
  }

  function toShortDate(iso) {
    const date = parseISO(iso);
    if (!date) return "";
    return `${String(date.getUTCDate()).padStart(2, "0")}/${String(date.getUTCMonth() + 1).padStart(2, "0")}/${String(date.getUTCFullYear()).slice(-2)}`;
  }

  function toDayMonth(iso) {
    const date = parseISO(iso);
    if (!date) return "";
    return `${String(date.getUTCDate()).padStart(2, "0")}/${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function getPatient(id) {
    return state.patients.find(patient => patient.id === id) || null;
  }

  function activePatients() {
    return state.patients.filter(patient => patient.status !== "archived");
  }

  function latestEvolution(patient) {
    return [...patient.evolutions]
      .filter(item => String(item.text || "").trim())
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0] || null;
  }

  function evolvedOn(patient, date = localISO()) {
    return patient.evolutions.some(item => item.date === date);
  }

  // Dia do antibiótico: dose contínua conta o dia do início como D0; dose única conta como D1.
  function antibioticDay(item, date) {
    const count = dayNumber(item.startDate, date);
    if (count === null) return null;
    return item.singleDose ? count : count - 1;
  }

  const antibioticBase = item => (item.singleDose ? 1 : 0);

  // Antibióticos em uso na data informada, sempre com o D0 (ou D1) do início entre parênteses.
  function antibioticEntries(patient, date) {
    return (patient.antibiotics || [])
      .filter(item => parseISO(item.startDate) && item.startDate <= date && (item.status === "active" || (item.endDate && item.endDate >= date)))
      .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
      .map(item => {
        const ended = item.status !== "active" && item.endDate === date;
        return {
          id: item.id,
          name: item.name,
          day: antibioticDay(item, date),
          base: antibioticBase(item),
          start: item.startDate,
          singleDose: Boolean(item.singleDose),
          note: ended ? (item.status === "suspended" ? " (suspenso)" : " (finalizado)") : ""
        };
      });
  }

  function antibioticsOn(patient, date) {
    return antibioticEntries(patient, date)
      .map(item => `${item.name} D${item.day} (D${item.base} ${toShortDate(item.start)})${item.note}`);
  }

  function latestConducts(patient, beforeDate = null) {
    const items = (patient.condutas || []).filter(item => parseISO(item.date) && (!beforeDate || item.date < beforeDate));
    if (!items.length) return { date: null, texts: [] };
    const date = items.map(item => item.date).sort().pop();
    const texts = items.filter(item => item.date === date)
      .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")))
      .map(item => item.text).filter(Boolean);
    return { date, texts };
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
      area.remove();
      return ok;
    }
  }

  function normalizePatient(patient) {
    return {
      ...patient,
      evolutions: Array.isArray(patient.evolutions) ? patient.evolutions : [],
      pendings: Array.isArray(patient.pendings) ? patient.pendings : [],
      condutas: Array.isArray(patient.condutas) ? patient.condutas : [],
      antibiotics: Array.isArray(patient.antibiotics) ? patient.antibiotics : [],
      prescriptions: Array.isArray(patient.prescriptions) ? patient.prescriptions : [],
      sheetInfo: patient.sheetInfo && typeof patient.sheetInfo === "object" ? patient.sheetInfo : {}
    };
  }

  const DEFAULT_CLINICS = {
    masculina: "enfermariacmmasculina@gmail.com",
    feminina: "clinicafemininahac@gmail.com"
  };
  const clinicEmails = () => ({ ...DEFAULT_CLINICS, ...(state.emailClinics || {}) });

  function normalizeState(savedState) {
    let beds = Array.isArray(savedState.beds) ? savedState.beds.map(String) : [];
    if (!savedState.wardsSeeded) {
      // Primeira vez com as abas CMM/CMF: acrescenta 401–430 e 601–630; os leitos padrão antigos (101–103) só ficam se tiverem paciente.
      const occupied = new Set((savedState.patients || []).map(patient => String(patient.bed)));
      beds = beds.filter(bed => !DEFAULT_BEDS.includes(bed) || occupied.has(bed));
      seedBeds().forEach(bed => { if (!beds.includes(bed)) beds.push(bed); });
    }
    if ((savedState.bedsVersion || 1) < 2) {
      ["431", "631"].forEach(bed => { if (!beds.includes(bed)) beds.push(bed); });
    }
    return {
      ...savedState,
      wardsSeeded: true,
      bedsVersion: 2,
      emailClinics: { ...DEFAULT_CLINICS, ...(savedState.emailClinics || {}) },
      beds,
      patients: Array.isArray(savedState.patients) ? savedState.patients.map(normalizePatient) : []
    };
  }

  function withTimeout(promise, milliseconds, message) {
    let timeoutId;
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error(message)), milliseconds);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
  }

  function openDatabase() {
    const opening = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("Este navegador não disponibiliza IndexedDB."));
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
      request.onerror = () => reject(request.error || new Error("Falha ao abrir o armazenamento local."));
      request.onblocked = () => reject(new Error("O armazenamento está bloqueado por outra aba do aplicativo. Feche outras abas abertas e recarregue a página."));
    });
    return withTimeout(opening, 10000, "O armazenamento local demorou mais que o esperado para abrir. Feche outras abas do aplicativo e recarregue a página.");
  }

  function readState() {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(STATE_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Falha ao ler os dados locais."));
    });
  }

  function readAppValue(key) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(key);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error || new Error("Falha ao ler a configuração local."));
    });
  }

  function writeAppValue(key, value) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(value, key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Falha ao gravar a configuração local."));
      transaction.onabort = () => reject(transaction.error || new Error("Gravação da configuração cancelada."));
    });
  }

  function makeBackupPayload() {
    return { app: "Minha Enfermaria", version: 2, exportedAt: new Date().toISOString(), state };
  }

  function persist() {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(state, STATE_KEY);
      transaction.oncomplete = () => {
        resolve();
        window.dispatchEvent(new Event("app:persisted"));
        scheduleExternalBackup();
      };
      transaction.onerror = () => reject(transaction.error || new Error("Falha ao gravar os dados locais."));
      transaction.onabort = () => reject(transaction.error || new Error("Gravação local cancelada."));
    });
  }

  function showToast(message) {
    let toast = $("#managerToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "managerToast";
      toast.className = "manager-toast";
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function updateExternalBackupUI() {
    const button = $("#configureExternalBackupButton");
    const changeButton = $("#changeExternalBackupButton");
    const notice = $("#externalBackupNotice");
    if (!button || !notice) return;

    changeButton.hidden = !externalBackupHandle;
    if (!externalBackupHandle) {
      button.textContent = "Configurar backup automático";
      notice.textContent = "Nenhum arquivo externo configurado. Escolha um arquivo JSON em uma pasta do celular para receber as cópias automáticas.";
      notice.dataset.status = "off";
      return;
    }

    if (externalBackupStatus === "active") {
      button.textContent = "Sincronizar backup agora";
      const when = externalBackupLastSavedAt ? ` · Última cópia: ${externalBackupLastSavedAt.toLocaleString("pt-BR")}` : "";
      notice.textContent = `Backup automático ativo: ${externalBackupHandle.name || "arquivo JSON"}${when}.`;
      notice.dataset.status = "ok";
    } else if (externalBackupStatus === "syncing") {
      button.textContent = "Backup automático ativo";
      notice.textContent = `Atualizando ${externalBackupHandle.name || "o arquivo JSON"}…`;
      notice.dataset.status = "pending";
    } else if (externalBackupStatus === "permission") {
      button.textContent = "Reautorizar backup automático";
      notice.textContent = `Arquivo configurado: ${externalBackupHandle.name || "backup JSON"}. O Chrome precisa que você autorize novamente o acesso para continuar atualizando o arquivo.`;
      notice.dataset.status = "warn";
    } else {
      button.textContent = "Tentar backup automático novamente";
      notice.textContent = `Arquivo configurado: ${externalBackupHandle.name || "backup JSON"}, mas a última gravação falhou. ${externalBackupStatus === "error" ? "Verifique se o arquivo ou a pasta continuam disponíveis." : ""}`;
      notice.dataset.status = "warn";
    }
  }

  function updateStorageProtectionUI() {
    const notice = $("#storageNotice");
    const button = $("#protectStorageButton");
    if (!notice) return;
    if (storageIsPersistent === true) {
      notice.textContent = "Armazenamento local protegido contra remoção automática por pressão de espaço. A exclusão manual dos dados do site continua podendo apagá-los.";
      notice.dataset.status = "ok";
      if (button) button.hidden = true;
    } else if (storageIsPersistent === false) {
      notice.textContent = "Proteção persistente não concedida pelo navegador. O backup externo automático é recomendado.";
      notice.dataset.status = "warn";
      if (button) button.hidden = false;
    } else {
      notice.textContent = "Verificando proteção do armazenamento local…";
      notice.dataset.status = "pending";
    }
  }

  async function refreshStorageProtection(requestProtection = false) {
    if (!navigator.storage || typeof navigator.storage.persisted !== "function") {
      storageIsPersistent = null;
      const notice = $("#storageNotice");
      if (notice) {
        notice.textContent = "Este navegador não disponibiliza a verificação de armazenamento persistente.";
        notice.dataset.status = "warn";
      }
      const button = $("#protectStorageButton");
      if (button) button.hidden = true;
      return;
    }
    try {
      let persisted = await navigator.storage.persisted();
      if (!persisted && requestProtection && typeof navigator.storage.persist === "function") {
        persisted = await navigator.storage.persist();
      }
      storageIsPersistent = Boolean(persisted);
    } catch (_) {
      storageIsPersistent = false;
    }
    updateStorageProtectionUI();
  }

  async function protectLocalStorage() {
    await refreshStorageProtection(true);
    showToast(storageIsPersistent ? "Proteção persistente concedida." : "O navegador não concedeu a proteção persistente.");
  }

  async function loadExternalBackupHandle() {
    try {
      externalBackupHandle = await readAppValue(BACKUP_HANDLE_KEY);
      if (!externalBackupHandle) {
        externalBackupStatus = "unconfigured";
        updateExternalBackupUI();
        return;
      }
      const permission = typeof externalBackupHandle.queryPermission === "function"
        ? await externalBackupHandle.queryPermission({ mode: "readwrite" })
        : "prompt";
      externalBackupStatus = permission === "granted" ? "active" : "permission";
      updateExternalBackupUI();
      if (permission === "granted") scheduleExternalBackup();
    } catch (_) {
      externalBackupStatus = "error";
      updateExternalBackupUI();
    }
  }

  async function writeExternalBackupFile(handle) {
    const writable = await handle.createWritable();
    try {
      await writable.write(JSON.stringify(makeBackupPayload(), null, 2));
      await writable.close();
      externalBackupLastSavedAt = new Date();
      externalBackupStatus = "active";
      updateExternalBackupUI();
    } catch (error) {
      try { await writable.abort(); } catch (_) { /* mantém o erro original */ }
      throw error;
    }
  }

  function scheduleExternalBackup() {
    if (!externalBackupHandle) return;
    externalBackupPending = true;
    if (externalBackupStatus !== "permission" && externalBackupStatus !== "error") externalBackupStatus = "syncing";
    updateExternalBackupUI();
    if (!externalBackupWriting) void processExternalBackupQueue();
  }

  async function processExternalBackupQueue() {
    if (externalBackupWriting || !externalBackupHandle) return;
    externalBackupWriting = true;
    try {
      while (externalBackupPending && externalBackupHandle) {
        externalBackupPending = false;
        const handle = externalBackupHandle;
        const permission = typeof handle.queryPermission === "function"
          ? await handle.queryPermission({ mode: "readwrite" })
          : "prompt";
        if (permission !== "granted") {
          externalBackupStatus = "permission";
          updateExternalBackupUI();
          break;
        }
        try {
          await writeExternalBackupFile(handle);
        } catch (error) {
          externalBackupStatus = "error";
          updateExternalBackupUI();
          console.warn("Backup externo não atualizado:", error);
          break;
        }
      }
    } catch (error) {
      externalBackupStatus = "error";
      updateExternalBackupUI();
      console.warn("Falha na rotina de backup externo:", error);
    } finally {
      externalBackupWriting = false;
      if (externalBackupPending && externalBackupHandle) void processExternalBackupQueue();
    }
  }

  function externalBackupPickerOptions() {
    return {
      id: "minha-enfermaria-backup",
      suggestedName: "backup-minha-enfermaria.json",
      types: [{
        description: "Backup da Minha Enfermaria (JSON)",
        accept: { "application/json": [".json"] }
      }]
    };
  }

  async function chooseExternalBackupFile() {
    if (typeof window.showSaveFilePicker !== "function") {
      showToast("Este navegador não permite gravação automática em arquivo. Use Exportar backup manual.");
      return;
    }
    try {
      // O seletor é chamado diretamente a partir do clique do usuário.
      const handle = await window.showSaveFilePicker(externalBackupPickerOptions());
      externalBackupHandle = handle;
      await writeAppValue(BACKUP_HANDLE_KEY, handle);
      externalBackupStatus = "active";
      updateExternalBackupUI();
      scheduleExternalBackup();
      showToast("Arquivo externo configurado. As próximas alterações serão copiadas automaticamente enquanto a permissão estiver ativa.");
    } catch (error) {
      if (error?.name !== "AbortError") {
        externalBackupStatus = "error";
        updateExternalBackupUI();
        showToast(error.message || "Não foi possível configurar o arquivo de backup.");
      }
    }
  }

  async function manageExternalBackup() {
    if (!externalBackupHandle) {
      await chooseExternalBackupFile();
      return;
    }
    try {
      // requestPermission é invocado pelo gesto explícito do usuário.
      const permission = await externalBackupHandle.requestPermission({ mode: "readwrite" });
      if (permission !== "granted") {
        externalBackupStatus = "permission";
        updateExternalBackupUI();
        showToast("O acesso ao arquivo não foi autorizado.");
        return;
      }
      externalBackupStatus = "active";
      updateExternalBackupUI();
      scheduleExternalBackup();
      showToast("Permissão concedida. O backup será atualizado agora e nas próximas alterações.");
    } catch (error) {
      externalBackupStatus = "error";
      updateExternalBackupUI();
      showToast(error.message || "Não foi possível atualizar o backup externo.");
    }
  }

  async function changeExternalBackupFile() {
    await chooseExternalBackupFile();
  }

  function showModal(title, bodyHTML, onSubmit, submitLabel = "Salvar") {
    closeModal();
    const backdrop = document.createElement("div");
    backdrop.className = "manager-modal-backdrop";
    backdrop.innerHTML = `
      <div class="manager-modal" role="dialog" aria-modal="true" aria-labelledby="managerModalTitle">
        <div class="manager-modal-head"><h2 id="managerModalTitle">${escapeHTML(title)}</h2><button type="button" class="icon-close" aria-label="Fechar">×</button></div>
        <form class="manager-modal-form">
          <div class="manager-modal-content">${bodyHTML}</div>
          <div class="manager-modal-actions"><button type="button" class="secondary cancel-modal">Cancelar</button><button type="submit" class="primary">${escapeHTML(submitLabel)}</button></div>
        </form>
      </div>`;
    document.body.append(backdrop);
    const form = backdrop.querySelector("form");
    backdrop.querySelectorAll(".icon-close,.cancel-modal").forEach(button => button.addEventListener("click", closeModal));
    backdrop.addEventListener("click", event => { if (event.target === backdrop) closeModal(); });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await onSubmit(new FormData(form), form);
      } catch (error) {
        showToast(error.message || "Não foi possível concluir a operação.");
      }
    });
    const firstInput = form.querySelector("input,select,textarea,button");
    firstInput?.focus();
    modalCleanup = () => backdrop.remove();
  }

  function closeModal() {
    if (modalCleanup) modalCleanup();
    modalCleanup = null;
  }

  function showScreen(screen) {
    $("#managerHome").hidden = screen !== "home";
    $("#patientScreen").hidden = screen !== "patient";
    $("#generatorScreen").hidden = screen !== "generator";
    const prescriptionScreen = $("#prescriptionScreen");
    if (prescriptionScreen) prescriptionScreen.hidden = screen !== "prescription";
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function wardList() {
    const hasOthers = state.beds.some(bed => wardOfBed(bed) === "outros");
    return [...WARDS, ...(hasOthers ? [{ id: "outros", label: "Outros", title: "Outros leitos" }] : [])];
  }

  function currentWard() {
    const wards = wardList();
    if (wards.some(ward => ward.id === state.homeWard)) return state.homeWard;
    const firstActive = activePatients()[0];
    return firstActive ? wardOfBed(firstActive.bed) : "cmf";
  }

  const bedsOfWard = ward => state.beds.filter(bed => wardOfBed(bed) === ward);

  function renderHome() {
    const grid = $("#bedGrid");
    grid.replaceChildren();
    const today = localISO();
    const ward = currentWard();
    const wardBeds = bedsOfWard(ward);

    $("#wardTabs").innerHTML = wardList().map(item => {
      const beds = bedsOfWard(item.id);
      const occupied = beds.filter(bed => activePatients().some(patient => patient.bed === bed)).length;
      return `<button type="button" role="tab" class="ward-tab${item.id === ward ? " active" : ""}" aria-selected="${item.id === ward}" data-ward="${item.id}"><b>${escapeHTML(item.label)}</b><small>${occupied} internado${occupied === 1 ? "" : "s"}</small></button>`;
    }).join("");

    const vacant = [];
    wardBeds.forEach(bed => {
      const patient = activePatients().find(item => item.bed === bed);
      if (!patient) { vacant.push(bed); return; }
      const done = evolvedOn(patient, today);
      const card = document.createElement("article");
      card.className = `bed-card occupied${done ? " done-today" : ""}`;
      card.dataset.bed = bed;
      const openPendings = patient.pendings.filter(item => !item.done).length;
      const abx = antibioticsOn(patient, today);
      const day = dayNumber(patient.admissionDate);
      const meta = openPendings
        ? `<b class="bed-pend">${openPendings}</b> pendência(s) aberta(s)`
        : "Sem pendências abertas";
      card.innerHTML = `
        <button type="button" class="bed-open">
          <span class="bed-number">Leito ${escapeHTML(bed)}</span>
          <span class="bed-patient">${escapeHTML(patient.label || "Paciente cadastrado")}</span>
          <span class="bed-state ${done ? "done" : "todo"}">${done ? "✓ Evoluído hoje" : "Falta evoluir"}</span>
          <span class="bed-meta">${meta}</span>
          ${abx.length ? `<span class="bed-abx">${escapeHTML(abx.join(" · "))}</span>` : ""}
          <span class="bed-day">${day && day > 0 ? `D${day}` : "Conferir DIH"}</span>
        </button>
        <button type="button" class="bed-handle" aria-label="Reordenar leito ${escapeHTML(bed)} (arraste ou use as setas)" title="Arraste para reordenar">⠿</button>`;
      card.querySelector(".bed-open").addEventListener("click", () => openPatient(patient.id));
      grid.append(card);
    });
    if (!grid.children.length) {
      grid.innerHTML = `<p class="muted-empty bed-empty">Nenhum paciente internado nesta ala. Toque em um leito vago abaixo para cadastrar.</p>`;
    }

    const vacantBox = $("#vacantBeds");
    const wasOpen = vacantBox.open;
    $("#vacantSummary").textContent = `Leitos vagos (${vacant.length})`;
    vacant.sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
    $("#vacantGrid").innerHTML = vacant.length
      ? vacant.map(bed => `<span class="vacant-chip"><button type="button" data-vacant-bed="${escapeHTML(bed)}">${escapeHTML(bed)}</button>${ward === "outros" ? `<button type="button" class="vacant-remove" data-remove-bed="${escapeHTML(bed)}" aria-label="Remover leito ${escapeHTML(bed)}">×</button>` : ""}</span>`).join("")
      : `<p class="muted-empty">Sem leitos vagos.</p>`;
    vacantBox.open = wasOpen;

    const active = activePatients().filter(patient => wardOfBed(patient.bed) === ward);
    const allOpen = active.reduce((sum, patient) => sum + patient.pendings.filter(item => !item.done).length, 0);
    const evolvedCount = active.filter(patient => evolvedOn(patient, today)).length;
    $("#activeCount").textContent = String(active.length);
    $("#openPendingCount").textContent = String(allOpen);
    $("#evolvedTodayCount").textContent = `${evolvedCount}/${active.length}`;

    const percent = active.length ? Math.round((evolvedCount / active.length) * 100) : 0;
    $("#evolvedBar").style.width = `${percent}%`;
    const todayText = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
    $("#todayLine").textContent = todayText.charAt(0).toLocaleUpperCase("pt-BR") + todayText.slice(1);

    renderArchivedPatients();
    $("#addBedButton").disabled = false;
  }

  function monthFolderLabel(isoMonth) {
    const [year, month] = isoMonth.split("-").map(Number);
    const names = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    return `${names[month - 1]}/${year}`;
  }

  function renderArchivedPatients() {
    const archivedSection = $("#archivedPatients");
    const folderWasOpen = Boolean(archivedSection.querySelector(".archive-folder")?.open);
    const openMonths = new Set([...archivedSection.querySelectorAll(".archive-month[open]")].map(el => el.dataset.month));
    const archived = state.patients.filter(patient => patient.status === "archived");
    archivedSection.hidden = archived.length === 0;
    if (!archived.length) {
      archivedSection.replaceChildren();
      return;
    }

    // A alta é a chave de organização; o ID interno permanece como identidade
    // real do registro, pois o número do leito pode ser reutilizado.
    const months = new Map();
    archived.forEach(patient => {
      const dischargeDate = parseISO(patient.dischargedAt) ? patient.dischargedAt : "sem-data";
      const monthKey = dischargeDate === "sem-data" ? "0000-00" : dischargeDate.slice(0, 7);
      if (!months.has(monthKey)) months.set(monthKey, new Map());
      const days = months.get(monthKey);
      if (!days.has(dischargeDate)) days.set(dischargeDate, []);
      days.get(dischargeDate).push(patient);
    });

    const monthHTML = [...months.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([monthKey, days]) => {
        const monthLabel = monthKey === "0000-00" ? "Data de alta não informada" : monthFolderLabel(monthKey);
        const count = [...days.values()].reduce((sum, patients) => sum + patients.length, 0);
        const dayHTML = [...days.entries()]
          .sort(([a], [b]) => b.localeCompare(a))
          .map(([date, patients]) => `
            <section class="archive-day">
              <h3>${date === "sem-data" ? "Data não informada" : fmtDate(date)}</h3>
              <div class="archive-day-list">${patients.sort((a, b) => String(a.bed).localeCompare(String(b.bed), "pt-BR", { numeric: true })).map(patient => `
                <div class="archive-entry">
                  <button type="button" class="archive-open" data-patient-id="${escapeHTML(patient.id)}">
                    <span class="archive-entry-title">Leito ${escapeHTML(patient.bed)} — Internação ${toDayMonth(patient.admissionDate)}</span>
                    ${patient.label ? `<small>${escapeHTML(patient.label)}</small>` : ""}
                  </button>
                  <button type="button" class="archive-delete" data-delete-patient-id="${escapeHTML(patient.id)}" aria-label="Excluir registro do leito ${escapeHTML(patient.bed)}" title="Excluir registro">Excluir</button>
                </div>`).join("")}</div>
            </section>`).join("");
        return `
          <details class="archive-month" data-month="${monthKey}" ${openMonths.has(monthKey) ? "open" : ""}>
            <summary><span>${escapeHTML(monthLabel)}</span><small>${count} registro(s)</small></summary>
            <div class="archive-month-content">${dayHTML}</div>
          </details>`;
      }).join("");

    archivedSection.innerHTML = `
      <details class="archive-folder" ${folderWasOpen ? "open" : ""}>
        <summary class="archive-folder-heading"><h2>Altas</h2><span>${archived.length} registro(s)</span></summary>
        <div class="archive-months">${monthHTML}</div>
      </details>`;

    archivedSection.querySelectorAll("[data-patient-id]").forEach(button => {
      button.addEventListener("click", () => openPatient(button.dataset.patientId));
    });
    archivedSection.querySelectorAll("[data-delete-patient-id]").forEach(button => {
      button.addEventListener("click", () => deleteArchivedPatient(button.dataset.deletePatientId));
    });
  }

  async function deleteArchivedPatient(id) {
    const patient = getPatient(id);
    if (!patient || patient.status !== "archived") return;
    const description = `Leito ${patient.bed} — internação ${fmtDate(patient.admissionDate)} — alta ${fmtDate(patient.dischargedAt)}`;
    if (!confirm(`Excluir definitivamente este registro?\n\n${description}\n\nEsta ação não poderá ser desfeita.`)) return;
    state.patients = state.patients.filter(item => item.id !== patient.id);
    await persist();
    renderHome();
    if (currentPatientId === patient.id) {
      currentPatientId = null;
      showScreen("home");
    }
    showToast("Registro excluído definitivamente.");
  }

  function createPatient(bed) {
    showModal(`Cadastrar paciente — leito ${bed}`, `
      <label>Identificação curta (opcional)<input name="label" maxlength="80" placeholder="Iniciais ou referência pessoal"></label>
      <label>Data de internação<input name="admissionDate" type="date" value="${localISO()}" required></label>
      <p class="form-hint">A data será usada para calcular o DIH de cada evolução. Ela poderá ser corrigida depois.</p>`, async data => {
      const admissionDate = data.get("admissionDate");
      if (!parseISO(admissionDate)) throw new Error("Informe uma data de internação válida.");
      const patient = normalizePatient({
        id: uid(), bed, label: String(data.get("label") || "").trim(), admissionDate,
        status: "active", evolutions: [], pendings: [], condutas: [], antibiotics: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      });
      state.patients.push(patient);
      state.homeWard = wardOfBed(bed);
      await persist();
      closeModal();
      renderHome();
      openPatient(patient.id);
    });
  }

  const newEvolutionLabel = document.querySelector("#newEvolutionButton")?.textContent || "+ Nova evolução";

  function renderPatient(patient) {
    const todayDay = dayNumber(patient.admissionDate);
    $("#patientTitle").textContent = `Leito ${patient.bed}`;
    $("#patientLabel").textContent = patient.label || "Paciente";
    $("#patientMeta").textContent = `Internação em ${fmtDate(patient.admissionDate)} · ${todayDay && todayDay > 0 ? `D${todayDay}` : "Conferir data de internação"}`;
    $("#patientStatus").textContent = patient.status === "archived" ? `Alta em ${fmtDate(patient.dischargedAt)}` : "Internado";
    renderAntibiotics(patient);
    renderPatientSheet(patient);
    window.Prescricao?.onPatientRendered?.(patient);
    const evolvedToday = evolvedOn(patient, localISO());
    $("#newEvolutionButton").textContent = evolvedToday ? "Editar evolução de hoje" : newEvolutionLabel;
    $("#dischargeButton").hidden = patient.status === "archived";
    $("#reactivateButton").hidden = patient.status !== "archived";

    const evolutionList = $("#evolutionList");
    const evolutions = [...patient.evolutions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    $("#evolutionCount").textContent = `${evolutions.length} ${evolutions.length === 1 ? "registro" : "registros"}`;
    evolutionList.innerHTML = evolutions.length ? evolutions.map(evolution => {
      const d = dayNumber(patient.admissionDate, evolution.date);
      const preview = String(evolution.text || "").replace(/\s+/g, " ").trim().slice(0, 170);
      return `<div class="evolution-row">
        <button type="button" class="evolution-item" data-evolution-id="${escapeHTML(evolution.id)}">
          <span class="evolution-date">${fmtDate(evolution.date)} <span>${d && d > 0 ? `D${d}` : "DIH a conferir"}</span></span>
          <span class="evolution-preview">${escapeHTML(preview || "Evolução sem texto")}</span>
          <span class="evolution-edit">${patient.status === "active" ? "Abrir e editar ›" : "Ver texto ›"}</span>
        </button>
        <button type="button" class="evolution-text-link" data-evolution-text="${escapeHTML(evolution.id)}">Texto · exportar · enviar · excluir</button>
      </div>`;
    }).join("") : `<div class="empty-state">Nenhuma evolução salva para este paciente.<br>Use “Nova evolução” para começar.</div>`;
    evolutionList.querySelectorAll("[data-evolution-id]").forEach(button => button.addEventListener("click", () => {
      const evolution = patient.evolutions.find(item => item.id === button.dataset.evolutionId);
      if (!evolution) return;
      if (patient.status === "active") openGenerator(patient.id, { evolution });
      else editEvolution(patient, evolution);
    }));
    evolutionList.querySelectorAll("[data-evolution-text]").forEach(button => button.addEventListener("click", () => {
      const evolution = patient.evolutions.find(item => item.id === button.dataset.evolutionText);
      if (evolution) editEvolution(patient, evolution);
    }));

    renderCondutas(patient);
    renderPendings(patient);
    $("#patientScreen").dataset.patientId = patient.id;
  }

  function renderCondutas(patient) {
    const list = $("#patientConductList");
    const condutas = Array.isArray(patient.condutas) ? patient.condutas : [];
    const today = localISO();
    const todayCount = condutas.filter(item => item.date === today).length;
    $("#conductSummary").textContent = condutas.length
      ? `${todayCount} hoje · ${condutas.length} no histórico`
      : "Nenhuma conduta registrada";

    const groups = new Map();
    [...condutas]
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
      .forEach(item => {
        const date = parseISO(item.date) ? item.date : "sem-data";
        if (!groups.has(date)) groups.set(date, []);
        groups.get(date).push(item);
      });

    if (!groups.size) {
      list.innerHTML = `<p class="muted-empty">Nenhuma conduta registrada. Use “Adicionar conduta” ou o campo Conduta do gerador.</p>`;
      return;
    }

    list.innerHTML = [...groups.entries()].map(([date, entries]) => `
      <section class="conduct-day">
        <h3>${date === "sem-data" ? "Data não informada" : escapeHTML(fmtDate(date))}</h3>
        <div class="conduct-day-items">
          ${entries.map(item => `
            <article class="conduct-item" data-conduct-id="${escapeHTML(item.id)}">
              <p>${escapeHTML(item.text || "")}</p>
              <div class="conduct-actions">
                <button type="button" class="edit-conduct">Editar</button>
                <button type="button" class="delete-conduct">Excluir</button>
              </div>
            </article>`).join("")}
        </div>
      </section>`).join("");

    list.querySelectorAll(".conduct-item").forEach(row => {
      const item = condutas.find(entry => entry.id === row.dataset.conductId);
      row.querySelector(".edit-conduct").addEventListener("click", () => editConduct(patient, item));
      row.querySelector(".delete-conduct").addEventListener("click", async () => {
        if (!confirm("Excluir esta conduta do histórico?")) return;
        patient.condutas = patient.condutas.filter(entry => entry.id !== item.id);
        patient.updatedAt = new Date().toISOString();
        await persist();
        renderPatient(patient);
        renderHome();
      });
    });
  }

  function addPatientConduct(patient) {
    showModal("Adicionar conduta", `
      <label>Data<input name="date" type="date" value="${localISO()}" required></label>
      <label>Conduta<textarea name="text" rows="4" maxlength="1200" placeholder="Descreva a conduta realizada" required></textarea></label>
      <p class="form-hint">O registro ficará no histórico do paciente, agrupado pela data informada. Ele não altera uma evolução já salva.</p>`, async data => {
      const date = String(data.get("date") || "");
      const text = String(data.get("text") || "").trim();
      if (!parseISO(date)) throw new Error("Informe uma data válida.");
      if (!text) throw new Error("Descreva a conduta.");
      const now = new Date().toISOString();
      patient.condutas.push({ id: uid(), date, text, createdAt: now, updatedAt: now, source: "manual" });
      patient.updatedAt = now;
      await persist();
      closeModal();
      renderPatient(patient);
      renderHome();
      showToast("Conduta registrada.");
    });
  }

  function editConduct(patient, conduct) {
    if (!conduct) return;
    showModal("Editar conduta", `
      <label>Data<input name="date" type="date" value="${escapeHTML(conduct.date || localISO())}" required></label>
      <label>Conduta<textarea name="text" rows="4" maxlength="1200" required>${escapeHTML(conduct.text || "")}</textarea></label>
      <p class="form-hint">A edição altera este registro do histórico diário, não o texto da evolução já salva.</p>`, async data => {
      const date = String(data.get("date") || "");
      const text = String(data.get("text") || "").trim();
      if (!parseISO(date)) throw new Error("Informe uma data válida.");
      if (!text) throw new Error("Descreva a conduta.");
      conduct.date = date;
      conduct.text = text;
      conduct.updatedAt = new Date().toISOString();
      patient.updatedAt = conduct.updatedAt;
      await persist();
      closeModal();
      renderPatient(patient);
      renderHome();
      showToast("Conduta atualizada.");
    });
  }

  function renderPendings(patient) {
    const list = $("#patientPendingList");
    const openCount = patient.pendings.filter(item => !item.done).length;
    $("#pendingCount").textContent = `${openCount} aberta(s)`;
    const pendings = [...patient.pendings].sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt));
    list.innerHTML = pendings.length ? pendings.map(item => `
      <div class="long-pending ${item.done ? "done" : ""}" data-pending-id="${escapeHTML(item.id)}">
        <label><input type="checkbox" ${item.done ? "checked" : ""} aria-label="Concluir pendência"><span>${escapeHTML(item.text)}</span></label>
        ${item.done ? `<small>Concluída em ${fmtDate(item.completedAt)}</small>` : ""}
        <button type="button" class="remove-pending" aria-label="Remover pendência">×</button>
      </div>`).join("") : `<p class="muted-empty">Nenhuma pendência cadastrada.</p>`;
    list.querySelectorAll(".long-pending").forEach(row => {
      const item = patient.pendings.find(pending => pending.id === row.dataset.pendingId);
      row.querySelector("input[type=checkbox]").addEventListener("change", async event => {
        item.done = event.target.checked;
        item.completedAt = item.done ? localISO() : null;
        patient.updatedAt = new Date().toISOString();
        await persist();
        renderPatient(patient);
        renderHome();
      });
      row.querySelector(".remove-pending").addEventListener("click", async () => {
        if (!confirm("Remover esta pendência do acompanhamento?")) return;
        patient.pendings = patient.pendings.filter(pending => pending.id !== item.id);
        await persist();
        renderPatient(patient);
        renderHome();
      });
    });
  }

  function openPatient(id) {
    const patient = getPatient(id);
    if (!patient) return;
    currentPatientId = patient.id;
    const sheet = $("#patientSheet");
    if (sheet) sheet.open = false;
    ["#antibioticSection", "#evolutionSection", "#conductSection", ".pending-collapsible"].forEach(selector => {
      const section = $(selector);
      if (section) section.open = false;
    });
    renderPatient(patient);
    showScreen("patient");
  }

  function editPatient(patient) {
    const options = state.beds.map(bed => `<option value="${escapeHTML(bed)}" ${bed === patient.bed ? "selected" : ""}>${escapeHTML(bed)}</option>`).join("");
    showModal("Editar dados do paciente", `
      <label>Identificação curta<input name="label" maxlength="80" value="${escapeHTML(patient.label || "")}" placeholder="Iniciais ou referência pessoal"></label>
      <label>Leito<select name="bed">${options}</select></label>
      <label>Data de internação<input name="admissionDate" type="date" value="${escapeHTML(patient.admissionDate)}" required></label>
      <p class="form-hint">Ao corrigir a internação, o DIH de todas as evoluções será recalculado. As datas e os textos das evoluções não serão alterados.</p>`, async data => {
      const admissionDate = data.get("admissionDate");
      if (!parseISO(admissionDate)) throw new Error("Informe uma data de internação válida.");
      const newBed = String(data.get("bed"));
      const occupied = activePatients().some(item => item.id !== patient.id && item.bed === newBed);
      if (occupied) throw new Error("Este leito já está ocupado.");
      patient.label = String(data.get("label") || "").trim();
      patient.bed = newBed;
      patient.admissionDate = admissionDate;
      patient.updatedAt = new Date().toISOString();
      await persist();
      closeModal();
      renderPatient(patient);
      renderHome();
      showToast("Dados do paciente atualizados.");
    });
  }

  function extractConductLines(noteText) {
    const lines = String(noteText || "").split(/\r?\n/);
    const start = lines.findIndex(line => line.trim().toLocaleUpperCase("pt-BR") === "CONDUTA");
    if (start < 0) return [];
    const result = [];
    for (const line of lines.slice(start + 1)) {
      const trimmed = line.trim();
      if (!trimmed) {
        if (result.length) break;
        continue;
      }
      if (!/^[-•]\s+/.test(trimmed)) break;
      const value = trimmed.replace(/^[-•]\s+/, "").trim();
      if (value) result.push(value);
    }
    return result;
  }

  function syncEvolutionConducts(patient, evolution, noteText, date) {
    const linked = patient.condutas.filter(item => item.source === "evolution" && item.evolutionId === evolution.id);
    const texts = extractConductLines(noteText);
    linked.forEach((item, index) => {
      if (texts[index]) {
        item.text = texts[index];
        item.date = date;
        item.updatedAt = evolution.updatedAt;
      } else {
        patient.condutas = patient.condutas.filter(entry => entry.id !== item.id);
      }
    });
    for (let index = linked.length; index < texts.length; index++) {
      patient.condutas.push({
        id: uid(), date, text: texts[index], createdAt: evolution.updatedAt,
        updatedAt: evolution.updatedAt, source: "evolution", evolutionId: evolution.id
      });
    }
  }

  function editEvolution(patient, evolution) {
    showModal("Visualizar / editar evolução", `
      <label>Data da evolução<input name="date" type="date" value="${escapeHTML(evolution.date)}" required></label>
      <label>Texto da evolução<textarea name="text" class="evolution-editor" rows="16" required>${escapeHTML(evolution.text)}</textarea></label>
      <p class="form-hint">A alteração da seção CONDUTA também atualiza os registros diários que foram gerados por esta evolução. Condutas adicionadas diretamente no painel permanecem independentes.</p>
      <div class="modal-tools">
        <button type="button" class="small secondary" id="copyEvolutionButton">Copiar texto</button>
        <button type="button" class="small secondary" id="exportEvolutionButton">Exportar .docx</button>
        <button type="button" class="small secondary" id="emailEvolutionButton">Enviar por e-mail</button>
      </div>
      <button type="button" class="text-danger" id="deleteEvolutionButton">Excluir esta evolução</button>`, async data => {
      const date = data.get("date");
      const text = String(data.get("text") || "").trim();
      if (!parseISO(date)) throw new Error("Informe uma data válida.");
      if (!text) throw new Error("O texto da evolução não pode ficar vazio.");
      evolution.date = date;
      evolution.text = text;
      evolution.updatedAt = new Date().toISOString();
      syncEvolutionConducts(patient, evolution, text, date);
      patient.updatedAt = new Date().toISOString();
      await persist();
      closeModal();
      renderPatient(patient);
      showToast("Evolução atualizada.");
    }, "Salvar alterações");
    const editor = document.querySelector(".evolution-editor");
    document.querySelector("#copyEvolutionButton")?.addEventListener("click", async () => {
      showToast(await copyText(editor.value.trim()) ? "Texto copiado." : "Não foi possível copiar.");
    });
    document.querySelector("#exportEvolutionButton")?.addEventListener("click", async () => {
      const date = editor.form.elements.date.value;
      const text = editor.value.trim();
      if (!parseISO(date) || !text) {
        showToast("Informe a data e o texto antes de exportar.");
        return;
      }
      try {
        const blob = DocxExport.createBlob(docxModel(patient, date, text));
        await DocxExport.deliver(blob, docxFileName(patient, date));
      } catch (error) {
        showToast("Não foi possível gerar o .docx.");
      }
    });
    document.querySelector("#emailEvolutionButton")?.addEventListener("click", () => {
      const date = editor.form.elements.date.value;
      const text = editor.value.trim();
      if (!parseISO(date) || !text) {
        showToast("Informe a data e o texto antes de enviar.");
        return;
      }
      if (text !== evolution.text && !confirm("As alterações ainda não salvas no texto serão enviadas, mas não ficam gravadas. Continuar?")) return;
      openEmailDialog({ patient, date, evolutionText: text });
    });
    const deleteButton = document.querySelector("#deleteEvolutionButton");
    deleteButton?.addEventListener("click", async () => {
      if (!confirm("Excluir definitivamente esta evolução?")) return;
      patient.evolutions = patient.evolutions.filter(item => item.id !== evolution.id);
      await persist();
      closeModal();
      renderPatient(patient);
      showToast("Evolução excluída.");
    });
  }

  function addLongPending(patient) {
    showModal("Adicionar pendência", `
      <label>Descrição<input name="text" maxlength="240" placeholder="Ex.: Aguardar resultado da hemocultura" required></label>`, async data => {
      const text = String(data.get("text") || "").trim();
      if (!text) throw new Error("Descreva a pendência.");
      const duplicate = patient.pendings.some(item => !item.done && item.text.toLowerCase() === text.toLowerCase());
      if (!duplicate) patient.pendings.push({ id: uid(), text, done: false, createdAt: new Date().toISOString(), completedAt: null });
      patient.updatedAt = new Date().toISOString();
      await persist();
      closeModal();
      renderPatient(patient);
      renderHome();
    });
  }

  async function dischargePatient(patient) {
    if (!confirm(`Registrar alta e liberar o leito ${patient.bed}? O histórico será preservado.`)) return;
    patient.status = "archived";
    patient.dischargedAt = localISO();
    patient.updatedAt = new Date().toISOString();
    await persist();
    currentPatientId = null;
    renderHome();
    showScreen("home");
  }

  async function reactivatePatient(patient) {
    const occupied = activePatients().some(item => item.id !== patient.id && item.bed === patient.bed);
    if (occupied) {
      showToast("O leito original está ocupado. Edite os dados para escolher outro leito antes de reativar.");
      editPatient(patient);
      return;
    }
    patient.status = "active";
    patient.dischargedAt = null;
    patient.updatedAt = new Date().toISOString();
    await persist();
    renderPatient(patient);
    renderHome();
  }

  let examRepeatSource = null;
  let previousConductTexts = [];

  function clearGenerator() {
    EvoForm.reset();
  }

  function generatorDate() {
    const value = $("#evolutionDate")?.value;
    return parseISO(value) ? value : localISO();
  }

  function setupPreviousConducts(patient) {
    const box = $("#previousConducts");
    previousConductTexts = [];
    box.hidden = true;
    if (!patient) return;
    const { date, texts } = latestConducts(patient, localISO());
    if (!date || !texts.length) return;
    previousConductTexts = texts;
    $("#previousConductsSummary").textContent = `Condutas de ${fmtDate(date)} (${texts.length}) — usar como base`;
    $("#previousConductsList").innerHTML = texts.map(text => `<li>${escapeHTML(text)}</li>`).join("");
    box.open = false;
    box.hidden = false;
  }

  let editingEvolutionId = null;
  let editingOriginalPendings = new Set();
  let generatorDirty = false;
  const markDirty = () => { generatorDirty = true; };

  function openGenerator(patientId = null, { evolution = null } = {}) {
    currentPatientId = patientId;
    clearGenerator();
    const patient = patientId ? getPatient(patientId) : null;
    editingEvolutionId = evolution ? evolution.id : null;
    editingOriginalPendings = new Set();
    $("#evolutionDate").value = evolution ? evolution.date : localISO();
    EvoForm.resetPendings();

    examRepeatSource = null;
    const repeatButton = $("#examRepeatButton");
    repeatButton.disabled = true;
    repeatButton.textContent = "Repetir exame da última evolução";

    loadStableFields(patient, evolution ? { beforeDate: evolution.date } : {});

    if (patient && evolution) {
      // Modo edição: o formulário completo é preenchido a partir do texto salvo da própria evolução.
      const parsed = EvoForm.load(evolution.text);
      parsed.pendencias.forEach(text => {
        editingOriginalPendings.add(text.toLocaleLowerCase("pt-BR"));
        const matches = patient.pendings.filter(item => item.text.toLocaleLowerCase("pt-BR") === text.toLocaleLowerCase("pt-BR"));
        const match = matches.find(item => !item.done) || matches[0];
        EvoForm.addPending(text, match ? { id: match.id } : {});
      });
      refreshStableStatus();
    } else if (patient) {
      patient.pendings
        .filter(item => !item.done)
        .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")))
        .forEach(item => EvoForm.addPending(item.text, { id: item.id }));
    }
    EvoForm.addPending();
    if (evolution) {
      previousConductTexts = [];
      $("#previousConducts").hidden = true;
    } else {
      setupPreviousConducts(patient);
    }

    $("#generatorContext").textContent = evolution
      ? `Editando a evolução de ${fmtDate(evolution.date)} — leito ${patient.bed}`
      : patient ? `Evolução destinada ao leito ${patient.bed}` : "Gerador independente — escolha o paciente ao salvar";
    renderGeneratorAbx();
    EvoForm.generate();
    showScreen("generator");
    generatorDirty = false;
  }

  // ATB dentro do gerador: mesma interface da tela do paciente; o texto é regenerado a cada mudança.
  function renderGeneratorAbx() {
    const box = $("#generatorAbx");
    const patient = getPatient(currentPatientId);
    if (!box) return;
    box.hidden = !patient || patient.status !== "active";
    if (box.hidden) return;
    const entries = antibioticEntries(patient, generatorDate());
    $("#generatorAbxList").innerHTML = entries.length
      ? entries.map(entry => `
        <div class="gen-abx-item">
          <span><strong>${escapeHTML(entry.name)}</strong> D${entry.day} (D${entry.base} ${escapeHTML(toShortDate(entry.start))})${escapeHTML(entry.note)}</span>
          ${entry.note ? "" : `<span class="gen-abx-actions">
            <button type="button" class="small secondary" data-gen-abx-end="${escapeHTML(entry.id)}" data-status="completed">Finalizar</button>
            <button type="button" class="small secondary" data-gen-abx-end="${escapeHTML(entry.id)}" data-status="suspended">Suspender</button>
          </span>`}
        </div>`).join("")
      : `<p class="muted-empty">Nenhum antibiótico em uso nesta data.</p>`;
  }

  function afterGeneratorAbxChange() {
    renderGeneratorAbx();
    EvoForm.generate();
    generatorDirty = true;
  }

  // Linhas fixas no topo do texto: DIH e antibióticos calculados pela data da evolução.
  window.evolutionExtras = () => {
    const patient = getPatient(currentPatientId);
    if (!patient) return [];
    const date = generatorDate();
    const lines = [];
    const day = dayNumber(patient.admissionDate, date);
    if (day && day > 0) lines.push(`DIH: D${day}`);
    const abx = antibioticsOn(patient, date);
    if (abx.length) lines.push(`ATB: ${abx.join(" / ")}`);
    return lines;
  };

  function formPendingRows() {
    return [...document.querySelectorAll("#pendingItems .pending-row")]
      .map(row => ({
        id: row.dataset.pendingId || null,
        text: row.querySelector('input[type="text"]').value.trim(),
        resolved: Boolean(row.querySelector(".pending-resolved")?.checked)
      }))
      .filter(row => row.text);
  }

  function parseAtbText(value) {
    const match = String(value).match(/^(.*?) D(\d+)(?: \(D([01]) (\d{2}\/\d{2}\/\d{2})\))?( \((?:suspenso|finalizado)\))?$/);
    return match
      ? { name: match[1], day: Number(match[2]), base: match[3] ? Number(match[3]) : 0, start: "", startLabel: match[4] || "", note: match[5] || "" }
      : { name: String(value), day: "", base: 0, start: "", startLabel: "", note: "" };
  }

  // Dados do modelo do hospital: o texto é a fonte principal; antibióticos e DIH vêm do cadastro quando possível.
  function docxModel(patient, date, text) {
    const parsed = EvoForm.parse(text);
    const day = dayNumber(patient.admissionDate, date);
    const atbs = antibioticEntries(patient, date);
    const lines = value => String(value || "").split(/\r?\n/).map(item => item.trim()).filter(Boolean);
    return {
      date,
      bed: patient.bed,
      name: patient.label || "",
      dih: day && day > 0 ? day : parsed.dih,
      admissionDate: patient.admissionDate,
      diagnosticos: lines(parsed.fields.diagnosticos),
      atbs: atbs.length ? atbs : parsed.atb.map(parseAtbText),
      hda: parsed.fields.hda,
      hpp: parsed.fields.hpp,
      alergias: parsed.fields.alergias,
      invasoes: EvoForm.annotateDevices(parsed.fields.invasoes, date),
      medicacoesUso: parsed.fields.medicacoesUso,
      exames: parsed.complementary,
      last24: parsed.last24,
      subjetivo: parsed.subjetivo,
      exame: parsed.examLines,
      pareceres: parsed.fields.pareceres,
      impressao: parsed.impressao,
      pendencias: parsed.pendencias,
      condutas: parsed.condutas
    };
  }

  // ----- Envio por e-mail (evolução .docx e/ou prescrição .xlsx no mesmo e-mail) -----
  const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

  function evolutionTextFor(patient, date) {
    const found = patient.evolutions
      .filter(item => item.date === date)
      .sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")))[0];
    return found ? found.text : "";
  }

  function openEmailDialog({ patient, date, evolutionText = "" }) {
    const clinics = clinicEmails();
    const text = evolutionText || evolutionTextFor(patient, date);
    const hasRx = Boolean(window.Prescricao?.hasPrescription?.(patient.id, date));
    if (!text && !hasRx) {
      showToast(`Não há evolução nem prescrição de ${fmtDate(date)} para este leito.`);
      return;
    }
    const wardDefault = { cmm: "masculina", cmf: "feminina" }[wardOfBed(patient.bed)];
    const last = wardDefault || (["masculina", "feminina", "outro"].includes(state.emailLast) ? state.emailLast : "masculina");
    const option = (value, label, address) => `
      <label class="email-choice"><input type="radio" name="dest" value="${value}" ${last === value ? "checked" : ""}>
        <span><strong>${label}</strong>${address ? `<small>${escapeHTML(address)}</small>` : ""}</span></label>`;
    showModal(`Enviar por e-mail — leito ${patient.bed}`, `
      <p class="form-hint">Documentos de ${escapeHTML(fmtDate(date))}. Os arquivos seguem no mesmo e-mail.</p>
      <fieldset class="email-group"><legend>Destinatário</legend>
        ${option("masculina", "Clínica Médica Masculina", clinics.masculina)}
        ${option("feminina", "Clínica Médica Feminina", clinics.feminina)}
        ${option("outro", "Outro e-mail", "")}
        <input type="email" name="custom" id="emailCustom" value="${escapeHTML(state.rxEmail || "")}" placeholder="digite o e-mail" autocomplete="off">
      </fieldset>
      <fieldset class="email-group"><legend>Anexos</legend>
        <label class="email-check"><input type="checkbox" name="evo" ${text ? "checked" : "disabled"}> Evolução (.docx)${text ? "" : " — não há evolução nesta data"}</label>
        <label class="email-check"><input type="checkbox" name="rx" ${hasRx ? "checked" : "disabled"}> Prescrição (.xlsx)${hasRx ? "" : " — não há prescrição nesta data"}</label>
      </fieldset>
      <p class="form-hint">O navegador não preenche o destinatário nem anexa direto: o app copia o e-mail escolhido e abre o compartilhamento (Gmail etc.) com os arquivos e o assunto prontos. Cole o e-mail em "Para".</p>`,
    async data => {
      const dest = String(data.get("dest") || "masculina");
      const address = dest === "outro" ? String(data.get("custom") || "").trim() : clinics[dest];
      if (!validEmail(address)) throw new Error(dest === "outro" ? "Digite um e-mail válido." : "O e-mail desta clínica é inválido. Corrija em Biblioteca e ajustes.");
      const wantEvo = data.get("evo") === "on" && Boolean(text);
      const wantRx = data.get("rx") === "on" && hasRx;
      if (!wantEvo && !wantRx) throw new Error("Selecione ao menos um anexo.");
      const files = [];
      if (wantEvo) files.push({ blob: DocxExport.createBlob(docxModel(patient, date, text)), name: docxFileName(patient, date) });
      if (wantRx) {
        const built = window.Prescricao.buildFile(patient.id, date);
        if (built) files.push(built);
      }
      if (!files.length) throw new Error("Não foi possível gerar os arquivos.");
      const names = [wantEvo && "evolução", wantRx && "prescrição"].filter(Boolean).join(" e ");
      const subject = `${names.charAt(0).toUpperCase()}${names.slice(1)} leito ${patient.bed} - ${fmtDate(date)}`;
      const body = `Segue em anexo: ${names} do leito ${patient.bed}, de ${fmtDate(date)}.`;
      state.emailLast = dest;
      if (dest === "outro") state.rxEmail = address;
      persist().catch(() => {});
      closeModal();
      const mailto = `mailto:${encodeURIComponent(address).replace(/%40/g, "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${body}\n\nArquivo(s) para anexar: ${files.map(item => item.name).join(", ")}`)}`;
      const mode = delivery_mode();
      // 1) Compartilhamento do sistema, se o navegador aceitar estes arquivos (o Chrome costuma recusar .docx/.xlsx).
      if (mode === "share") {
        const probe = files.map(item => new File([item.blob], item.name, { type: item.blob.type }));
        if (navigator.canShare && navigator.canShare({ files: probe })) {
          navigator.clipboard?.writeText(address).catch(() => {});
          const result = await DocxExport.shareFiles(probe, { title: subject, text: body });
          if (result === "shared") { showToast(`Compartilhado. E-mail copiado (${address}): cole em "Para".`); return; }
          if (result === "cancelled") return;
        }
      }
      // 2) Salva os arquivos (pasta fixa, perguntar ou downloads) e oferece o botão para abrir o e-mail já preenchido.
      const saveMode = mode === "share" ? (DocxExport.supportsDirectory() ? "ask" : "download") : mode;
      const saved = await DocxExport.saveFiles(files, saveMode);
      if (saved === "cancelled") return;
      showEmailReady({ address, mailto, files, saved });
    }, "Enviar");
  }

  const delivery_mode = () => state.exportMode || "share";

  // Passo final do envio: arquivos já salvos; um toque abre o Gmail com destinatário, assunto e texto preenchidos.
  function showEmailReady({ address, mailto, files, saved }) {
    const where = saved === "folder" || saved === "picked"
      ? `Salvos${DocxExport.lastSaved.folder ? ` na pasta <strong>${escapeHTML(DocxExport.lastSaved.folder)}</strong>` : " no local escolhido"}.`
      : "Baixados para a pasta de downloads do celular.";
    showModal("Arquivos prontos para anexar", `
      <p>${where}</p>
      <ul class="email-files">${files.map(item => `<li>${escapeHTML(item.name)}</li>`).join("")}</ul>
      <p class="form-hint">1. Toque em <strong>Abrir e-mail</strong>: o destinatário (${escapeHTML(address)}), o assunto e o texto já vêm preenchidos.<br>2. No e-mail, toque no clipe, escolha <em>Arquivos</em> e selecione os arquivos acima (aparecem em "Recentes" ou na pasta salva).</p>
      <a class="email-open-link" href="${escapeHTML(mailto)}">Abrir e-mail</a>`, async () => {
      closeModal();
    }, "Fechar");
  }

  function docxFileName(patient, date) {
    return `${patient.bed} - ${patient.label || "Paciente"} - ${date}.docx`;
  }

  async function commitEvolution(patient, date, text) {
    // Uma evolução por paciente e por data: salvar de novo atualiza a existente (e suas condutas), sem duplicar.
    let existing = patient.evolutions
      .filter(item => item.date === date)
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0] || null;
    const own = editingEvolutionId ? patient.evolutions.find(item => item.id === editingEvolutionId) : null;
    if (own) {
      if (existing && existing.id !== own.id) {
        if (!confirm(`Já existe uma evolução de ${fmtDate(date)} para o leito ${patient.bed}. Substituí-la por esta?`)) return null;
        patient.evolutions = patient.evolutions.filter(item => item.id !== existing.id);
        patient.condutas = patient.condutas.filter(item => !(item.source === "evolution" && item.evolutionId === existing.id));
      }
      own.date = date;
      existing = own;
    } else if (existing && !confirm(`Já existe uma evolução de ${fmtDate(date)} para o leito ${patient.bed}. Substituir o texto dela por este?`)) return null;

    const now = new Date().toISOString();
    let evolution = existing;
    if (evolution) {
      evolution.text = text;
      evolution.updatedAt = now;
    } else {
      evolution = { id: uid(), date, text, createdAt: now, updatedAt: now };
      patient.evolutions.push(evolution);
    }
    syncEvolutionConducts(patient, evolution, text, date);

    formPendingRows().forEach(row => {
      if (row.id) {
        const item = patient.pendings.find(entry => entry.id === row.id);
        if (!item) return;
        if (row.resolved) {
          item.done = true;
          item.completedAt = date;
        } else if (row.text !== item.text) {
          item.text = row.text;
        }
        return;
      }
      if (own && editingOriginalPendings.has(row.text.toLocaleLowerCase("pt-BR"))) return;
      const duplicate = patient.pendings.some(item => !item.done && item.text.toLocaleLowerCase("pt-BR") === row.text.toLocaleLowerCase("pt-BR"));
      if (!duplicate) patient.pendings.push({ id: uid(), text: row.text, done: false, createdAt: now, completedAt: null });
    });
    patient.updatedAt = now;
    await persist();
    return { replaced: Boolean(existing), conductCount: extractConductLines(text).length };
  }

  async function finishSave(patient, date, text, { copied = false, docx = false } = {}) {
    let blob = null;
    if (docx) {
      try {
        blob = DocxExport.createBlob(docxModel(patient, date, text));
      } catch (error) {
        showToast("Não foi possível gerar o .docx; a evolução não foi salva.");
        return;
      }
    }
    const result = await commitEvolution(patient, date, text);
    if (!result) return;
    editingEvolutionId = null;
    generatorDirty = false;

    closeModal();
    currentPatientId = patient.id;
    renderHome();
    openPatient(patient.id);

    let delivery = null;
    if (blob) delivery = await DocxExport.deliver(blob, docxFileName(patient, date));

    const parts = [result.replaced ? "Evolução do dia atualizada" : "Evolução salva"];
    if (copied) parts.push("texto copiado");
    if (delivery === "shared") parts.push(".docx compartilhado");
    else if (delivery === "folder") parts.push(`.docx salvo na pasta ${DocxExport.lastSaved.folder || "escolhida"}`);
    else if (delivery === "picked") parts.push(".docx salvo");
    else if (delivery === "downloaded") parts.push(".docx baixado");
    if (result.conductCount) parts.push(`${result.conductCount} conduta(s) no histórico`);
    showToast(`${parts.join(" · ")}.`);
  }

  async function saveOutput(options = {}) {
    EvoForm.generate();
    const text = $("#output").value.trim();
    if (!text) {
      showToast("Preencha a evolução antes de salvar.");
      return;
    }
    const current = getPatient(currentPatientId);
    if (current && current.status !== "archived") {
      try {
        await finishSave(current, generatorDate(), text, options);
      } catch (error) {
        showToast(error.message || "Não foi possível salvar a evolução.");
      }
      return;
    }
    const choices = activePatients();
    if (!choices.length) {
      showToast("Cadastre um paciente na tela inicial antes de salvar.");
      return;
    }
    const selectOptions = choices.map(patient => `<option value="${escapeHTML(patient.id)}">Leito ${escapeHTML(patient.bed)}${patient.label ? ` — ${escapeHTML(patient.label)}` : ""}</option>`).join("");
    showModal("Salvar evolução em", `
      <label>Paciente de destino<select name="patientId" required>${selectOptions}</select></label>
      <label>Data da evolução<input name="date" type="date" value="${generatorDate()}" required></label>
      <p class="form-hint">Se já existir evolução do paciente nessa data, ela será atualizada. As condutas entram no histórico diário e as pendências na lista longitudinal, sem duplicar pendências abertas iguais.</p>`, async data => {
      const patient = getPatient(String(data.get("patientId")));
      if (!patient || patient.status === "archived") throw new Error("Selecione um paciente ativo.");
      const date = String(data.get("date") || "");
      if (!parseISO(date)) throw new Error("Informe uma data válida para a evolução.");
      await finishSave(patient, date, text, options);
    });
  }

  async function saveAndCopy() {
    EvoForm.generate();
    const text = $("#output").value.trim();
    if (!text) {
      showToast("Preencha a evolução antes de salvar.");
      return;
    }
    const copied = await copyText(text);
    if (!copied) showToast("Não foi possível copiar automaticamente; use o botão Copiar.");
    await saveOutput({ copied });
  }

  function confirmReplaceExam() {
    const hasExam = [...document.querySelectorAll(".exam-system-count")].some(item => !/^0 /.test(item.textContent));
    return !hasExam || confirm("Substituir o exame físico preenchido?");
  }

  function buildHandoff() {
    const today = localISO();
    const patients = bedsOfWard(currentWard()).map(bed => activePatients().find(item => item.bed === bed)).filter(Boolean);
    if (!patients.length) return "";
    const blocks = patients.map(patient => {
      const last = latestEvolution(patient);
      const parsed = last ? EvoForm.parse(last.text) : null;
      const day = dayNumber(patient.admissionDate, today);
      const lines = [`Leito ${patient.bed}${patient.label ? ` — ${patient.label}` : ""}${day && day > 0 ? ` (D${day})` : ""}`];
      const dx = (parsed?.fields.diagnosticos || "").split(/\n/).map(item => item.trim()).filter(Boolean).join("; ");
      if (dx) lines.push(`Dx: ${dx}`);
      if (parsed?.impressao) lines.push(`Impressão: ${parsed.impressao.replace(/\s*\n\s*/g, " ")}`);
      const abx = antibioticsOn(patient, today).filter(item => !/\((suspenso|finalizado)\)$/.test(item));
      if (abx.length) lines.push(`ATB: ${abx.join(" / ")}`);
      const conducts = latestConducts(patient);
      if (conducts.texts.length) lines.push(`Conduta${conducts.date === today ? "" : ` (${toDayMonth(conducts.date)})`}: ${conducts.texts.join("; ")}`);
      const pendings = patient.pendings.filter(item => !item.done).map(item => item.text);
      if (pendings.length) lines.push(`Pendências: ${pendings.join("; ")}`);
      return lines.join("\n");
    });
    return `PASSAGEM DE PLANTÃO — ${fmtDate(today)}\n\n${blocks.join("\n\n")}`;
  }

  function showHandoff() {
    const text = buildHandoff();
    if (!text) {
      showToast("Nenhum paciente internado.");
      return;
    }
    showModal("Passagem de plantão", `
      <label>Texto (editável antes de copiar)<textarea name="text" rows="18">${escapeHTML(text)}</textarea></label>`, async data => {
      const ok = await copyText(String(data.get("text") || ""));
      closeModal();
      showToast(ok ? "Resumo copiado." : "Não foi possível copiar.");
    }, "Copiar");
  }

  // Reordenação dos leitos: arrastar pelo ícone ⠿ (toque ou mouse) ou usar as setas com o ícone focado.
  // Seções do gerador recolhíveis: tocar no título abre/fecha (todas começam abertas).
  function setupCollapsibleSections() {
    document.querySelectorAll("#noteForm > section").forEach(section => {
      const title = section.querySelector("h2");
      if (!title || section.classList.contains("evolution-date-bar")) return;
      const head = [...section.children].find(child => child === title || child.contains(title));
      section.classList.add("collapsible");
      title.setAttribute("role", "button");
      title.tabIndex = 0;
      title.setAttribute("aria-expanded", "true");

      const setCollapsed = collapsed => {
        if (section.classList.contains("collapsed") === collapsed) return;
        section.classList.toggle("collapsed", collapsed);
        title.setAttribute("aria-expanded", String(!collapsed));
        [...section.children].forEach(child => {
          if (child === head) return;
          if (collapsed) {
            child.dataset.wasHidden = child.hidden ? "1" : "0";
            child.hidden = true;
          } else {
            child.hidden = child.dataset.wasHidden === "1";
          }
        });
      };
      section.setCollapsed = setCollapsed;

      const toggle = () => setCollapsed(!section.classList.contains("collapsed"));
      title.addEventListener("click", toggle);
      title.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle();
        }
      });
    });
  }

  // ----- Dados estáveis: o que foi carregado da evolução anterior e o que mudou hoje -----
  const STABLE_FIELDS = [
    ["diagnosticos", "Dx"], ["alergias", "Alergias"], ["hpp", "HPP"], ["medicacoesUso", "Medicações"],
    ["invasoes", "Invasões"], ["hda", "HDA"], ["pareceres", "Pareceres"],
    ["labsAnteriores", "Labs anteriores"], ["imagemAnteriores", "Imagens anteriores"]
  ];
  let stableBaseline = null;

  const stableField = name => document.querySelector(`#noteForm [name="${name}"]`);

  function setupStableBadges() {
    STABLE_FIELDS.forEach(([name]) => {
      const field = stableField(name);
      const label = field?.closest("label");
      if (!label || label.querySelector("[data-stable-badge]")) return;
      const badge = document.createElement("em");
      badge.className = "stable-badge";
      badge.dataset.stableBadge = name;
      badge.hidden = true;
      label.insertBefore(badge, field);
    });
  }

  function refreshStableStatus() {
    const section = $("#stableSection");
    if (!section) return;
    let changed = 0;
    const present = [];
    STABLE_FIELDS.forEach(([name, shortName]) => {
      const now = String(stableField(name)?.value || "").trim();
      const base = stableBaseline ? (stableBaseline.values[name] || "") : "";
      const badge = section.querySelector(`[data-stable-badge="${name}"]`);
      let text = "";
      let kind = "";
      if (stableBaseline) {
        if (base && now === base) {
          text = name.endsWith("Anteriores") ? `acumulado até ${toDayMonth(stableBaseline.date)}` : `mantido de ${toDayMonth(stableBaseline.date)}`;
          kind = "kept";
        } else if (base && !now) {
          text = "vazio";
          kind = "empty";
          changed += 1;
        } else if (base !== now) {
          text = base ? "alterado hoje" : "novo";
          kind = "changed";
          changed += 1;
        }
      }
      if (badge) {
        badge.textContent = text;
        badge.dataset.kind = kind;
        badge.hidden = !text;
      }
      if (now) present.push(shortName);
    });
    $("#stableMeta").textContent = stableBaseline
      ? `Carregado da evolução de ${toDayMonth(stableBaseline.date)} · ${changed ? `${changed} campo(s) alterado(s)` : "sem alterações"}`
      : "Sem evolução anterior — preencha o que se aplica";
    $("#stableChips").textContent = present.length ? present.join(" · ") : "Nenhum campo preenchido";
  }

  function loadStableFields(patient, { beforeDate = null } = {}) {
    stableBaseline = null;
    const last = !patient ? null : beforeDate
      ? [...patient.evolutions].filter(item => String(item.text || "").trim() && item.date < beforeDate)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0] || null
      : latestEvolution(patient);
    if (last) {
      const parsed = EvoForm.parse(last.text);
      const complementary = parsed.complementaryFields;
      EvoForm.setFields({
        ...parsed.fields,
        labsAnteriores: EvoForm.roll(complementary.labs, complementary.labsPrev, last.date),
        imagemAnteriores: EvoForm.roll(complementary.imagem, complementary.imagemPrev, last.date)
      });
      stableBaseline = {
        date: last.date,
        values: Object.fromEntries(STABLE_FIELDS.map(([name]) => [name, String(stableField(name)?.value || "").trim()]))
      };
      examRepeatSource = parsed.hasExam ? parsed.exam : null;
      const repeatButton = $("#examRepeatButton");
      repeatButton.disabled = !parsed.hasExam;
      repeatButton.textContent = parsed.hasExam ? `Repetir exame de ${toDayMonth(last.date)}` : "Repetir exame da última evolução";
    }
    $("#stableSection")?.setCollapsed?.(Boolean(last));
    refreshStableStatus();
  }

  // ----- Ficha do paciente (tela do leito): só leitura, montada da última evolução -----
  function renderPatientSheet(patient) {
    const body = $("#patientSheetBody");
    const meta = $("#patientSheetMeta");
    if (!body || !meta) return;
    const today = localISO();
    const last = latestEvolution(patient);
    const parsed = last ? EvoForm.parse(last.text) : null;
    const fields = parsed ? parsed.fields : {};
    const complementary = parsed ? parsed.complementaryFields : {};
    const open = patient.pendings.filter(item => !item.done).map(item => item.text);
    const conducts = latestConducts(patient);

    const rows = [
      ["Diagnósticos", fields.diagnosticos],
      ["Alergias", fields.alergias],
      ["HPP", fields.hpp],
      ["Medicações de uso", fields.medicacoesUso],
      ["Invasões", parsed ? EvoForm.annotateDevices(fields.invasoes, today) : ""],
      ["Antibióticos", antibioticsOn(patient, today).join("\n")],
      ["Pareceres", fields.pareceres],
      ["Laboratoriais", parsed ? EvoForm.roll(complementary.labs, complementary.labsPrev, last.date) : ""],
      ["Imagens e laudos", parsed ? EvoForm.roll(complementary.imagem, complementary.imagemPrev, last.date) : ""],
      ["Pendências abertas", open.join("\n")],
      [conducts.date ? `Conduta de ${toDayMonth(conducts.date)}` : "Conduta", conducts.texts.join("\n")]
    ].filter(([, text]) => String(text || "").trim());

    meta.textContent = last ? `da evolução de ${toDayMonth(last.date)}` : "";
    body.innerHTML = rows.length
      ? rows.map(([label, text]) => `
          <div class="sheet-row">
            <b>${escapeHTML(label)}</b>
            <span>${escapeHTML(String(text).trim()).replace(/\n/g, "<br>")}</span>
          </div>`).join("")
      : `<p class="muted-empty">Ainda não há evolução registrada. A ficha é montada a partir da última evolução.</p>`;
  }

  // A ordem arrastada vale só para os leitos visíveis; os demais (vagos, outras alas) mantêm a posição.
  function applyVisibleOrder(order) {
    const set = new Set(order);
    const slots = state.beds.map((bed, index) => (set.has(bed) ? index : -1)).filter(index => index >= 0);
    const next = [...state.beds];
    slots.forEach((slot, index) => { next[slot] = order[index]; });
    return next;
  }

  function bindBedReorder() {
    const grid = $("#bedGrid");
    let drag = null;
    let scrollTimer = null;

    async function finish(commit) {
      if (!drag) return;
      const { card, pointerId } = drag;
      clearInterval(scrollTimer);
      scrollTimer = null;
      card.classList.remove("dragging");
      grid.classList.remove("reordering");
      try { grid.releasePointerCapture(pointerId); } catch (_) { /* já liberado */ }
      drag = null;
      if (!commit) { renderHome(); return; }
      const order = [...grid.querySelectorAll(".bed-card")].map(item => item.dataset.bed);
      const next = applyVisibleOrder(order);
      if (next.join("\u0000") === state.beds.join("\u0000")) return;
      state.beds = next;
      try {
        await persist();
        showToast("Ordem dos leitos salva.");
      } catch (_) {
        showToast("Não foi possível salvar a ordem dos leitos.");
        renderHome();
      }
    }

    grid.addEventListener("pointerdown", event => {
      const handle = event.target.closest(".bed-handle");
      if (!handle || drag) return;
      event.preventDefault();
      const card = handle.closest(".bed-card");
      drag = { card, pointerId: event.pointerId, y: event.clientY };
      grid.setPointerCapture(event.pointerId);
      card.classList.add("dragging");
      grid.classList.add("reordering");
      scrollTimer = setInterval(() => {
        if (!drag) return;
        if (drag.y < 90) window.scrollBy(0, -12);
        else if (drag.y > window.innerHeight - 90) window.scrollBy(0, 12);
      }, 16);
    });

    grid.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      drag.y = event.clientY;
      const under = document.elementFromPoint(event.clientX, event.clientY)?.closest(".bed-card");
      if (!under || under === drag.card || under.parentElement !== grid) return;
      const cards = [...grid.children];
      if (cards.indexOf(drag.card) < cards.indexOf(under)) under.after(drag.card);
      else under.before(drag.card);
    });

    grid.addEventListener("pointerup", event => { if (drag && event.pointerId === drag.pointerId) finish(true); });
    grid.addEventListener("pointercancel", event => { if (drag && event.pointerId === drag.pointerId) finish(false); });
    grid.addEventListener("contextmenu", event => { if (event.target.closest(".bed-handle")) event.preventDefault(); });

    grid.addEventListener("keydown", async event => {
      const handle = event.target.closest(".bed-handle");
      if (!handle) return;
      const delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (!delta) return;
      event.preventDefault();
      const bed = handle.closest(".bed-card").dataset.bed;
      const visible = [...grid.querySelectorAll(".bed-card")].map(item => item.dataset.bed);
      const from = visible.indexOf(bed);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= visible.length) return;
      [visible[from], visible[to]] = [visible[to], visible[from]];
      state.beds = applyVisibleOrder(visible);
      try { await persist(); } catch (_) { showToast("Não foi possível salvar a ordem dos leitos."); }
      renderHome();
      [...grid.querySelectorAll(".bed-card")].find(item => item.dataset.bed === bed)?.querySelector(".bed-handle")?.focus();
    });
  }

  function addBed() {
    showModal("Adicionar leito", `
      <label>Número / identificação do leito<input name="bed" maxlength="24" placeholder="Ex.: 104" required></label>`, async data => {
      const bed = String(data.get("bed") || "").trim();
      if (!bed) throw new Error("Informe a identificação do leito.");
      if (state.beds.some(item => item.toLowerCase() === bed.toLowerCase())) throw new Error("Este leito já está cadastrado.");
      state.beds.push(bed);
      state.homeWard = wardOfBed(bed);
      await persist();
      closeModal();
      renderHome();
    });
  }

  function backup() {
    const payload = makeBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `backup-minha-enfermaria-${localISO()}.json`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast("Backup exportado.");
  }

  function restore(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const payload = JSON.parse(String(reader.result || ""));
        if (payload.app !== "Minha Enfermaria" || !Array.isArray(payload.state?.beds) || !Array.isArray(payload.state?.patients)) {
          throw new Error("Arquivo não reconhecido como backup desta aplicação.");
        }
        const validPatients = payload.state.patients.every(patient => patient.id && patient.bed && parseISO(patient.admissionDate) && Array.isArray(patient.evolutions) && Array.isArray(patient.pendings));
        if (!validPatients) throw new Error("O backup contém registros incompletos ou inválidos.");
        if (!confirm("A restauração substituirá os dados atualmente salvos neste dispositivo. Faça um backup antes de continuar. Deseja prosseguir?")) return;
        state = normalizeState({
          beds: [...new Set(payload.state.beds.map(String))],
          patients: payload.state.patients,
          rxLibrary: Array.isArray(payload.state.rxLibrary) ? payload.state.rxLibrary : undefined,
          rxEmail: typeof payload.state.rxEmail === "string" ? payload.state.rxEmail : undefined,
          emailClinics: payload.state.emailClinics && typeof payload.state.emailClinics === "object" ? payload.state.emailClinics : undefined,
          emailLast: typeof payload.state.emailLast === "string" ? payload.state.emailLast : undefined,
          rxSeedVersion: Number.isInteger(payload.state.rxSeedVersion) ? payload.state.rxSeedVersion : undefined,
          wardsSeeded: payload.state.wardsSeeded === true ? true : undefined,
          exportMode: state.exportMode,
          homeWard: typeof payload.state.homeWard === "string" ? payload.state.homeWard : undefined
        });
        await persist();
        currentPatientId = null;
        renderHome();
        showScreen("home");
        showToast("Backup restaurado.");
      } catch (error) {
        showToast(error.message || "Não foi possível restaurar o backup.");
      } finally {
        $("#restoreInput").value = "";
      }
    };
    reader.onerror = () => showToast("Falha ao ler o arquivo de backup.");
    reader.readAsText(file);
  }

  function renderAntibiotics(patient) {
    if (!Array.isArray(patient.antibiotics)) patient.antibiotics = [];
    const list = $("#patientAntibioticList");
    const summary = $("#antibioticSummary");
    if (!list || !summary) return;

    const active = patient.antibiotics.filter(item => item.status === "active");
    const history = patient.antibiotics.filter(item => item.status !== "active");

    const treatmentDay = item => {
      const day = antibioticDay(item, localISO());
      return day !== null && day >= antibioticBase(item)
        ? `D${day} (D${antibioticBase(item)} ${toShortDate(item.startDate)})`
        : `início em ${fmtDate(item.startDate)}`;
    };

    const activeSummary = active.map(item => `${item.name} ${treatmentDay(item)}`);

    summary.textContent = activeSummary.length
      ? activeSummary.join(" · ")
      : "Nenhum em uso";
    summary.title = active.map(item => `${item.name} — iniciado em ${fmtDate(item.startDate)}`).join("\n");

    const card = item => `
      <div class="antibiotic-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <p>
            ${item.status === "active"
              ? `Em uso · ${treatmentDay(item)}${item.singleDose ? " · dose única" : ""}`
              : `${item.status === "suspended" ? "Suspenso" : "Finalizado"} em ${fmtDate(item.endDate)} · iniciado em ${fmtDate(item.startDate)}`
            }
          </p>
        </div>
        ${item.status === "active"
          ? `<div class="antibiotic-actions">
              <button class="small secondary" type="button" data-abx-end="${escapeHTML(item.id)}" data-status="completed">Finalizar</button>
              <button class="small secondary" type="button" data-abx-end="${escapeHTML(item.id)}" data-status="suspended">Suspender</button>
              <button class="small secondary" type="button" data-abx-dose="${escapeHTML(item.id)}">${item.singleDose ? "Marcar dose contínua" : "Marcar dose única"}</button>
            </div>`
          : `<span class="abx-status">${item.status === "suspended" ? "Suspenso" : "Finalizado"}</span>`
        }
      </div>
    `;

    list.innerHTML = active.length || history.length
      ? `
        ${active.length
          ? active.map(card).join("")
          : `<p class="muted-empty">Nenhum antibiótico em uso.</p>`
        }
        ${history.length
          ? `<details class="antibiotic-history">
              <summary>Histórico (${history.length})</summary>
              ${[...history]
                .sort((a, b) => (b.endDate || "").localeCompare(a.endDate || ""))
                .map(card).join("")}
            </details>`
          : ""
        }
      `
      : `<p class="muted-empty">Nenhuma antibioticoterapia registrada.</p>`;

    list.querySelectorAll("[data-abx-dose]").forEach(button => {
      button.addEventListener("click", async () => {
        const item = patient.antibiotics.find(entry => entry.id === button.dataset.abxDose);
        if (!item) return;
        item.singleDose = !item.singleDose;
        item.updatedAt = new Date().toISOString();
        patient.updatedAt = item.updatedAt;
        await persist();
        renderPatient(patient);
        renderHome();
        showToast(`${item.name}: contagem ${item.singleDose ? "de dose única (início = D1)" : "de dose contínua (início = D0)"}.`);
      });
    });

    list.querySelectorAll("[data-abx-end]").forEach(button => {
      button.addEventListener("click", () =>
        endAntibiotic(patient, button.dataset.abxEnd, button.dataset.status)
      );
    });
  }

  function addPatientAntibiotic(patient, afterChange = null) {
    showModal("Adicionar antibioticoterapia", `
      <label>Antibiótico padronizado<select name="standard"><option value="">Selecione...</option>${ANTIBIOTICS.map(item => `<option value="${escapeHTML(item)}">${escapeHTML(item)}</option>`).join("")}</select></label>
      <label>Ou antibiótico não padronizado<input name="custom" maxlength="100" placeholder="Digite o nome, se não estiver na lista"></label>
      <label>Data de início<input name="startDate" type="date" value="${localISO()}" required></label>
      <label class="check-row"><input type="checkbox" name="singleDose"> Dose única (o dia do início conta como D1)</label>
      <p class="form-hint">Se preencher o campo não padronizado, ele terá prioridade sobre a seleção acima. Nos demais antibióticos, o dia do início conta como D0.</p>`, async data => {
      const name = String(data.get("custom") || "").trim() || String(data.get("standard") || "").trim();
      const startDate = String(data.get("startDate") || "");
      if (!name) throw new Error("Selecione ou informe o antibiótico.");
      if (!parseISO(startDate)) throw new Error("Informe uma data de início válida.");
      if (!Array.isArray(patient.antibiotics)) patient.antibiotics = [];
      patient.antibiotics.push({ id: uid(), name, startDate, endDate: null, status: "active", singleDose: Boolean(data.get("singleDose")), createdAt: new Date().toISOString() });
      patient.updatedAt = new Date().toISOString();
      await persist();
      closeModal();
      renderPatient(patient);
      renderHome();
      afterChange?.();
      showToast(`${name} registrado.`);
    });
  }

  async function endAntibiotic(patient, id, status, afterChange = null) {
    const item = (patient.antibiotics || []).find(entry => entry.id === id);
    if (!item || item.status !== "active") return;

    const label = status === "suspended" ? "suspenso" : "finalizado";
    if (!confirm(`Confirmar ${label} ${item.name}? A data de hoje será registrada no histórico de antibioticoterapia.`)) return;

    const today = localISO();
    item.status = status;
    item.endDate = today;
    item.updatedAt = new Date().toISOString();
    patient.updatedAt = item.updatedAt;

    await persist();
    renderPatient(patient);
    renderHome();
    afterChange?.();
    showToast(`${item.name}: ${label} e registrado no histórico.`);
  }

  function bindAntibioticControls() {
    $("#addPatientAntibioticButton")?.addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient?.status === "active") addPatientAntibiotic(patient);
      else showToast("Antibioticoterapia só pode ser alterada em internação ativa.");
    });
  }

  async function renderExportSettings() {
    const mode = delivery_mode();
    document.querySelectorAll('input[name="exportMode"]').forEach(input => { input.checked = input.value === mode; });
    const supported = DocxExport.supportsDirectory();
    const status = $("#exportFolderStatus");
    $("#exportFolderButton").disabled = !supported;
    document.querySelectorAll('input[name="exportMode"][value="folder"], input[name="exportMode"][value="ask"]').forEach(input => { input.disabled = !supported; });
    let folder = null;
    try { folder = await readAppValue(EXPORT_DIR_KEY); } catch (_) { folder = null; }
    if (!supported) {
      status.textContent = "Este navegador não permite escolher pastas; os arquivos serão baixados para Downloads.";
      status.dataset.status = "off";
    } else if (folder) {
      status.textContent = `Pasta fixa: ${folder.name || "escolhida"}${mode === "folder" ? " (em uso)" : ""}.`;
      status.dataset.status = mode === "folder" ? "active" : "pending";
    } else {
      status.textContent = "Nenhuma pasta fixa escolhida.";
      status.dataset.status = "off";
    }
  }

  function bindExportSettings() {
    DocxExport.configureDelivery({ getMode: delivery_mode, getDir: () => readAppValue(EXPORT_DIR_KEY) });
    document.querySelectorAll('input[name="exportMode"]').forEach(input => input.addEventListener("change", async () => {
      if (!input.checked) return;
      if (input.value === "folder" && !(await readAppValue(EXPORT_DIR_KEY).catch(() => null))) {
        await chooseExportFolder();
        return;
      }
      state.exportMode = input.value;
      await persist();
      renderExportSettings();
    }));
    $("#exportFolderButton").addEventListener("click", chooseExportFolder);
    renderExportSettings();
  }

  async function chooseExportFolder() {
    try {
      const handle = await window.showDirectoryPicker({ id: "minha-enfermaria-export", mode: "readwrite" });
      await writeAppValue(EXPORT_DIR_KEY, handle);
      state.exportMode = "folder";
      await persist();
      showToast(`Pasta escolhida: ${handle.name}.`);
    } catch (error) {
      if (!error || error.name !== "AbortError") showToast("Não foi possível escolher a pasta neste navegador.");
    }
    renderExportSettings();
  }

  function bindEvents() {
    bindExportSettings();
    $("#addBedButton").addEventListener("click", addBed);
    $("#wardTabs").addEventListener("click", async event => {
      const tab = event.target.closest("[data-ward]");
      if (!tab) return;
      state.homeWard = tab.dataset.ward;
      persist().catch(() => {});
      renderHome();
    });
    $("#vacantGrid").addEventListener("click", async event => {
      const remove = event.target.closest("[data-remove-bed]");
      if (remove) {
        const bed = remove.dataset.removeBed;
        if (!confirm(`Remover o leito ${bed} da tela inicial?`)) return;
        state.beds = state.beds.filter(item => item !== bed);
        await persist();
        renderHome();
        return;
      }
      const open = event.target.closest("[data-vacant-bed]");
      if (open) createPatient(open.dataset.vacantBed);
    });
    $("#generatorBackButton").addEventListener("click", () => {
      if (generatorDirty && !confirm("Sair sem salvar? As alterações desta evolução serão perdidas.")) return;
      generatorDirty = false;
      editingEvolutionId = null;
      const patient = getPatient(currentPatientId);
      if (patient) openPatient(patient.id);
      else {
        currentPatientId = null;
        renderHome();
        showScreen("home");
      }
    });
    $("#patientBackButton").addEventListener("click", () => {
      currentPatientId = null;
      renderHome();
      showScreen("home");
    });
    $("#emailPatientButton").addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient) openEmailDialog({ patient, date: localISO() });
    });
    $("#newEvolutionButton").addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient?.status !== "active") {
        showToast("Este paciente está arquivado. Reative-o para registrar uma nova evolução.");
        return;
      }
      const today = patient.evolutions
        .filter(item => item.date === localISO())
        .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0];
      if (today) {
        showToast("Já existe evolução de hoje — abrindo para editar.");
        openGenerator(patient.id, { evolution: today });
        return;
      }
      openGenerator(patient.id);
    });
    $("#editPatientButton").addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient) editPatient(patient);
    });
    $("#dischargeButton").addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient) dischargePatient(patient);
    });
    $("#reactivateButton").addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient) reactivatePatient(patient);
    });
    $("#addPatientPendingButton").addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient) addLongPending(patient);
    });
    $("#addPatientConductButton").addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient && patient.status !== "archived") addPatientConduct(patient);
      else showToast("Reative o paciente para registrar condutas.");
    });

    bindAntibioticControls();
    bindBedReorder();
    setupCollapsibleSections();
    setupStableBadges();
    $("#noteForm").addEventListener("input", refreshStableStatus);
    $("#noteForm").addEventListener("input", markDirty);
    $("#noteForm").addEventListener("change", markDirty);
    ["#examNormalButton", "#examRepeatButton", "#useConductsButton", "#addPending"].forEach(selector => $(selector)?.addEventListener("click", markDirty));
    $("#evolutionDate").addEventListener("change", renderGeneratorAbx);
    $("#generatorAddAbx")?.addEventListener("click", () => {
      const patient = getPatient(currentPatientId);
      if (patient?.status === "active") addPatientAntibiotic(patient, afterGeneratorAbxChange);
    });
    $("#generatorAbxList")?.addEventListener("click", event => {
      const button = event.target.closest("[data-gen-abx-end]");
      const patient = getPatient(currentPatientId);
      if (button && patient) endAntibiotic(patient, button.dataset.genAbxEnd, button.dataset.status, afterGeneratorAbxChange);
    });

    $("#handoffButton").addEventListener("click", showHandoff);
    $("#saveCopyButton").addEventListener("click", saveAndCopy);
    $("#saveDocxButton").addEventListener("click", () => saveOutput({ docx: true }));
    $("#clearButton").addEventListener("click", () => {
      if (!$("#evolutionDate").value) $("#evolutionDate").value = localISO();
      refreshStableStatus();
    });
    $("#examNormalButton").addEventListener("click", () => {
      if (!confirmReplaceExam()) return;
      EvoForm.applyNormalExam();
      showToast("Exame normal aplicado — ajuste o que mudou.");
    });
    $("#examRepeatButton").addEventListener("click", () => {
      if (!examRepeatSource || !confirmReplaceExam()) return;
      EvoForm.applyExam(examRepeatSource.values, examRepeatSource.observations);
      showToast("Exame repetido — ajuste o que mudou.");
    });
    $("#useConductsButton").addEventListener("click", () => {
      const field = $("#noteForm [name=conduta]");
      field.value = [field.value.trim(), ...previousConductTexts].filter(Boolean).join("\n");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      showToast("Condutas copiadas para o campo — edite o que mudou.");
    });

    $("#backupButton").addEventListener("click", backup);
    $("#configureExternalBackupButton").addEventListener("click", manageExternalBackup);
    $("#changeExternalBackupButton").addEventListener("click", changeExternalBackupFile);
    $("#protectStorageButton").addEventListener("click", protectLocalStorage);
    $("#restoreButton").addEventListener("click", () => $("#restoreInput").click());
    $("#restoreInput").addEventListener("change", event => restore(event.target.files?.[0]));
  }

  // Ponte mínima para módulos independentes (prescrição), sem expor o restante do estado interno.
  window.AppBridge = {
    get state() { return state; },
    get currentPatientId() { return currentPatientId; },
    getPatient, persist, showModal, closeModal, showToast, showScreen, openPatient,
    localISO, fmtDate, toShortDate, toDayMonth, parseISO, uid, dayNumber,
    latestEvolution, antibioticEntries,
    openEmailDialog, clinicEmails, defaultClinics: DEFAULT_CLINICS,
    ready: false,
    refreshView() {
      renderHome();
      if (!$("#patientScreen").hidden) {
        const patient = getPatient(currentPatientId);
        if (patient) renderPatient(patient); else { currentPatientId = null; showScreen("home"); }
      }
    }
  };

  async function init() {
    try {
      db = await openDatabase();
      const saved = await withTimeout(
        readState(),
        10000,
        "A leitura dos dados locais demorou mais que o esperado. Feche outras abas do aplicativo e recarregue a página."
      );
      let migrated = false;
      if (saved && Array.isArray(saved.beds) && Array.isArray(saved.patients)) {
        migrated = !saved.wardsSeeded || saved.bedsVersion !== 2 || saved.patients.some(patient => !Array.isArray(patient.condutas) || !Array.isArray(patient.antibiotics));
        state = normalizeState(saved);
      }

      // A interface essencial não depende de permissões ou APIs opcionais.
      bindEvents();
      updateExternalBackupUI();
      renderHome();
      showScreen("home");
      window.AppBridge.ready = true;
      window.dispatchEvent(new Event("app:ready"));

      if (location.protocol === "file:") {
        $("#storageNotice").textContent = "Arquivo local: armazenamento e acesso a arquivos dependem do navegador. Use o site HTTPS instalado como PWA.";
      }

      // Migração e recursos opcionais seguem em segundo plano, sem bloquear os controles.
      if (!saved || migrated) {
        persist().catch(error => {
          console.error("Falha ao atualizar a estrutura dos dados locais:", error);
          showToast("Não foi possível atualizar os dados locais. Exporte um backup e recarregue o aplicativo.");
        });
      }
      loadExternalBackupHandle().catch(error => {
        console.warn("Não foi possível carregar a configuração do backup externo:", error);
      });
      refreshStorageProtection(false).catch(error => {
        console.warn("Não foi possível verificar a proteção do armazenamento:", error);
      });
    } catch (error) {
      console.error("Falha na inicialização da enfermaria:", error);
      $("#managerHome").innerHTML = `<div class="manager-warning"><strong>Armazenamento local indisponível.</strong><p>${escapeHTML(error.message)}</p><p>Não utilize o aplicativo para registrar dados enquanto o armazenamento persistente não estiver funcionando. Feche outras abas do aplicativo e tente novamente.</p></div>`;
      showScreen("home");
    }
  }

  init();
})();

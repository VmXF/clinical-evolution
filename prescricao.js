/* Módulo de prescrição: isolado do restante do app (usa só window.AppBridge).
 * Cada paciente guarda suas prescrições por data; a biblioteca de itens é única do app.
 * A saída é um .xlsx no modelo do hospital (xlsx-export.js). */
(() => {
  "use strict";

  const SETOR_PADRAO = "CMF";

  const BLOCKS = [
    { id: "dieta", title: "Dieta", add: "Definir dieta" },
    { id: "medicacoes", title: "Medicações", add: "Adicionar medicação" },
    { id: "sos", title: "SOS e esquemas", add: "Adicionar SOS / esquema" },
    { id: "cuidados", title: "Cuidados e sinais vitais", add: "Adicionar cuidado" }
  ];
  const VIAS = ["VO", "IV", "SC", "IM", "SL", "TOP", "INAL", "SNE", "RETAL"];
  const INTERVALOS = ["1X/DIA", "12/12H", "8/8H", "6/6H", "4/4H", "SOS", "ATÉ 6/6H", "ATÉ 8/8H", "JEJUM", "PELA MANHÃ", "À NOITE", "DOSE ÚNICA", "CONTÍNUO"];

  // Itens de exemplo tirados do modelo do hospital; edite à vontade em "Biblioteca de itens".
  const SEED = [
    { block: "dieta", name: "DIETA ORAL BRANDA", dose: "", via: "", interval: "" },
    { block: "medicacoes", name: "OMEPRAZOL", dose: "40MG", via: "VO", interval: "JEJUM" },
    { block: "medicacoes", name: "DIPIRONA, SE DOR OU TAX >=37,5°C", dose: "1G", via: "VO", interval: "ATÉ 6/6H" },
    { block: "medicacoes", name: "BROMOPRIDA, SE NÁUSEAS OU VÔMITOS", dose: "10MG", via: "VO", interval: "ATÉ 8/8H" },
    { block: "sos", name: "INSULINA REGULAR - ESQUEMA", dose: "", via: "", interval: "SOS" },
    { block: "sos", name: "GLICOSE 50%", dose: "4AMP", via: "IV", interval: "SOS" },
    { block: "cuidados", name: "SINAIS VITAIS", dose: "", via: "", interval: "6/6H" }
  ];

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const $ = selector => document.querySelector(selector);
  const bridge = () => window.AppBridge;
  const up = value => String(value ?? "").trim().toLocaleUpperCase("pt-BR");
  const blockTitle = id => BLOCKS.find(block => block.id === id)?.title || id;

  let patientId = null;
  let draft = null;
  let saveTimer = null;

  const patient = () => bridge().getPatient(patientId);

  /* ----- Biblioteca ----- */
  function ensureLibrary() {
    const app = bridge();
    if (Array.isArray(app.state.rxLibrary)) return false;
    app.state.rxLibrary = SEED.map(item => ({ id: app.uid(), ...item }));
    return true;
  }

  async function addToLibrary(fields) {
    const library = bridge().state.rxLibrary;
    const exists = library.some(item => item.block === fields.block && up(item.name) === fields.name && up(item.dose) === fields.dose && up(item.via) === fields.via && up(item.interval) === fields.interval);
    if (!exists) library.push({ id: bridge().uid(), block: fields.block, name: fields.name, dose: fields.dose, via: fields.via, interval: fields.interval });
  }

  /* ----- Prescrição do dia ----- */
  const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date)) || String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));

  function findRx(p, date) {
    return p.prescriptions.filter(item => item.date === date).sort(byDateDesc)[0] || null;
  }

  function makeDraft(p, date) {
    const app = bridge();
    const previous = p.prescriptions.filter(item => item.date < date).sort(byDateDesc)[0] || null;
    const last = app.latestEvolution(p);
    const allergyFromEvolution = last ? (window.EvoForm.parse(last.text).fields.alergias || "") : "";
    const now = new Date().toISOString();
    return {
      id: app.uid(),
      date,
      setor: previous?.setor || SETOR_PADRAO,
      alergia: allergyFromEvolution || previous?.alergia || "",
      items: previous ? previous.items.map(item => ({ ...item, id: app.uid(), fromId: item.id })) : [],
      baseline: previous ? previous.items.map(item => ({ ...item })) : [],
      baselineDate: previous?.date || null,
      createdAt: now,
      updatedAt: now
    };
  }

  function loadDraft(date) {
    const p = patient();
    draft = findRx(p, date) || makeDraft(p, date);
  }

  async function commit() {
    clearTimeout(saveTimer);
    const p = patient();
    if (!p.prescriptions.includes(draft)) p.prescriptions.push(draft);
    draft.updatedAt = new Date().toISOString();
    p.updatedAt = draft.updatedAt;
    await bridge().persist();
  }

  function scheduleCommit() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => commit().catch(() => bridge().showToast("Não foi possível salvar a prescrição.")), 500);
  }

  const CORE = ["name", "dose", "via", "interval", "block"];
  const sameCore = (a, b) => CORE.every(key => up(a[key]) === up(b[key]));

  function statusOf(item) {
    if (!draft.baseline.length) return "";
    const base = draft.baseline.find(entry => entry.id === item.fromId);
    if (!base) return "novo";
    return sameCore(item, base) ? "mantido" : "alterado";
  }

  function suspendedItems() {
    const kept = new Set(draft.items.map(item => item.fromId).filter(Boolean));
    return draft.baseline.filter(entry => !kept.has(entry.id));
  }

  /* ----- Antibióticos cadastrados ----- */
  const atbLabel = entry => `D${entry.day} (D${entry.base} ${bridge().toShortDate(entry.start)})`;
  const atbEntries = () => bridge().antibioticEntries(patient(), draft.date);

  function displayName(item) {
    if (!item.atbId) return item.name;
    const entry = atbEntries().find(candidate => candidate.id === item.atbId);
    return entry ? `${item.name} — ${atbLabel(entry)}` : item.name;
  }

  function atbIssues() {
    const entries = atbEntries();
    const suggestions = entries.filter(entry => !entry.note && !draft.items.some(item => item.atbId === entry.id));
    const warnings = draft.items.filter(item => {
      if (!item.atbId) return false;
      const entry = entries.find(candidate => candidate.id === item.atbId);
      return !entry || Boolean(entry.note);
    });
    return { suggestions, warnings };
  }

  /* ----- Renderização ----- */
  function fillHeader() {
    const info = patient().sheetInfo || {};
    $("#rxDate").value = draft.date;
    $("#rxSetor").value = draft.setor || "";
    $("#rxAlergia").value = draft.alergia || "";
    $("#rxNome").value = info.nome || "";
    $("#rxIdade").value = info.idade || "";
    $("#rxPront").value = info.pront || "";
  }

  function itemRow(item) {
    const status = statusOf(item);
    const detail = [item.dose, item.via, item.interval].filter(Boolean).join(" · ");
    const kind = status === "mantido" ? "kept" : status ? "changed" : "";
    return `
      <div class="rx-item">
        <button type="button" class="rx-item-main" data-rx-edit="${escapeHTML(item.id)}">
          <strong>${escapeHTML(displayName(item))}</strong>
          ${detail || item.block !== "dieta" ? `<span>${escapeHTML(detail || "sem dose / via / intervalo")}</span>` : ""}
        </button>
        ${status ? `<em class="stable-badge" data-kind="${kind}">${status}</em>` : ""}
      </div>`;
  }

  function render() {
    const p = patient();
    if (!p || !draft) return;
    $("#rxContext").textContent = `Prescrição do leito ${p.bed}`;

    const { suggestions, warnings } = atbIssues();
    $("#rxAlerts").innerHTML = [
      ...suggestions.map(entry => `<button type="button" class="rx-alert add" data-rx-atb="${escapeHTML(entry.id)}">＋ ${escapeHTML(entry.name)} em uso, ${escapeHTML(atbLabel(entry))} — sem item na prescrição. Toque para adicionar.</button>`),
      ...warnings.map(item => `<button type="button" class="rx-alert warn" data-rx-edit="${escapeHTML(item.id)}">⚠ ${escapeHTML(item.name)}: antibiótico já encerrado ou removido no cadastro. Toque para revisar o item.</button>`)
    ].join("");

    $("#rxBlocks").innerHTML = BLOCKS.map(block => {
      const items = draft.items.filter(item => item.block === block.id);
      return `
        <section class="rx-block">
          <div class="pending-header">
            <h2>${escapeHTML(block.title)}</h2>
            <button type="button" class="small secondary" data-rx-add="${block.id}">+ ${escapeHTML(block.add)}</button>
          </div>
          ${items.length ? items.map(itemRow).join("") : `<p class="muted-empty">Nenhum item.</p>`}
        </section>`;
    }).join("");

    const suspended = suspendedItems();
    $("#rxSuspendedCard").hidden = !suspended.length;
    $("#rxSuspendedTitle").textContent = `Não mantidos da prescrição de ${bridge().toDayMonth(draft.baselineDate)}`;
    $("#rxSuspended").innerHTML = suspended.map(entry => `
      <div class="rx-item suspended">
        <div class="rx-item-main static"><strong>${escapeHTML(entry.name)}</strong><span>${escapeHTML([entry.dose, entry.via, entry.interval].filter(Boolean).join(" · ") || blockTitle(entry.block))}</span></div>
        <button type="button" class="small secondary" data-rx-restore="${escapeHTML(entry.id)}">Restaurar</button>
      </div>`).join("");
  }

  /* ----- Item (adicionar / editar) ----- */
  const fieldHTML = (label, name, value, extra = "") => `<label>${label}<input name="${name}" value="${escapeHTML(value || "")}" autocomplete="off" ${extra}></label>`;

  function openItemModal(item, blockId, preset = {}) {
    const editing = Boolean(item);
    const values = item || { block: blockId, name: preset.name || "", dose: "", via: "", interval: "", atbId: preset.atbId || null };
    const library = bridge().state.rxLibrary || [];

    const libraryBlock = editing ? "" : `
      <label>Buscar na biblioteca<input type="search" id="rxSearch" placeholder="Digite para filtrar" autocomplete="off"></label>
      <div id="rxLibraryList" class="rx-lib-list"></div>`;
    const tools = editing ? `
      <div class="modal-tools">
        <button type="button" class="small secondary" id="rxUp">↑ Subir</button>
        <button type="button" class="small secondary" id="rxDown">↓ Descer</button>
      </div>
      <button type="button" class="text-danger" id="rxDelete">Remover da prescrição</button>` : "";

    bridge().showModal(editing ? "Editar item" : "Adicionar item", `
      ${libraryBlock}
      ${fieldHTML("Medicação / descrição", "name", values.name, "required")}
      <div class="grid two">
        ${fieldHTML("Dose", "dose", values.dose)}
        ${fieldHTML("Via", "via", values.via, 'list="rxVias"')}
      </div>
      ${fieldHTML("Intervalo / frequência", "interval", values.interval, 'list="rxIntervalos"')}
      <label>Bloco<select name="block">${BLOCKS.map(block => `<option value="${block.id}"${block.id === values.block ? " selected" : ""}>${escapeHTML(block.title)}</option>`).join("")}</select></label>
      <label class="check-row"><input type="checkbox" name="toLibrary"> Salvar na minha biblioteca</label>
      <datalist id="rxVias">${VIAS.map(via => `<option value="${via}">`).join("")}</datalist>
      <datalist id="rxIntervalos">${INTERVALOS.map(text => `<option value="${text}">`).join("")}</datalist>
      ${tools}`, async data => {
      const fields = {
        name: up(data.get("name")),
        dose: up(data.get("dose")),
        via: up(data.get("via")),
        interval: up(data.get("interval")),
        block: String(data.get("block"))
      };
      if (!fields.name) throw new Error("Informe a medicação ou a descrição do item.");
      if (editing) Object.assign(item, fields);
      else draft.items.push({ id: bridge().uid(), ...fields, atbId: preset.atbId || null, fromId: null });
      if (data.get("toLibrary")) await addToLibrary(fields);
      await commit();
      bridge().closeModal();
      render();
    });

    const form = document.querySelector(".manager-modal form");
    const field = name => form.elements[name];

    if (!editing) {
      const list = $("#rxLibraryList");
      const paint = () => {
        const term = up($("#rxSearch").value);
        const matches = library
          .filter(entry => !term || up(entry.name).includes(term))
          .sort((a, b) => (a.block === blockId ? 0 : 1) - (b.block === blockId ? 0 : 1) || a.name.localeCompare(b.name, "pt-BR"))
          .slice(0, 30);
        list.innerHTML = matches.length
          ? matches.map(entry => `<button type="button" class="rx-chip" data-lib="${escapeHTML(entry.id)}">${escapeHTML(entry.name)}<small>${escapeHTML([entry.dose, entry.via, entry.interval].filter(Boolean).join(" · "))}</small></button>`).join("")
          : `<p class="hint">Nada na biblioteca com esse texto — preencha os campos abaixo.</p>`;
      };
      paint();
      $("#rxSearch").addEventListener("input", paint);
      list.addEventListener("click", event => {
        const button = event.target.closest("[data-lib]");
        const entry = button && library.find(candidate => candidate.id === button.dataset.lib);
        if (!entry) return;
        field("name").value = entry.name;
        field("dose").value = entry.dose || "";
        field("via").value = entry.via || "";
        field("interval").value = entry.interval || "";
        field("block").value = entry.block;
      });
    }

    if (editing) {
      const move = async delta => {
        const peers = draft.items.filter(candidate => candidate.block === item.block);
        const index = peers.indexOf(item);
        const target = peers[index + delta];
        if (!target) return;
        const a = draft.items.indexOf(item);
        const b = draft.items.indexOf(target);
        [draft.items[a], draft.items[b]] = [draft.items[b], draft.items[a]];
        await commit();
        bridge().closeModal();
        render();
      };
      $("#rxUp").addEventListener("click", () => move(-1));
      $("#rxDown").addEventListener("click", () => move(1));
      $("#rxDelete").addEventListener("click", async () => {
        draft.items = draft.items.filter(candidate => candidate !== item);
        await commit();
        bridge().closeModal();
        render();
        bridge().showToast("Item removido da prescrição de hoje.");
      });
    }
  }

  /* ----- Biblioteca (gerenciar) ----- */
  function openLibraryEditor(entry) {
    const editing = Boolean(entry);
    const values = entry || { block: "medicacoes", name: "", dose: "", via: "", interval: "" };
    bridge().showModal(editing ? "Editar item da biblioteca" : "Novo item da biblioteca", `
      ${fieldHTML("Medicação / descrição", "name", values.name, "required")}
      <div class="grid two">
        ${fieldHTML("Dose", "dose", values.dose)}
        ${fieldHTML("Via", "via", values.via, 'list="rxVias"')}
      </div>
      ${fieldHTML("Intervalo / frequência", "interval", values.interval, 'list="rxIntervalos"')}
      <label>Bloco<select name="block">${BLOCKS.map(block => `<option value="${block.id}"${block.id === values.block ? " selected" : ""}>${escapeHTML(block.title)}</option>`).join("")}</select></label>
      <datalist id="rxVias">${VIAS.map(via => `<option value="${via}">`).join("")}</datalist>
      <datalist id="rxIntervalos">${INTERVALOS.map(text => `<option value="${text}">`).join("")}</datalist>
      ${editing ? '<button type="button" class="text-danger" id="rxLibDelete">Excluir da biblioteca</button>' : ""}`, async data => {
      const fields = { name: up(data.get("name")), dose: up(data.get("dose")), via: up(data.get("via")), interval: up(data.get("interval")), block: String(data.get("block")) };
      if (!fields.name) throw new Error("Informe a medicação ou a descrição do item.");
      if (editing) Object.assign(entry, fields);
      else bridge().state.rxLibrary.push({ id: bridge().uid(), ...fields });
      await bridge().persist();
      openLibrary();
    });
    $("#rxLibDelete")?.addEventListener("click", async () => {
      const library = bridge().state.rxLibrary;
      library.splice(library.indexOf(entry), 1);
      await bridge().persist();
      openLibrary();
    });
  }

  function openLibrary() {
    const library = bridge().state.rxLibrary || [];
    const grouped = BLOCKS.map(block => {
      const entries = library.filter(entry => entry.block === block.id).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
      if (!entries.length) return "";
      return `<h3 class="subhead">${escapeHTML(block.title)}</h3>` + entries.map(entry => `
        <div class="rx-lib-row">
          <div><strong>${escapeHTML(entry.name)}</strong><small>${escapeHTML([entry.dose, entry.via, entry.interval].filter(Boolean).join(" · ") || "sem dose / via / intervalo")}</small></div>
          <button type="button" class="small secondary" data-lib-edit="${escapeHTML(entry.id)}">Editar</button>
        </div>`).join("");
    }).join("");
    bridge().showModal("Biblioteca de itens", `
      <p class="hint">Itens que você usa com frequência. Ao adicionar um item à prescrição, basta tocar nele para preencher dose, via e intervalo.</p>
      ${grouped || `<p class="muted-empty">A biblioteca está vazia.</p>`}
      <button type="button" class="small secondary" id="rxLibNew">+ Novo item</button>`, async () => {
      bridge().closeModal();
    }, "Fechar");
    document.querySelector(".manager-modal").addEventListener("click", event => {
      const edit = event.target.closest("[data-lib-edit]");
      if (edit) openLibraryEditor(library.find(entry => entry.id === edit.dataset.libEdit));
    });
    $("#rxLibNew").addEventListener("click", () => openLibraryEditor(null));
  }

  /* ----- Exportação ----- */
  async function exportXlsx() {
    const p = patient();
    const { suggestions, warnings } = atbIssues();
    if ((suggestions.length || warnings.length) &&
      !confirm("Há antibiótico em uso sem item na prescrição, ou item de antibiótico já encerrado. Exportar mesmo assim?")) return;
    await commit();
    const info = p.sheetInfo || {};
    const items = draft.items.map(item => ({ block: item.block, name: displayName(item), dose: item.dose, via: item.via, interval: item.interval }));
    const blob = window.XlsxExport.createPrescriptionBlob({
      setor: draft.setor, date: draft.date, nome: info.nome, idade: info.idade, pront: info.pront,
      leito: p.bed, alergia: draft.alergia, items
    });
    const result = await window.DocxExport.deliver(blob, `${p.bed} - ${p.label || "Paciente"} - prescrição - ${draft.date}.xlsx`);
    bridge().showToast(result === "shared" ? "Prescrição enviada ao compartilhamento." : result === "downloaded" ? "Prescrição baixada (.xlsx)." : "Prescrição salva no app.");
    render();
  }

  /* ----- Entrada e eventos ----- */
  async function open(id) {
    patientId = id;
    const p = patient();
    if (!p) return;
    if (ensureLibrary()) bridge().persist().catch(() => {});
    loadDraft(bridge().localISO());
    fillHeader();
    render();
    bridge().showScreen("prescription");
  }

  function onPatientRendered(p) {
    const button = $("#openPrescriptionButton");
    if (!button) return;
    const today = bridge().localISO();
    button.textContent = findRx(p, today) ? "Prescrição de hoje ✓" : "Prescrição";
  }

  function bind() {
    $("#openPrescriptionButton").addEventListener("click", () => {
      const p = bridge().getPatient(bridge().currentPatientId);
      if (!p) return;
      if (p.status !== "active") {
        bridge().showToast("Este paciente está arquivado. Reative-o para prescrever.");
        return;
      }
      open(p.id);
    });
    $("#rxBackButton").addEventListener("click", async () => {
      if (saveTimer) await commit().catch(() => {});
      bridge().openPatient(patientId);
    });
    $("#rxLibraryButton").addEventListener("click", () => {
      ensureLibrary();
      openLibrary();
    });
    $("#rxExportButton").addEventListener("click", () => exportXlsx().catch(error => bridge().showToast(error.message || "Não foi possível gerar a prescrição.")));

    $("#rxDate").addEventListener("change", async event => {
      const date = event.target.value;
      if (!bridge().parseISO(date)) return;
      if (saveTimer) await commit().catch(() => {});
      loadDraft(date);
      fillHeader();
      render();
    });
    $("#rxSetor").addEventListener("input", event => { draft.setor = event.target.value; scheduleCommit(); });
    $("#rxAlergia").addEventListener("input", event => { draft.alergia = event.target.value; scheduleCommit(); });
    [["#rxNome", "nome"], ["#rxIdade", "idade"], ["#rxPront", "pront"]].forEach(([selector, key]) => {
      $(selector).addEventListener("input", event => {
        const p = patient();
        p.sheetInfo = { ...(p.sheetInfo || {}), [key]: event.target.value };
        scheduleCommit();
      });
    });

    $("#prescriptionScreen").addEventListener("click", async event => {
      const add = event.target.closest("[data-rx-add]");
      if (add) { openItemModal(null, add.dataset.rxAdd); return; }
      const edit = event.target.closest("[data-rx-edit]");
      if (edit) {
        const found = draft.items.find(item => item.id === edit.dataset.rxEdit);
        if (found) openItemModal(found);
        return;
      }
      const atb = event.target.closest("[data-rx-atb]");
      if (atb) {
        const entry = atbEntries().find(candidate => candidate.id === atb.dataset.rxAtb);
        if (entry) openItemModal(null, "medicacoes", { name: up(entry.name), atbId: entry.id });
        return;
      }
      const restore = event.target.closest("[data-rx-restore]");
      if (restore) {
        const base = draft.baseline.find(entry => entry.id === restore.dataset.rxRestore);
        if (base) {
          draft.items.push({ ...base, id: bridge().uid(), fromId: base.id });
          await commit();
          render();
        }
      }
    });
  }

  window.Prescricao = { open, onPatientRendered };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();

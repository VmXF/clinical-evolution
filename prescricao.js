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

  // Biblioteca sugerida (doses usuais de adulto em enfermaria; confira sempre antes de assinar e edite à vontade
  // em "Biblioteca e ajustes"). Itens novos são acrescentados sem apagar nem duplicar o que você já tem.
  const it = (block, name, dose = "", via = "", interval = "") => ({ block, name, dose, via, interval });
  const SEED_VERSION = 2;
  const SEED = [
    // Dieta
    it("dieta", "DIETA ORAL LIVRE"),
    it("dieta", "DIETA ORAL BRANDA"),
    it("dieta", "DIETA ORAL PASTOSA"),
    it("dieta", "DIETA ORAL PASTOSA (DISFAGIA)"),
    it("dieta", "DIETA ORAL LÍQUIDA"),
    it("dieta", "DIETA ORAL LÍQUIDA CLARA (HÍDRICA)"),
    it("dieta", "DIETA ORAL HIPOSSÓDICA"),
    it("dieta", "DIETA ORAL PARA DIABÉTICO"),
    it("dieta", "DIETA ORAL HIPOSSÓDICA E PARA DIABÉTICO"),
    it("dieta", "DIETA ORAL HIPERPROTEICA"),
    it("dieta", "DIETA ORAL PARA DRC (RESTRIÇÃO DE K E P)"),
    it("dieta", "DIETA ENTERAL POR SNE"),
    it("dieta", "DIETA ZERO (JEJUM)"),
    it("dieta", "DIETA ZERO, EXCETO MEDICAÇÕES VO"),
    // Medicações
    it("medicacoes", "OMEPRAZOL", "40MG", "VO", "JEJUM"),
    it("medicacoes", "OMEPRAZOL", "40MG", "IV", "1X/DIA"),
    it("medicacoes", "ENOXAPARINA (PROFILAXIA DE TEV)", "40MG", "SC", "1X/DIA"),
    it("medicacoes", "HEPARINA NÃO FRACIONADA (PROFILAXIA DE TEV)", "5000UI", "SC", "8/8H"),
    it("medicacoes", "LOSARTANA", "50MG", "VO", "12/12H"),
    it("medicacoes", "ENALAPRIL", "10MG", "VO", "12/12H"),
    it("medicacoes", "ANLODIPINO", "5MG", "VO", "1X/DIA"),
    it("medicacoes", "HIDROCLOROTIAZIDA", "25MG", "VO", "PELA MANHÃ"),
    it("medicacoes", "CARVEDILOL", "6,25MG", "VO", "12/12H"),
    it("medicacoes", "METOPROLOL SUCCINATO", "50MG", "VO", "1X/DIA"),
    it("medicacoes", "ESPIRONOLACTONA", "25MG", "VO", "1X/DIA"),
    it("medicacoes", "FUROSEMIDA", "40MG", "IV", "12/12H"),
    it("medicacoes", "FUROSEMIDA", "40MG", "VO", "PELA MANHÃ"),
    it("medicacoes", "AAS", "100MG", "VO", "1X/DIA"),
    it("medicacoes", "CLOPIDOGREL", "75MG", "VO", "1X/DIA"),
    it("medicacoes", "SINVASTATINA", "40MG", "VO", "À NOITE"),
    it("medicacoes", "ATORVASTATINA", "40MG", "VO", "À NOITE"),
    it("medicacoes", "METFORMINA", "850MG", "VO", "12/12H"),
    it("medicacoes", "INSULINA NPH", "", "SC", "12/12H"),
    it("medicacoes", "LEVOTIROXINA", "50MCG", "VO", "JEJUM"),
    it("medicacoes", "PREDNISONA", "20MG", "VO", "PELA MANHÃ"),
    it("medicacoes", "HIDROCORTISONA", "100MG", "IV", "8/8H"),
    it("medicacoes", "DEXAMETASONA", "4MG", "IV", "1X/DIA"),
    it("medicacoes", "SULFATO FERROSO", "40MG", "VO", "1X/DIA"),
    it("medicacoes", "ÁCIDO FÓLICO", "5MG", "VO", "1X/DIA"),
    it("medicacoes", "TIAMINA", "300MG", "VO", "1X/DIA"),
    it("medicacoes", "LACTULOSE", "20ML", "VO", "8/8H"),
    it("medicacoes", "QUETIAPINA", "25MG", "VO", "À NOITE"),
    it("medicacoes", "SERTRALINA", "50MG", "VO", "1X/DIA"),
    it("medicacoes", "NEBULIZAÇÃO COM FENOTEROL + IPRATRÓPIO", "10+20 GOTAS", "INAL", "6/6H"),
    it("medicacoes", "SORO FISIOLÓGICO 0,9%", "1000ML", "IV", "12/12H"),
    it("medicacoes", "RINGER LACTATO", "1000ML", "IV", "12/12H"),
    // SOS e esquemas
    it("sos", "DIPIRONA, SE DOR OU TAX >=37,5°C", "1G", "VO", "ATÉ 6/6H"),
    it("sos", "DIPIRONA, SE DOR OU TAX >=37,5°C", "1G", "IV", "ATÉ 6/6H"),
    it("sos", "PARACETAMOL, SE DOR OU TAX >=37,5°C", "750MG", "VO", "ATÉ 6/6H"),
    it("sos", "BROMOPRIDA, SE NÁUSEAS OU VÔMITOS", "10MG", "VO", "ATÉ 8/8H"),
    it("sos", "BROMOPRIDA, SE NÁUSEAS OU VÔMITOS", "10MG", "IV", "ATÉ 8/8H"),
    it("sos", "ONDANSETRONA, SE NÁUSEAS OU VÔMITOS", "4MG", "IV", "ATÉ 8/8H"),
    it("sos", "METOCLOPRAMIDA, SE NÁUSEAS OU VÔMITOS", "10MG", "IV", "ATÉ 8/8H"),
    it("sos", "ESCOPOLAMINA (BUSCOPAN), SE CÓLICA OU DOR ABDOMINAL", "20MG", "IV", "ATÉ 8/8H"),
    it("sos", "TRAMADOL, SE DOR INTENSA", "50MG", "VO", "ATÉ 6/6H"),
    it("sos", "MORFINA, SE DOR INTENSA", "2MG", "IV", "ATÉ 4/4H"),
    it("sos", "SIMETICONA, SE DESCONFORTO ABDOMINAL", "75MG", "VO", "ATÉ 8/8H"),
    it("sos", "BISACODIL, SE CONSTIPAÇÃO", "10MG", "VO", "ATÉ 1X/DIA"),
    it("sos", "ENEMA GLICERINADO, SE SEM EVACUAR HÁ 48H", "500ML", "RETAL", "SOS"),
    it("sos", "HIDROXIZINA, SE PRURIDO", "25MG", "VO", "ATÉ 8/8H"),
    it("sos", "HALOPERIDOL, SE AGITAÇÃO PSICOMOTORA", "2,5MG", "IM", "ATÉ 8/8H"),
    it("sos", "DIAZEPAM, SE CRISE CONVULSIVA", "10MG", "IV", "SOS"),
    it("sos", "SALBUTAMOL SPRAY, SE DISPNEIA OU BRONCOESPASMO", "4 JATOS", "INAL", "ATÉ 6/6H"),
    it("sos", "CAPTOPRIL, SE PAS >=180 OU PAD >=110 SINTOMÁTICA", "25MG", "VO", "SOS"),
    it("sos", "INSULINA REGULAR - ESQUEMA", "", "", "SOS"),
    it("sos", "GLICOSE 50%", "4AMP", "IV", "SOS"),
    // Cuidados e sinais vitais
    it("cuidados", "SINAIS VITAIS", "", "", "6/6H"),
    it("cuidados", "SINAIS VITAIS", "", "", "4/4H"),
    it("cuidados", "GLICEMIA CAPILAR (HGT)", "", "", "6/6H"),
    it("cuidados", "GLICEMIA CAPILAR (HGT) ANTES DAS REFEIÇÕES E AO DEITAR", "", "", "4X/DIA"),
    it("cuidados", "CABECEIRA ELEVADA 30-45°"),
    it("cuidados", "MUDANÇA DE DECÚBITO", "", "", "2/2H"),
    it("cuidados", "PREVENÇÃO DE LESÃO POR PRESSÃO"),
    it("cuidados", "PREVENÇÃO DE QUEDAS"),
    it("cuidados", "BALANÇO HÍDRICO"),
    it("cuidados", "CONTROLE DE DIURESE"),
    it("cuidados", "PESO DIÁRIO", "", "", "PELA MANHÃ"),
    it("cuidados", "RESTRIÇÃO HÍDRICA 1000ML/DIA"),
    it("cuidados", "OXIGENOTERAPIA SE SpO2 <92%", "", "", "SOS"),
    it("cuidados", "FISIOTERAPIA MOTORA E RESPIRATÓRIA", "", "", "1X/DIA"),
    it("cuidados", "AVALIAR DOR", "", "", "6/6H"),
    it("cuidados", "CUIDADOS COM ACESSO VENOSO / CVC"),
    it("cuidados", "CUIDADOS COM SONDA VESICAL DE DEMORA"),
    it("cuidados", "PRECAUÇÃO DE CONTATO"),
    it("cuidados", "PRECAUÇÃO PARA GOTÍCULAS"),
    it("cuidados", "PRECAUÇÃO PARA AEROSSÓIS"),
    it("cuidados", "DEAMBULAR COM AUXÍLIO"),
    it("cuidados", "REPOUSO RELATIVO NO LEITO"),
    it("cuidados", "AVISAR PLANTONISTA SE INTERCORRÊNCIAS")
  ];
  // Itens do seed antigo (v1) que ficavam em Medicações e agora pertencem a SOS.
  const OLD_SOS_IN_MEDS = [
    { name: "DIPIRONA, SE DOR OU TAX >=37,5°C", dose: "1G", via: "VO", interval: "ATÉ 6/6H" },
    { name: "BROMOPRIDA, SE NÁUSEAS OU VÔMITOS", dose: "10MG", via: "VO", interval: "ATÉ 8/8H" }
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
  const seedKey = item => [item.block, up(item.name), up(item.via)].join("|");

  // Cria a biblioteca na primeira vez e, nas versões novas, acrescenta só o que falta (sem tocar no que você editou).
  function ensureLibrary() {
    const app = bridge();
    if (!Array.isArray(app.state.rxLibrary)) {
      app.state.rxLibrary = SEED.map(item => ({ id: app.uid(), ...item }));
      app.state.rxSeedVersion = SEED_VERSION;
      return true;
    }
    if ((app.state.rxSeedVersion || 1) >= SEED_VERSION) return false;
    const library = app.state.rxLibrary;
    library.forEach(entry => {
      const old = OLD_SOS_IN_MEDS.find(o => entry.block === "medicacoes" && up(entry.name) === o.name && up(entry.dose) === o.dose && up(entry.via) === o.via && up(entry.interval) === o.interval);
      if (old) entry.block = "sos";
    });
    const keys = new Set(library.map(seedKey));
    SEED.forEach(item => {
      if (!keys.has(seedKey(item))) library.push({ id: app.uid(), ...item });
    });
    app.state.rxSeedVersion = SEED_VERSION;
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
    if (!Array.isArray(p.prescriptions)) p.prescriptions = [];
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
    if (!Array.isArray(p.prescriptions)) p.prescriptions = [];
    if (!p.prescriptions.includes(draft)) p.prescriptions.push(draft);
    draft.updatedAt = new Date().toISOString();
    p.updatedAt = draft.updatedAt;
    await bridge().persist();
    const label = $("#rxSaveState");
    if (label) label.textContent = `✓ Salvo automaticamente às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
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
  const atbEntries = (p = patient(), date = draft.date) => bridge().antibioticEntries(p, date);

  function displayName(item, p = patient(), date = draft.date) {
    if (!item.atbId) return item.name;
    const entry = atbEntries(p, date).find(candidate => candidate.id === item.atbId);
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
    // Só mudanças ganham selo; "mantido" é o normal e não precisa poluir a tela.
    const badge = status === "novo" || status === "alterado" ? `<em class="stable-badge" data-kind="changed">${status}</em>` : "";
    return `
      <div class="rx-item" data-id="${escapeHTML(item.id)}">
        <button type="button" class="rx-handle" aria-label="Arrastar para reordenar ou mover para outro bloco" title="Arraste para reordenar ou mover para outro bloco">⠿</button>
        <button type="button" class="rx-item-main" data-rx-edit="${escapeHTML(item.id)}">
          <strong>${escapeHTML(displayName(item))}</strong>
          ${detail || item.block !== "dieta" ? `<span>${escapeHTML(detail || "sem dose / via / intervalo")}</span>` : ""}
        </button>
        ${badge}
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

    const counts = { mantido: 0, alterado: 0, novo: 0 };
    draft.items.forEach(item => { const status = statusOf(item); if (status) counts[status] += 1; });
    const suspended = suspendedItems();
    const parts = [`${draft.items.length} ${draft.items.length === 1 ? "item" : "itens"}`];
    if (draft.baseline.length) {
      parts.push(`${counts.mantido} mantido(s)`);
      if (counts.alterado) parts.push(`${counts.alterado} alterado(s)`);
      if (counts.novo) parts.push(`${counts.novo} novo(s)`);
      if (suspended.length) parts.push(`${suspended.length} não mantido(s)`);
    }
    $("#rxSummary").textContent = parts.join(" · ");

    $("#rxBlocks").innerHTML = BLOCKS.map(block => {
      const items = draft.items.filter(item => item.block === block.id);
      return `
        <section class="rx-block">
          <div class="pending-header">
            <h2>${escapeHTML(block.title)}</h2>
            <button type="button" class="small secondary" data-rx-add="${block.id}">+ Adicionar</button>
          </div>
          <div class="rx-list" data-block="${block.id}">
            ${items.length ? items.map(itemRow).join("") : `<p class="muted-empty">Nenhum item.</p>`}
          </div>
        </section>`;
    }).join("");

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
  const detailText = entry => [entry.dose, entry.via, entry.interval].filter(Boolean).join(" · ");

  function itemFieldsHTML(values, { showLibraryOption }) {
    return `
      ${fieldHTML("Medicação / descrição", "name", values.name)}
      <div class="grid two">
        ${fieldHTML("Dose", "dose", values.dose)}
        ${fieldHTML("Via", "via", values.via, 'list="rxVias"')}
      </div>
      ${fieldHTML("Intervalo / frequência", "interval", values.interval, 'list="rxIntervalos"')}
      <label>Bloco<select name="block">${BLOCKS.map(block => `<option value="${block.id}"${block.id === values.block ? " selected" : ""}>${escapeHTML(block.title)}</option>`).join("")}</select></label>
      ${showLibraryOption ? '<label class="check-row"><input type="checkbox" name="toLibrary"> Guardar na biblioteca</label>' : ""}
      <datalist id="rxVias">${VIAS.map(via => `<option value="${via}">`).join("")}</datalist>
      <datalist id="rxIntervalos">${INTERVALOS.map(text => `<option value="${text}">`).join("")}</datalist>`;
  }

  async function addFromLibrary(entry) {
    draft.items.push({ id: bridge().uid(), block: entry.block, name: entry.name, dose: entry.dose || "", via: entry.via || "", interval: entry.interval || "", atbId: null, fromId: null });
    await commit();
    bridge().closeModal();
    render();
    bridge().showToast(`Adicionado: ${entry.name} (toque no item para ajustar).`);
  }

  function openItemModal(item, blockId, preset = {}) {
    const editing = Boolean(item);
    const guided = !editing && !preset.atbId; // adicionar: biblioteca primeiro, campos livres recolhidos
    const values = item || { block: blockId, name: preset.name || "", dose: "", via: "", interval: "", atbId: preset.atbId || null };
    const library = bridge().state.rxLibrary || [];

    let body;
    if (editing) {
      body = `${itemFieldsHTML(values, { showLibraryOption: false })}
        <div class="modal-tools">
          <button type="button" class="small secondary" id="rxUp">↑ Subir</button>
          <button type="button" class="small secondary" id="rxDown">↓ Descer</button>
        </div>
        <button type="button" class="text-danger" id="rxDelete">Remover da prescrição</button>`;
    } else if (guided) {
      body = `
        <input type="search" id="rxSearch" placeholder="Buscar na biblioteca" autocomplete="off" aria-label="Buscar na biblioteca">
        <div id="rxLibraryList" class="rx-pick-list"></div>
        <details class="rx-manual"><summary>Item livre (digitar)</summary>${itemFieldsHTML(values, { showLibraryOption: true })}</details>`;
    } else {
      body = itemFieldsHTML(values, { showLibraryOption: true });
    }

    bridge().showModal(editing ? "Editar item" : "Adicionar item", body, async data => {
      const fields = {
        name: up(data.get("name")),
        dose: up(data.get("dose")),
        via: up(data.get("via")),
        interval: up(data.get("interval")),
        block: String(data.get("block"))
      };
      if (!fields.name) {
        const manual = document.querySelector(".manager-modal .rx-manual");
        if (manual) manual.open = true;
        throw new Error("Informe a medicação ou a descrição do item.");
      }
      if (editing) Object.assign(item, fields);
      else draft.items.push({ id: bridge().uid(), ...fields, atbId: preset.atbId || null, fromId: null });
      if (data.get("toLibrary")) await addToLibrary(fields);
      await commit();
      bridge().closeModal();
      render();
    }, editing ? "Salvar" : "Adicionar");

    if (guided) {
      const list = $("#rxLibraryList");
      const search = $("#rxSearch");
      const paint = () => {
        const term = up(search.value);
        const matches = library
          .filter(entry => !term || up(entry.name).includes(term))
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
        const inBlock = matches.filter(entry => entry.block === blockId);
        const others = matches.filter(entry => entry.block !== blockId);
        const group = (label, entries) => entries.length ? `<p class="rx-pick-group">${escapeHTML(label)}</p>` + entries.map(entry => {
          const used = draft.items.some(candidate => up(candidate.name) === up(entry.name));
          return `<button type="button" class="rx-pick${used ? " used" : ""}" data-lib="${escapeHTML(entry.id)}"><span class="rx-pick-name">${escapeHTML(entry.name)}</span><span class="rx-pick-detail">${escapeHTML(used ? "já na prescrição" : detailText(entry))}</span></button>`;
        }).join("") : "";
        list.innerHTML = matches.length
          ? group(`Em ${blockTitle(blockId)}`, inBlock) + group(inBlock.length ? "Outros blocos" : "Biblioteca", others)
          : `<p class="hint">Nada na biblioteca com esse texto. Use "Item livre" abaixo.</p>`;
      };
      paint();
      search.addEventListener("input", paint);
      // Com o item livre aberto, esconde a biblioteca para o formulário caber sem rolar.
      const manual = document.querySelector(".manager-modal .rx-manual");
      manual.addEventListener("toggle", () => { search.hidden = manual.open; list.hidden = manual.open; });
      list.addEventListener("click", event => {
        const button = event.target.closest("[data-lib]");
        const entry = button && library.find(candidate => candidate.id === button.dataset.lib);
        if (entry) addFromLibrary(entry);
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

  /* ----- Arrastar itens: reordenar e mudar de bloco ----- */
  function bindItemDrag() {
    const root = $("#rxBlocks");
    let drag = null;
    let scrollTimer = null;

    async function finish(apply) {
      if (!drag) return;
      const { row, pointerId } = drag;
      clearInterval(scrollTimer);
      scrollTimer = null;
      row.classList.remove("dragging");
      root.classList.remove("reordering");
      try { root.releasePointerCapture(pointerId); } catch (_) { /* já liberado */ }
      drag = null;
      if (!apply) { render(); return; }
      const byId = new Map(draft.items.map(item => [item.id, item]));
      const next = [];
      root.querySelectorAll(".rx-list").forEach(list => {
        list.querySelectorAll(".rx-item[data-id]").forEach(element => {
          const item = byId.get(element.dataset.id);
          if (!item) return;
          item.block = list.dataset.block;
          next.push(item);
        });
      });
      if (next.length === draft.items.length) draft.items = next;
      try {
        await commit();
      } catch (_) {
        bridge().showToast("Não foi possível salvar a nova ordem.");
      }
      render();
    }

    root.addEventListener("pointerdown", event => {
      const handle = event.target.closest(".rx-handle");
      if (!handle || drag) return;
      event.preventDefault();
      const row = handle.closest(".rx-item");
      drag = { row, pointerId: event.pointerId, y: event.clientY };
      root.setPointerCapture(event.pointerId);
      row.classList.add("dragging");
      root.classList.add("reordering");
      scrollTimer = setInterval(() => {
        if (!drag) return;
        if (drag.y < 90) window.scrollBy(0, -12);
        else if (drag.y > window.innerHeight - 90) window.scrollBy(0, 12);
      }, 16);
    });

    root.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      drag.y = event.clientY;
      const under = document.elementFromPoint(event.clientX, event.clientY);
      const targetRow = under?.closest?.(".rx-item[data-id]");
      if (targetRow && targetRow !== drag.row && root.contains(targetRow)) {
        const rect = targetRow.getBoundingClientRect();
        if (event.clientY < rect.top + rect.height / 2) targetRow.before(drag.row);
        else targetRow.after(drag.row);
        return;
      }
      const targetBlock = under?.closest?.(".rx-block");
      if (targetBlock && root.contains(targetBlock) && !targetBlock.contains(drag.row)) {
        targetBlock.querySelector(".rx-list").append(drag.row);
      }
    });

    root.addEventListener("pointerup", event => { if (drag && event.pointerId === drag.pointerId) finish(true); });
    root.addEventListener("pointercancel", event => { if (drag && event.pointerId === drag.pointerId) finish(false); });
    root.addEventListener("contextmenu", event => { if (event.target.closest(".rx-handle")) event.preventDefault(); });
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
      return `<p class="rx-pick-group">${escapeHTML(block.title)}</p>` + entries.map(entry => `
        <div class="rx-lib-row">
          <div><strong>${escapeHTML(entry.name)}</strong>${detailText(entry) ? `<small>${escapeHTML(detailText(entry))}</small>` : ""}</div>
          <button type="button" class="small secondary" data-lib-edit="${escapeHTML(entry.id)}">Editar</button>
        </div>`).join("");
    }).join("");
    bridge().showModal("Biblioteca e ajustes", `
      <label>E-mail da Clínica Médica Masculina
        <input type="email" name="emailMasc" value="${escapeHTML(bridge().clinicEmails().masculina)}" autocomplete="off">
      </label>
      <label>E-mail da Clínica Médica Feminina
        <input type="email" name="emailFem" value="${escapeHTML(bridge().clinicEmails().feminina)}" autocomplete="off">
      </label>
      <p class="form-hint">Usados em "Enviar por e-mail". Há ainda a opção "Outro e-mail" para digitar na hora.</p>
      <div class="rx-lib-head"><strong>Itens da biblioteca</strong><button type="button" class="small secondary" id="rxLibNew">+ Novo item</button></div>
      <div class="rx-lib-scroll">${grouped || `<p class="muted-empty">A biblioteca está vazia.</p>`}</div>`, async data => {
      const defaults = bridge().defaultClinics;
      bridge().state.emailClinics = {
        masculina: String(data.get("emailMasc") || "").trim() || defaults.masculina,
        feminina: String(data.get("emailFem") || "").trim() || defaults.feminina
      };
      await bridge().persist();
      bridge().closeModal();
      bridge().showToast("Ajustes salvos.");
    }, "Salvar e fechar");
    const modal = document.querySelector(".manager-modal");
    modal.addEventListener("click", event => {
      const edit = event.target.closest("[data-lib-edit]");
      if (edit) openLibraryEditor(library.find(entry => entry.id === edit.dataset.libEdit));
    });
    $("#rxLibNew").addEventListener("click", () => openLibraryEditor(null));
  }

  /* ----- Exportação e envio ----- */
  function createBlobFor(p, rx) {
    const info = p.sheetInfo || {};
    const items = rx.items.map(item => ({ block: item.block, name: displayName(item, p, rx.date), dose: item.dose, via: item.via, interval: item.interval }));
    return window.XlsxExport.createPrescriptionBlob({
      setor: rx.setor, date: rx.date, nome: info.nome, idade: info.idade, pront: info.pront,
      leito: p.bed, alergia: rx.alergia, items
    });
  }

  const fileNameFor = (p, rx) => `${p.bed} - ${p.label || "Paciente"} - prescrição - ${rx.date}.xlsx`;

  // Usado pelo envio combinado por e-mail (gerenciado em manager.js): só prescrições já salvas.
  function hasPrescription(id, date) {
    const p = bridge().getPatient(id);
    return Boolean(p && findRx(p, date) && findRx(p, date).items.length);
  }
  function buildFile(id, date) {
    const p = bridge().getPatient(id);
    const rx = p && findRx(p, date);
    return rx ? { blob: createBlobFor(p, rx), name: fileNameFor(p, rx) } : null;
  }

  async function prepareExport() {
    const p = patient();
    const { suggestions, warnings } = atbIssues();
    if ((suggestions.length || warnings.length) &&
      !confirm("Há antibiótico em uso sem item na prescrição, ou item de antibiótico já encerrado. Continuar mesmo assim?")) return null;
    await commit();
    const blob = createBlobFor(p, draft);
    const dateLabel = bridge().fmtDate(draft.date);
    return {
      blob,
      name: fileNameFor(p, draft),
      subject: `Prescrição leito ${p.bed} - ${dateLabel}${draft.setor ? ` (${draft.setor})` : ""}`,
      body: `Segue em anexo a prescrição do leito ${p.bed} de ${dateLabel} (arquivo .xlsx).`
    };
  }

  async function exportXlsx() {
    const prepared = await prepareExport();
    if (!prepared) return;
    const result = await window.DocxExport.deliver(prepared.blob, prepared.name);
    bridge().showToast({ shared: "Prescrição enviada ao compartilhamento.", downloaded: "Prescrição baixada (.xlsx).", folder: "Prescrição salva na pasta escolhida.", picked: "Prescrição salva (.xlsx).", cancelled: "Exportação cancelada." }[result] || "Prescrição exportada.");
    render();
  }

  // Envio por e-mail: o diálogo (destinatário, anexos evolução + prescrição) fica em manager.js.
  async function sendByEmail() {
    const p = patient();
    const { suggestions, warnings } = atbIssues();
    if ((suggestions.length || warnings.length) &&
      !confirm("Há antibiótico em uso sem item na prescrição, ou item de antibiótico já encerrado. Continuar mesmo assim?")) return;
    await commit();
    render();
    bridge().openEmailDialog({ patient: p, date: draft.date });
  }

  /* ----- Entrada e eventos ----- */
  async function open(id, date = bridge().localISO()) {
    patientId = id;
    const p = patient();
    if (!p) return;
    if (ensureLibrary()) bridge().persist().catch(() => {});
    const label = $("#rxSaveState");
    if (label) label.textContent = "Salva automaticamente a cada alteração";
    loadDraft(date);
    fillHeader();
    render();
    bridge().showScreen("prescription");
  }

  function onPatientRendered(p) {
    const button = $("#openPrescriptionButton");
    if (!button) return;
    const today = bridge().localISO();
    button.textContent = findRx(p, today) ? "Prescrição de hoje ✓" : "Prescrição";
    renderHistory(p);
  }

  /* ----- Histórico de prescrições (tela do paciente) ----- */
  function renderHistory(p) {
    const list = $("#rxHistoryList");
    if (!list) return;
    const today = bridge().localISO();
    const all = [...(p.prescriptions || [])].sort(byDateDesc);
    const meta = $("#rxHistoryMeta");
    if (meta) meta.textContent = all.length ? `${all.length} ${all.length === 1 ? "prescrição" : "prescrições"}` : "Nenhuma prescrição";
    list.innerHTML = all.length ? all.map(rx => `
      <div class="rx-history-item">
        <div>
          <strong>${escapeHTML(bridge().fmtDate(rx.date))}${rx.date === today ? " · hoje" : ""}</strong>
          <small>${rx.items.length} ${rx.items.length === 1 ? "item" : "itens"}${rx.setor ? ` · ${escapeHTML(rx.setor)}` : ""}</small>
        </div>
        <div class="rx-history-actions">
          <button type="button" class="small secondary" data-rx-hist-view="${escapeHTML(rx.id)}">Ver</button>
          <button type="button" class="small secondary" data-rx-hist-open="${escapeHTML(rx.id)}">${rx.date === today ? "Editar" : "Abrir"}</button>
          ${rx.date === today ? "" : `<button type="button" class="small primary" data-rx-hist-base="${escapeHTML(rx.id)}">Usar hoje</button>`}
        </div>
      </div>`).join("") : `<p class="muted-empty">As prescrições salvas deste paciente aparecem aqui, por data.</p>`;
  }

  function viewRx(p, rx) {
    const body = BLOCKS.map(block => {
      const items = rx.items.filter(item => item.block === block.id);
      if (!items.length) return "";
      return `<p class="rx-pick-group">${escapeHTML(block.title)}</p>` + items.map(item => `
        <div class="rx-lib-row"><div><strong>${escapeHTML(displayName(item, p, rx.date))}</strong>${detailText(item) ? `<small>${escapeHTML(detailText(item))}</small>` : ""}</div></div>`).join("");
    }).join("");
    bridge().showModal(`Prescrição de ${bridge().fmtDate(rx.date)}`, `
      ${rx.alergia ? `<p class="form-hint"><strong>Alergia:</strong> ${escapeHTML(rx.alergia)}</p>` : ""}
      <div class="rx-lib-scroll">${body || `<p class="muted-empty">Sem itens.</p>`}</div>`, async () => {
      bridge().closeModal();
    }, "Fechar");
  }

  // Cria (ou atualiza) a prescrição de hoje a partir de uma antiga, para não refazer do zero.
  async function useAsBase(p, rx) {
    const today = bridge().localISO();
    const existing = findRx(p, today);
    if (existing && existing.items.length &&
      !confirm(`Já existe prescrição de hoje com ${existing.items.length} item(ns). Substituir os itens dela pelos da prescrição de ${bridge().fmtDate(rx.date)}?`)) return;
    patientId = p.id;
    ensureLibrary();
    const target = existing || makeDraft(p, today);
    target.items = rx.items.map(item => ({ ...item, id: bridge().uid(), fromId: item.id }));
    target.baseline = rx.items.map(item => ({ ...item }));
    target.baselineDate = rx.date;
    if (!target.alergia && rx.alergia) target.alergia = rx.alergia;
    draft = target;
    await commit();
    fillHeader();
    render();
    bridge().showScreen("prescription");
    bridge().showToast(`Prescrição de hoje criada a partir da de ${bridge().fmtDate(rx.date)}. Confira o que mudou.`);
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
    $("#rxHistoryList")?.addEventListener("click", event => {
      const p = bridge().getPatient(bridge().currentPatientId);
      if (!p) return;
      const find = id => (p.prescriptions || []).find(item => item.id === id);
      const view = event.target.closest("[data-rx-hist-view]");
      const openBtn = event.target.closest("[data-rx-hist-open]");
      const base = event.target.closest("[data-rx-hist-base]");
      if (view) { const rx = find(view.dataset.rxHistView); if (rx) viewRx(p, rx); }
      else if (openBtn) {
        const rx = find(openBtn.dataset.rxHistOpen);
        if (!rx) return;
        if (p.status !== "active") { viewRx(p, rx); return; }
        open(p.id, rx.date);
      } else if (base) {
        const rx = find(base.dataset.rxHistBase);
        if (!rx) return;
        if (p.status !== "active") { bridge().showToast("Este paciente está arquivado. Reative-o para prescrever."); return; }
        useAsBase(p, rx).catch(error => bridge().showToast(error.message || "Não foi possível copiar a prescrição."));
      }
    });
    $("#rxBackButton").addEventListener("click", async () => {
      if (saveTimer) await commit().catch(() => {});
      bridge().openPatient(patientId);
    });
    $("#rxEmailButton").addEventListener("click", () => sendByEmail().catch(error => bridge().showToast(error.message || "Não foi possível enviar a prescrição.")));
    bindItemDrag();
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

  window.Prescricao = { open, onPatientRendered, hasPrescription, buildFile };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();

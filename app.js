
"use strict";

const examSystems = [
  {
    id: "geral", title: "Estado geral", fields: [
      { id: "estado", label: "Estado geral", type: "radio", options: ["BEG", "REG", "MEG"] },
      { id: "consciencia", label: "Consciência e orientação", type: "radio", options: ["Lúcido e orientado", "Desorientado", "Sonolento", "Torporoso", "Comatoso", "Agitado"] },
      { id: "coloracao", label: "Coloração", type: "radio", options: ["Corado", "Hipocorado"] },
      { id: "ictericia", label: "Icterícia", type: "radio", options: ["Anictérico", "Ictérico"] },
      { id: "cianose", label: "Cianose", type: "radio", options: ["Acianótico", "Cianótico"] },
      { id: "hidratacao", label: "Hidratação", type: "radio", options: ["Hidratado", "Desidratado"] },
      { id: "perfusao", label: "Perfusão", type: "radio", options: ["PCP <3s", "TEC lentificado"] }
    ]
  },
  {
    id: "neurologico", title: "Neurológico", fields: [
      { id: "glasgow", label: "Escala de Coma de Glasgow", type: "number", placeholder: "3–15", min: 3, max: 15 },
      { id: "pupilas", label: "Pupilas", type: "radio", options: ["Pupilas Isocóricas e fotorreagentes", "Pupilas Anisocóricas", "Pupilas não fotorreagentes"] },
      { id: "focal", label: "Déficits focais", type: "radio", options: ["Sem déficits focais", "Déficit motor", "Déficit sensitivo", "Paresia", "Plegia"] },
      { id: "outros", label: "Outros achados", type: "checks", options: ["Sem rigidez de nuca", "Rigidez de nuca", "Tremores", "Convulsões", "Alteração de comportamento"] }
    ]
  },
  {
    id: "cardiovascular", title: "Cardiovascular", fields: [
      { id: "ritmo", label: "Ritmo", type: "radio", options: ["Ritmo cardíaco regular", "Ritmo cardíaco irregular"] },
      { id: "bulhas", label: "Bulhas", type: "radio", options: ["Bulhas normofonéticas", "Bulhas hipofonéticas"] },
      { id: "sopros", label: "Sopros", type: "radio", options: ["Sem sopros", "Com sopro"] },
      { id: "adicionais", label: "Achados adicionais", type: "checks", options: ["B3", "B4", "Turgência jugular patológica"] }
    ]
  },
  {
    id: "respiratorio", title: "Respiratório", fields: [
      { id: "suporte", label: "Suporte ventilatório", type: "radio", options: ["Respirando em AA", "Cateter nasal de O₂", "Máscara de oxigênio", "Ventilação não invasiva", "Ventilação mecânica"] },
      { id: "padrao", label: "Padrão respiratório", type: "radio", options: ["Eupneico", "Taquipneico", "Bradipneico"] },
      { id: "esforco", label: "Esforço respiratório", type: "radio", options: ["Sem esforço respiratório", "Uso de musculatura acessória", "Tiragem", "Batimento de asa nasal"] },
      { id: "ausculta", label: "Ausculta pulmonar", type: "radio", options: ["MVUA, sem ruídos adventícios", "Murmúrio vesicular diminuído"] },
      { id: "adventicios", label: "Ruídos adventícios", type: "checks", options: ["Estertores crepitantes", "Sibilos", "Roncos", "Atrito pleural"] },
      { id: "outros", label: "Outros achados", type: "checks", options: ["Expansibilidade preservada", "Expansibilidade reduzida", "Assimetria à ausculta"] }
    ]
  },
  {
    id: "abdome", title: "Abdome", fields: [
      { id: "inspecao", label: "Inspeção", type: "checks", options: ["Plano", "Globoso", "Distendido", "Escavado", "Ascite"] },
      { id: "rha", label: "Ruídos hidroaéreos", type: "radio", options: ["RHA presentes", "RHA diminuídos", "RHA aumentados", "RHA ausentes"] },
      { id: "palpacao", label: "Palpação", type: "checks", options: ["Flácido", "Indolor à palpação", "Dor à palpação", "Não palpo massas ou VMG", "Defesa abdominal", "Descompressão brusca positiva", "Massas palpáveis", "Visceromegalias"] },
      { id: "especificos", label: "Sinais específicos", type: "checks", options: ["Murphy positivo", "Blumberg positivo", "Giordano positivo"] }
    ]
  },
  {
    id: "geniturinario", title: "Geniturinário", fields: [
      { id: "dispositivos", label: "Dispositivo vesical", type: "radio", options: ["Sem dispositivo vesical", "Sonda vesical de demora", "Cistostomia"] },
      { id: "achados", label: "Achados", type: "checks", options: ["Diurese espontânea", "Oligúria", "Anúria", "Hematúria", "Disúria", "Globo vesical"] }
    ]
  },
  {
    id: "extremidades", title: "Extremidades e vascular", fields: [
      { id: "edema", label: "Edema", type: "radio", options: ["Sem edema", "Edema +/4+", "Edema ++/4+", "Edema +++/4+", "Edema ++++/4+"] },
      { id: "vascular", label: "Avaliação vascular", type: "checks", options: ["Pulsos periféricos palpáveis", "Pulsos diminuídos", "Assimetria de pulsos", "Panturrilhas livres", "Empastamento de panturrilhas", "Sinais clínicos de TVP"] },
      { id: "outros", label: "Outros achados", type: "checks", options: ["Extremidades aquecidas", "Extremidades frias", "Deformidades articulares"] }
    ]
  },
  {
    id: "pele", title: "Pele e dispositivos", fields: [
      { id: "pele", label: "Pele e tegumento", type: "radio", options: ["Sem lesões cutâneas", "Com lesões cutâneas"] },
      { id: "lesoes", label: "Tipo de lesão", type: "checks", options: ["Equimoses", "Petéquias", "Úlcera por pressão", "Ferida operatória", "Hiperemia"] },
      { id: "dispositivos", label: "Dispositivos", type: "checks", options: ["Acesso venoso periférico", "Cateter venoso central", "PICC", "Sonda nasoenteral", "Dreno", "Traqueostomia"] }
    ]
  }
];

const labFields = [
  ["hb", "Hb"], ["leuco", "Leuco"], ["leucoDif", "Diferencial", "wide"], ["plaq", "Plaq."], ["ca", "Ca total"], ["mg", "Mg"], ["na", "Na"],
  ["k", "K"], ["pcr", "PCR"], ["cr", "Cr"], ["ur", "Ur"], ["inr", "INR"],
  ["tgo", "TGO"], ["tgp", "TGP"], ["fa", "FA"], ["ggt", "GGT"], ["alb", "Albumina"], ["bi", "BI"], ["bt", "BT"],
  ["lactato", "Lactato"], ["ph", "pH"], ["po2", "PO2"], ["pco2", "PCO2"], ["hco3", "HCO3"]
];

const form = document.querySelector("#noteForm");
const output = document.querySelector("#output");
const pendingItems = document.querySelector("#pendingItems");

const value = name => {
  const field = form.elements.namedItem(name);
  return field && typeof field.value === "string" ? field.value.trim() : "";
};

const textLine = (label, name) => value(name) ? `${label}: ${value(name)}` : "";

const escapeHTML = text => String(text).replace(/[&<>"']/g, char => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[char]);

function renderExamOptions() {
  const container = document.querySelector("#examGroups");

  container.innerHTML = examSystems.map(system => `
    <details class="exam-system" data-system="${system.id}">
      <summary>
        <span class="exam-system-title">${system.title}</span>
        <span class="exam-system-count" aria-live="polite">0 selecionados</span>
      </summary>

      <div class="exam-system-content">
        ${system.fields.map(field => {
          if (field.type === "number") {
            return `
              <div class="exam-field">
                <span class="exam-field-title">${field.label}</span>
                <input
                  class="exam-number"
                  type="number"
                  name="exam_${system.id}_${field.id}"
                  min="${field.min}"
                  max="${field.max}"
                  placeholder="${field.placeholder}"
                  inputmode="numeric">
              </div>`;
          }

          const type = field.type === "radio" ? "radio" : "checkbox";

          return `
            <div class="exam-field">
              <span class="exam-field-title">${field.label}</span>
              <div class="exam-choices">
                ${field.options.map(option => `
                  <label class="exam-choice">
                    <input
                      type="${type}"
                      name="exam_${system.id}_${field.id}"
                      value="${escapeHTML(option)}">
                    <span>${escapeHTML(option)}</span>
                  </label>
                `).join("")}
              </div>
            </div>`;
        }).join("")}

        <label class="exam-observation">
          Observações do sistema
          <textarea
            name="exam_obs_${system.id}"
            rows="2"
            placeholder="Outros achados relevantes..."></textarea>
        </label>

        <div class="exam-system-footer">
          <button type="button" class="exam-clear secondary small" data-clear-system="${system.id}">
            Limpar sistema
          </button>
        </div>
      </div>
    </details>
  `).join("");

  container.querySelectorAll(".exam-system").forEach(systemElement => {
    systemElement.addEventListener("change", () => updateExamCount(systemElement));
    systemElement.addEventListener("input", () => updateExamCount(systemElement));

    systemElement.querySelector("[data-clear-system]").addEventListener("click", () => {
      systemElement.querySelectorAll('input[type="checkbox"], input[type="radio"]')
        .forEach(input => input.checked = false);

      systemElement.querySelectorAll('input[type="number"], textarea')
        .forEach(input => input.value = "");

      updateExamCount(systemElement);
    });

    updateExamCount(systemElement);
  });
}

function updateExamCount(systemElement) {
  const selected = systemElement.querySelectorAll(
    'input[type="checkbox"]:checked, input[type="radio"]:checked'
  ).length;

  const filled = [...systemElement.querySelectorAll('input[type="number"], textarea')]
    .filter(input => input.value.trim()).length;

  const count = selected + filled;

  systemElement.querySelector(".exam-system-count").textContent =
    `${count} ${count === 1 ? "selecionado" : "selecionados"}`;
}

function collectExamFindings() {
  return examSystems.map(system => {
    const systemElement = document.querySelector(`[data-system="${system.id}"]`);
    const findings = [];

    system.fields.forEach(field => {
      if (field.type === "number") {
        const input = systemElement.querySelector(
          `[name="exam_${system.id}_${field.id}"]`
        );

        if (input?.value.trim()) {
          findings.push(`Glasgow ${input.value.trim()}`);
        }
        return;
      }

      const selected = [
        ...systemElement.querySelectorAll(
          `[name="exam_${system.id}_${field.id}"]:checked`
        )
      ].map(input => input.value);

      findings.push(...selected);
    });

    const observations = systemElement
      .querySelector(`[name="exam_obs_${system.id}"]`)
      ?.value.trim();

    if (observations) {
      findings.push(`Observações: ${observations}`);
    }

    return findings.length
      ? `${system.title}: ${findings.join("; ")}`
      : "";
  }).filter(Boolean);
}

function renderLabFields() {
  document.querySelector("#labGrid").innerHTML = labFields.map(([key, label, cls]) =>
    `<label class="${cls || ""}">${label}<input type="text" name="lab_${key}" autocomplete="off"${key === "leucoDif" ? ' placeholder="Ex.: 2% bast / 70% seg"' : ""}></label>`
  ).join("");
}

function labsLine() {
  const get = key => value(`lab_${key}`);
  const parts = [];

  labFields.forEach(([key, label]) => {
    if (key === "leucoDif") return;

    if (key === "leuco") {
      if (get("leuco") && get("leucoDif")) {
        parts.push(`Leuco ${get("leuco")} (${get("leucoDif")})`);
      } else if (get("leuco")) {
        parts.push(`Leuco ${get("leuco")}`);
      } else if (get("leucoDif")) {
        parts.push(`Leuco (${get("leucoDif")})`);
      }
    } else if (get(key)) {
      parts.push(`${label} ${get(key)}`);
    }
  });

  value("labOutros").split(/\r?\n/)
    .map(item => item.trim())
    .filter(Boolean)
    .forEach(item => parts.push(item));

  return parts.length ? `Laboratoriais: ${parts.join(" / ")}` : "";
}

function addPending(text = "", options = {}) {
  const row = document.createElement("div");
  const linked = Boolean(options.id);
  row.className = linked ? "pending-row linked" : "pending-row";
  if (linked) row.dataset.pendingId = options.id;

  row.innerHTML = `
    <input
      type="text"
      aria-label="Descrição da pendência"
      placeholder="Descrever pendência"
      value="${escapeHTML(text)}">
    ${linked
      ? `<label class="pending-resolve"><input type="checkbox" class="pending-resolved"> Resolvida</label>`
      : `<button class="remove" type="button" aria-label="Remover pendência">×</button>`}
  `;

  row.querySelector(".remove")?.addEventListener("click", () => {
    row.remove();
    schedulePreview();
  });
  pendingItems.append(row);
}

function rangeLine(label, unit, maxName, minName) {
  const max = value(maxName);
  const min = value(minName);

  if (!max && !min) return "";

  const parts = [];
  if (min) parts.push(min);
  if (max) parts.push(max);

  return `${label}: ${parts.join("-")}${unit || ""}`;
}

function section(title, lines) {
  const entries = lines.filter(Boolean);
  return entries.length ? `${title}\n${entries.join("\n")}` : "";
}

function bulletList(label, name) {
  const entries = value(name).split(/\r?\n/)
    .map(item => item.trim())
    .filter(Boolean);

  return entries.length
    ? `${label}\n${entries.map(item => `- ${item.replace(/^-\s*/, "")}`).join("\n")}`
    : "";
}

/* ===== Dias de invasões (D0 entre parênteses) e acúmulo de exames anteriores ===== */

function isoToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function evolutionDateISO() {
  const picked = value("evolutionDate");
  return /^\d{4}-\d{2}-\d{2}$/.test(picked) ? picked : isoToday();
}

function utcFromISO(iso) {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

function dayMonth(iso) {
  const match = String(iso || "").match(/^\d{4}-(\d{2})-(\d{2})$/);
  return match ? `${match[2]}/${match[1]}` : "";
}

// Remove "D41" gravado antes de "(D0 ...)" em textos de evoluções anteriores, para recalcular sem duplicar.
function stripDeviceDays(text) {
  return String(text || "").replace(/[ \t]*\bD\d+\b[ \t]*(?=\(\s*D0\b)/g, " ").replace(/[ \t]+$/gm, "");
}

// "CVC VJID (D0 04/11/26)" -> "CVC VJID D41 (D0 04/11/26)", contando D0 no dia de início.
function annotateDevices(text, referenceISO) {
  const reference = utcFromISO(referenceISO);
  const cleaned = stripDeviceDays(text);
  if (reference === null) return cleaned;
  return cleaned.replace(/\(?\s*D0\s*:?\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*\)?/gi, (match, d, m, y, offset, whole) => {
    const day = Number(d);
    const month = Number(m);
    let year = y ? Number(y) : new Date(reference).getUTCFullYear();
    if (y && y.length <= 2) year += 2000;
    let start = Date.UTC(year, month - 1, day);
    if (!y && start > reference) start = Date.UTC(year - 1, month - 1, day);
    const check = new Date(start);
    if (check.getUTCDate() !== day || check.getUTCMonth() !== month - 1) return match;
    const diff = Math.floor((reference - start) / 86400000);
    if (diff < 0) return match;
    const lead = offset > 0 && !/\s/.test(whole[offset - 1]) ? " " : "";
    return `${lead}D${diff} (D0 ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${String(check.getUTCFullYear()).slice(-2)})`;
  });
}

function devicesLine() {
  const text = annotateDevices(value("invasoes"), evolutionDateISO());
  return text ? `# Invasões: ${text}` : "";
}

// Move o que era "de hoje" na evolução anterior para o histórico, com a data de cada linha.
function rollExamHistory(todayText, previousText, dateISO) {
  const label = dayMonth(dateISO);
  const lines = text => String(text || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const dated = lines(todayText).map(line => (label ? `(${label}) ${line}` : line));
  return [...dated, ...lines(previousText)].join("\n");
}

// Sinais vitais aferidos no momento do exame (diferente das faixas das últimas 24 horas).
function vitalSignsLine() {
  const pas = value("vsPas");
  const pad = value("vsPad");
  const parts = [];
  if (pas && pad) parts.push(`PA ${pas}x${pad} mmHg`);
  else if (pas) parts.push(`PAS ${pas} mmHg`);
  else if (pad) parts.push(`PAD ${pad} mmHg`);
  [
    ["FC", "vsFc", "bpm"],
    ["FR", "vsFr", "irpm"],
    ["SpO₂", "vsSpo2", "%"],
    ["Tax", "vsTax", "°C"],
    ["HGT", "vsHgt", "mg/dL"]
  ].forEach(([label, name, unit]) => {
    const found = value(name);
    if (found) parts.push(`${label} ${found}${unit === "%" ? "%" : ` ${unit}`}`);
  });
  return parts.length ? `Sinais vitais: ${parts.join("; ")}` : "";
}

function generateNote() {
  const extras = typeof window.evolutionExtras === "function"
    ? window.evolutionExtras().filter(Boolean).join("\n")
    : "";

  const header = [
    bulletList("# Diagnóstico(s)", "diagnosticos"),
    textLine("# Alergias", "alergias"),
    textLine("# HPP", "hpp"),
    textLine("# Medicações de uso contínuo", "medicacoesUso"),
    devicesLine(),
    value("hda") ? `HDA:\n${value("hda")}` : ""
  ].filter(Boolean).join("\n");

  const vitals = [
    rangeLine("PAS", "mmHg", "pasMax", "pasMin"),
    rangeLine("PAD", "mmHg", "padMax", "padMin"),
    rangeLine("FC", "bpm", "fcMax", "fcMin"),
    rangeLine("SpO₂", "%", "spo2Max", "spo2Min"),
    rangeLine("Temp", "°C", "tempMax", "tempMin")
  ];

  const last24 = section("ÚLTIMAS 24 HORAS", [
    ...vitals,
    textLine("Débito urinário", "debitoUrinario"),
    textLine("Drenos", "drenos"),
    textLine("Outros débitos", "outrosDebitos"),
    textLine("Intercorrências", "intercorrencias"),
    textLine("Queixas / evolução subjetiva", "subjetivo")
  ]);

  const exam = section("EXAME FÍSICO", [vitalSignsLine(), ...collectExamFindings()].filter(Boolean));

  const complementary = section("EXAMES COMPLEMENTARES", [
    labsLine(),
    textLine("Laboratoriais anteriores", "labsAnteriores"),
    textLine("Imagem", "imagem"),
    textLine("Imagem anteriores", "imagemAnteriores")
  ]);

  const parecereSection = section("PARECERES", [value("pareceres")]);

  const impression = section("IMPRESSÃO", [value("impressao")]);

  const conducts = value("conduta").split(/\r?\n/)
    .map(item => item.trim().replace(/^[-•]\s*/, ""))
    .filter(Boolean);
  const conductSection = section("CONDUTA", conducts.map(item => `- ${item}`));

  const pending = [...pendingItems.querySelectorAll(".pending-row")]
    .filter(row => !row.querySelector(".pending-resolved")?.checked)
    .map(row => row.querySelector('input[type="text"]').value.trim())
    .filter(Boolean);

  const pendingSection = section(
    "PENDÊNCIAS",
    pending.map(item => `- [ ] ${item}`)
  );

  output.value = [
    extras,
    header,
    last24,
    exam,
    complementary,
    parecereSection,
    impression,
    conductSection,
    pendingSection
  ].filter(Boolean).join("\n\n");

  const hasOutput = Boolean(output.value.trim());
  document.querySelector("#copyButton").disabled = !hasOutput;

  return hasOutput;
}

let previewTimer = null;
function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(generateNote, 250);
}

renderExamOptions();
renderLabFields();
addPending();

document.querySelector("#addPending").addEventListener("click", () => {
  addPending();
  schedulePreview();
});

// A pré-visualização acompanha o formulário; não há mais necessidade de "gerar" antes de copiar ou salvar.
form.addEventListener("input", schedulePreview);
form.addEventListener("change", schedulePreview);

form.addEventListener("submit", event => {
  event.preventDefault();
  generateNote();
});

function resetForm() {
  clearTimeout(previewTimer);
  form.reset();
  pendingItems.replaceChildren();
  addPending();
  output.value = "";
  document.querySelector("#copyButton").disabled = true;

  document.querySelectorAll(".exam-system").forEach(updateExamCount);
}

document.querySelector("#clearButton").addEventListener("click", () => {
  if (!window.confirm("Limpar todos os campos do formulário?")) return;
  resetForm();
});

document.querySelector("#copyButton").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.value);
  } catch {
    output.focus();
    output.select();
    document.execCommand("copy");
  }

  const button = document.querySelector("#copyButton");
  const original = button.textContent;
  button.textContent = "Copiado";

  setTimeout(() => button.textContent = original, 1600);
});


/* ===== Interface usada por manager.js: leitura de evoluções salvas e atalhos do formulário ===== */

const SECTION_TITLES = ["ÚLTIMAS 24 HORAS", "EXAME FÍSICO", "EXAMES COMPLEMENTARES", "PARECERES", "IMPRESSÃO", "CONDUTA", "PENDÊNCIAS"];

const LAST24_LABELS = ["PAS", "PAD", "FC", "SpO₂", "Temp", "Débito urinário", "Drenos", "Outros débitos", "Intercorrências", "Queixas / evolução subjetiva"];
const COMPLEMENTARY_LABELS = ["Laboratoriais anteriores", "Imagem anteriores", "Laboratoriais", "Imagem"];

// Exame físico "padrão normal". Ajuste livremente: cada chave é o nome do campo no formulário.
const NORMAL_EXAM = {
  exam_geral_estado: "BEG",
  exam_geral_consciencia: "Lúcido e orientado",
  exam_geral_coloracao: "Corado",
  exam_geral_ictericia: "Anictérico",
  exam_geral_cianose: "Acianótico",
  exam_geral_hidratacao: "Hidratado",
  exam_geral_perfusao: "PCP <3s",
  exam_neurologico_glasgow: "15",
  exam_neurologico_pupilas: "Pupilas Isocóricas e fotorreagentes",
  exam_neurologico_focal: "Sem déficits focais",
  exam_neurologico_outros: ["Sem rigidez de nuca"],
  exam_cardiovascular_ritmo: "Ritmo cardíaco regular",
  exam_cardiovascular_bulhas: "Bulhas normofonéticas",
  exam_cardiovascular_sopros: "Sem sopros",
  exam_respiratorio_suporte: "Respirando em AA",
  exam_respiratorio_padrao: "Eupneico",
  exam_respiratorio_esforco: "Sem esforço respiratório",
  exam_respiratorio_ausculta: "MVUA, sem ruídos adventícios",
  exam_abdome_inspecao: ["Plano"],
  exam_abdome_rha: "RHA presentes",
  exam_abdome_palpacao: ["Flácido", "Indolor à palpação", "Não palpo massas ou VMG"],
  exam_geniturinario_dispositivos: "Sem dispositivo vesical",
  exam_geniturinario_achados: ["Diurese espontânea"],
  exam_extremidades_edema: "Sem edema",
  exam_extremidades_vascular: ["Pulsos periféricos palpáveis", "Panturrilhas livres"],
  exam_extremidades_outros: ["Extremidades aquecidas"],
  exam_pele_pele: "Sem lesões cutâneas"
};

function splitNoteSections(text) {
  const sections = { HEAD: [] };
  let current = "HEAD";
  String(text || "").split(/\r?\n/).forEach(line => {
    const title = line.trim();
    if (SECTION_TITLES.includes(title)) {
      current = title;
      sections[current] = [];
      return;
    }
    sections[current].push(line);
  });
  return sections;
}

function parseHeadFields(lines) {
  const fields = { diagnosticos: "", alergias: "", hpp: "", medicacoesUso: "", invasoes: "", hda: "" };
  const labelled = [
    [/^# Alergias:\s?(.*)$/, "alergias"],
    [/^# HPP:\s?(.*)$/, "hpp"],
    [/^# Medicações de uso contínuo:\s?(.*)$/, "medicacoesUso"],
    [/^# Invasões:\s?(.*)$/, "invasoes"]
  ];
  let mode = null;
  const dx = [];
  const buffers = { alergias: [], hpp: [], medicacoesUso: [], invasoes: [], hda: [] };

  lines.forEach(line => {
    if (mode === "hda") { buffers.hda.push(line); return; }
    if (/^# Diagnóstico\(s\)\s*$/.test(line)) { mode = "dx"; return; }
    if (/^HDA:\s*$/.test(line)) { mode = "hda"; return; }
    for (const [pattern, key] of labelled) {
      const match = line.match(pattern);
      if (match) { mode = key; buffers[key].push(match[1]); return; }
    }
    if (mode === "dx") {
      if (/^-\s*/.test(line)) dx.push(line.replace(/^-\s*/, "").trim());
      return;
    }
    if (mode && buffers[mode]) buffers[mode].push(line);
  });

  fields.diagnosticos = dx.filter(Boolean).join("\n");
  buffers.invasoes = buffers.invasoes.map(line => line);
  Object.keys(buffers).forEach(key => {
    fields[key] = buffers[key].join("\n").trim();
  });
  fields.invasoes = stripDeviceDays(fields.invasoes).trim();
  return fields;
}

function parseExamLines(lines) {
  const values = {};
  const observations = {};

  lines.forEach(line => {
    const system = examSystems.find(item => line.startsWith(`${item.title}: `));
    if (!system) return;

    let body = line.slice(system.title.length + 2);
    let observation = "";
    const obsIndex = body.indexOf("Observações: ");
    if (obsIndex >= 0) {
      observation = body.slice(obsIndex + "Observações: ".length).trim();
      body = body.slice(0, obsIndex).replace(/;\s*$/, "");
    }

    const unmatched = [];
    body.split(/;\s*/).map(item => item.trim()).filter(Boolean).forEach(finding => {
      const glasgow = finding.match(/^Glasgow\s+(\d+)/);
      if (glasgow) { values[`exam_${system.id}_glasgow`] = glasgow[1]; return; }

      const field = system.fields.find(item => item.options?.includes(finding));
      if (!field) { unmatched.push(finding); return; }

      const name = `exam_${system.id}_${field.id}`;
      if (field.type === "radio") values[name] = finding;
      else (values[name] ||= []).push(finding);
    });

    const extra = [...unmatched, observation].filter(Boolean).join("; ");
    if (extra) observations[`exam_obs_${system.id}`] = extra;
  });

  return { values, observations };
}

function parseLabelledItems(lines, labels) {
  const items = [];
  lines.forEach(line => {
    const label = labels.find(item => line.startsWith(`${item}: `) || line.trim() === `${item}:`);
    if (label) items.push({ label, text: line.slice(label.length + 1).trim() });
    else if (items.length && line.trim()) items[items.length - 1].text += `\n${line.trim()}`;
  });
  return items;
}

function parseEvolutionText(text) {
  const sections = splitNoteSections(text);
  const exam = parseExamLines(sections["EXAME FÍSICO"] || []);

  const topLines = [];
  for (const line of sections.HEAD) {
    if (line.startsWith("# ") || line.startsWith("HDA:")) break;
    topLines.push(line);
  }
  const dihMatch = topLines.join("\n").match(/^DIH: D(\d+)/m);
  const atbLine = topLines.find(line => line.startsWith("ATB: "));

  const last24 = parseLabelledItems(sections["ÚLTIMAS 24 HORAS"] || [], LAST24_LABELS);
  const complementary = parseLabelledItems(sections["EXAMES COMPLEMENTARES"] || [], COMPLEMENTARY_LABELS);
  const bulletTexts = lines => lines
    .map(line => line.trim())
    .filter(line => /^[-•]\s+/.test(line))
    .map(line => line.replace(/^[-•]\s+/, "").replace(/^\[[ xX]\]\s*/, "").trim())
    .filter(Boolean);

  const fields = parseHeadFields(sections.HEAD);
  fields.pareceres = (sections["PARECERES"] || []).join("\n").trim();

  return {
    fields,
    exam,
    hasExam: Object.keys(exam.values).length > 0 || Object.keys(exam.observations).length > 0,
    impressao: (sections["IMPRESSÃO"] || []).join("\n").trim(),
    dih: dihMatch ? Number(dihMatch[1]) : null,
    atb: atbLine ? atbLine.slice(5).split(" / ").map(item => item.trim()).filter(Boolean) : [],
    last24: last24.filter(item => !item.label.startsWith("Queixas")).map(item => `${item.label}: ${item.text}`),
    subjetivo: last24.find(item => item.label.startsWith("Queixas"))?.text || "",
    examLines: (sections["EXAME FÍSICO"] || []).map(line => line.trim()).filter(Boolean),
    complementary: complementary.map(item => `${item.label}: ${item.text}`),
    complementaryFields: {
      labs: complementary.find(item => item.label === "Laboratoriais")?.text || "",
      labsPrev: complementary.find(item => item.label === "Laboratoriais anteriores")?.text || "",
      imagem: complementary.find(item => item.label === "Imagem")?.text || "",
      imagemPrev: complementary.find(item => item.label === "Imagem anteriores")?.text || ""
    },
    condutas: bulletTexts(sections["CONDUTA"] || []),
    pendencias: bulletTexts(sections["PENDÊNCIAS"] || [])
  };
}

function setFormFields(fields) {
  Object.entries(fields || {}).forEach(([name, fieldValue]) => {
    const field = form.elements.namedItem(name);
    if (field && "value" in field && fieldValue) field.value = fieldValue;
  });
}

function applyExam(values = {}, observations = {}) {
  form.querySelectorAll(".exam-system").forEach(systemElement => {
    systemElement.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach(input => {
      const chosen = values[input.name];
      input.checked = Array.isArray(chosen) ? chosen.includes(input.value) : chosen === input.value;
    });
    systemElement.querySelectorAll('input[type="number"]').forEach(input => {
      input.value = values[input.name] || "";
    });
    systemElement.querySelectorAll("textarea").forEach(input => {
      input.value = observations[input.name] || "";
    });
    updateExamCount(systemElement);
  });
  generateNote();
}


// Carrega no formulário o conteúdo de uma evolução já salva (modo edição): o texto é a fonte única.
function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0, current = "";
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "(") depth++;
    if (char === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && text.startsWith(separator, index)) {
      parts.push(current);
      current = "";
      index += separator.length - 1;
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts.map(item => item.trim()).filter(Boolean);
}

function loadEvolutionText(text) {
  const parsed = parseEvolutionText(text);
  const fields = { ...parsed.fields };
  const set = (name, fieldValue) => {
    const field = form.elements.namedItem(name);
    if (field && "value" in field) field.value = fieldValue || "";
  };
  Object.entries(fields).forEach(([name, fieldValue]) => set(name, fieldValue));

  // Últimas 24 horas
  const ranges = { PAS: ["pas", "mmHg"], PAD: ["pad", "mmHg"], FC: ["fc", "bpm"], "SpO₂": ["spo2", "%"], Temp: ["temp", "°C"] };
  const plain = { "Débito urinário": "debitoUrinario", Drenos: "drenos", "Outros débitos": "outrosDebitos", "Intercorrências": "intercorrencias" };
  parsed.last24.forEach(line => {
    const index = line.indexOf(": ");
    const label = line.slice(0, index);
    const body = line.slice(index + 2);
    if (ranges[label]) {
      const [base, unit] = ranges[label];
      const cleaned = body.endsWith(unit) ? body.slice(0, -unit.length) : body;
      const [min, max] = cleaned.split("-");
      set(`${base}Min`, (min || "").trim());
      set(`${base}Max`, (max || "").trim());
    } else if (plain[label]) set(plain[label], body);
  });
  set("subjetivo", parsed.subjetivo);

  // Sinais vitais do exame
  const vitalLine = parsed.examLines.find(line => line.startsWith("Sinais vitais: "));
  if (vitalLine) {
    vitalLine.slice("Sinais vitais: ".length).split(/;\s*/).forEach(part => {
      let match;
      if ((match = part.match(/^PA (\S+)x(\S+) mmHg$/))) { set("vsPas", match[1]); set("vsPad", match[2]); }
      else if ((match = part.match(/^PAS (\S+) mmHg$/))) set("vsPas", match[1]);
      else if ((match = part.match(/^PAD (\S+) mmHg$/))) set("vsPad", match[1]);
      else if ((match = part.match(/^FC (\S+) bpm$/))) set("vsFc", match[1]);
      else if ((match = part.match(/^FR (\S+) irpm$/))) set("vsFr", match[1]);
      else if ((match = part.match(/^SpO₂ (\S+)%$/))) set("vsSpo2", match[1]);
      else if ((match = part.match(/^Tax (\S+) °C$/))) set("vsTax", match[1]);
      else if ((match = part.match(/^HGT (\S+) mg\/dL$/))) set("vsHgt", match[1]);
    });
  }
  applyExam(parsed.exam.values, parsed.exam.observations);

  // Exames de hoje
  const used = new Set();
  const others = [];
  splitTopLevel(parsed.complementaryFields.labs, " / ").forEach(item => {
    const leuco = item.match(/^Leuco(?: (.*?))?(?: \((.*)\))?$/);
    if (leuco && !used.has("leuco") && (leuco[1] || leuco[2])) {
      used.add("leuco");
      set("lab_leuco", leuco[1] || "");
      set("lab_leucoDif", leuco[2] || "");
      return;
    }
    const field = labFields.find(([key, label]) => key !== "leucoDif" && item.startsWith(`${label} `));
    if (field && !used.has(field[0])) {
      used.add(field[0]);
      set(`lab_${field[0]}`, item.slice(field[1].length + 1).trim());
    } else others.push(item);
  });
  set("labOutros", others.join(" / "));
  // Se a reorganização por campos mudaria o texto original (ordem diferente), preserva o texto exato em "Outros".
  const originalLabs = parsed.complementaryFields.labs;
  if (originalLabs && labsLine() !== `Laboratoriais: ${originalLabs}`) {
    labFields.forEach(([key]) => set(`lab_${key}`, ""));
    set("labOutros", originalLabs.replace(/\s*\n\s*/g, " / "));
  }
  set("labsAnteriores", parsed.complementaryFields.labsPrev);
  set("imagem", parsed.complementaryFields.imagem);
  set("imagemAnteriores", parsed.complementaryFields.imagemPrev);

  set("impressao", parsed.impressao);
  set("conduta", parsed.condutas.join("\n"));
  generateNote();
  return parsed;
}

window.EvoForm = {
  generate: generateNote,
  reset: resetForm,
  parse: parseEvolutionText,
  load: loadEvolutionText,
  annotateDevices,
  roll: rollExamHistory,
  setFields: setFormFields,
  applyExam,
  applyNormalExam: () => applyExam(NORMAL_EXAM, {}),
  addPending,
  resetPendings() { pendingItems.replaceChildren(); },
  value
};

let installPrompt = null;
const installButton = document.querySelector("#installButton");
const isRunningInstalled = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

if (installButton && !isRunningInstalled()) {
  // Orienta a instalação mesmo quando o navegador não dispara beforeinstallprompt.
  installButton.classList.remove("hidden");
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  installButton?.classList.remove("hidden");
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installButton?.classList.add("hidden");
});

installButton?.addEventListener("click", async () => {
  if (installPrompt) {
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === "accepted") installButton.classList.add("hidden");
    } catch (error) {
      console.warn("O prompt de instalação não pôde ser aberto:", error);
    } finally {
      installPrompt = null;
    }
    return;
  }

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  window.alert(isIOS
    ? "Para instalar: abra o menu Compartilhar do Safari e selecione 'Adicionar à Tela de Início'."
    : "Para instalar no Chrome: abra o menu ⋮ e escolha 'Instalar app' ou 'Adicionar à tela inicial'. Se a opção não aparecer, confirme que está usando o endereço HTTPS e recarregue a página.");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const hadController = Boolean(navigator.serviceWorker.controller);
      const registration = await navigator.serviceWorker.register("./service-worker.js", {
        updateViaCache: "none"
      });
      registration.update().catch(error => console.warn("Falha ao verificar atualização do app:", error));

      let refreshing = false;
      if (hadController) {
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
      }
    } catch (error) {
      console.warn("Não foi possível registrar o modo offline:", error);
    }
  });
}

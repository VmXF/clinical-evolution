/* Exportação da evolução para .docx no modelo do hospital.
 * Gera o arquivo inteiro no aparelho (sem servidor, sem bibliotecas externas) e entrega pelo
 * compartilhamento do Android (Drive, Docs, e-mail…) ou, se não houver, por download.
 * Para ajustar o cabeçalho do modelo, edite DOCX_CONFIG abaixo. */
(() => {
  "use strict";

  const DOCX_CONFIG = {
    hospital: "HOSPITAL DE ENSINO ALCIDES CARNEIRO",
    title: "# EVOLUÇÃO - CMF #"
  };

  const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const LOGO_BASE64 = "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";
  const PAGE_WIDTH = 11066; // A4 com margens laterais de 420 twips

  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

  const FONT = '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/>';

  const esc = value => String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    // remove caracteres de controle inválidos em XML
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

  const splitLines = text => String(text ?? "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const fmtDate = iso => (/^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
  const shortDate = iso => (/^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}` : "");

  function run(text, { bold = false, size = 18 } = {}) {
    return `<w:r><w:rPr>${FONT}${bold ? "<w:b/><w:bCs/>" : ""}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
  }

  function para(runs, { bullet = false, align = "both" } = {}) {
    const numbering = bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : "";
    const indent = bullet ? '<w:ind w:left="720" w:hanging="360"/>' : "";
    return `<w:p><w:pPr>${numbering}<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>${indent}<w:jc w:val="${align}"/></w:pPr>${runs}</w:p>`;
  }

  const heading = text => para(run(text, { bold: true }));
  const bullets = items => items.map(item => para(run(item), { bullet: true }));
  const plain = text => splitLines(text).map(line => para(run(line)));

  // "# Rótulo: texto" na mesma linha; linhas seguintes viram parágrafos próprios.
  function labelled(label, text) {
    const lines = splitLines(text);
    if (!lines.length) return [para(run(label, { bold: true }))];
    return [
      para(run(`${label} `, { bold: true }) + run(lines[0])),
      ...lines.slice(1).map(line => para(run(line)))
    ];
  }

  const BORDER = ["top", "left", "bottom", "right"]
    .map(side => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join("");

  function cell(width, paragraphs, margin = 115) {
    const content = paragraphs.length ? paragraphs.join("") : para(run(""));
    return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:tcBorders>${BORDER}</w:tcBorders>` +
      `<w:tcMar><w:top w:w="40" w:type="dxa"/><w:left w:w="${margin}" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="${margin}" w:type="dxa"/></w:tcMar></w:tcPr>${content}</w:tc>`;
  }

  function table(columns, rows) {
    const grid = columns.map(width => `<w:gridCol w:w="${width}"/>`).join("");
    const body = rows.map(cells => `<w:tr><w:trPr><w:cantSplit w:val="0"/></w:trPr>${cells.join("")}</w:tr>`).join("");
    return `<w:tbl><w:tblPr><w:tblW w:w="${columns.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="0400"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
  }

  function logoParagraph() {
    const cx = 1511935;
    const cy = 433705;
    return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing>` +
      `<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Logo"/>` +
      `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>` +
      `<pic:nvPicPr><pic:cNvPr id="0" name="logo.jpg"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
      `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  }

  function buildHeaderXml(model) {
    const identity = table([2090, PAGE_WIDTH - 2090], [
      [
        cell(2090, [para(run(`DATA: ${fmtDate(model.date)}`, { bold: true, size: 20 }), { align: "left" })], 55),
        cell(PAGE_WIDTH - 2090, [para(run(`NOME: ${model.name || ""}      Leito: ${model.bed || ""}`, { bold: true, size: 20 }), { align: "left" })], 55)
      ],
      [
        cell(2090, [para(run(`Pront: ${model.pront || ""}`, { bold: true, size: 20 }), { align: "left" })], 55),
        cell(PAGE_WIDTH - 2090, [para(run(`DN: ${model.dn || ""}       IDADE: ${model.age || ""}`, { bold: true, size: 20 }), { align: "left" })], 55)
      ]
    ]);
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>` +
      logoParagraph() +
      para(run(DOCX_CONFIG.hospital, { bold: true, size: 20 }), { align: "center" }) +
      para(run(DOCX_CONFIG.title, { bold: true, size: 20 }), { align: "center" }) +
      identity +
      para(run("", { size: 8 }), { align: "left" }) +
      "</w:hdr>";
  }

  function buildBodyRows(model) {
    const rows = [];

    // 1. Internação, diagnósticos, antibióticos, HDA, HPP, alergias e invasões
    const first = [];
    if (model.dih) {
      const admission = fmtDate(model.admissionDate);
      first.push(heading(`# D${model.dih} INTERNAÇÃO${admission ? ` (IH: ${admission})` : ""}`));
    }
    if (model.diagnosticos.length) model.diagnosticos.forEach(item => first.push(heading(`# ${item}`)));
    else first.push(heading("# Diagnóstico(s):"));
    model.atbs.forEach(item => {
      const startText = item.start ? shortDate(item.start) : (item.startLabel || "");
      const start = startText ? ` (D${item.base === 1 ? 1 : 0} ${startText})` : "";
      first.push(heading(`# D${item.day} ${item.name}${start}${item.note || ""}`));
    });
    first.push(...labelled("# HDA:", model.hda));
    first.push(...labelled("# HPP:", model.hpp));
    first.push(...labelled("# Alergias:", model.alergias));
    first.push(...labelled("# Invasões:", model.invasoes));
    rows.push(first);

    // 2. Uso domiciliar
    rows.push([heading("# Em uso domiciliar de:"), ...bullets(splitLines(model.medicacoesUso))]);

    // 3. Exames complementares
    rows.push([heading("# EXAMES COMPLEMENTARES:"), ...model.exames.flatMap(item => plain(item))]);

    // 4. Últimas 24h
    const last24 = model.last24.map(item => item.replace(/\s*\n\s*/g, " ")).filter(Boolean);
    rows.push(last24.length
      ? [heading("# ÚLTIMAS 24H PELA ENFERMAGEM:"), para(run(last24.join(" // ")))]
      : [heading("# ÚLTIMAS 24H PELA ENFERMAGEM:")]);

    // 5. Subjetivo
    rows.push(labelled("# SUBJETIVO:", model.subjetivo));

    // 6. Exame físico
    rows.push([heading("# AO EXAME FÍSICO:"), ...model.exame.flatMap(item => plain(item))]);

    // 7. Pareceres
    rows.push([heading("# Pareceres:"), ...plain(model.pareceres)]);

    // 8. Impressão
    rows.push(labelled("# Impressão:", model.impressao));

    // 9. Pendências e conduta
    rows.push([
      heading("# Pendências"), ...bullets(model.pendencias),
      para(run("")),
      heading("# CD:"), ...bullets(model.condutas)
    ]);

    return rows;
  }

  function buildDocumentXml(model) {
    const rows = buildBodyRows(model).map(paragraphs => [cell(PAGE_WIDTH, paragraphs)]);
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>` +
      table([PAGE_WIDTH], rows) +
      para(run("", { size: 8 })) +
      `<w:sectPr><w:headerReference w:type="default" r:id="rId4"/><w:pgSz w:w="11906" w:h="16838"/>` +
      `<w:pgMar w:top="1134" w:right="420" w:bottom="1000" w:left="420" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  }

  const STATIC_PARTS = {
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>',
    "_rels/.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    "word/_rels/document.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
      '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>',
    "word/_rels/header1.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.jpg"/></Relationships>',
    "word/styles.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>',
    "word/numbering.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="-"/><w:lvlJc w:val="left"/>' +
      '<w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>',
    "word/settings.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'
  };

  // ---- ZIP mínimo (sem compressão) ----
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zipFiles(files, mime = DOCX_MIME) {
    const encoder = new TextEncoder();
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const chunks = [];
    const central = [];
    let offset = 0;

    files.forEach(file => {
      const name = encoder.encode(file.name);
      const crc = crc32(file.data);
      const size = file.data.length;

      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);
      local.setUint16(10, dosTime, true);
      local.setUint16(12, dosDate, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, name.length, true);
      chunks.push(new Uint8Array(local.buffer), name, file.data);

      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      entry.setUint16(6, 20, true);
      entry.setUint16(8, 0x0800, true);
      entry.setUint16(12, dosTime, true);
      entry.setUint16(14, dosDate, true);
      entry.setUint32(16, crc, true);
      entry.setUint32(20, size, true);
      entry.setUint32(24, size, true);
      entry.setUint16(28, name.length, true);
      entry.setUint32(42, offset, true);
      central.push(new Uint8Array(entry.buffer), name);

      offset += 30 + name.length + size;
    });

    const centralSize = central.reduce((sum, part) => sum + part.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);

    return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: mime });
  }

  function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function normalizeModel(input) {
    return {
      date: input.date || "",
      bed: input.bed || "",
      name: input.name || "",
      pront: input.pront || "",
      dn: input.dn || "",
      age: input.age || "",
      dih: input.dih || null,
      admissionDate: input.admissionDate || "",
      diagnosticos: input.diagnosticos || [],
      atbs: input.atbs || [],
      hda: input.hda || "",
      hpp: input.hpp || "",
      alergias: input.alergias || "",
      invasoes: input.invasoes || "",
      medicacoesUso: input.medicacoesUso || "",
      exames: input.exames || [],
      last24: input.last24 || [],
      subjetivo: input.subjetivo || "",
      exame: input.exame || [],
      pareceres: input.pareceres || "",
      impressao: input.impressao || "",
      pendencias: input.pendencias || [],
      condutas: input.condutas || []
    };
  }

  function createBlob(input) {
    const model = normalizeModel(input);
    const encoder = new TextEncoder();
    const files = [
      ...Object.entries(STATIC_PARTS).map(([name, xml]) => ({ name, data: encoder.encode(xml) })),
      { name: "word/document.xml", data: encoder.encode(buildDocumentXml(model)) },
      { name: "word/header1.xml", data: encoder.encode(buildHeaderXml(model)) },
      { name: "word/media/logo.jpg", data: base64ToBytes(LOGO_BASE64) }
    ];
    return zipFiles(files);
  }

  function safeFileName(name) {
    return String(name).replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim();
  }

  /* ----- Entrega dos arquivos -----
   * Modos (configurados em "Backup e configurações"):
   *  share    compartilhamento do sistema, quando o navegador aceita o tipo de arquivo; senão baixa (padrão)
   *  ask      pergunta onde salvar a cada exportação
   *  folder   grava numa pasta fixa escolhida uma vez
   *  download baixa direto para a pasta de downloads do navegador
   * O Chrome costuma NÃO aceitar .docx/.xlsx no compartilhamento do sistema; por isso a gravação em pasta existe. */
  const delivery = { getMode: () => "share", getDir: async () => null };
  const lastSaved = { folder: "" };
  const supportsDirectory = () => typeof window.showDirectoryPicker === "function";
  const supportsSavePicker = () => typeof window.showSaveFilePicker === "function";

  function configureDelivery(config) {
    Object.assign(delivery, config);
  }

  function downloadOne(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async function writeInto(directory, files) {
    for (const file of files) {
      const handle = await directory.getFileHandle(file.name, { create: true });
      const writable = await handle.createWritable();
      await writable.write(file);
      await writable.close();
    }
    lastSaved.folder = directory.name || "";
  }

  // Grava segundo o modo escolhido. Retorna "folder" | "picked" | "downloaded" | "cancelled".
  async function saveFiles(items, mode) {
    const files = items.map(item => new File([item.blob], safeFileName(item.name), { type: item.blob.type || DOCX_MIME }));
    try {
      if (mode === "folder" && supportsDirectory()) {
        const directory = await delivery.getDir();
        if (directory) {
          let permission = await directory.queryPermission?.({ mode: "readwrite" });
          if (permission !== "granted") permission = await directory.requestPermission?.({ mode: "readwrite" });
          if (permission === "granted") {
            await writeInto(directory, files);
            return "folder";
          }
        }
      }
      if (mode === "ask") {
        if (files.length === 1 && supportsSavePicker()) {
          const handle = await window.showSaveFilePicker({ suggestedName: files[0].name });
          const writable = await handle.createWritable();
          await writable.write(files[0]);
          await writable.close();
          lastSaved.folder = "";
          return "picked";
        }
        if (supportsDirectory()) {
          const directory = await window.showDirectoryPicker({ mode: "readwrite" });
          await writeInto(directory, files);
          return "picked";
        }
      }
    } catch (error) {
      if (error && error.name === "AbortError") return "cancelled";
      console.warn("Gravação direta falhou; usando download:", error);
    }
    for (const file of files) {
      downloadOne(file, file.name);
      if (files.length > 1) await new Promise(resolve => setTimeout(resolve, 250));
    }
    lastSaved.folder = "";
    return "downloaded";
  }

  async function shareFiles(files, options) {
    if (!(navigator.canShare && navigator.canShare({ files }))) return null;
    try {
      await navigator.share({ files, title: options.title || files[0].name, ...(options.text ? { text: options.text } : {}) });
      return "shared";
    } catch (error) {
      if (error && error.name === "AbortError") return "cancelled";
      console.warn("Compartilhamento falhou:", error);
      return null;
    }
  }

  async function deliverMany(items, options = {}) {
    const files = items.map(item => new File([item.blob], safeFileName(item.name), { type: item.blob.type || DOCX_MIME }));
    const mode = options.mode || delivery.getMode() || "share";
    if (mode === "share") {
      const shared = await shareFiles(files, options);
      if (shared) return shared;
      return saveFiles(items, "download");
    }
    return saveFiles(items, mode);
  }

  const deliver = (blob, fileName, options = {}) => deliverMany([{ blob, name: fileName }], options);

  window.DocxExport = {
    createBlob, deliver, deliverMany, saveFiles, shareFiles, configureDelivery,
    supportsDirectory, supportsSavePicker, lastSaved, zip: zipFiles, config: DOCX_CONFIG
  };
})();
